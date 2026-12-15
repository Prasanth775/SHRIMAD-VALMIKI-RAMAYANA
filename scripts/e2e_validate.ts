
// End-to-end real-world query validation for SHRIMAD RAMAYANA GPT

import { searchRamayana } from "../lib/retrieval";
import { generateDeterministicAnswer } from "../lib/local-answer-generator";

const queries: string[] = [
  "I am facing repeated job rejections. How can I overcome this and regain confidence?",
  "How did Hanuman discover Sita in Lanka?",
  "Naaku office lo boss tho godava aipoindi, kopam ela control chesukovali?",
  "My friend betrayed me. How should I deal with this?",
  "I feel guilty after making a serious mistake. What does Ramayana say?",
  "Fear of examination failure is paralyzing me.",
  "I lost a competition and feel very disappointed.",
];

async function runValidation(): Promise<void> {
  for (const q of queries) {
    console.log(`\n${"=".repeat(60)}`);
    console.log(`QUERY: "${q}"`);

    try {
      const results = await searchRamayana(q);

      if (!results.length) {
        console.log("NO RESULTS");
        continue;
      }

      const top = results[0];

      console.log(
        `TOP RESULT ID: ${top.record.id} | Score: ${top.score.toFixed(3)}`
      );
      console.log(
        `Kanda: ${top.record.kanda} | Sargas: ${top.record.sargas}`
      );

      const answer = generateDeterministicAnswer(
        q,
        results.map((r) => r.record)
      );

      // Section C: Sanskrit Shloka
      const sloka = answer.sectionC_SanskritShloka || "";
      const hasDevanagari = /[\u0900-\u097F]/.test(sloka);
      const isOmitted = sloka.toLowerCase().includes("omitted");

      console.log(
        `[C] Sanskrit: ${hasDevanagari ? "✓ Has Devanagari" : "✗ MISSING"} | ${
          isOmitted ? "OMITTED" : "Present"
        }`
      );
      console.log(`    First 90: ${sloka.slice(0, 90)}`);

      // Section E: Telugu Meaning
      const telugu = answer.sectionE_MeaningTelugu || "";
      const hasTelugu = /[\u0C00-\u0C7F]/.test(telugu);

      console.log(
        `[E] Telugu: ${hasTelugu ? "✓ Has Telugu" : "✗ MISSING"}`
      );

      // Section F: Life Lesson
      console.log(
        `[F] Life Lesson: ${(answer.sectionF_LifeLesson || "").slice(0, 100)}`
      );

      // Section G: Practical Application
      const practicalSteps = answer.sectionG_PracticalApplication || [];

      console.log(`[G] Practical steps: ${practicalSteps.length}`);

      // Section H: Source Reference
      console.log(
        `[H] Source: ${(answer.sectionH_SourceReference || "").slice(0, 100)}`
      );
    } catch (error) {
      console.error(`VALIDATION FAILED for query: "${q}"`);
      console.error(error);
    }
  }
}

runValidation().catch((error: unknown) => {
  console.error("End-to-end validation failed:", error);
  process.exitCode = 1;
});
