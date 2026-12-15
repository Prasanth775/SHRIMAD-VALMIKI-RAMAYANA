import { searchRamayana } from "../lib/retrieval";
import { extractIntentProfile } from "../lib/nlp/intent-profile";

async function main() {
  // Q21 grief query
  const q21 = "I lost my father recently and I cannot cope with the grief.";
  const p21 = extractIntentProfile(q21);
  console.log("Q21 intent:", p21.fineProblemId);
  const r21 = await searchRamayana(q21);
  console.log("Q21 top-5:");
  for (const r of r21.slice(0, 5)) {
    console.log(`  ${r.record.id.padEnd(20)} score=${r.keywordScore.toFixed(3)} title="${(r.record.title||"").slice(0,50)}"`);
  }

  // Check if CAT_041/042 are being found at all
  const q_grief = "grief loss death loved one died";
  const r_grief = await searchRamayana(q_grief);
  console.log("\nDirect grief keywords search:");
  for (const r of r_grief.slice(0, 5)) {
    console.log(`  ${r.record.id.padEnd(20)} score=${r.keywordScore.toFixed(3)}`);
  }
}
main().catch(console.error);
