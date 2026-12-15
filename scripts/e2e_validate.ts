// End-to-end real-world query validation for SHRIMAD RAMAYANA GPT
import { searchRamayana } from "d:/ramayana-gpt/lib/retrieval";
import { generateDeterministicAnswer } from "d:/ramayana-gpt/lib/local-answer-generator";

const queries = [
  "I am facing repeated job rejections. How can I overcome this and regain confidence?",
  "How did Hanuman discover Sita in Lanka?",
  "Naaku office lo boss tho godava aipoindi, kopam ela control chesukovali?",
  "My friend betrayed me. How should I deal with this?",
  "I feel guilty after making a serious mistake. What does Ramayana say?",
  "Fear of examination failure is paralyzing me.",
  "I lost a competition and feel very disappointed.",
];

async function runValidation() {
  for (const q of queries) {
    console.log(`\n${"=".repeat(60)}`);
    console.log(`QUERY: "${q}"`);
    const results = await searchRamayana(q);
    if (!results.length) {
      console.log("NO RESULTS");
      continue;
    }
    const top = results[0];
    console.log(`TOP RESULT ID: ${top.record.id} | Score: ${top.score.toFixed(3)}`);
    console.log(`Kanda: ${top.record.kanda} | Sargas: ${top.record.sargas}`);
    const answer = generateDeterministicAnswer(q, results.map((r: any) => r.record));
    
    const sloka = answer.sectionC_SanskritShloka || "";
    const hasDevanagari = /[\u0900-\u097F]/.test(sloka);
    const isOmitted = sloka.includes("omitted");
    console.log(`[C] Sanskrit: ${hasDevanagari ? "✓ Has Devanagari" : "✗ MISSING"} | ${isOmitted ? "OMITTED" : "Present"}`);
    console.log(`    First 90: ${sloka.slice(0, 90)}`);
    
    const telugu = answer.sectionE_MeaningTelugu || "";
    const hasTelugu = /[\u0C00-\u0C7F]/.test(telugu);
    console.log(`[E] Telugu: ${hasTelugu ? "✓ Has Telugu" : "✗ MISSING"}`);
    
    console.log(`[F] Life Lesson: ${(answer.sectionF_LifeLesson || "").slice(0, 100)}`);
    console.log(`[G] Practical steps: ${(answer.sectionG_PracticalApplication || []).length}`);
    console.log(`[H] Source: ${(answer.sectionH_SourceReference || "").slice(0, 100)}`);
  }
}

runValidation().catch(console.error);
