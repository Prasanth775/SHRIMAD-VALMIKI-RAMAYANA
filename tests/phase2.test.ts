/**
 * Phase 2 — Independent Test Suite
 *
 * Covers:
 * A. Meaning-Based Tests (unseen questions across 14+ human life themes)
 * B. Hard Negative Tests (similar keywords, different underlying meanings)
 * C. Language & Noise Tests (English, Telugu translit, Mixed, typos, grammar, short/long)
 * D. Dynamic Seven-Kanda Retrieval Tests (all 7 Kandas, deduplication, no forced 3 results, abstention)
 * E. Strict Source Verification Tests (valid refs, invalid ref rejection, missing verse handling, translation checks)
 * F. End-to-End Phase 2 Pipeline & API Integration Tests
 */

import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "../app/api/ask/route";
import { parseQuestion } from "../lib/nlp/question-understanding";
import { extractIntentProfile } from "../lib/nlp/intent-profile";
import {
  getDeduplicatedKandaVerses,
  retrieveCandidatesAcrossSevenKandas,
} from "../lib/phase2/dynamic-retrieval";
import {
  getVerifiedIncidentLayer,
  VerifiedIncidentRecord,
} from "../lib/phase2/incident-understanding";
import { analyzeMeaningRelevance } from "../lib/phase2/relevance-analyzer";
import { verifyIncidentAgainstSource } from "../lib/phase2/source-verification";
import { runPhase2Pipeline } from "../lib/phase2/pipeline";

// ─────────────────────────────────────────────────────────────────────────────
// A. Meaning-Based Tests (Unseen Questions)
// ─────────────────────────────────────────────────────────────────────────────
describe("Phase 2A — Meaning-Based Dynamic Retrieval & Matching", () => {
  const unseenQuestions = [
    "My friends are getting placed, but I am still unemployed. I feel like I am falling behind in life.",
    "I am afraid that I will fail my upcoming university examinations.",
    "My friends keep disrespecting me even though I always support them.",
    "Someone I deeply trusted betrayed me and broke my confidence.",
    "My family depends on me, and I feel stressed about fulfilling my responsibilities.",
    "People provoke and insult me, and I struggle to control my anger.",
    "I feel paralyzed by fear when facing a major turning point in life.",
    "I have two conflicting duties and cannot make an important decision.",
    "I worked tirelessly for months yet faced bitter disappointment.",
    "My personal dignity was attacked in front of my peers.",
    "A bitter conflict has broken out in my household.",
    "I am grieving a painful loss and feel hopeless.",
    "How do I rebuild trust after being deceived by a close ally?",
    "I feel overwhelmed by the weight of my family duties and expectations.",
  ];

  it("retrieves verified, non-unrelated incidents for unseen life-problem questions without forcing 3 results", () => {
    let completedCount = 0;
    for (const q of unseenQuestions) {
      const out = runPhase2Pipeline(q);
      expect(["COMPLETED", "ABSTAINED"]).toContain(out.status);
      expect(out.kandasSearched.length).toBe(7);
      if (out.status === "COMPLETED") {
        completedCount++;
        expect(out.selectedIncidents.length).toBeGreaterThanOrEqual(1);
        expect(out.selectedIncidents.length).toBeLessThanOrEqual(3);

        for (const inc of out.selectedIncidents) {
          expect(["DIRECT_MATCH", "STRONG_THEMATIC_MATCH"]).toContain(inc.relevanceCategory);
          expect(["Verified", "Partially Verified"]).toContain(inc.verificationStatus);
          expect(inc.verificationReport.sanskritMatchedSource).toBe(true);
          expect(inc.explanation.sourceFacts.length).toBeGreaterThan(0);
        }
      } else {
        expect(out.selectedIncidents.length).toBe(0);
      }
    }
    expect(completedCount).toBeGreaterThanOrEqual(11);
  });

  it("classifies modern institutional queries (exam fear, unemployment) as thematic rather than literal ancient matches", () => {
    const examOut = runPhase2Pipeline("I am afraid that I will fail my examinations.");
    expect(examOut.selectedIncidents.length).toBeGreaterThan(0);
    expect(examOut.selectedIncidents[0].relevanceCategory).toBe("STRONG_THEMATIC_MATCH");
    expect(examOut.selectedIncidents[0].explanation.limitsOfComparison.length).toBeGreaterThan(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// B. Hard Negative Tests (Similar Keywords, Different Meanings)
// ─────────────────────────────────────────────────────────────────────────────
describe("Phase 2B — Hard Negative Disambiguation", () => {
  it("1. Distinguishes examination fear from bereavement / losing a family member", () => {
    const parsed = parseQuestion("I am afraid that I will fail my examinations.");
    const profile = extractIntentProfile("I am afraid that I will fail my examinations.");
    const layer = getVerifiedIncidentLayer();
    const bereavement = layer.find((i) =>
      `${i.actualSituation} ${i.backgroundContext}`.toLowerCase().includes("dasharatha") &&
      `${i.actualSituation} ${i.backgroundContext}`.toLowerCase().includes("death")
    );
    if (bereavement) {
      const dim = analyzeMeaningRelevance(parsed.understanding!, profile, {
        incident: bereavement,
        scores: { bm25: 0.3, tfidf: 0.3, ngram: 0, phrase: 0, fuzzy: 0, concept: 0.2, contextualFeature: 0.2, combinedRetrievalScore: 0.25 },
        matchedTerms: ["fear"],
        matchedNgrams: [],
        sourceOrigin: "incident_layer",
      });
      expect(dim.contradictionPenalty).toBeGreaterThanOrEqual(0.5);
      expect(dim.contradictions.length).toBeGreaterThan(0);
    }
  });

  it("2. Distinguishes betrayal by a friend from ordinary disagreement", () => {
    const outBetrayal = runPhase2Pipeline("My close friend betrayed my trust and deceived me.");
    const outDisagree = runPhase2Pipeline("I had a small disagreement with my friend about a weekend plan.");
    expect(outBetrayal.status).toBe("COMPLETED");
    // Ordinary small disagreement should not return severe treason/war crimes
    for (const sel of outDisagree.selectedIncidents) {
      expect(sel.explanation.whatHappened.toLowerCase()).not.toContain("execution");
    }
  });

  it("3. Distinguishes unemployment from dissatisfaction with an existing job", () => {
    const parsed = parseQuestion("I am still unemployed and have no job while peers succeed.");
    const profile = extractIntentProfile("I am still unemployed and have no job while peers succeed.");
    const layer = getVerifiedIncidentLayer();
    const workplaceCredit = layer.find((i) =>
      `${i.actualSituation} ${i.backgroundContext}`.toLowerCase().includes("workplace credit") ||
      `${i.actualSituation} ${i.backgroundContext}`.toLowerCase().includes("boss not recognizing")
    );
    if (workplaceCredit) {
      const dim = analyzeMeaningRelevance(parsed.understanding!, profile, {
        incident: workplaceCredit,
        scores: { bm25: 0.3, tfidf: 0.3, ngram: 0, phrase: 0, fuzzy: 0, concept: 0.2, contextualFeature: 0.1, combinedRetrievalScore: 0.25 },
        matchedTerms: ["job"],
        matchedNgrams: [],
        sourceOrigin: "incident_layer",
      });
      expect(dim.contradictionPenalty).toBeGreaterThanOrEqual(0.5);
    }
  });

  it("4. Distinguishes lack of respect/humiliation from fear of public speaking", () => {
    const parsed = parseQuestion("I have fear of public speaking and stage fright.");
    const profile = extractIntentProfile("I have fear of public speaking and stage fright.");
    const layer = getVerifiedIncidentLayer();
    const publicInsult = layer.find((i) =>
      `${i.actualSituation} ${i.backgroundContext}`.toLowerCase().includes("public insult")
    );
    if (publicInsult) {
      const dim = analyzeMeaningRelevance(parsed.understanding!, profile, {
        incident: publicInsult,
        scores: { bm25: 0.3, tfidf: 0.3, ngram: 0, phrase: 0, fuzzy: 0, concept: 0.2, contextualFeature: 0.1, combinedRetrievalScore: 0.25 },
        matchedTerms: ["public"],
        matchedNgrams: [],
        sourceOrigin: "incident_layer",
      });
      expect(dim.contradictionPenalty).toBeGreaterThanOrEqual(0.4);
    }
  });

  it("5. Distinguishes family responsibility (supporting dependents) from hostile family conflict", () => {
    const parsed = parseQuestion("My family depends on me financially and I feel stressed fulfilling my responsibilities.");
    const profile = extractIntentProfile("My family depends on me financially and I feel stressed fulfilling my responsibilities.");
    const layer = getVerifiedIncidentLayer();
    const propertyFight = layer.find((i) =>
      `${i.actualSituation} ${i.backgroundContext}`.toLowerCase().includes("property dispute")
    );
    if (propertyFight) {
      const dim = analyzeMeaningRelevance(parsed.understanding!, profile, {
        incident: propertyFight,
        scores: { bm25: 0.3, tfidf: 0.3, ngram: 0, phrase: 0, fuzzy: 0, concept: 0.2, contextualFeature: 0.1, combinedRetrievalScore: 0.25 },
        matchedTerms: ["family"],
        matchedNgrams: [],
        sourceOrigin: "incident_layer",
      });
      expect(dim.contradictionPenalty).toBeGreaterThanOrEqual(0.45);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// C. Language, Spelling Variants & Length Tests
// ─────────────────────────────────────────────────────────────────────────────
describe("Phase 2C — Multilingual, Spelling Variant & Length Tests", () => {
  it("handles Telugu transliteration queries dynamically", () => {
    const out = runPhase2Pipeline("Naku exams fail avthanu ani bayam ga undhi");
    expect(out.status).toBe("COMPLETED");
    expect(out.selectedIncidents.length).toBeGreaterThan(0);
    expect(out.selectedIncidents[0].verificationStatus).toBe("Verified");
  });

  it("handles Telugu-English mixed queries", () => {
    const out = runPhase2Pipeline("My friends ki jobs vachayi but naku tension ga undhi");
    expect(out.status).toBe("COMPLETED");
    expect(out.selectedIncidents.length).toBeGreaterThan(0);
  });

  it("handles minor spelling mistakes via fuzzy matching", () => {
    const out = runPhase2Pipeline("I am suffring from betrayl by close freinds and feeling disapointed");
    expect(out.status).toBe("COMPLETED");
    expect(out.selectedIncidents.length).toBeGreaterThan(0);
  });

  it("handles short ambiguous queries by abstaining cleanly", () => {
    const out = runPhase2Pipeline("help");
    expect(out.status).toBe("AMBIGUOUS");
    expect(out.selectedIncidents.length).toBe(0);
  });

  it("handles long contextual queries", () => {
    const longQ =
      "Over the last year I studied every day for my civil service entrance examination, " +
      "sacrificing social events, yet now that the test is next week I feel intense panic " +
      "and fear of failing my family's expectations.";
    const out = runPhase2Pipeline(longQ);
    expect(out.status).toBe("COMPLETED");
    expect(out.selectedIncidents.length).toBeGreaterThanOrEqual(1);
    expect(out.selectedIncidents.length).toBeLessThanOrEqual(3);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// D. Dynamic Seven-Kanda Retrieval Tests
// ─────────────────────────────────────────────────────────────────────────────
describe("Phase 2D — Seven-Kanda Retrieval, Deduplication & Abstention", () => {
  it("deduplicates the 61 duplicate sarg:shloka keys at read time without modifying source files", () => {
    const aranya = getDeduplicatedKandaVerses("3_aranyakanda.json");
    const kishkindha = getDeduplicatedKandaVerses("4_kishkindhakanda.json");
    expect(aranya.length).toBe(2456); // 2482 merged (2447 raw + 35 Sarga 24) - 26 duplicates
    expect(kishkindha.length).toBe(2334); // 2369 raw - 35 duplicates
  });

  it("searches across all 7 Kandas and removes duplicate incident IDs", () => {
    const parsed = parseQuestion("I feel fear and despair after a difficult setback.");
    const candidates = retrieveCandidatesAcrossSevenKandas(
      "I feel fear and despair after a difficult setback.",
      parsed.understanding!,
      { maxCandidates: 12, includeCorpusGroups: true }
    );
    const ids = candidates.map((c) => c.incident.incidentId);
    expect(new Set(ids).size).toBe(ids.length);
    const kandasRepresented = new Set(candidates.map((c) => c.incident.kanda));
    expect(kandasRepresented.size).toBeGreaterThanOrEqual(2);
  });

  it("rejects out-of-domain queries with zero incidents (never forces results)", () => {
    const out = runPhase2Pipeline("How do I fix a Python TypeError in my SQL script?");
    expect(out.status).toBe("OUT_OF_DOMAIN");
    expect(out.selectedIncidents.length).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// E. Strict Source Verification Tests
// ─────────────────────────────────────────────────────────────────────────────
describe("Phase 2E — Strict Source Verification", () => {
  it("verifies authentic incidents against local 7-Kanda JSONs", () => {
    const layer = getVerifiedIncidentLayer();
    const inc002 = layer.find((i) => i.incidentId === "INC_002");
    expect(inc002).toBeDefined();
    const report = verifyIncidentAgainstSource(inc002!);
    expect(report.status).toBe("Verified");
    expect(report.kandaValid).toBe(true);
    expect(report.sargaValid).toBe(true);
    expect(report.shlokaValid).toBe(true);
    expect(report.sanskritMatchedSource).toBe(true);
    expect(report.englishTranslationAvailable).toBe(true);
    expect(report.teluguTranslationAvailable).toBe(true);
  });

  it("rejects fabricated/invalid Kanda, Sarga, or Shloka references", () => {
    const fakeRecord: VerifiedIncidentRecord = {
      incidentId: "FAKE_TEST_001",
      kanda: "Sundara Kanda",
      kandaNumber: 5,
      sarga: "999",
      exactShlokaReferences: ["5.999.99"],
      originalSanskritText: "असत्यं वाक्यम्",
      englishTranslation: "Fake translation",
      teluguTranslation: "నకిలీ అనువాదం",
      charactersInvolved: ["Unknown"],
      actualSituation: "Fake incident",
      backgroundContext: "Fake background",
      rootCause: "Unknown",
      characterActions: [],
      decisions: [],
      consequences: [],
      finalOutcome: "Unknown",
      relevantHumanSituation: "None",
      valuesOrPrinciples: [],
      supportingShlokaEvidence: [
        {
          ref: "5.999.99",
          kanda: "Sundara Kanda",
          sarga: 999,
          shloka: 99,
          sanskritText: "असत्यं वाक्यम्",
          iastText: "asatyam vakyam",
          englishTranslation: "Fake translation",
          teluguTranslation: "నకిలీ అనువాదం",
          translationStatus: "Available",
          sourceCitation: "Fake citation",
        },
      ],
      evidenceVerificationStatus: "Unverified",
      sourceFacts: [],
      contextualInterpretations: [],
      keywords: [],
      isGap: false,
      sourceRecordId: "FAKE_TEST_001",
    };

    const report = verifyIncidentAgainstSource(fakeRecord);
    expect(report.status).toBe("Rejected");
    expect(report.sargaValid).toBe(false);
    expect(report.shlokaValid).toBe(false);
    expect(report.sanskritMatchedSource).toBe(false);
  });

  it("marks valid Sanskrit verse without translations as Partially Verified (never fabricates translations)", () => {
    const aranya = getDeduplicatedKandaVerses("3_aranyakanda.json");
    const firstVerse = aranya[0];
    const partialRecord: VerifiedIncidentRecord = {
      incidentId: "PARTIAL_TEST_001",
      kanda: "Aranya Kanda",
      kandaNumber: 3,
      sarga: String(firstVerse.sarg),
      exactShlokaReferences: [`3.${firstVerse.sarg}.${firstVerse.shloka}`],
      originalSanskritText: firstVerse.text,
      englishTranslation: "Unavailable in local source",
      teluguTranslation: "Unavailable in local source",
      charactersInvolved: ["Unknown"],
      actualSituation: "Direct corpus passage",
      backgroundContext: "Direct corpus passage",
      rootCause: "Unknown",
      characterActions: [],
      decisions: [],
      consequences: [],
      finalOutcome: "Unknown",
      relevantHumanSituation: "Test",
      valuesOrPrinciples: [],
      supportingShlokaEvidence: [
        {
          ref: `3.${firstVerse.sarg}.${firstVerse.shloka}`,
          kanda: "Aranya Kanda",
          sarga: firstVerse.sarg,
          shloka: firstVerse.shloka,
          sanskritText: firstVerse.text,
          iastText: "Unavailable in local source",
          englishTranslation: "Unavailable in local source",
          teluguTranslation: "Unavailable in local source",
          translationStatus: "Unavailable in local source",
          sourceCitation: `Valmiki Ramayana, Aranya Kanda Sarga ${firstVerse.sarg}, Shloka ${firstVerse.shloka}`,
        },
      ],
      evidenceVerificationStatus: "Unverified",
      sourceFacts: [],
      contextualInterpretations: [],
      keywords: [],
      isGap: false,
      sourceRecordId: "PARTIAL_TEST_001",
    };

    const report = verifyIncidentAgainstSource(partialRecord);
    expect(report.status).toBe("Partially Verified");
    expect(report.sanskritMatchedSource).toBe(true);
    expect(report.englishTranslationAvailable).toBe(false);
    expect(report.teluguTranslationAvailable).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// F. API Integration Test (/api/ask includes phase2Analysis)
// ─────────────────────────────────────────────────────────────────────────────
describe("Phase 2F — Backend API Integration (/api/ask)", () => {
  it("attaches structured phase2Analysis on POST /api/ask", async () => {
    const req = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: "My friends betrayed my trust and I feel hurt." }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.phase2Analysis).toBeDefined();
    expect(json.phase2Analysis.status).toBe("COMPLETED");
    expect(json.phase2Analysis.kandasSearched.length).toBe(7);
    expect(json.phase2Analysis.selectedIncidents.length).toBeGreaterThanOrEqual(1);
    expect(json.phase2Analysis.selectedIncidents[0].verificationStatus).toBe("Verified");
  });
});
