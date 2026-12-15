/**
 * Phase 1 – Seven Kanda Source Data Validation Script
 * 
 * Loads all 7 JSON files from data/ValmikiRamayana/ and reports:
 * - Total sargas per Kanda
 * - Total shlokas per Kanda
 * - Duplicate sarg+shloka combos
 * - Empty / missing text fields
 * - Encoding issues (garbled / non-Sanskrit chars)
 * 
 * DOES NOT modify source files.
 */

import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data", "ValmikiRamayana");

interface Verse {
  kaanda: string | number;
  sarg: string | number;
  shloka: string | number;
  text: string;
}

interface KandaReport {
  fileName: string;
  kandaName: string;
  totalVerses: number;
  uniqueSargas: number;
  uniqueShlokas: number;
  emptyText: number;
  missingText: number;
  duplicates: number;
  duplicateExamples: string[];
  encodingIssues: number;
  encodingExamples: string[];
  issues: string[];
}

function detectEncodingIssue(text: string): boolean {
  if (!text || text.trim().length === 0) return false;
  // A valid Sanskrit/Devanagari verse should have Devanagari characters
  const hasDevanagari = /[\u0900-\u097F]/.test(text);
  // If text is non-empty but has no Devanagari at all and is > 5 chars, flag it
  if (!hasDevanagari && text.trim().length > 5) return true;
  // Check for garbled replacement characters
  if (/\uFFFD/.test(text)) return true;
  return false;
}

function validateKanda(filePath: string): KandaReport {
  const fileName = path.basename(filePath);
  const kandaName = fileName.replace(/\.json$/i, "");
  const report: KandaReport = {
    fileName,
    kandaName,
    totalVerses: 0,
    uniqueSargas: 0,
    uniqueShlokas: 0,
    emptyText: 0,
    missingText: 0,
    duplicates: 0,
    duplicateExamples: [],
    encodingIssues: 0,
    encodingExamples: [],
    issues: [],
  };

  let raw: string;
  try {
    raw = fs.readFileSync(filePath, "utf-8");
  } catch (e) {
    report.issues.push(`CANNOT READ FILE: ${e}`);
    return report;
  }

  let verses: Verse[];
  try {
    verses = JSON.parse(raw);
  } catch (e) {
    report.issues.push(`JSON PARSE ERROR: ${e}`);
    return report;
  }

  if (!Array.isArray(verses)) {
    report.issues.push("Root element is not an array");
    return report;
  }

  report.totalVerses = verses.length;

  const sargas = new Set<string>();
  const shlokaKeys = new Set<string>();
  const duplicateKeys = new Set<string>();

  for (const v of verses) {
    const sarg = String(v.sarg ?? "");
    const shloka = String(v.shloka ?? "");
    const key = `${sarg}:${shloka}`;

    sargas.add(sarg);

    if (shlokaKeys.has(key)) {
      duplicateKeys.add(key);
      report.duplicates++;
      if (report.duplicateExamples.length < 3) {
        report.duplicateExamples.push(`sarg=${sarg} shloka=${shloka}`);
      }
    } else {
      shlokaKeys.add(key);
    }

    if (v.text === undefined || v.text === null) {
      report.missingText++;
    } else if (v.text.trim() === "") {
      report.emptyText++;
    } else if (detectEncodingIssue(v.text)) {
      report.encodingIssues++;
      if (report.encodingExamples.length < 2) {
        report.encodingExamples.push(`sarg=${sarg} shloka=${shloka}: "${v.text.slice(0, 40)}"`);
      }
    }
  }

  report.uniqueSargas = sargas.size;
  report.uniqueShlokas = shlokaKeys.size;

  if (report.missingText > 0) report.issues.push(`${report.missingText} verse(s) have missing text field`);
  if (report.emptyText > 0) report.issues.push(`${report.emptyText} verse(s) have empty text`);
  if (report.duplicates > 0) report.issues.push(`${report.duplicates} duplicate sarg:shloka keys`);
  if (report.encodingIssues > 0) report.issues.push(`${report.encodingIssues} possible encoding issues`);

  return report;
}

function padEnd(str: string, len: number): string {
  return str.length >= len ? str.slice(0, len) : str + " ".repeat(len - str.length);
}

function padStart(str: string, len: number): string {
  return str.length >= len ? str.slice(0, len) : " ".repeat(len - str.length) + str;
}

async function main() {
  if (!fs.existsSync(DATA_DIR)) {
    console.error(`ERROR: Data directory not found: ${DATA_DIR}`);
    process.exit(1);
  }

  const files = fs.readdirSync(DATA_DIR)
    .filter(f => f.endsWith(".json"))
    .sort();

  if (files.length === 0) {
    console.error("ERROR: No JSON files found in", DATA_DIR);
    process.exit(1);
  }

  console.log("\n=== SHRIMAD RAMAYANA GPT – SEVEN KANDA DATA VALIDATION ===\n");
  console.log(`Data Directory: ${DATA_DIR}`);
  console.log(`Files Found: ${files.length}\n`);

  const reports: KandaReport[] = [];

  for (const file of files) {
    const fullPath = path.join(DATA_DIR, file);
    const report = validateKanda(fullPath);
    reports.push(report);
  }

  // Print summary table
  const header = [
    padEnd("Kanda File", 36),
    padStart("Sargas", 7),
    padStart("Verses", 7),
    padStart("Uniq Sl.", 9),
    padStart("Dupl.", 6),
    padStart("Empty", 6),
    padStart("Encod.", 7),
    padEnd("Status", 10),
  ].join(" | ");

  const separator = "-".repeat(header.length);

  console.log(separator);
  console.log(header);
  console.log(separator);

  let grandTotal = 0;
  let totalIssues = 0;

  for (const r of reports) {
    grandTotal += r.totalVerses;
    const hasIssues = r.issues.length > 0;
    totalIssues += r.issues.length;

    const row = [
      padEnd(r.kandaName, 36),
      padStart(String(r.uniqueSargas), 7),
      padStart(String(r.totalVerses), 7),
      padStart(String(r.uniqueShlokas), 9),
      padStart(String(r.duplicates), 6),
      padStart(String(r.emptyText + r.missingText), 6),
      padStart(String(r.encodingIssues), 7),
      padEnd(hasIssues ? "⚠ ISSUES" : "✓ OK", 10),
    ].join(" | ");

    console.log(row);
  }

  console.log(separator);
  console.log(`${"GRAND TOTAL".padEnd(36)} | ${"".padStart(7)} | ${padStart(String(grandTotal), 7)} verses across ${files.length} Kandas`);
  console.log(separator);

  // Detailed issue report
  const hasAnyIssues = reports.some(r => r.issues.length > 0);
  if (hasAnyIssues) {
    console.log("\n=== DETAILED ISSUES ===\n");
    for (const r of reports) {
      if (r.issues.length > 0) {
        console.log(`[${r.kandaName}]`);
        for (const iss of r.issues) {
          console.log(`  ⚠ ${iss}`);
        }
        if (r.duplicateExamples.length > 0) {
          console.log(`  Duplicate examples: ${r.duplicateExamples.join(", ")}`);
        }
        if (r.encodingExamples.length > 0) {
          console.log(`  Encoding examples: ${r.encodingExamples.join("; ")}`);
        }
      }
    }
  } else {
    console.log("\n✅ All Seven Kanda files are structurally valid with no issues detected.\n");
  }

  // Print individual Kanda sarga ranges
  console.log("\n=== SARGA RANGE PER KANDA ===\n");
  for (let i = 0; i < files.length; i++) {
    const r = reports[i];
    const filePath = path.join(DATA_DIR, files[i]);
    try {
      const verses: Verse[] = JSON.parse(fs.readFileSync(filePath, "utf-8"));
      const sargNums = Array.from(new Set(verses.map(v => Number(v.sarg)))).sort((a, b) => a - b);
      const minS = sargNums[0];
      const maxS = sargNums[sargNums.length - 1];
      console.log(`  ${r.kandaName.padEnd(36)} sargas ${minS}–${maxS}`);
    } catch {
      console.log(`  ${r.kandaName.padEnd(36)} (could not read sarga range)`);
    }
  }

  console.log("\n=== VALIDATION COMPLETE ===\n");
  console.log(`Total Files: ${files.length}`);
  console.log(`Total Verses: ${grandTotal}`);
  console.log(`Total Issue Categories: ${totalIssues}`);
  console.log(`Source files are UNCHANGED (read-only validation).\n`);
}

main();
