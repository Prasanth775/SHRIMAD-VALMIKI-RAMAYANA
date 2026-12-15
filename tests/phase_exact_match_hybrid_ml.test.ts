import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";
import { searchStructuredMetadata, fuseRankingsRRF } from "../lib/phase2/hybrid-search";
import { getVerifiedIncidentLayer } from "../lib/phase2/incident-understanding";
import { understandQuestion } from "../lib/nlp/question-understanding";
import { loadSavedMLArtifact, predictLogistic, standardizeFeatures } from "../lib/phase2/ml-reranker";
import { evaluateExactMatchGate } from "../lib/phase3/exact-match-gate";
import { generatePhase3Answer } from "../lib/phase3/answer-generator";

async function postAsk(question: string) {
  const req = new NextRequest("http://localhost:3000/api/ask", {
    method: "POST",
    headers: { "x-forwarded-for": "10.99.99.99", "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
  const res = await askPost(req);
  return { status: res.status, json: await res.json() };
}

describe("Hybrid Search + Trained ML + 12-Condition EXACT_MATCH Gate", () => {
  it("runs pure local structured metadata search and fuses rankings via RRF without embeddings", () => {
    const understanding = understandQuestion("Who was Sita's father in Valmiki Ramayana?");
    const incidents = getVerifiedIncidentLayer();
    const ranked = searchStructuredMetadata(understanding, incidents, 10);
    expect(ranked.length).toBeGreaterThan(0);

    const fused = fuseRankingsRRF([
      { name: "bm25", weight: 1.0, items: [{ incidentId: "INC_010", score: 0.9, rank: 1 }, { incidentId: "INC_052", score: 0.7, rank: 2 }] },
      { name: "metadata", weight: 1.2, items: [{ incidentId: "INC_010", score: 0.85, rank: 1 }] },
    ]);
    expect(fused[0].incidentId).toBe("INC_010");
  });

  it("loads trained ML artifact (models/ramayana_ml_models_v1.json) and scores features deterministically", () => {
    const art = loadSavedMLArtifact();
    expect(art).not.toBeNull();
    expect(art!.featureNames.length).toBe(14);
    const strongStd = standardizeFeatures(
      [0.9, 0.8, 0.8, 0.6, 0.7, 0.7, 0.6, 0.8, 1.0, 0.8, 0.85, 1.0, 1.0, 0.0],
      art!.featureMean,
      art!.featureStd
    );
    const weakStd = standardizeFeatures(
      [0.1, 0.0, 0.1, 0.5, 0.0, 0.0, 0.0, 0.1, 0.2, 0.2, 0.5, 0.0, -1.0, 0.5],
      art!.featureMean,
      art!.featureStd
    );
    expect(predictLogistic(art!.logisticRegression, strongStd)).toBeGreaterThan(
      predictLogistic(art!.logisticRegression, weakStd)
    );
  });

  it("routes EXACT_MATCH, SEMANTIC_MATCH, THEMATIC_MATCH, and PARTIAL_MATCH independently without suppressing valid non-exact matches", async () => {
    // 1. Direct canonical / factual question should pass all 12 EXACT_MATCH conditions
    const exactRes = await postAsk("Who was Sita's father in Valmiki Ramayana?");
    expect(exactRes.status).toBe(200);
    expect(exactRes.json.phase3Answer.responseType).toBe("GUIDANCE");
    expect(exactRes.json.phase3Answer.exactMatchGate.passed).toBe(true);
    expect(exactRes.json.phase3Answer.exactMatchGate.finalClassification).toBe("EXACT_MATCH");

    // 2. "My friends got jobs, but I am still unemployed." must NOT return NO_MATCH or false EXACT_MATCH;
    // it must return a verified non-exact match (THEMATIC_MATCH / SEMANTIC_MATCH) with full explanation & limitations.
    const unempRes = await postAsk("My friends got jobs, but I am still unemployed.");
    expect(unempRes.status).toBe(200);
    expect(unempRes.json.phase3Answer.responseType).toBe("GUIDANCE");
    expect(unempRes.json.phase3Answer.exactMatchGate.passed).toBe(false);
    expect(["THEMATIC_MATCH", "SEMANTIC_MATCH", "PARTIAL_MATCH"]).toContain(
      unempRes.json.phase3Answer.exactMatchGate.finalClassification
    );
    const unempInc = unempRes.json.phase3Answer.relevantIncidents[0];
    expect(unempInc.incidentId).toBeDefined();
    expect(unempInc.exactShlokaRef).toBeDefined();
    expect(unempInc.englishMeaningStatus).toBe("Available (Verified)");
    expect(unempInc.connectionToUserSituation.length).toBeGreaterThan(15);
    expect(unempInc.limitationsOfComparison.length).toBeGreaterThanOrEqual(1);
    expect(unempInc.practicalLifeLesson.length).toBeGreaterThan(15);

    // 3. Modern institutional query producing STRONG_THEMATIC_MATCH reaches API as SEMANTIC_MATCH / THEMATIC_MATCH (not NO_MATCH, not EXACT_MATCH)
    const thematicRes = await postAsk("Two business ventures failed in a row and I am tempted to give up.");
    expect(thematicRes.status).toBe(200);
    expect(thematicRes.json.phase3Answer.responseType).toBe("GUIDANCE");
    expect(thematicRes.json.phase3Answer.exactMatchGate.passed).toBe(false);
    expect(["SEMANTIC_MATCH", "THEMATIC_MATCH"]).toContain(
      thematicRes.json.phase3Answer.exactMatchGate.finalClassification
    );

    // 4. Ambiguous emotion-only query returns CLARIFICATION
    const ambRes = await postAsk("నాకు చాలా భయంగా ఉంది.");
    expect(ambRes.status).toBe(200);
    expect(ambRes.json.phase3Answer.responseType).toBe("CLARIFICATION");
    expect(ambRes.json.phase3Answer.exactMatchGate.finalClassification).toBe("CLARIFICATION");

    // 5. Out-of-domain and zero-parallel queries remain blocked
    const oodRes = await postAsk("How do I configure a Kubernetes ingress controller?");
    expect(oodRes.status).toBe(200);
    expect(oodRes.json.phase3Answer.responseType).toBe("NO_MATCH");
    expect(oodRes.json.phase3Answer.exactMatchGate.finalClassification).toBe("OUT_OF_DOMAIN");

    const ignoredRes = await postAsk("Friends are ignoring my messages and stopped inviting me out.");
    expect(ignoredRes.status).toBe(200);
    expect(ignoredRes.json.phase3Answer.responseType).toBe("NO_MATCH");
  });

  it("evaluateExactMatchGate rejects EXACT_MATCH for unavailable Telugu but allows PARTIAL_MATCH when core incident & English are verified", () => {
    const ans = generatePhase3Answer("Who was Sita's father in Valmiki Ramayana?");
    expect(ans.relevantIncidents.length).toBeGreaterThan(0);
    const cloned = JSON.parse(JSON.stringify(ans));
    cloned.relevantIncidents[0].teluguMeaningStatus = "Unavailable in local source";
    const gate = evaluateExactMatchGate(cloned);
    expect(gate.passed).toBe(false);
    expect(gate.finalClassification).toBe("PARTIAL_MATCH");
    expect(gate.shouldReturnGuidance).toBe(true);
    expect(gate.failedConditions).toContain("teluguMeaningVerified");
  });

  it("never promotes previously identified INCORRECT_MATCH or PARTIAL_THEMATIC cases to EXACT_MATCH", async () => {
    const nonExactQueries = [
      "మా అన్నదమ్ముల మధ్య ఆస్తి వివాదం వల్ల కుటుంబంలో శాంతి లేదు.",
      "మా తాతయ్య మరణించిన బాధతో నేను ఏ పని చేయలేకపోతున్నాను.",
      "Please guide me: Guilt over my past harsh words haunts me even after I apologized.",
      "అనారోగ్యంతో ఉన్న అమ్మ వైద్యం కోసం నా విదేశీ ఉద్యోగాన్ని వదులుకున్నాను.",
      "అప్పుల భారం వల్ల కుటుంబ పోషణ చాలా కష్టంగా మారింది.",
      "Enni sarlu prayatnam chesina gelupu ravatledu, quit avvalani undi.",
      "I keep abandoning my study routine and wasting hours on distractions.",
      "Someone insulted me publicly in a meeting and rage is clouding my judgment.",
    ];
    for (const q of nonExactQueries) {
      const res = await postAsk(q);
      expect(res.status).toBe(200);
      expect(res.json.phase3Answer.exactMatchGate.passed).toBe(false);
      expect(res.json.phase3Answer.exactMatchGate.finalClassification).not.toBe("EXACT_MATCH");
    }
    const fearResp = await postAsk("I am paralyzed by fear of failing the major responsibility entrusted to me.");
    expect(fearResp.json.phase3Answer.relevantIncidents[0]?.incidentId).not.toBe("INC_011");
  });

  it("marks narrative-transition verses as NO_VERIFIED_RELEVANT_SHLOKA and preserves verified EXACT_MATCH families", async () => {
    const ans = generatePhase3Answer("How do I resolve a painful misunderstanding with my brother?");
    const cloned = JSON.parse(JSON.stringify(ans));
    cloned.relevantIncidents[0].englishMeaning =
      "Hearing Lakshmana's extraordinarily wonderful words, Rama became greatly pleased and spoke these words in reply.";
    const gate = evaluateExactMatchGate(cloned);
    expect(gate.passed).toBe(false);
    expect(gate.shlokaStatus).toBe("NO_VERIFIED_RELEVANT_SHLOKA");
    expect(gate.failedConditions).toContain("shlokaSemanticallySupportsPrinciple");

    const verifiedQueries = [
      "How do I resolve a painful misunderstanding with my brother?", // INC_013
      "Outbursts of sudden anger are hurting the people I love most.", // INC_042 (EN)
      "Kopam vachinappudu naa maatalu adupu lo undatledhu.", // INC_042 (TL)
      "Ichina maata nilabettukovadaniki chala kashtam vastondi, em cheyali?", // INC_054
      "Who was Sita's father in Valmiki Ramayana?", // FACT_JANAKA
      "Who was Rama's mother in Valmiki Ramayana?", // FACT_KAUSALYA
      "శ్రీరాముని తండ్రి ఎవరు?", // FACT_DASHARATHA
      "Why did Rama accept fourteen years of exile in Ayodhya Kanda?", // FACT_EXILE
      "Who taught Aditya Hridaya to Rama on the battlefield?", // FACT_ADITYA_HRIDAYA
      "Who built the oceanic bridge Setu to Lanka in Yuddha Kanda?", // INC_032
      "How did Jatayu try to save Sita from Ravana in Aranya Kanda?", // EVT_ARANYA_051
      "Who reminded Hanuman of his latent strength in Kishkindha Kanda?", // INC_068
      "Who sheltered Sita on the banks of the Tamasa river in Uttara Kanda?", // INC_026
    ];
    for (const q of verifiedQueries) {
      const res = await postAsk(q);
      expect(res.status).toBe(200);
      expect(res.json.phase3Answer.responseType).toBe("GUIDANCE");
      expect(res.json.phase3Answer.exactMatchGate.finalClassification).toBe("EXACT_MATCH");
      expect(res.json.phase3Answer.exactMatchGate.shlokaStatus).toBe("VERIFIED_RELEVANT_SHLOKA");
    }
  });

  it("retrieves coherent family incidents without Hanuman perseverance leaks", async () => {
    const familyCases = [
      {
        question: "My father made a promise that puts a heavy burden on me. Should I honor his word?",
        allowedIncidents: ["INC_019", "INC_011", "INC_054"],
      },
      {
        question: "I feel deeply sad and lonely because my spouse and I are separated by distance.",
        allowedIncidents: ["INC_016", "INC_024", "INC_026"],
      },
      {
        question: "My stepmother poisoned my father's mind against me out of jealousy.",
        allowedIncidents: ["INC_039", "INC_020", "INC_012", "INC_019"],
      },
      {
        question: "My brother was unjustly blamed, and I want to stand loyally beside him.",
        allowedIncidents: ["INC_018", "INC_013", "INC_020"],
      },
    ];
    const perseveranceLeakIds = new Set(["INC_002", "INC_004", "INC_006", "INC_008", "INC_048", "INC_049", "INC_068", "INC_070"]);

    for (const fc of familyCases) {
      const res = await postAsk(fc.question);
      expect(res.status).toBe(200);
      expect(res.json.phase3Answer.responseType).toBe("GUIDANCE");
      const incId = res.json.phase3Answer.relevantIncidents?.[0]?.incidentId;
      expect(incId).toBeTruthy();
      expect(perseveranceLeakIds.has(incId)).toBe(false);
      expect(fc.allowedIncidents).toContain(incId);
    }
  });
});
