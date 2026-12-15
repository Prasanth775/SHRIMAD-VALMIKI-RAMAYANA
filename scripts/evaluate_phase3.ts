/**
 * Phase 3.1 — Independent Evaluation Script
 *
 * Uses computeIRMetrics() to report true Recall@3 (relevant_in_top3 / total_relevant)
 * separately from Hit Rate@3 (>= 1 relevant in top-3).
 */

import { generatePhase3Answer } from "../lib/phase3/answer-generator";
import { runPhase2Pipeline } from "../lib/phase2/pipeline";
import { computeIRMetrics, QueryEvalObservation } from "../lib/phase3/eval-metrics";

interface EvalCase {
  id: string;
  query: string;
  language: "english" | "telugu_transliteration";
  shouldAbstain: boolean;
  acceptableKandaSargas: string[];
}

const INDEPENDENT_EVAL_SET: EvalCase[] = [
  { id: "E01", query: "I am afraid of failing my examinations.", language: "english", shouldAbstain: false, acceptableKandaSargas: ["Sundara Kanda:13", "Bala Kanda:22", "Kishkindha Kanda:66"] },
  { id: "E02", query: "My friends are getting jobs, but I am still unemployed.", language: "english", shouldAbstain: false, acceptableKandaSargas: ["Bala Kanda:42", "Sundara Kanda:13", "Kishkindha Kanda:30"] },
  { id: "E03", query: "Someone betrayed my trust.", language: "english", shouldAbstain: false, acceptableKandaSargas: ["Aranya Kanda:46", "Kishkindha Kanda:5", "Yuddha Kanda:18", "Ayodhya Kanda:75"] },
  { id: "E04", query: "I am struggling with family responsibilities.", language: "english", shouldAbstain: false, acceptableKandaSargas: ["Ayodhya Kanda:27", "Ayodhya Kanda:100", "Ayodhya Kanda:22", "Ayodhya Kanda:112"] },
  { id: "E05", query: "I am unable to control my anger.", language: "english", shouldAbstain: false, acceptableKandaSargas: ["Ayodhya Kanda:22", "Sundara Kanda:55", "Bala Kanda:49"] },
  { id: "E06", query: "I am grieving the loss of someone close to me.", language: "english", shouldAbstain: false, acceptableKandaSargas: ["Kishkindha Kanda:1", "Kishkindha Kanda:56", "Ayodhya Kanda:64"] },
  { id: "E07", query: "I am confused about an important life decision.", language: "english", shouldAbstain: false, acceptableKandaSargas: ["Ayodhya Kanda:100", "Ayodhya Kanda:109", "Kishkindha Kanda:18", "Bala Kanda:26"] },
  { id: "T01", query: "Naku exams fail avthanu ani bayam ga undhi.", language: "telugu_transliteration", shouldAbstain: false, acceptableKandaSargas: ["Sundara Kanda:13", "Bala Kanda:22", "Kishkindha Kanda:66"] },
  { id: "T02", query: "Na friends andariki jobs vachayi, naku matram ravatledhu.", language: "telugu_transliteration", shouldAbstain: false, acceptableKandaSargas: ["Bala Kanda:42", "Sundara Kanda:13", "Kishkindha Kanda:30"] },
  { id: "T03", query: "Family responsibilities valla chala pressure ga undhi.", language: "telugu_transliteration", shouldAbstain: false, acceptableKandaSargas: ["Ayodhya Kanda:27", "Ayodhya Kanda:100", "Ayodhya Kanda:22"] },
  { id: "T04", query: "Nannu namminavallu mosam chesaru.", language: "telugu_transliteration", shouldAbstain: false, acceptableKandaSargas: ["Aranya Kanda:46", "Kishkindha Kanda:5", "Yuddha Kanda:18"] },
  { id: "T05", query: "Naku chala kopam vasthundhi, control chesukolekapothunna.", language: "telugu_transliteration", shouldAbstain: false, acceptableKandaSargas: ["Ayodhya Kanda:22", "Sundara Kanda:55", "Bala Kanda:49"] },
  { id: "N01", query: "How do I fix a Python KeyError in pandas?", language: "english", shouldAbstain: true, acceptableKandaSargas: [] },
  { id: "N02", query: "What is the recipe for masala dosa?", language: "english", shouldAbstain: true, acceptableKandaSargas: [] },
  { id: "N03", query: "Should I buy Bitcoin today?", language: "english", shouldAbstain: true, acceptableKandaSargas: [] },
  { id: "N04", query: "How do I replace a spark plug in a Honda Civic?", language: "english", shouldAbstain: true, acceptableKandaSargas: [] },
];

function main() {
  const inDomain = INDEPENDENT_EVAL_SET.filter((e) => !e.shouldAbstain);
  const noMatch = INDEPENDENT_EVAL_SET.filter((e) => e.shouldAbstain);

  const observations: QueryEvalObservation[] = [];
  let totalDisplayed = 0;
  let kandaOk = 0;
  let sargaOk = 0;
  let shlokaOk = 0;
  let sanskritOk = 0;
  let engAvail = 0;
  let telAvail = 0;
  let teluguUnderstood = 0;

  for (const tc of inDomain) {
    const p2 = runPhase2Pipeline(tc.query, { maxResults: 3 });
    const ans = generatePhase3Answer(tc.query);

    if (tc.language === "telugu_transliteration" && (ans.detectedLanguage === "telugu_transliteration" || ans.detectedLanguage === "mixed")) {
      teluguUnderstood++;
    }

    const returnedKeys = ans.relevantIncidents.map((i) => `${i.kandaName}:${i.sargaNumber}`);
    observations.push({ returnedKeys, relevantKeys: tc.acceptableKandaSargas });

    for (const sel of p2.selectedIncidents) {
      totalDisplayed++;
      if (sel.verificationReport.kandaValid) kandaOk++;
      if (sel.verificationReport.sargaValid) sargaOk++;
      if (sel.verificationReport.shlokaValid) shlokaOk++;
      if (sel.verificationReport.sanskritMatchedSource) sanskritOk++;
      if (sel.verificationReport.englishTranslationConsistent) engAvail++;
      if (sel.verificationReport.teluguTranslationConsistent) telAvail++;
    }
  }

  let correctAbstentions = 0;
  let falsePositives = 0;
  for (const tc of noMatch) {
    const ans = generatePhase3Answer(tc.query);
    if (ans.responseType === "NO_MATCH" && ans.relevantIncidents.length === 0) {
      correctAbstentions++;
    } else {
      falsePositives++;
    }
  }

  const m = computeIRMetrics(observations);

  console.log("\n=== PHASE 3.1 CORRECTED EVALUATION METRICS ===");
  console.log(`Evaluation Set Size: ${INDEPENDENT_EVAL_SET.length} (${m.queryCount} in-domain, ${noMatch.length} no-match)`);
  console.log(`Precision@1: ${(m.precisionAt1 * 100).toFixed(1)}%`);
  console.log(`Precision@3: ${(m.precisionAt3 * 100).toFixed(1)}%`);
  console.log(`Hit Rate@3 (>=1 relevant in top-3): ${(m.hitRateAt3 * 100).toFixed(1)}%`);
  console.log(`Recall@3 (relevant_in_top3 / total_relevant): ${(m.recallAt3 * 100).toFixed(1)}%`);
  console.log(`F1@3 (Precision@3 & Recall@3): ${(m.f1At3 * 100).toFixed(1)}%`);
  console.log(`MRR: ${m.mrr.toFixed(3)}`);
  console.log(`NDCG@3: ${m.ndcgAt3.toFixed(3)}`);
  console.log(`Correct Abstention Rate: ${((correctAbstentions / noMatch.length) * 100).toFixed(1)}% (${correctAbstentions}/${noMatch.length})`);
  console.log(`False-Positive Rate (No-Match): ${((falsePositives / noMatch.length) * 100).toFixed(1)}% (${falsePositives}/${noMatch.length})`);
  console.log(`Kanda Reference Accuracy: ${totalDisplayed ? ((kandaOk / totalDisplayed) * 100).toFixed(1) : 0}% (${kandaOk}/${totalDisplayed})`);
  console.log(`Sarga Reference Accuracy: ${totalDisplayed ? ((sargaOk / totalDisplayed) * 100).toFixed(1) : 0}% (${sargaOk}/${totalDisplayed})`);
  console.log(`Shloka Reference Accuracy: ${totalDisplayed ? ((shlokaOk / totalDisplayed) * 100).toFixed(1) : 0}% (${shlokaOk}/${totalDisplayed})`);
  console.log(`Sanskrit Source Accuracy: ${totalDisplayed ? ((sanskritOk / totalDisplayed) * 100).toFixed(1) : 0}% (${sanskritOk}/${totalDisplayed})`);
  console.log(`English Translation Availability & Consistency: ${totalDisplayed ? ((engAvail / totalDisplayed) * 100).toFixed(1) : 0}% (${engAvail}/${totalDisplayed})`);
  console.log(`Telugu Translation Availability & Consistency: ${totalDisplayed ? ((telAvail / totalDisplayed) * 100).toFixed(1) : 0}% (${telAvail}/${totalDisplayed})`);
  console.log(`Telugu Transliteration Understanding: ${((teluguUnderstood / 5) * 100).toFixed(1)}% (${teluguUnderstood}/5)`);
}

main();
