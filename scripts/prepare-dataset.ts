import fs from "fs";
import path from "path";
import { parseRamayanaDataset, type RamayanaRecord } from "../lib/dataset";

function buildRecordSearchText(r: RamayanaRecord): string {
  return [
    r.title,
    r.exactQuestion,
    r.description,
    r.kanda,
    r.sargaSummary,
  ]
    .filter(Boolean)
    .join(" ");
}

async function main() {
  console.log("==================================================");
  console.log("  RAMAYANA GPT - DATASET PREPARATION WORKFLOW    ");
  console.log("==================================================");

  const csvPath = path.join(process.cwd(), "data", "original", "valmiki_ramayanam_human_problems.csv");
  if (!fs.existsSync(csvPath)) {
    console.error(`Error: Original dataset not found at ${csvPath}`);
    process.exit(1);
  }

  const rawCsv = fs.readFileSync(csvPath, "utf-8");
  const records = parseRamayanaDataset(rawCsv);

  console.log(`Loaded ${records.length} records from original CSV.`);

  // Enrich records with precomputed searchable text
  const enrichedRecords = records.map((r) => ({
    ...r,
    searchableText: buildRecordSearchText(r),
  }));

  const processedDir = path.join(process.cwd(), "data", "processed");
  if (!fs.existsSync(processedDir)) {
    fs.mkdirSync(processedDir, { recursive: true });
  }

  const processedPath = path.join(processedDir, "ramayana_processed.json");
  fs.writeFileSync(processedPath, JSON.stringify(enrichedRecords, null, 2), "utf-8");
  console.log(`Saved processed dataset with all ${enrichedRecords.length} exact questions to: ${processedPath}`);

  // Print all 10 exact questions
  console.log("\nAll 10 Dataset Questions:");
  enrichedRecords.forEach((r) => {
    console.log(`  ${r.exactQuestion} [${r.kanda}, Sarga ${r.sargas}]`);
  });
}

main().catch((err) => {
  console.error("Dataset preparation error:", err);
  process.exit(1);
});
