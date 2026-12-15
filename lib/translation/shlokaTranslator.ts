import fs from "fs";
import path from "path";
import {
  resolveAvailableUILanguage,
  type SupportedLanguage,
} from "../i18n/languages";

const KANDA_SLUGS: Record<number, string> = {
  1: "bala-kanda",
  2: "ayodhya-kanda",
  3: "aranya-kanda",
  4: "kishkindha-kanda",
  5: "sundara-kanda",
  6: "yuddha-kanda",
  7: "uttara-kanda",
};

export type ShlokaTranslationClassification =
  | "direct_translation"
  | "explanatory_meaning"
  | "summary"
  | "unverified";

export type ShlokaTranslationStatus =
  | "approved"
  | "explanatory_only"
  | "pending_review"
  | "translation_unavailable";

export interface ShlokaTranslationProvenance {
  sourceFile: string;
  sourceField: string;
  sourceReference: string;
  originalLanguage: SupportedLanguage;
  verificationMethod: string;
  reviewer: string | null;
  reviewStatus: string;
  auditNote?: string;
}

export interface ShlokaTranslationRecord {
  kanda: number;
  sarga: number;
  shloka: number;
  originalSanskrit: string;
  translation: string;
  explanatoryMeaning?: string;
  language: SupportedLanguage;
  classification?: ShlokaTranslationClassification;
  status: ShlokaTranslationStatus;
  source: string;
  reviewed: boolean;
  provenance?: ShlokaTranslationProvenance;
}

interface KandaShlokaPack {
  schemaVersion: number;
  language: SupportedLanguage;
  kandaNumber: number;
  kandaName: string;
  totalSourceRows?: number;
  totalUniqueCoordinates: number;
  duplicateOccurrencesCount?: number;
  approvedCount: number;
  explanatoryCount?: number;
  pendingReviewCount: number;
  unavailableCount: number;
  records: Record<string, ShlokaTranslationRecord>;
  duplicateOccurrences?: Record<
    string,
    ShlokaTranslationRecord & {
      occurrenceIndex: number;
      rowIndex: number;
      identicalToPrimary: boolean;
    }
  >;
}

export interface ShlokaTranslationLookupResult {
  coordinate: string;
  kanda: number;
  sarga: number;
  shloka: number;
  language: SupportedLanguage;
  translation: string;
  explanatoryMeaning: string;
  available: boolean;
  explanatoryAvailable: boolean;
  classification: ShlokaTranslationClassification;
  status: ShlokaTranslationStatus;
  source: string;
  reviewed: boolean;
  provenance: ShlokaTranslationProvenance | null;
}

const packCache = new Map<string, KandaShlokaPack | null>();

function loadKandaPack(
  language: SupportedLanguage,
  kandaNumber: number
): KandaShlokaPack | null {
  const slug = KANDA_SLUGS[kandaNumber];
  if (!slug) return null;

  const resolvedLang = resolveAvailableUILanguage(language);
  const cacheKey = `${resolvedLang}:${kandaNumber}`;
  if (packCache.has(cacheKey)) {
    return packCache.get(cacheKey) ?? null;
  }

  const filePath = path.join(
    process.cwd(),
    "data",
    "shloka-translations",
    resolvedLang,
    `${kandaNumber}_${slug}.json`
  );

  if (!fs.existsSync(filePath)) {
    packCache.set(cacheKey, null);
    return null;
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf-8")) as KandaShlokaPack;
    packCache.set(cacheKey, parsed);
    return parsed;
  } catch {
    packCache.set(cacheKey, null);
    return null;
  }
}

function toLookupResult(
  coordinate: string,
  kanda: number,
  sarga: number,
  shloka: number,
  resolvedLang: SupportedLanguage,
  rec?: ShlokaTranslationRecord
): ShlokaTranslationLookupResult {
  const classification: ShlokaTranslationClassification =
    rec?.classification ?? (rec?.status === "approved" ? "direct_translation" : "unverified");

  const isApprovedDirect =
    Boolean(rec) &&
    classification === "direct_translation" &&
    rec?.status === "approved" &&
    rec?.reviewed === true &&
    typeof rec?.translation === "string" &&
    rec.translation.trim().length > 0;

  const explanatoryText =
    rec &&
    (classification === "explanatory_meaning" || classification === "summary") &&
    rec.status === "explanatory_only" &&
    typeof rec.explanatoryMeaning === "string"
      ? rec.explanatoryMeaning.trim()
      : "";

  const status: ShlokaTranslationStatus = isApprovedDirect
    ? "approved"
    : explanatoryText.length > 0
    ? "explanatory_only"
    : rec?.status === "pending_review"
    ? "pending_review"
    : "translation_unavailable";

  return {
    coordinate,
    kanda,
    sarga,
    shloka,
    language: resolvedLang,
    translation: isApprovedDirect && rec ? rec.translation.trim() : "",
    explanatoryMeaning: explanatoryText,
    available: isApprovedDirect,
    explanatoryAvailable: explanatoryText.length > 0,
    classification,
    status,
    source: rec?.source || "local_corpus_no_translation",
    reviewed: isApprovedDirect,
    provenance: rec?.provenance ?? null,
  };
}

/**
 * Looks up an exact-coordinate shloka translation for the given language.
 * Never falls back to English when a non-English completed language lacks
 * an approved direct translation for that coordinate.
 */
export function getShlokaTranslation(
  kanda: number,
  sarga: number,
  shloka: number,
  language: SupportedLanguage | string,
  occurrenceIndex = 1
): ShlokaTranslationLookupResult {
  const resolvedLang = resolveAvailableUILanguage(language);
  const coordinate = `${kanda}.${sarga}.${shloka}`;
  const pack = loadKandaPack(resolvedLang, kanda);
  const rec =
    occurrenceIndex > 1
      ? pack?.duplicateOccurrences?.[`${coordinate}#${occurrenceIndex}`]
      : pack?.records?.[coordinate];

  return toLookupResult(coordinate, kanda, sarga, shloka, resolvedLang, rec);
}

/**
 * Loads exact-coordinate translations for all shlokas in a single Sarga
 * by reading only the single per-Kanda JSON pack for the requested language.
 */
export function getSargaShlokaTranslations(
  kanda: number,
  sarga: number,
  language: SupportedLanguage | string
): Record<string, ShlokaTranslationLookupResult> {
  const resolvedLang = resolveAvailableUILanguage(language);
  const pack = loadKandaPack(resolvedLang, kanda);
  const out: Record<string, ShlokaTranslationLookupResult> = {};

  if (!pack?.records) return out;

  const prefix = `${kanda}.${sarga}.`;
  for (const [coord, rec] of Object.entries(pack.records)) {
    if (!coord.startsWith(prefix)) continue;
    out[coord] = toLookupResult(coord, rec.kanda, rec.sarga, rec.shloka, resolvedLang, rec);
  }

  if (pack.duplicateOccurrences) {
    for (const [dupKey, dupRec] of Object.entries(pack.duplicateOccurrences)) {
      if (!dupKey.startsWith(prefix)) continue;
      out[dupKey] = toLookupResult(
        dupKey,
        dupRec.kanda,
        dupRec.sarga,
        dupRec.shloka,
        resolvedLang,
        dupRec
      );
    }
  }

  return out;
}
