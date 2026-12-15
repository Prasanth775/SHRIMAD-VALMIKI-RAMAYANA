import fs from "node:fs";
import path from "node:path";
import { lookupVerifiedShloka } from "../grounding/shloka-verification-engine";
import { getShlokaTranslation } from "./shlokaTranslator";
import {
  computeSanskritSourceHash,
  getCachedShlokaTranslation,
  setCachedShlokaTranslation,
  type HybridTargetLanguage,
  type HybridTranslationRecord,
} from "./shloka-cache";
import {
  tokenizeSanskritShloka,
  translateSanskritOfflineNlp,
} from "./local-sanskrit-nlp";

export interface HybridTranslateParams {
  kanda: number;
  sarga: number;
  shloka: number;
  targetLang: HybridTargetLanguage;
  cachePath?: string;
  bypassCache?: boolean;
}

export interface HybridTranslateOutput {
  ok: boolean;
  fromCache: boolean;
  record?: HybridTranslationRecord;
  error?: string;
  statusCode?: number;
}

const KANDA_SLUGS: Record<number, string> = {
  1: "bala-kanda",
  2: "ayodhya-kanda",
  3: "aranya-kanda",
  4: "kishkindha-kanda",
  5: "sundara-kanda",
  6: "yuddha-kanda",
  7: "uttara-kanda",
};

interface LocalApprovedVerse {
  coordinate: string;
  tokens: Set<string>;
  translation: string;
}

const approvedVerseIndexCache = new Map<HybridTargetLanguage, LocalApprovedVerse[]>();

function getApprovedVerseIndex(targetLang: HybridTargetLanguage): LocalApprovedVerse[] {
  const cached = approvedVerseIndexCache.get(targetLang);
  if (cached) return cached;

  const list: LocalApprovedVerse[] = [];
  for (let k = 1; k <= 7; k++) {
    const slug = KANDA_SLUGS[k];
    const p = path.join(
      process.cwd(),
      "data",
      "shloka-translations",
      targetLang,
      `${k}_${slug}.json`
    );
    if (!fs.existsSync(p)) continue;
    try {
      const pack = JSON.parse(fs.readFileSync(p, "utf-8"));
      for (const rec of Object.values(pack.records || {}) as any[]) {
        if (rec?.status === "approved" && rec?.translation && rec?.originalSanskrit) {
          const toks = tokenizeSanskritShloka(rec.originalSanskrit);
          if (toks.length >= 3) {
            list.push({
              coordinate: `${rec.kanda}.${rec.sarga}.${rec.shloka}`,
              tokens: new Set(toks),
              translation: rec.translation,
            });
          }
        }
      }
    } catch {
      // skip unreadable pack
    }
  }
  approvedVerseIndexCache.set(targetLang, list);
  return list;
}

function findLocalRefrainMatch(
  sanskritText: string,
  targetLang: HybridTargetLanguage,
  currentCoordinate: string
): { coordinate: string; similarity: number; translation: string } | null {
  const queryTokens = new Set(tokenizeSanskritShloka(sanskritText));
  if (queryTokens.size < 4) return null;

  const index = getApprovedVerseIndex(targetLang);
  let best: { coordinate: string; similarity: number; translation: string } | null = null;

  for (const item of index) {
    if (item.coordinate === currentCoordinate) continue;
    let inter = 0;
    queryTokens.forEach((t) => {
      if (item.tokens.has(t)) inter++;
    });
    const union = queryTokens.size + item.tokens.size - inter;
    const sim = union === 0 ? 0 : inter / union;
    if (sim >= 0.92 && (!best || sim > best.similarity)) {
      best = {
        coordinate: item.coordinate,
        similarity: Number(sim.toFixed(4)),
        translation: item.translation,
      };
    }
  }
  return best;
}

/**
 * 100% Local On-Demand Single-Shloka Translator.
 * Uses strictly local corpus translations, local cache, local refrain similarity,
 * and local Sanskrit NLP lexical/morphological analysis. Zero external network calls.
 */
export async function translateSingleShlokaOnDemand(
  params: HybridTranslateParams
): Promise<HybridTranslateOutput> {
  const { kanda, sarga, shloka, targetLang } = params;

  if (
    !Number.isInteger(kanda) ||
    kanda < 1 ||
    kanda > 7 ||
    !Number.isInteger(sarga) ||
    sarga < 1 ||
    !Number.isInteger(shloka) ||
    shloka < 1
  ) {
    return {
      ok: false,
      fromCache: false,
      error: "Invalid Kanda, Sarga, or Shloka coordinate.",
      statusCode: 400,
    };
  }

  if (targetLang !== "en" && targetLang !== "te") {
    return {
      ok: false,
      fromCache: false,
      error: "Target language must be 'en' or 'te'.",
      statusCode: 400,
    };
  }

  // 1. Validate canonical coordinate against the local 7-Kanda corpus
  const verified = lookupVerifiedShloka(kanda, sarga, shloka);
  if (!verified || !verified.originalSanskrit) {
    return {
      ok: false,
      fromCache: false,
      error: `Shloka ${kanda}.${sarga}.${shloka} not found in the local 7-Kanda corpus.`,
      statusCode: 404,
    };
  }

  const coordinate = `${kanda}.${sarga}.${shloka}`;
  const sourceHash = computeSanskritSourceHash(verified.originalSanskrit);

  // 2. Check existing approved translation first
  const existingApproved = getShlokaTranslation(kanda, sarga, shloka, targetLang);
  if (
    existingApproved &&
    existingApproved.status === "approved" &&
    existingApproved.available &&
    existingApproved.translation
  ) {
    return {
      ok: true,
      fromCache: true,
      record: {
        kanda: verified.kandaName,
        kandaNumber: kanda,
        sarga,
        shloka,
        coordinate,
        originalSanskrit: verified.originalSanskrit,
        sourceHash,
        targetLanguage: targetLang,
        translationText: existingApproved.translation,
        provider: "local_verified_corpus",
        providerVersion: "approved-corpus-v1",
        status: "approved",
        generatedAt: new Date().toISOString(),
        reviewInfo: {
          requiresHumanReview: false,
          note: existingApproved.source || "Verified local corpus translation.",
        },
      },
    };
  }

  // 3. Check persistent local cache
  if (!params.bypassCache) {
    const cached = getCachedShlokaTranslation(
      { coordinate, sourceHash, targetLanguage: targetLang },
      params.cachePath
    );
    if (cached) {
      return {
        ok: true,
        fromCache: true,
        record: cached,
      };
    }
  }

  // 4. Check local refrain similarity against approved parallel verses (>= 0.92 Jaccard)
  const refrainMatch = findLocalRefrainMatch(verified.originalSanskrit, targetLang, coordinate);
  if (refrainMatch) {
    const refrainRecord: HybridTranslationRecord = {
      kanda: verified.kandaName,
      kandaNumber: kanda,
      sarga,
      shloka,
      coordinate,
      originalSanskrit: verified.originalSanskrit,
      sourceHash,
      targetLanguage: targetLang,
      translationText: refrainMatch.translation,
      provider: "local_refrain_similarity",
      providerVersion: "local-refrain-v1",
      status: "pending_review",
      generatedAt: new Date().toISOString(),
      reviewInfo: {
        requiresHumanReview: true,
        note: `Matched locally to verified verse ${refrainMatch.coordinate} (Sanskrit token similarity ${refrainMatch.similarity}); pending human review.`,
      },
    };
    setCachedShlokaTranslation(refrainRecord, params.cachePath);
    return {
      ok: true,
      fromCache: false,
      record: refrainRecord,
    };
  }

  // 5. Local Sanskrit NLP lexical/morphological analysis
  const nlp = translateSanskritOfflineNlp(verified.originalSanskrit, targetLang);
  const localRecord: HybridTranslationRecord = {
    kanda: verified.kandaName,
    kandaNumber: kanda,
    sarga,
    shloka,
    coordinate,
    originalSanskrit: verified.originalSanskrit,
    sourceHash,
    targetLanguage: targetLang,
    translationText:
      nlp.status === "unavailable"
        ? targetLang === "te"
          ? "స్థానిక సంస్కృత నిఘంటువులో ఈ శ్లోక పదాలకు అనువాదం అందుబాటులో లేదు."
          : "Local Sanskrit lexicon coverage is insufficient to translate this shloka."
        : nlp.translationText,
    provider: nlp.provider,
    providerVersion: nlp.providerVersion,
    status: nlp.status,
    generatedAt: new Date().toISOString(),
    reviewInfo: {
      requiresHumanReview: true,
      note:
        nlp.status === "unavailable"
          ? `Local NLP resolved 0/${nlp.unresolvedWords.length} Sanskrit tokens.`
          : nlp.status === "generated"
            ? `Complete sentence generated locally via Sanskrit morphological/SOV rules (${nlp.coveragePercent}% coverage); not yet human-reviewed.`
            : nlp.status === "partial"
              ? `Partial word-level gloss only (${nlp.coveragePercent}% coverage; ${nlp.unresolvedWords.length} unresolved words). Not a complete sentence translation.`
              : `Local NLP lexical reconstruction (${nlp.coveragePercent}% coverage); pending human review.`,
    },
    nlpDetails: {
      coveragePercent: nlp.coveragePercent,
      resolvedWords: nlp.resolvedWords,
      unresolvedWords: nlp.unresolvedWords,
    },
  };

  setCachedShlokaTranslation(localRecord, params.cachePath);

  return {
    ok: true,
    fromCache: false,
    record: localRecord,
  };
}
