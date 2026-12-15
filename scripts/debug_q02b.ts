import { searchRamayanaRanked } from "../lib/retrieval";

async function main() {
  const result = await searchRamayanaRanked("I studied hard but failed my exam.", { topK: 5 });
  console.log("abstained:", result.abstained);
  console.log("selected count:", result.selected.length);
  for (const c of result.selected) {
    console.log(`  id=${c.record.id}, score=${c.compositeScore.toFixed(3)}, isHN=${c.isHardNegative}, passesThreshold=${c.passesThreshold}`);
  }
}
main().catch(console.error);
