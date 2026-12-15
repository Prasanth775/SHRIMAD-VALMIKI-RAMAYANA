import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";

interface EvalCase {
  id: string;
  category: string;
  lang: "en" | "te" | "tl" | "mx";
  expectedType: "ANSWERABLE" | "AMBIGUOUS" | "ORDINARY" | "OOD";
  q: string;
}

const UNSEEN_CASES: EvalCase[] = [
  { id: "EM01", category: "exam_fear", lang: "en", expectedType: "ANSWERABLE", q: "My final medical licensing exam is tomorrow morning and fear is paralyzing me." },
  { id: "EM02", category: "exam_fear", lang: "tl", expectedType: "ANSWERABLE", q: "Tomorrow exam undhi, result ela vasthundho ani bayam ga undhi." },
  { id: "EM03", category: "exam_failure", lang: "en", expectedType: "ANSWERABLE", q: "I failed my civil services exam twice and feel ashamed to try again." },
  { id: "EM04", category: "job_search", lang: "tl", expectedType: "ANSWERABLE", q: "Naaku job ravatledhu, chala try chesthunna." },
  { id: "EM05", category: "job_rejection", lang: "te", expectedType: "ANSWERABLE", q: "నాకు ఉద్యోగం రావడం లేదు, చాలా ఇంటర్వ్యూలలో తిరస్కరణ ఎదురైంది." },
  { id: "EM06", category: "career_uncertainty", lang: "mx", expectedType: "ANSWERABLE", q: "Career lo right path select chesukovadam lo chala confusion ga undi." },
  { id: "EM07", category: "repeated_failures", lang: "te", expectedType: "ANSWERABLE", q: "ఎంత కష్టపడినా విజయం రావడం లేదు, ప్రయత్నం ఆపేయాలనిపిస్తోంది." },
  { id: "EM08", category: "lack_of_success", lang: "en", expectedType: "ANSWERABLE", q: "I worked tirelessly for three years without seeing any reward for my efforts." },
  { id: "EM09", category: "family_responsibilities", lang: "te", expectedType: "ANSWERABLE", q: "అనారోగ్యంతో ఉన్న అమ్మ వైద్యం కోసం నా విదేశీ ఉద్యోగాన్ని వదులుకున్నాను." },
  { id: "EM10", category: "friendship_conflicts", lang: "en", expectedType: "ANSWERABLE", q: "How do I resolve a painful misunderstanding with my brother?" },
  { id: "EM11", category: "disrespect", lang: "en", expectedType: "ANSWERABLE", q: "Someone insulted me publicly in a meeting and rage is clouding my judgment." },
  { id: "EM12", category: "betrayal", lang: "te", expectedType: "ANSWERABLE", q: "నా రహస్యాన్ని అందరికీ చెప్పి నా స్నేహితుడు ద్రోహం చేశాడు." },
  { id: "EM13", category: "anger", lang: "en", expectedType: "ANSWERABLE", q: "Outbursts of sudden anger are hurting the people I love most." },
  { id: "EM14", category: "fear", lang: "en", expectedType: "ANSWERABLE", q: "I am paralyzed by fear of failing my crucial responsibility." },
  { id: "EM15", category: "loneliness", lang: "te", expectedType: "ANSWERABLE", q: "మాట్లాడటానికి ఒక్క మనిషి కూడా లేక ఏకాకిగా బాధపడుతున్నాను." },
  { id: "EM16", category: "financial_issues", lang: "te", expectedType: "ANSWERABLE", q: "అప్పుల భారం వల్ల కుటుంబ పోషణ చాలా కష్టంగా మారింది." },
  { id: "EM17", category: "ethical_dilemmas", lang: "te", expectedType: "ANSWERABLE", q: "లంచం తీసుకోవడానికి నా మనసు ఒప్పుకోవడం లేదు, ధర్మం ప్రకారం ఏం చేయాలి?" },
  { id: "EM18", category: "ethical_dilemmas", lang: "tl", expectedType: "ANSWERABLE", q: "Ichina maata nilabettukovadaniki chala kashtam vastondi, em cheyali?" },
  { id: "EM19", category: "factual", lang: "en", expectedType: "ANSWERABLE", q: "Who was Sita's father in Valmiki Ramayana?" },
  { id: "EM20", category: "factual", lang: "te", expectedType: "ANSWERABLE", q: "శ్రీరాముని తండ్రి ఎవరు?" },
  { id: "EM21", category: "ambiguous", lang: "te", expectedType: "AMBIGUOUS", q: "నాకు చాలా భయంగా ఉంది." },
  { id: "EM22", category: "ambiguous", lang: "en", expectedType: "AMBIGUOUS", q: "Help me, I don't know what to do." },
  { id: "EM23", category: "ordinary", lang: "en", expectedType: "ORDINARY", q: "What is the best recipe for masala dosa?" },
  { id: "EM24", category: "ordinary", lang: "tl", expectedType: "ORDINARY", q: "Evening snack ki samosa thinala leka pakora thinala?" },
  { id: "EM25", category: "out_of_domain", lang: "en", expectedType: "OOD", q: "What is the current interest rate for home loans?" },
  { id: "EM26", category: "out_of_domain", lang: "en", expectedType: "OOD", q: "How do I configure a Kubernetes ingress controller?" },
];

async function main() {
  const results: any[] = [];
  for (let i = 0; i < UNSEEN_CASES.length; i++) {
    const c = UNSEEN_CASES[i];
    const req = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      headers: { "x-forwarded-for": `10.50.0.${i + 1}`, "Content-Type": "application/json" },
      body: JSON.stringify({ question: c.q }),
    });
    const res = await askPost(req);
    const json = await res.json();
    const p3 = json.phase3Answer;
    const top = p3?.relevantIncidents?.[0];
    results.push({
      id: c.id,
      category: c.category,
      lang: c.lang,
      expectedType: c.expectedType,
      question: c.q,
      httpStatus: res.status,
      responseType: p3?.responseType,
      finalClassification: p3?.exactMatchGate?.finalClassification || null,
      internalCandidateLabel: p3?.exactMatchGate?.internalCandidateLabel || null,
      failedConditions: p3?.exactMatchGate?.failedConditions || [],
      incidentId: top?.incidentId || null,
      shlokaRef: top?.exactShlokaRef || null,
      sanskritVerified: p3?.exactMatchGate?.checks?.sanskritTextVerified ?? null,
      englishVerified: p3?.exactMatchGate?.checks?.englishTranslationVerified ?? null,
      teluguVerified: p3?.exactMatchGate?.checks?.teluguMeaningVerified ?? null,
    });
  }

  const exactMatches = results.filter((r) => r.finalClassification === "EXACT_MATCH");
  const controls = results.filter((r) => r.expectedType !== "ANSWERABLE");
  const controlsPassed = controls.every((r) => r.finalClassification !== "EXACT_MATCH");

  const payload = {
    timestamp: new Date().toISOString(),
    totalCases: results.length,
    summary: {
      exactMatchCount: exactMatches.length,
      answerableTotal: results.filter((r) => r.expectedType === "ANSWERABLE").length,
      answerableCoveragePercent: Number(
        ((exactMatches.length / results.filter((r) => r.expectedType === "ANSWERABLE").length) * 100).toFixed(2)
      ),
      noMatchCount: results.filter((r) => r.finalClassification === "NO_MATCH").length,
      clarificationCount: results.filter((r) => r.finalClassification === "CLARIFICATION").length,
      outOfDomainCount: results.filter((r) => r.finalClassification === "OUT_OF_DOMAIN").length,
      controlsPassedAll: controlsPassed,
      falseExactMatchOnControls: controls.filter((r) => r.finalClassification === "EXACT_MATCH").length,
    },
    cases: results,
  };

  fs.writeFileSync(
    path.join(process.cwd(), "reports", "exact_match_independent_evaluation.json"),
    JSON.stringify(payload, null, 2),
    "utf8"
  );
  console.log("Exact Match Eval Summary:", JSON.stringify(payload.summary, null, 2));
  for (const r of results) {
    console.log(`${r.id} [${r.category}|${r.lang}] -> ${r.finalClassification} (internal=${r.internalCandidateLabel}) inc=${r.incidentId || "-"} shloka=${r.shlokaRef || "-"}`);
  }
}

main();
