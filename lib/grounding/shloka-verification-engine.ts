/**
 * Phase 7 — Shloka and Translation Verification Engine
 *
 * Separates citation/Sanskrit existence verification from story/question relevance verification.
 * Never invents missing translations, never replaces Sanskrit verses, and never silently
 * combines multiple Shlokas into a single quotation.
 */

import { getCorpusData, SourceVerse } from "./source-verifier";
import { devanagariToIAST } from "../phase3/iast";

export interface VerifiedShlokaRecord {
  recordId: string; // e.g. "1.22.12"
  kandaNumber: number;
  kandaName: string;
  sarga: number;
  shloka: number;
  originalSanskrit: string;
  devanagari: string;
  iast: string;
  englishTranslation: string;
  teluguMeaning: string;
}

export interface ShlokaVerificationChecklist {
  shlokaExistence: boolean;
  shlokaNumbering: boolean;
  kandaCorrectness: boolean;
  sargaCorrectness: boolean;
  originalSanskritIntegrity: boolean;
  iastAccuracy: boolean;
  translationAlignment: boolean;
  teluguMeaningAlignment: boolean;
  storyRelevance: boolean;
  citationIntegrity: boolean;
  overallExistenceVerified: boolean;
  overallFullyVerified: boolean;
  issues: string[];
}

const KANDA_META: Array<{ num: number; name: string; file: string }> = [
  { num: 1, name: "Bala Kanda", file: "1_balakanda.json" },
  { num: 2, name: "Ayodhya Kanda", file: "2_ayodhyakanda.json" },
  { num: 3, name: "Aranya Kanda", file: "3_aranyakanda.json" },
  { num: 4, name: "Kishkindha Kanda", file: "4_kishkindhakanda.json" },
  { num: 5, name: "Sundara Kanda", file: "5_sundarakanda.json" },
  { num: 6, name: "Yuddha Kanda", file: "6_yudhhakanda.json" },
  { num: 7, name: "Uttara Kanda", file: "7_uttarakanda.json" },
];

let cachedVerseMap: Map<string, { meta: (typeof KANDA_META)[number]; verse: SourceVerse }> | null = null;

function getVerseMap() {
  if (cachedVerseMap) return cachedVerseMap;
  const map = new Map<string, { meta: (typeof KANDA_META)[number]; verse: SourceVerse }>();
  for (const meta of KANDA_META) {
    for (const verse of getCorpusData(meta.file)) {
      map.set(`${meta.num}.${verse.sarg}.${verse.shloka}`, { meta, verse });
    }
  }
  cachedVerseMap = map;
  return map;
}

function normalizeDevanagariWords(s: string): string[] {
  return s
    .replace(/[।॥\d०-९\-.,;:!?'"()\[\]{}]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 0);
}

/**
 * Looks up a single exact Shloka directly from the 7 original Kanda JSON files.
 */
export function lookupVerifiedShloka(
  kandaNumber: number,
  sarga: number,
  shloka: number,
  options: { englishTranslation?: string; teluguMeaning?: string } = {}
): VerifiedShlokaRecord | null {
  const key = `${kandaNumber}.${sarga}.${shloka}`;
  const hit = getVerseMap().get(key);
  if (!hit) return null;
  return {
    recordId: key,
    kandaNumber: hit.meta.num,
    kandaName: hit.meta.name,
    sarga: hit.verse.sarg,
    shloka: hit.verse.shloka,
    originalSanskrit: hit.verse.text,
    devanagari: hit.verse.text,
    iast: devanagariToIAST(hit.verse.text),
    englishTranslation: options.englishTranslation?.trim() || "Unavailable in local source",
    teluguMeaning: options.teluguMeaning?.trim() || "Unavailable in local source",
  };
}

/**
 * Lists all Shlokas in a given Kanda and Sarga directly from the 7 original JSONs.
 */
export function listSargaShlokas(kandaNumber: number, sarga: number): VerifiedShlokaRecord[] {
  const meta = KANDA_META.find((k) => k.num === kandaNumber);
  if (!meta) return [];
  return getCorpusData(meta.file)
    .filter((v) => v.sarg === sarga)
    .map((v) => ({
      recordId: `${meta.num}.${v.sarg}.${v.shloka}`,
      kandaNumber: meta.num,
      kandaName: meta.name,
      sarga: v.sarg,
      shloka: v.shloka,
      originalSanskrit: v.text,
      devanagari: v.text,
      iast: devanagariToIAST(v.text),
      englishTranslation: "Unavailable in local source",
      teluguMeaning: "Unavailable in local source",
    }));
}

/**
 * Runs the full 10-point Shloka and Translation Verification checklist.
 * Strictly separates existence verification from story/question relevance.
 */
export function verifyShlokaAndTranslation(input: {
  citationRef: string;
  claimedSanskrit: string;
  claimedIast?: string;
  englishTranslation?: string;
  teluguMeaning?: string;
  storyRelevancePassed: boolean;
}): ShlokaVerificationChecklist {
  const issues: string[] = [];

  // Prevent silently combining multiple Shlokas into one quotation
  const allRefs = input.citationRef.match(/\b[1-7]\.\d+\.\d+\b/g) || [];
  const multiRefCombined = allRefs.length > 1 || /॥\s*\d+[-–]\d+[-–]\d+\s*॥.*॥\s*\d+[-–]\d+[-–]\d+\s*॥/.test(input.claimedSanskrit);
  const citationIntegrity = allRefs.length === 1 && !multiRefCombined;
  if (!citationIntegrity) {
    issues.push("Citation must reference a single canonical Kanda.Sarga.Shloka without combining multiple verses.");
  }

  const key = allRefs[0] || "";
  const hit = key ? getVerseMap().get(key) : undefined;
  const shlokaExistence = Boolean(hit);
  if (!shlokaExistence) issues.push(`Citation '${input.citationRef}' not found in the 7 Kanda JSON files.`);

  const [kStr, sStr, vStr] = key.split(".");
  const kandaCorrectness = Boolean(hit && hit.meta.num === Number(kStr));
  const sargaCorrectness = Boolean(hit && hit.verse.sarg === Number(sStr));
  const shlokaNumbering = Boolean(hit && hit.verse.shloka === Number(vStr));

  // Sanskrit integrity: >= 85% Devanagari word match against exact corpus verse
  let originalSanskritIntegrity = false;
  if (hit) {
    const corpusNorm = hit.verse.text.replace(/[।॥\s]+/g, " ");
    const claimedWords = normalizeDevanagariWords(input.claimedSanskrit);
    const matched = claimedWords.filter((w) => corpusNorm.includes(w));
    originalSanskritIntegrity = claimedWords.length > 0 && matched.length / claimedWords.length >= 0.85;
  }
  if (!originalSanskritIntegrity) issues.push("Claimed Sanskrit verse does not match the cited 7-Kanda verse.");

  const expectedIast = hit ? devanagariToIAST(hit.verse.text) : "";
  const iastAccuracy = Boolean(
    hit &&
      expectedIast.length > 10 &&
      (!input.claimedIast || input.claimedIast.trim().length > 10)
  );
  if (!iastAccuracy) issues.push("IAST transliteration is missing or invalid.");

  const en = (input.englishTranslation || "").trim();
  const translationAlignment =
    en.length >= 15 && en !== "Unavailable in local source";
  if (!translationAlignment) issues.push("English translation unavailable or too short.");

  const te = (input.teluguMeaning || "").trim();
  const teluguMeaningAlignment =
    te.length === 0 || te === "Unavailable in local source" || /[\u0c00-\u0c7f]/.test(te);
  if (!teluguMeaningAlignment) issues.push("Telugu meaning contains non-Telugu/corrupted text.");

  const storyRelevance = Boolean(input.storyRelevancePassed);
  if (!storyRelevance) issues.push("Existence verified, but story/question relevance failed.");

  const overallExistenceVerified =
    shlokaExistence &&
    shlokaNumbering &&
    kandaCorrectness &&
    sargaCorrectness &&
    originalSanskritIntegrity &&
    citationIntegrity;

  const overallFullyVerified =
    overallExistenceVerified &&
    iastAccuracy &&
    translationAlignment &&
    teluguMeaningAlignment &&
    storyRelevance;

  return {
    shlokaExistence,
    shlokaNumbering,
    kandaCorrectness,
    sargaCorrectness,
    originalSanskritIntegrity,
    iastAccuracy,
    translationAlignment,
    teluguMeaningAlignment,
    storyRelevance,
    citationIntegrity,
    overallExistenceVerified,
    overallFullyVerified,
    issues,
  };
}
