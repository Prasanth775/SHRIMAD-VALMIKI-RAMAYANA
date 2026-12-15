import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import {
  parseCSV,
  parseSlokas,
  parseRamayanaDataset,
  validateRamayanaDataset,
  loadDataset,
} from "../lib/dataset";

describe("Ramayana GPT - Dataset Tests", () => {
  const csvPath = path.join(process.cwd(), "data", "original", "valmiki_ramayanam_human_problems.csv");

  it("should find the original dataset CSV file on disk", () => {
    expect(fs.existsSync(csvPath)).toBe(true);
    const stat = fs.statSync(csvPath);
    expect(stat.size).toBeGreaterThan(10000);
  });

  it("should correctly parse CSV handling multiline quoted records", () => {
    const rawCsv = fs.readFileSync(csvPath, "utf-8");
    const rows = parseCSV(rawCsv);

    // Header row + 10 data rows = 11 rows
    expect(rows.length).toBeGreaterThanOrEqual(11);
    expect(rows[0]).toEqual([
      "Problem_ID",
      "Human_Problems",
      "Khanda",
      "Sargas",
      "Slokas",
      "Connected_Ramayana_Story",
      "Life_Lessons",
    ]);
  });

  it("should extract all 10 problem records with no duplicate IDs", () => {
    const rawCsv = fs.readFileSync(csvPath, "utf-8");
    const records = parseRamayanaDataset(rawCsv);

    expect(records.length).toBe(10);

    const ids = records.map((r) => r.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(10);
    expect(ids).toEqual([
      "HP001", "HP002", "HP003", "HP004", "HP005",
      "HP006", "HP007", "HP008", "HP009", "HP010",
    ]);
  });

  it("should validate all mandatory fields for every record", () => {
    const records = loadDataset();
    expect(records.length).toBe(10);

    const validation = validateRamayanaDataset(records);
    expect(validation.valid).toBe(true);
    expect(validation.invalidRecords).toBe(0);
    expect(validation.validRecords).toBe(10);
    expect(validation.missingFields.length).toBe(0);
    expect(validation.duplicateIds.length).toBe(0);
  });

  it("should extract authentic Sanskrit slokas with IAST transliteration and English meanings", () => {
    const records = loadDataset();
    const hp001 = records.find((r) => r.id === "HP001");

    expect(hp001).toBeDefined();
    expect(hp001?.slokas.length).toBeGreaterThanOrEqual(4);

    const firstSloka = hp001!.slokas[0];
    expect(firstSloka.ref).toBe("5.13.18");
    expect(firstSloka.sanskrit).toContain("निवेद्यमाने दोषः स्याद्");
    expect(firstSloka.iast).toContain("nivedyamāne doṣaḥ syād");
    expect(firstSloka.meaning.length).toBeGreaterThan(20);
  });

  it("should verify total sloka count consistency across the epic", () => {
    const records = loadDataset();
    const totalSlokas = records.reduce((acc, r) => acc + r.slokas.length, 0);
    expect(totalSlokas).toBe(38);
  });

  it("should confirm story word count conforms to dataset specifications (~120 words)", () => {
    const records = loadDataset();
    for (const record of records) {
      expect(record.storyWordCount).toBeGreaterThanOrEqual(100);
      expect(record.storyWordCount).toBeLessThanOrEqual(140);
    }
  });

  it("should confirm life lesson word count conforms to dataset specifications (~40 words)", () => {
    const records = loadDataset();
    for (const record of records) {
      expect(record.lifeLessonWordCount).toBeGreaterThanOrEqual(30);
      expect(record.lifeLessonWordCount).toBeLessThanOrEqual(55);
    }
  });
});
