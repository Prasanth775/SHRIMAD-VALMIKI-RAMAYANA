import fs from "fs";
import path from "path";
import { parseRamayanaDataset, validateRamayanaDataset } from "../lib/dataset";

async function main() {
  console.log("==================================================");
  console.log("  RAMAYANA GPT - DATASET VALIDATION WORKFLOW     ");
  console.log("==================================================");

  const csvPath = path.join(process.cwd(), "data", "original", "valmiki_ramayanam_human_problems.csv");
  if (!fs.existsSync(csvPath)) {
    console.error(`Error: Original dataset not found at ${csvPath}`);
    process.exit(1);
  }

  const rawCsv = fs.readFileSync(csvPath, "utf-8");
  console.log(`Loading original dataset from: ${csvPath}`);
  console.log(`Raw file size: ${(rawCsv.length / 1024).toFixed(2)} KB`);

  const records = parseRamayanaDataset(rawCsv);
  console.log(`Parsed total records: ${records.length}`);

  const validation = validateRamayanaDataset(records);

  console.log("\nValidation Summary:");
  console.log(`- Status: ${validation.valid ? "PASSED (VALID)" : "FAILED (INVALID)"}`);
  console.log(`- Total Records: ${validation.totalRecords}`);
  console.log(`- Valid Records: ${validation.validRecords}`);
  console.log(`- Invalid Records: ${validation.invalidRecords}`);
  console.log(`- Total Slokas Extracted: ${validation.totalSlokas}`);
  console.log(`- Duplicate IDs: ${validation.duplicateIds.length === 0 ? "None" : validation.duplicateIds.join(", ")}`);

  if (validation.warnings.length > 0) {
    console.log(`\nNotices / Warnings (${validation.warnings.length}):`);
    validation.warnings.forEach((w, idx) => console.log(`  ${idx + 1}. ${w}`));
  }

  if (validation.errors.length > 0) {
    console.log(`\nErrors (${validation.errors.length}):`);
    validation.errors.forEach((e, idx) => console.log(`  ${idx + 1}. ${e}`));
  }

  const reportsDir = path.join(process.cwd(), "reports");
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }

  const reportData = {
    timestamp: new Date().toISOString(),
    datasetFile: "valmiki_ramayanam_human_problems.csv",
    fileSizeKB: parseFloat((rawCsv.length / 1024).toFixed(2)),
    validationPassed: validation.valid,
    totalRecords: validation.totalRecords,
    validRecords: validation.validRecords,
    invalidRecords: validation.invalidRecords,
    totalSlokas: validation.totalSlokas,
    duplicateIds: validation.duplicateIds,
    missingFields: validation.missingFields,
    recordBreakdown: records.map((r) => ({
      id: r.id,
      problemNumber: r.problemNumber,
      exactQuestion: r.exactQuestion,
      title: r.title,
      kanda: r.kanda,
      sargas: r.sargas,
      slokaCount: r.slokas.length,
      storyWordCount: r.storyWordCount,
      lifeLessonWordCount: r.lifeLessonWordCount,
    })),
    warnings: validation.warnings,
    errors: validation.errors,
  };

  const reportPath = path.join(reportsDir, "dataset-report.json");
  fs.writeFileSync(reportPath, JSON.stringify(reportData, null, 2), "utf-8");
  console.log(`\nDataset report successfully written to: ${reportPath}`);

  if (!validation.valid) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Dataset validation error:", err);
  process.exit(1);
});
