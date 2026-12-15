import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export type HybridTargetLanguage = "en" | "te";

export type HybridTranslationStatus =
  | "approved"
  | "generated"
  | "pending_review"
  | "partial"
  | "unavailable";

export interface HybridTranslationRecord {
  kanda: string;
  kandaNumber: number;
  sarga: number;
  shloka: number;
  coordinate: string;
  originalSanskrit: string;
  sourceHash: string;
  targetLanguage: HybridTargetLanguage;
  translationText: string;
  provider: string;
  providerVersion: string;
  status: HybridTranslationStatus;
  generatedAt: string;
  reviewInfo: {
    requiresHumanReview: boolean;
    note: string;
  };
  nlpDetails?: {
    coveragePercent: number;
    resolvedWords: Array<{
      devanagari: string;
      iast: string;
      grammaticalRole: string;
      englishMeaning: string;
      teluguMeaning: string | null;
      analysisNote?: string;
    }>;
    unresolvedWords: string[];
  };
}

interface OnDemandCacheFile {
  schemaVersion: number;
  entries: Record<string, HybridTranslationRecord>;
}

const DEFAULT_CACHE_PATH = path.join(
  process.cwd(),
  "data",
  "shloka-translations",
  "ondemand-cache.json"
);

export function computeSanskritSourceHash(sanskritText: string): string {
  return crypto
    .createHash("sha256")
    .update((sanskritText || "").trim(), "utf-8")
    .digest("hex");
}

export function buildCacheKey(params: {
  coordinate: string;
  sourceHash: string;
  targetLanguage: HybridTargetLanguage;
  providerVersion: string;
}): string {
  return `${params.coordinate}::${params.sourceHash}::${params.targetLanguage}::${params.providerVersion}`;
}

export function readOnDemandCache(cachePath = DEFAULT_CACHE_PATH): OnDemandCacheFile {
  if (!fs.existsSync(cachePath)) {
    return { schemaVersion: 1, entries: {} };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(cachePath, "utf-8"));
    if (parsed && typeof parsed.entries === "object") {
      return { schemaVersion: 1, entries: parsed.entries };
    }
  } catch {
    // ignore corrupt cache and start clean
  }
  return { schemaVersion: 1, entries: {} };
}

export function getCachedShlokaTranslation(
  params: {
    coordinate: string;
    sourceHash: string;
    targetLanguage: HybridTargetLanguage;
    providerVersion?: string;
  },
  cachePath = DEFAULT_CACHE_PATH
): HybridTranslationRecord | null {
  const cache = readOnDemandCache(cachePath);
  if (params.providerVersion) {
    const exactKey = buildCacheKey({
      coordinate: params.coordinate,
      sourceHash: params.sourceHash,
      targetLanguage: params.targetLanguage,
      providerVersion: params.providerVersion,
    });
    const exact = cache.entries[exactKey];
    if (exact && exact.sourceHash === params.sourceHash && exact.coordinate === params.coordinate) {
      return exact;
    }
    return null;
  }

  // Return best valid cached entry matching coordinate + exact sourceHash + targetLanguage
  const candidates = Object.values(cache.entries).filter(
    (entry) =>
      entry.coordinate === params.coordinate &&
      entry.sourceHash === params.sourceHash &&
      entry.targetLanguage === params.targetLanguage
  );
  if (candidates.length === 0) return null;
  // Prefer pending_review (online or high-confidence) over partial/unavailable
  const priority: Record<HybridTranslationStatus, number> = {
    approved: 5,
    generated: 4,
    pending_review: 3,
    partial: 2,
    unavailable: 1,
  };
  candidates.sort((a, b) => priority[b.status] - priority[a.status]);
  return candidates[0];
}

export function setCachedShlokaTranslation(
  record: HybridTranslationRecord,
  cachePath = DEFAULT_CACHE_PATH
): void {
  const dir = path.dirname(cachePath);
  fs.mkdirSync(dir, { recursive: true });
  const cache = readOnDemandCache(cachePath);
  const key = buildCacheKey({
    coordinate: record.coordinate,
    sourceHash: record.sourceHash,
    targetLanguage: record.targetLanguage,
    providerVersion: record.providerVersion,
  });
  cache.entries[key] = record;
  fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2), "utf-8");
}

export function invalidateCachedShlokaTranslation(
  filter: { coordinate?: string; targetLanguage?: HybridTargetLanguage },
  cachePath = DEFAULT_CACHE_PATH
): number {
  const cache = readOnDemandCache(cachePath);
  let removed = 0;
  for (const [key, entry] of Object.entries(cache.entries)) {
    const coordMatch = !filter.coordinate || entry.coordinate === filter.coordinate;
    const langMatch = !filter.targetLanguage || entry.targetLanguage === filter.targetLanguage;
    if (coordMatch && langMatch) {
      delete cache.entries[key];
      removed++;
    }
  }
  if (removed > 0) {
    fs.mkdirSync(path.dirname(cachePath), { recursive: true });
    fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2), "utf-8");
  }
  return removed;
}
