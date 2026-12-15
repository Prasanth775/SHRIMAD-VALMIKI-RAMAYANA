import { searchRamayana } from "../lib/retrieval";

async function main() {
  const q = "I am trying hard but not succeeding in life. What should I do?";
  const results = await searchRamayana(q);
  console.log("Top 5 results:");
  for (const r of results.slice(0, 5)) {
    console.log(`  ${r.record.id} score=${r.keywordScore.toFixed(3)}`);
  }
}
main().catch(console.error);
