/**
 * Phase 6 — Complete Incident and Story Intelligence
 *
 * Builds a unified, deduplicated, chronologically ordered incident & story index
 * strictly from the existing seven-kanda-index, comprehensive-seven-kanda-index,
 * and the 7 original Valmiki Ramayana Kanda JSON files.
 */

import { getAllIncidents } from "./seven-kanda-index";
import { getAllComprehensiveEvents } from "./comprehensive-seven-kanda-index";
import { getCorpusData, SourceVerse } from "../grounding/source-verifier";

export interface IncidentStoryRecord {
  incidentId: string;
  title: string;
  kanda: string;
  kandaOrder: number;
  sarga: string;
  sargaNumber: number;
  shlokaRange: string;
  charactersInvolved: string[];
  situation: string;
  mainEvent: string;
  conflict: string;
  actions: string[];
  consequences: string[];
  relatedIncidentIds: string[];
  chronologicalPosition: number | "Unknown";
  supportingSourceRecords: Array<{
    kanda: string;
    sarg: number;
    shloka: number;
    text: string;
  }>;
}

const KANDA_ORDER: Record<string, { order: number; file: string }> = {
  "Bala Kanda": { order: 1, file: "1_balakanda.json" },
  "Ayodhya Kanda": { order: 2, file: "2_ayodhyakanda.json" },
  "Aranya Kanda": { order: 3, file: "3_aranyakanda.json" },
  "Kishkindha Kanda": { order: 4, file: "4_kishkindhakanda.json" },
  "Sundara Kanda": { order: 5, file: "5_sundarakanda.json" },
  "Yuddha Kanda": { order: 6, file: "6_yudhhakanda.json" },
  "Uttara Kanda": { order: 7, file: "7_uttarakanda.json" },
};

function normalizeKanda(k: string): string {
  const lower = (k || "").toLowerCase();
  if (lower.includes("bala")) return "Bala Kanda";
  if (lower.includes("ayodhya")) return "Ayodhya Kanda";
  if (lower.includes("aranya")) return "Aranya Kanda";
  if (lower.includes("kishkindha")) return "Kishkindha Kanda";
  if (lower.includes("sundara")) return "Sundara Kanda";
  if (lower.includes("yudh")) return "Yuddha Kanda";
  if (lower.includes("uttara")) return "Uttara Kanda";
  return "Unknown";
}

function parseSargaNum(s: string): number {
  const m = (s || "").match(/(\d+)/);
  return m ? Number(m[1]) : 0;
}

function getSupportingVerses(kanda: string, sargaNum: number, refStr: string): IncidentStoryRecord["supportingSourceRecords"] {
  const meta = KANDA_ORDER[kanda];
  if (!meta || sargaNum <= 0) return [];
  const verses = getCorpusData(meta.file);
  const m = refStr.match(/\b[1-7]\.\d+\.(\d+)\b/);
  const targetShloka = m ? Number(m[1]) : 0;
  const sargaVerses = verses.filter((v: SourceVerse) => v.sarg === sargaNum);
  if (targetShloka > 0) {
    const exact = sargaVerses.filter((v: SourceVerse) => v.shloka === targetShloka);
    if (exact.length > 0) {
      return exact.map((v) => ({ kanda, sarg: v.sarg, shloka: v.shloka, text: v.text }));
    }
  }
  return sargaVerses.slice(0, 2).map((v) => ({ kanda, sarg: v.sarg, shloka: v.shloka, text: v.text }));
}

let cachedIndex: IncidentStoryRecord[] | null = null;

/**
 * Returns the complete, deduplicated, chronologically sorted Incident & Story Index.
 */
export function getCompleteIncidentIndex(): IncidentStoryRecord[] {
  if (cachedIndex) return cachedIndex;

  const map = new Map<string, IncidentStoryRecord>();

  const KNOWN_CHARS = [
    "Rama", "Sita", "Lakshmana", "Bharata", "Shatrughna", "Hanuman", "Ravana",
    "Sugriva", "Vali", "Vibhishana", "Jatayu", "Dasharatha", "Kaikeyi",
    "Kausalya", "Sumitra", "Vishwamitra", "Jambavan", "Ahalya", "Shabari",
    "Mandodari", "Indrajit", "Angada", "Maricha", "Valmiki", "Guha", "Agastya", "Bhagiratha",
  ];

  for (const inc of getAllIncidents()) {
    if (inc.isGap) continue;
    const kanda = normalizeKanda(inc.kanda);
    const kOrder = inc.kandaNumber || KANDA_ORDER[kanda]?.order || 0;
    const sargaNum = parseSargaNum(inc.sargas);
    const refStr = inc.primarySloka?.ref || `${kOrder}.${sargaNum}.1`;
    const storyText = `${inc.incidentTitle} ${inc.incidentSummary} ${inc.story}`;
    const detectedChars = KNOWN_CHARS.filter((ch) => new RegExp(`\\b${ch}\\b`, "i").test(storyText));
    map.set(inc.id, {
      incidentId: inc.id,
      title: inc.incidentTitle,
      kanda,
      kandaOrder: kOrder,
      sarga: inc.sargas || String(sargaNum),
      sargaNumber: sargaNum,
      shlokaRange: refStr,
      charactersInvolved: detectedChars,
      situation: inc.categoryName || inc.incidentTitle,
      mainEvent: inc.story || inc.incidentSummary || inc.incidentTitle,
      conflict: inc.incidentSummary || inc.categoryName || "Moral or situational conflict",
      actions: inc.practicalSteps && inc.practicalSteps.length > 0 ? inc.practicalSteps : [inc.incidentSummary],
      consequences: inc.lifeLessons ? [inc.lifeLessons] : [],
      relatedIncidentIds: [],
      chronologicalPosition: kOrder > 0 && sargaNum > 0 ? kOrder * 1000 + sargaNum : "Unknown",
      supportingSourceRecords: getSupportingVerses(kanda, sargaNum, refStr),
    });
  }

  for (const ce of getAllComprehensiveEvents()) {
    if (map.has(ce.id)) continue;
    const kanda = normalizeKanda(ce.kanda);
    const kOrder = KANDA_ORDER[kanda]?.order || 0;
    const sargaNum = parseSargaNum(ce.sargas);
    const slokaRef = ce.primarySloka?.ref || `${kanda} Sarga ${ce.sargas || sargaNum}`;
    map.set(ce.id, {
      incidentId: ce.id,
      title: ce.title,
      kanda,
      kandaOrder: kOrder,
      sarga: ce.sargas || String(sargaNum),
      sargaNumber: sargaNum,
      shlokaRange: slokaRef,
      charactersInvolved: ce.characters || [],
      situation: ce.situationAndConflict || ce.title,
      mainEvent: ce.story || ce.summary || ce.title,
      conflict: ce.situationAndConflict || "Epic narrative conflict",
      actions: ce.practicalSteps && ce.practicalSteps.length > 0 ? ce.practicalSteps : ce.summary ? [ce.summary] : [],
      consequences: ce.lifeLessons ? [ce.lifeLessons] : [],
      relatedIncidentIds: [],
      chronologicalPosition: kOrder > 0 && sargaNum > 0 ? kOrder * 1000 + sargaNum : "Unknown",
      supportingSourceRecords: getSupportingVerses(kanda, sargaNum, slokaRef),
    });
  }

  const records = Array.from(map.values()).sort((a, b) => {
    const ca = typeof a.chronologicalPosition === "number" ? a.chronologicalPosition : 99999;
    const cb = typeof b.chronologicalPosition === "number" ? b.chronologicalPosition : 99999;
    return ca - cb;
  });

  // Link related incidents strictly by shared Kanda/Sarga proximity or shared characters
  for (const rec of records) {
    const chars = new Set(rec.charactersInvolved.map((c) => c.toLowerCase()));
    rec.relatedIncidentIds = records
      .filter(
        (other) =>
          other.incidentId !== rec.incidentId &&
          ((other.kanda === rec.kanda &&
            other.kanda !== "Unknown" &&
            Math.abs(other.sargaNumber - rec.sargaNumber) <= 15) ||
            (chars.size > 0 && other.charactersInvolved.some((c) => chars.has(c.toLowerCase()))))
      )
      .slice(0, 5)
      .map((r) => r.incidentId);
  }

  cachedIndex = records;
  return records;
}

export function exploreByKanda(kandaName: string): IncidentStoryRecord[] {
  const norm = normalizeKanda(kandaName);
  return getCompleteIncidentIndex().filter((r) => r.kanda === norm);
}

export function exploreBySarga(
  kandaName: string,
  sargaNumber: number
): { incidents: IncidentStoryRecord[]; verses: SourceVerse[] } {
  const norm = normalizeKanda(kandaName);
  const meta = KANDA_ORDER[norm];
  const incidents = getCompleteIncidentIndex().filter(
    (r) => r.kanda === norm && r.sargaNumber === sargaNumber
  );
  const verses = meta
    ? getCorpusData(meta.file).filter((v: SourceVerse) => v.sarg === sargaNumber)
    : [];
  return { incidents, verses };
}

export function searchIncidentsAndStories(query: string): IncidentStoryRecord[] {
  const tokens = query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return [];
  return getCompleteIncidentIndex()
    .map((r) => {
      const hay = `${r.title} ${r.situation} ${r.mainEvent} ${r.conflict} ${r.charactersInvolved.join(" ")} ${r.kanda}`.toLowerCase();
      const hits = tokens.filter((t) => hay.includes(t)).length;
      return { r, hits };
    })
    .filter((x) => x.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .map((x) => x.r);
}

export function searchByCharacter(characterName: string): IncidentStoryRecord[] {
  const lower = characterName.toLowerCase().trim();
  if (!lower) return [];
  return getCompleteIncidentIndex().filter((r) =>
    r.charactersInvolved.some((c) => c.toLowerCase().includes(lower)) ||
    r.mainEvent.toLowerCase().includes(lower)
  );
}

export function getChronologicalTimeline(kandaFilter?: string): IncidentStoryRecord[] {
  const all = getCompleteIncidentIndex().filter((r) => typeof r.chronologicalPosition === "number");
  if (!kandaFilter) return all;
  const norm = normalizeKanda(kandaFilter);
  return all.filter((r) => r.kanda === norm);
}

export function findRelatedIncidents(incidentId: string): IncidentStoryRecord[] {
  const all = getCompleteIncidentIndex();
  const target = all.find((r) => r.incidentId === incidentId);
  if (!target) return [];
  return target.relatedIncidentIds
    .map((id) => all.find((r) => r.incidentId === id))
    .filter((x): x is IncidentStoryRecord => Boolean(x));
}

export function compareIncidents(idA: string, idB: string) {
  const all = getCompleteIncidentIndex();
  const a = all.find((r) => r.incidentId === idA) || null;
  const b = all.find((r) => r.incidentId === idB) || null;
  if (!a || !b) return null;
  const charsA = new Set(a.charactersInvolved.map((c) => c.toLowerCase()));
  const sharedCharacters = b.charactersInvolved.filter((c) => charsA.has(c.toLowerCase()));
  return {
    incidentA: a,
    incidentB: b,
    sameKanda: a.kanda === b.kanda,
    sharedCharacters,
    chronologicalGap:
      typeof a.chronologicalPosition === "number" && typeof b.chronologicalPosition === "number"
        ? Math.abs(a.chronologicalPosition - b.chronologicalPosition)
        : "Unknown",
  };
}
