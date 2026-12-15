import fs from "fs";
import path from "path";

export interface SlokaItem {
  ref: string;
  sanskrit: string;
  iast: string;
  meaning: string;
  relevance: string;
  status: string;
  source: string;
}

export interface RamayanaRecord {
  id: string;
  problemNumber: number;
  exactQuestion: string;
  title: string;
  description: string;
  causes: string[];
  impact: string;
  kanda: string;
  kandaDescription: string;
  sargas: string;
  sargaSummary: string;
  slokas: SlokaItem[];
  primarySloka: SlokaItem;
  story: string;
  storyWordCount: number;
  lifeLessons: string;
  lifeLessonWordCount: number;
  searchKeywords: string[];
  domainConcepts: string[];
  practicalSteps?: string[];
}

export interface DatasetValidationResult {
  valid: boolean;
  totalRecords: number;
  validRecords: number;
  invalidRecords: number;
  totalSlokas: number;
  duplicateIds: string[];
  missingFields: { id: string; fields: string[] }[];
  errors: string[];
  warnings: string[];
}

/**
 * Standard RFC 4180 CSV parser that supports multiline quoted fields,
 * escaped quotes, commas, and strips UTF-8 BOM.
 */
export function parseCSV(rawContent: string): string[][] {
  let csvContent = rawContent;
  if (csvContent.charCodeAt(0) === 0xfeff) {
    csvContent = csvContent.slice(1);
  }

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let insideQuotes = false;

  for (let i = 0; i < csvContent.length; i++) {
    const char = csvContent[i];
    const nextChar = csvContent[i + 1];

    if (insideQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          currentField += '"';
          i++;
        } else {
          insideQuotes = false;
        }
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        insideQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentField);
        currentField = "";
      } else if (char === '\r') {
        if (nextChar === '\n') {
          i++;
        }
        currentRow.push(currentField);
        currentField = "";
        rows.push(currentRow);
        currentRow = [];
      } else if (char === '\n') {
        currentRow.push(currentField);
        currentField = "";
        rows.push(currentRow);
        currentRow = [];
      } else {
        currentField += char;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows.filter((r) => r.length > 1 || (r.length === 1 && r[0].trim().length > 0));
}

/**
 * Parses the raw slokas text block from the dataset row into structured SlokaItem objects.
 */
export function parseSlokas(rawSlokasText: string): SlokaItem[] {
  const items: SlokaItem[] = [];
  if (!rawSlokasText) return items;

  const slokaRegex = /\[(\d+\.\d+\.\d+(?:[^\s\]]*))\]([\s\S]*?)(?=(?:\[\d+\.\d+\.\d+)|\s*$)/g;
  let match;

  while ((match = slokaRegex.exec(rawSlokasText)) !== null) {
    const ref = match[1].trim();
    const content = match[2].trim();

    const parts = content.split(" | ").map((p) => p.trim());
    let sanskrit = "";
    let iast = "";
    let meaning = "";
    let relevance = "";
    let status = "";
    let source = "";

    for (const part of parts) {
      if (part.startsWith("Sanskrit:")) {
        sanskrit = part.replace(/^Sanskrit:\s*/, "").trim();
      } else if (part.startsWith("IAST:")) {
        iast = part.replace(/^IAST:\s*/, "").trim();
      } else if (part.startsWith("Meaning:")) {
        meaning = part.replace(/^Meaning:\s*/, "").trim();
      } else if (part.startsWith("Relevance:")) {
        relevance = part.replace(/^Relevance:\s*/, "").trim();
      } else if (part.startsWith("Status:")) {
        status = part.replace(/^Status:\s*/, "").trim();
      } else if (part.startsWith("Source:")) {
        source = part.replace(/^Source:\s*/, "").trim();
      }
    }

    if (!meaning && content.includes("Meaning:")) {
      const mMatch = content.match(/Meaning:\s*([^|]+)/);
      if (mMatch) meaning = mMatch[1].trim();
    }
    if (!sanskrit && content.includes("Sanskrit:")) {
      const sMatch = content.match(/Sanskrit:\s*([^|]+)/);
      if (sMatch) sanskrit = sMatch[1].trim();
    }

    items.push({
      ref,
      sanskrit: sanskrit || "Sanskrit verse reference in Valmiki Ramayana",
      iast: iast || "",
      meaning: meaning || "See context in Valmiki Ramayana commentary",
      relevance,
      status: status || "Verified",
      source: source || "Valmiki Ramayana",
    });
  }

  return items;
}

export const DOMAIN_CONCEPTS: Record<string, string[]> = {
  HP001: [
    "fear", "anxiety", "anxious", "worry", "worried", "panic", "despair", "paralyzed", "worst-case",
    "catastrophic", "hopeless", "failing", "fail", "letting down", "uncertainty", "ashoka grove",
    "sundara", "sarga 13", "hanuman", "search for sita"
  ],
  HP002: [
    "anger", "angry", "management", "manage", "control", "controlling", "restraint", "furious", "rage", "temper", "revenge", "retaliation",
    "retaliate", "wrath", "indignation", "injustice", "unfair", "unfairly", "hissing", "fortitude",
    "conflict", "dispute", "quarrel", "argument",
    "ayodhya", "sarga 22", "lakshmana", "coronation"
  ],
  HP003: [
    "confidence", "self-confidence", "lack", "doubt", "self-doubt", "doubting", "hesitate", "hesitation",
    "hang back", "skills", "staying quiet", "silent", "jambavan", "jambavanta", "awaken", "strength",
    "powers", "garuda", "ocean crossing", "kishkindha", "sarga 66", "sarga 1", "hanuman"
  ],
  HP004: [
    "betrayal", "broken trust", "trust", "deceit", "deception", "deceive", "deceived", "dishonest",
    "cheat", "cheated", "tricked", "mendicant", "disguise", "hospitality", "guest", "aranya",
    "sarga 46", "ravana", "sita", "maricha"
  ],
  HP005: [
    "family", "conflicts", "relationships", "conflict", "relationship", "parent", "parents", "mother",
    "father", "sibling", "siblings", "brother", "brothers", "division", "estranged", "estrangement",
    "kaikeyi", "bharata", "dasharatha", "throne", "ayodhya", "sarga 72", "sarga 73"
  ],
  HP006: [
    "leadership", "leader", "responsibility", "responsible", "governance", "govern", "rajadharma",
    "ministers", "counsel", "counselor", "adviser", "advisor", "fools", "accountability", "welfare",
    "vulnerable", "citizens", "ayodhya", "sarga 100", "rama", "bharata", "chitrakuta"
  ],
  HP007: [
    "ego", "arrogance", "arrogant", "proud", "pride", "flatterers", "flattery", "unpleasant truth",
    "honest warning", "honest counsel", "boss", "ruler", "correction", "maricha", "aranya", "sarga 37", "ravana"
  ],
  HP008: [
    "moral confusion", "difficult decisions", "moral", "confusion", "difficult", "decisions", "decision",
    "conflicting duties", "duties", "duty", "conflict of duty", "dilemma", "criticize", "criticized",
    "vali", "sugriva", "punishment", "ikshvaku", "kishkindha", "sarga 18", "rama"
  ],
  HP009: [
    "grief", "emotional suffering", "grief and emotional suffering", "sorrow", "mourning", "loss",
    "separation", "emotional", "suffering", "lament", "crying", "pampa", "lake pampa", "spring",
    "companion", "kishkindha", "sarga 1", "rama", "lakshmana"
  ],
  HP010: [
    "patience", "discipline", "self-control", "patience discipline and self control", "temptation",
    "temptations", "distraction", "distractions", "senses", "banquet hall", "mind control",
    "unobserved", "sundara", "sarga 11", "hanuman", "ravana"
  ],
};

function extractExactQuestion(problemRaw: string): string {
  // Exact question as written in dataset before the colon, e.g. "1. Fear and Anxiety"
  const colonIdx = problemRaw.indexOf(":");
  if (colonIdx === -1) return problemRaw.trim();
  return problemRaw.substring(0, colonIdx).trim();
}

function extractTitle(problemRaw: string): string {
  // Title without number prefix, e.g. "Fear and Anxiety"
  const exactQ = extractExactQuestion(problemRaw);
  return exactQ.replace(/^\d+\.\s*/, "").trim();
}

function extractCauses(problemRaw: string): string[] {
  const causesMatch = problemRaw.match(/Causes:\s*([^;]+(?:;[^;]+)*?)(?=\s*Impact:|$)/i);
  if (!causesMatch) return [];
  return causesMatch[1]
    .split(";")
    .map((c) => c.trim())
    .filter((c) => c.length > 0);
}

function extractImpact(problemRaw: string): string {
  const impactMatch = problemRaw.match(/Impact:\s*(.*?)$/i);
  return impactMatch ? impactMatch[1].trim() : "";
}

function extractKanda(khandaRaw: string): string {
  const colonIdx = khandaRaw.indexOf(":");
  const raw = colonIdx === -1 ? khandaRaw.trim() : khandaRaw.substring(0, colonIdx).trim();
  const lower = raw.toLowerCase();
  if (lower.includes("bala")) return "Bala Kanda";
  if (lower.includes("ayodhya")) return "Ayodhya Kanda";
  if (lower.includes("aranya")) return "Aranya Kanda";
  if (lower.includes("kishkindha")) return "Kishkindha Kanda";
  if (lower.includes("sundara")) return "Sundara Kanda";
  if (lower.includes("yuddha") || lower.includes("yudhha")) return "Yuddha Kanda";
  if (lower.includes("uttara")) return "Uttara Kanda";
  return raw;
}

function extractSargas(sargaRaw: string): string {
  const match = sargaRaw.match(/Sarga[s]?\s*(\d+(?:\s*(?:,|and)\s*\d+)*)/i);
  return match ? match[1].replace(/\s+and\s+/g, ", ") : "";
}

export function parseRamayanaDataset(csvContent: string): RamayanaRecord[] {
  const rows = parseCSV(csvContent);
  if (rows.length < 2) return [];

  const records: RamayanaRecord[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (row.length < 7) continue;

    const id = row[0].trim();
    const problemRaw = row[1].trim();
    const khandaRaw = row[2].trim();
    const sargaRaw = row[3].trim();
    const slokasRaw = row[4].trim();
    const story = row[5].trim();
    const lifeLessons = row[6].trim();

    if (!id) continue;

    const numMatch = problemRaw.match(/^(\d+)\./);
    const problemNumber = numMatch ? parseInt(numMatch[1], 10) : i;
    const exactQuestion = extractExactQuestion(problemRaw);
    const title = extractTitle(problemRaw);
    const causes = extractCauses(problemRaw);
    const impact = extractImpact(problemRaw);
    const kanda = extractKanda(khandaRaw);
    const sargas = extractSargas(sargaRaw);
    const slokas = parseSlokas(slokasRaw);

    const storyWords = story.split(/\s+/).filter(Boolean).length;
    const lessonWords = lifeLessons.split(/\s+/).filter(Boolean).length;

    const concepts = DOMAIN_CONCEPTS[id] || [];

    const keywords = [
      exactQuestion.toLowerCase(),
      title.toLowerCase(),
      kanda.toLowerCase(),
      `sarga ${sargas}`.toLowerCase(),
      ...causes.map((c) => c.toLowerCase()),
      ...title.split(" ").map((w) => w.toLowerCase()),
      ...concepts,
    ];

    records.push({
      id,
      problemNumber,
      exactQuestion,
      title,
      description: problemRaw,
      causes,
      impact,
      kanda,
      kandaDescription: khandaRaw,
      sargas: sargas || sargaRaw,
      sargaSummary: sargaRaw,
      slokas,
      primarySloka: slokas[0] || {
        ref: "Valmiki Ramayana",
        sanskrit: "",
        iast: "",
        meaning: "",
        relevance: "",
        status: "Verified",
        source: "Valmiki Ramayana",
      },
      story,
      storyWordCount: storyWords,
      lifeLessons,
      lifeLessonWordCount: lessonWords,
      searchKeywords: Array.from(new Set(keywords)),
      domainConcepts: concepts,
    });
  }

  return records;
}

export function validateRamayanaDataset(records: RamayanaRecord[]): DatasetValidationResult {
  const result: DatasetValidationResult = {
    valid: true,
    totalRecords: records.length,
    validRecords: 0,
    invalidRecords: 0,
    totalSlokas: 0,
    duplicateIds: [],
    missingFields: [],
    errors: [],
    warnings: [],
  };

  const seenIds = new Set<string>();

  for (const record of records) {
    const missing: string[] = [];

    if (seenIds.has(record.id)) {
      result.duplicateIds.push(record.id);
      result.errors.push(`Duplicate Problem ID detected: ${record.id}`);
    }
    seenIds.add(record.id);

    if (!record.id) missing.push("Problem_ID");
    if (!record.title) missing.push("title");
    if (!record.exactQuestion) missing.push("exactQuestion");
    if (!record.kanda) missing.push("Khanda");
    if (!record.sargas) missing.push("Sargas");
    if (!record.story) missing.push("Connected_Ramayana_Story");
    if (!record.lifeLessons) missing.push("Life_Lessons");
    if (!record.slokas || record.slokas.length === 0) missing.push("Slokas");

    if (missing.length > 0) {
      result.missingFields.push({ id: record.id, fields: missing });
      result.invalidRecords++;
      result.errors.push(`Record ${record.id} is missing required fields: ${missing.join(", ")}`);
    } else {
      result.validRecords++;
    }

    result.totalSlokas += record.slokas.length;

    if (record.storyWordCount < 90 || record.storyWordCount > 150) {
      result.warnings.push(`Record ${record.id} story word count is ${record.storyWordCount} (ideal: 120 words)`);
    }
    if (record.lifeLessonWordCount < 30 || record.lifeLessonWordCount > 60) {
      result.warnings.push(`Record ${record.id} life lesson word count is ${record.lifeLessonWordCount} (ideal: 40 words)`);
    }

    const unverified = record.slokas.filter((s) => s.status.toLowerCase().includes("required"));
    if (unverified.length > 0) {
      result.warnings.push(
        `Record ${record.id} has ${unverified.length} sloka(s) with reference verification required: ${unverified.map((u) => u.ref).join(", ")}`
      );
    }
  }

  if (result.errors.length > 0) {
    result.valid = false;
  }

  return result;
}

export function loadDataset(): RamayanaRecord[] {
  const processedPath = path.join(process.cwd(), "data", "processed", "ramayana_processed.json");
  if (fs.existsSync(processedPath)) {
    const raw = fs.readFileSync(processedPath, "utf-8");
    return JSON.parse(raw);
  }

  const originalCsvPath = path.join(process.cwd(), "data", "original", "valmiki_ramayanam_human_problems.csv");
  if (fs.existsSync(originalCsvPath)) {
    const raw = fs.readFileSync(originalCsvPath, "utf-8");
    return parseRamayanaDataset(raw);
  }

  return [];
}
