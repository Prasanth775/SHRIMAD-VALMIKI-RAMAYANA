import { searchRamayanaWithCorpusFallback } from "../lib/retrieval";

async function main() {
  const results = await searchRamayanaWithCorpusFallback("I studied hard but failed my exam.", { topK: 5 });
  for (const r of results) {
    console.log(`record.id=${r.record.id}, incident=${r.incident?.id ?? "NONE"}, event=${r.event?.id ?? "NONE"}`);
  }
}
main().catch(console.error);
