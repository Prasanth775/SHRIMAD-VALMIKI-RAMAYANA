import { searchRamayana } from "d:/ramayana-gpt/lib/retrieval";
import { verifyScripturalReference } from "d:/ramayana-gpt/lib/grounding/source-verifier";

(async () => {
  const q = "How did Hanuman discover Sita in Lanka?";
  const results = await searchRamayana(q);
  const top = results[0];
  console.log("top.record.id:", top.record.id);
  console.log("top.record.kanda:", top.record.kanda);
  console.log("top.record.sargas:", top.record.sargas);
  console.log("top.record.primarySloka.ref:", top.record.primarySloka?.ref);
  
  // Simulate what openai.ts does
  const kanda = top.record.kanda;
  const sargas = top.record.sargas;
  const ref = top.record.primarySloka?.ref;
  const sanskrit = top.record.primarySloka?.sanskrit;
  console.log("\nCalling verifyScripturalReference:");
  console.log("  kanda:", kanda);
  console.log("  sargas:", sargas);
  console.log("  ref:", ref);
  
  const result = verifyScripturalReference(kanda, sargas, ref, sanskrit, top.record.id);
  console.log("\nVerification result:", result.verified, result.error || "");
  if (result.sourceText) console.log("Source text:", result.sourceText.slice(0, 80));
})();
