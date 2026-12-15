import { Phase2SelectedIncident } from "../phase2/pipeline";
import { getVerifiedIncidentLayer } from "../phase2/incident-understanding";
import { lookupVerifiedShloka, listSargaShlokas } from "../grounding/shloka-verification-engine";
import { explainShlokaWordByWord } from "../nlp/shloka-explainer";
import { getShlokaTranslation } from "../translation/shlokaTranslator";
import { COMPLETED_LANGUAGE_CODES } from "../i18n/languages";
import { Phase3RelevantShloka, Phase3UnderstoodSection } from "./types";

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "into", "your", "you",
  "are", "was", "were", "have", "has", "had", "what", "when", "where", "which",
  "who", "whom", "why", "how", "can", "could", "would", "should", "will", "shall",
  "not", "but", "about", "there", "their", "they", "them", "then", "than", "also",
  "been", "being", "does", "did", "doing", "more", "most", "some", "such", "only",
  "very", "much", "many", "each", "other", "all", "any", "one", "two", "three",
]);

const KANDA_NAMES: Record<number, string> = {
  1: "Bala Kanda",
  2: "Ayodhya Kanda",
  3: "Aranya Kanda",
  4: "Kishkindha Kanda",
  5: "Sundara Kanda",
  6: "Yuddha Kanda",
  7: "Uttara Kanda",
};

interface ProblemDimensionDef {
  id: string;
  reasonLabel: string;
  queryTriggers: string[];
  verseSignals: string[];
}

const PROBLEM_DIMENSIONS: ProblemDimensionDef[] = [
  {
    id: "fear_mental_strength",
    reasonLabel: "Relevant to fear, anxiety & mental strength",
    queryTriggers: ["fear", "afraid", "anxious", "anxiety", "worry", "worried", "panic", "scared", "nervous", "uncertain"],
    verseSignals: ["fear", "afraid", "courage", "strength", "fortitude", "calm", "steadiness", "composure", "despair", "bold", "resolve"],
  },
  {
    id: "confidence_self_belief",
    reasonLabel: "Relevant to self-belief & inner strength",
    queryTriggers: ["confidence", "self-doubt", "doubt", "capable", "worth", "believe", "hesitat", "weak", "potential"],
    verseSignals: ["potential", "strength", "intelligence", "courage", "awaken", "self-doubt", "confidence", "surpass", "valour", "might"],
  },
  {
    id: "effort_discipline_perseverance",
    reasonLabel: "Relevant to consistent effort & discipline",
    queryTriggers: ["job", "career", "work", "discipline", "consistency", "consistent", "effort", "hard", "study", "exam", "success", "persever"],
    verseSignals: ["effort", "enthusiasm", "persever", "penance", "discipline", "steadfast", "diligen", "unattainable", "energetic", "determined", "vow", "duty"],
  },
  {
    id: "resilience_setbacks_failure",
    reasonLabel: "Relevant to overcoming setbacks & failure",
    queryTriggers: ["fail", "failure", "setback", "hopeless", "despair", "grief", "loss", "defeat", "stuck", "struggle"],
    verseSignals: ["despair", "grief", "sorrow", "setback", "fortitude", "endure", "overcome", "adversity", "joy", "hope", "steadfast"],
  },
  {
    id: "trust_betrayal_integrity",
    reasonLabel: "Relevant to trust, loyalty & integrity",
    queryTriggers: ["betray", "trust", "trusted", "deceit", "cheat", "loyal", "loyalty", "friend", "dishonest", "credit"],
    verseSignals: ["friend", "truth", "trust", "loyalty", "dharma", "righteous", "sincere", "refuge", "deceit", "honest", "counsel"],
  },
  {
    id: "family_conflict_duty",
    reasonLabel: "Relevant to family duty & resolving conflict",
    queryTriggers: ["family", "father", "mother", "brother", "sister", "spouse", "wife", "husband", "conflict", "misunderstand", "home", "parents"],
    verseSignals: ["father", "mother", "brother", "family", "duty", "filial", "reconcil", "gentle", "forgiv", "devot", "harmony", "respect"],
  },
  {
    id: "patience_emotional_restraint",
    reasonLabel: "Relevant to patience & emotional restraint",
    queryTriggers: ["anger", "angry", "temper", "impuls", "patient", "patience", "frustrat", "irritat", "calm"],
    verseSignals: ["anger", "wrath", "restraint", "patience", "calm", "perturbed", "self-possessed", "gentle", "fortitude", "composure"],
  },
];

function tokenize(text: string): Set<string> {
  const words = (text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  return new Set(words);
}

function normalizeSanskritKey(text: string): string {
  return (text || "")
    .replace(/[।॥\d\-\.\s]+/g, "")
    .trim();
}

function parseCoordinate(ref: string, fallbackKanda?: number): {
  kandaNumber: number;
  sargaNumber: number;
  shlokaNumber: number;
} | null {
  const m = (ref || "").trim().match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!m) return null;
  const k = Number(m[1]) || fallbackKanda || 0;
  const s = Number(m[2]);
  const v = Number(m[3]);
  if (!k || k < 1 || k > 7 || !s || !v) return null;
  return { kandaNumber: k, sargaNumber: s, shlokaNumber: v };
}

function computeTokenRecall(needle: Set<string>, haystack: Set<string>): number {
  if (needle.size === 0 || haystack.size === 0) return 0;
  let hits = 0;
  needle.forEach((tok) => {
    if (haystack.has(tok)) {
      hits++;
    } else if (tok.length >= 5) {
      const prefix = tok.slice(0, 5);
      let matchedStem = false;
      haystack.forEach((h) => {
        if (!matchedStem && h.startsWith(prefix)) {
          hits += 0.7;
          matchedStem = true;
        }
      });
    }
  });
  return Math.min(1, hits / Math.min(needle.size, 8));
}

function detectActiveDimensions(queryLower: string): ProblemDimensionDef[] {
  return PROBLEM_DIMENSIONS.filter((dim) =>
    dim.queryTriggers.some((trig) => queryLower.includes(trig))
  );
}

function scoreDimensions(
  activeDims: ProblemDimensionDef[],
  candidateLower: string
): { score: number; matchedDims: ProblemDimensionDef[] } {
  if (activeDims.length === 0) return { score: 0, matchedDims: [] };
  const matchedDims: ProblemDimensionDef[] = [];
  let totalSignalHits = 0;

  for (const dim of activeDims) {
    const hits = dim.verseSignals.filter((sig) => candidateLower.includes(sig)).length;
    if (hits > 0) {
      matchedDims.push(dim);
      totalSignalHits += Math.min(1, hits / 3);
    }
  }

  return {
    score: Math.min(1, totalSignalHits / activeDims.length),
    matchedDims,
  };
}

function getRelevanceLabel(score: number): string {
  if (score >= 0.72) return "STRONG SEMANTIC MATCH";
  if (score >= 0.48) return "SEMANTIC MATCH";
  return "THEMATIC MATCH";
}

function buildLocalizedTranslations(
  kandaNum: number,
  sargaNum: number,
  shlokaNum: number,
  incEn?: string,
  incTe?: string
): {
  englishMeaning: string;
  englishAvailable: boolean;
  teluguMeaning: string;
  teluguAvailable: boolean;
  localizedTranslations: Record<string, { translation: string; available: boolean }>;
} {
  const localizedTranslations: Record<string, { translation: string; available: boolean }> = {};

  for (const lang of COMPLETED_LANGUAGE_CODES) {
    const res = getShlokaTranslation(kandaNum, sargaNum, shlokaNum, lang);
    if (res.available && res.translation) {
      localizedTranslations[lang] = { translation: res.translation, available: true };
    } else {
      localizedTranslations[lang] = { translation: "", available: false };
    }
  }

  const cleanIncEn = (incEn || "").trim();
  const hasIncEn = Boolean(cleanIncEn && !/unavailable in local source/i.test(cleanIncEn));
  const cleanIncTe = (incTe || "").trim();
  const hasIncTe = Boolean(cleanIncTe && !/unavailable in local source/i.test(cleanIncTe));

  const englishAvailable = localizedTranslations.en?.available || hasIncEn;
  const englishMeaning = localizedTranslations.en?.available
    ? localizedTranslations.en.translation
    : hasIncEn
    ? cleanIncEn
    : "Translation Unavailable";

  const teluguAvailable = localizedTranslations.te?.available || hasIncTe;
  const teluguMeaning = localizedTranslations.te?.available
    ? localizedTranslations.te.translation
    : hasIncTe
    ? cleanIncTe
    : "Translation Unavailable";

  if (englishAvailable && !localizedTranslations.en.available) {
    localizedTranslations.en = { translation: englishMeaning, available: true };
  }
  if (teluguAvailable && !localizedTranslations.te.available) {
    localizedTranslations.te = { translation: teluguMeaning, available: true };
  }

  return {
    englishMeaning,
    englishAvailable,
    teluguMeaning,
    teluguAvailable,
    localizedTranslations,
  };
}

interface ShlokaCandidate {
  coordinate: string;
  kandaNumber: number;
  sargaNumber: number;
  shlokaNumber: number;
  incidentId: string;
  isPrimarySupporting: boolean;
  score: number;
  questionRelevance: number;
  incidentRelevance: number;
  matchedDimensions: ProblemDimensionDef[];
  englishTranslation?: string;
  teluguTranslation?: string;
}

const KANDA_NUMBER_BY_NAME: Record<string, number> = {
  "bala kanda": 1,
  "ayodhya kanda": 2,
  "aranya kanda": 3,
  "kishkindha kanda": 4,
  "sundara kanda": 5,
  "yuddha kanda": 6,
  "uttara kanda": 7,
};

function resolveAuthoritativeKandaSarga(sel: Phase2SelectedIncident): {
  kandaNumber: number;
  sargaNumber: number;
} | null {
  const firstRef =
    sel.shlokaRefs?.[0] || sel.explanation?.supportingShlokas?.[0]?.ref || "";
  const parsed = parseCoordinate(firstRef);
  if (parsed) {
    return { kandaNumber: parsed.kandaNumber, sargaNumber: parsed.sargaNumber };
  }
  const kandaNumber =
    KANDA_NUMBER_BY_NAME[(sel.kanda || "").trim().toLowerCase()] || 0;
  const sargaMatch = String(sel.sarga || "").match(/^(\d+)/);
  const sargaNumber = sargaMatch ? Number(sargaMatch[1]) : 0;
  if (!kandaNumber || !sargaNumber) return null;
  return { kandaNumber, sargaNumber };
}

/**
 * Selects up to 3 distinct, semantically ranked, 7-Kanda-verified Shlokas
 * strictly from the exact Kanda and Sarga of the selected Complete Relevant Story.
 * Never includes cross-Kanda or cross-Sarga fallback candidates, and never
 * forces 3 results if fewer than 3 relevant verified shlokas exist in that Sarga.
 */
export function selectTopRelevantShlokasForIncident(
  sel: Phase2SelectedIncident,
  understood: Phase3UnderstoodSection,
  rawQuery: string
): Phase3RelevantShloka[] {
  const authoritative = resolveAuthoritativeKandaSarga(sel);
  if (!authoritative) return [];
  const { kandaNumber: authKanda, sargaNumber: authSarga } = authoritative;

  const exp = sel.explanation;
  const queryText = [
    rawQuery,
    understood.mainProblem,
    understood.actualSituation,
    understood.emotionalContext.join(" "),
    understood.guidanceSeeking,
  ].join(" ");
  const queryLower = queryText.toLowerCase();
  const queryTokens = tokenize(queryText);
  const activeDims = detectActiveDimensions(queryLower);

  const themeText = [
    exp.whatHappened,
    exp.contextualInterpretation,
    (exp.practicalSteps || []).join(" "),
    (exp.whoWasInvolved || []).join(" "),
    sel.classificationReason,
  ].join(" ");
  const themeTokens = tokenize(themeText);

  const candidates: ShlokaCandidate[] = [];

  // 1. Primary supporting shlokas from the selected incident (strictly same Kanda & Sarga)
  for (const sup of exp.supportingShlokas || []) {
    const parsed = parseCoordinate(sup.ref, authKanda);
    if (!parsed) continue;
    if (parsed.kandaNumber !== authKanda || parsed.sargaNumber !== authSarga) continue;
    const coord = `${parsed.kandaNumber}.${parsed.sargaNumber}.${parsed.shlokaNumber}`;
    const candText = `${sup.englishTranslation || ""} ${themeText}`;
    const candLower = candText.toLowerCase();
    const candTokens = tokenize(candText);

    const lexicalRecall = computeTokenRecall(queryTokens, candTokens);
    const dimRes = scoreDimensions(activeDims, candLower);
    const questionRelevance = Number(
      Math.min(
        1,
        activeDims.length > 0
          ? 0.55 * lexicalRecall + 0.45 * dimRes.score
          : lexicalRecall
      ).toFixed(4)
    );

    const tOverlap = computeTokenRecall(themeTokens, candTokens);
    const incidentRelevance = Number(
      Math.min(1, 0.5 * sel.contextualScore + 0.25 * tOverlap + 0.25).toFixed(4)
    );

    const combined = Number(
      (0.68 * questionRelevance + 0.32 * incidentRelevance).toFixed(4)
    );

    candidates.push({
      coordinate: coord,
      ...parsed,
      incidentId: sel.incidentId,
      isPrimarySupporting: true,
      score: combined,
      questionRelevance,
      incidentRelevance,
      matchedDimensions: dimRes.matchedDims,
      englishTranslation: sup.englishTranslation,
      teluguTranslation: sup.teluguTranslation,
    });
  }

  // 2. Semantically relevant verified shlokas from the local curated/comprehensive pool
  const pool = getVerifiedIncidentLayer().filter(
    (r) => !r.isGap && r.evidenceClass !== "sanskrit_corpus_sarga"
  );

  const isRecitationOrRamayanaMeritQuery = /\b(recit|listen(?:ing)?\s+(?:to\s+)?(?:the\s+)?ramayana|reading\s+ramayana|phalashruti|merit\s+of\s+reading)\b/i.test(
    rawQuery
  );

  for (const rec of pool) {
    // Exclude closing Phalashruti verse (7.111.11) from general life-problem Top-3 slots
    // unless it is the primary selected incident or the query asks about reciting/listening to Ramayana
    if (
      rec.incidentId === "EVT_UTTARA_111" &&
      rec.incidentId !== sel.incidentId &&
      !isRecitationOrRamayanaMeritQuery
    ) {
      continue;
    }

    const evList =
      rec.supportingShlokaEvidence && rec.supportingShlokaEvidence.length > 0
        ? rec.supportingShlokaEvidence.map((ev) => ({
            ref: ev.ref,
            en: ev.englishTranslation || rec.englishTranslation,
            te: ev.teluguTranslation || rec.teluguTranslation,
          }))
        : (rec.exactShlokaReferences || []).map((ref) => ({
            ref,
            en: rec.englishTranslation,
            te: rec.teluguTranslation,
          }));

    for (const ev of evList) {
      const parsed = parseCoordinate(ev.ref, rec.kandaNumber);
      if (!parsed) continue;
      // Strict same-Kanda, same-Sarga restriction
      if (parsed.kandaNumber !== authKanda || parsed.sargaNumber !== authSarga) continue;

      const coord = `${parsed.kandaNumber}.${parsed.sargaNumber}.${parsed.shlokaNumber}`;
      const candText = [
        rec.actualSituation,
        ev.en || rec.englishTranslation,
        (rec.valuesOrPrinciples || []).join(" "),
        (rec.contextualInterpretations || []).join(" "),
        Array.isArray(rec.relevantHumanSituation)
          ? rec.relevantHumanSituation.join(" ")
          : rec.relevantHumanSituation || "",
        (rec.charactersInvolved || []).join(" "),
      ].join(" ");
      const candLower = candText.toLowerCase();
      const candTokens = tokenize(candText);

      const lexicalRecall = computeTokenRecall(queryTokens, candTokens);
      const dimRes = scoreDimensions(activeDims, candLower);
      const questionRelevance = Number(
        Math.min(
          1,
          activeDims.length > 0
            ? 0.55 * lexicalRecall + 0.45 * dimRes.score
            : lexicalRecall
        ).toFixed(4)
      );

      const tOverlap = computeTokenRecall(themeTokens, candTokens);
      const sameKandaBonus = rec.kanda === sel.kanda ? 0.1 : 0;
      const isSameIncBonus = rec.incidentId === sel.incidentId ? 0.25 : 0;
      const incidentRelevance = Number(
        Math.min(1, 0.65 * tOverlap + sameKandaBonus + isSameIncBonus).toFixed(4)
      );

      const combined = Number(
        (0.68 * questionRelevance + 0.32 * incidentRelevance).toFixed(4)
      );

      candidates.push({
        coordinate: coord,
        ...parsed,
        incidentId: rec.incidentId,
        isPrimarySupporting: rec.incidentId === sel.incidentId,
        score: Math.max(0.18, combined),
        questionRelevance,
        incidentRelevance,
        matchedDimensions: dimRes.matchedDims,
        englishTranslation: ev.en,
        teluguTranslation: ev.te,
      });
    }
  }

  // 3. Progressive same-Sarga corpus fallback: evaluate all verified verses in (authKanda, authSarga)
  // so that whenever >= 3 distinct verified verses exist in this Sarga, 3 are selected
  // (strongest semantic matches first, followed by thematic and partial same-Sarga matches).
  const candidateCoords = new Set(candidates.map((c) => c.coordinate));
  const sargaVerses = listSargaShlokas(authKanda, authSarga);
  for (const sv of sargaVerses) {
    const coord = `${authKanda}.${authSarga}.${sv.shloka}`;
    if (candidateCoords.has(coord)) continue;

    const breakdown = explainShlokaWordByWord(sv.originalSanskrit, sv.iast, "", coord);
    const knownWords = breakdown.words
      .filter((w) => w.confidence !== "unknown" && !/meaning not in local lexicon/i.test(w.meaning))
      .map((w) => `${w.iast} ${w.meaning}`)
      .join(" ");

    const candText = `${sv.englishTranslation || ""} ${knownWords} ${themeText}`;
    const candLower = candText.toLowerCase();
    const candTokens = tokenize(candText);

    const lexicalRecall = computeTokenRecall(queryTokens, candTokens);
    const dimRes = scoreDimensions(activeDims, candLower);
    const questionRelevance = Number(
      Math.min(
        1,
        activeDims.length > 0
          ? 0.55 * lexicalRecall + 0.45 * dimRes.score
          : lexicalRecall
      ).toFixed(4)
    );
    const tOverlap = computeTokenRecall(themeTokens, candTokens);
    const incidentRelevance = Number(Math.min(0.45, 0.25 + 0.20 * tOverlap).toFixed(4));
    const combined = Number(
      Math.max(0.08, Math.min(0.47, 0.68 * questionRelevance + 0.32 * incidentRelevance)).toFixed(4)
    );

    candidates.push({
      coordinate: coord,
      kandaNumber: authKanda,
      sargaNumber: authSarga,
      shlokaNumber: sv.shloka,
      incidentId: `CORPUS_${authKanda}_${authSarga}_${sv.shloka}`,
      isPrimarySupporting: false,
      score: combined,
      questionRelevance,
      incidentRelevance,
      matchedDimensions: dimRes.matchedDims,
      englishTranslation: sv.englishTranslation,
      teluguTranslation: sv.teluguMeaning,
    });
  }

  // Sort highest combined question-centric score first
  candidates.sort((a, b) => b.score - a.score);

  // Deduplicate strictly by coordinate and normalized Sanskrit (never by incidentId)
  const verifiedPool: Array<ShlokaCandidate & { verifiedSanskrit: string; verifiedKandaName: string }> = [];
  const seenCoords = new Set<string>();
  const seenSanskrit = new Set<string>();

  for (const cand of candidates) {
    if (cand.kandaNumber !== authKanda || cand.sargaNumber !== authSarga) continue;
    if (seenCoords.has(cand.coordinate)) continue;
    const verified = lookupVerifiedShloka(
      cand.kandaNumber,
      cand.sargaNumber,
      cand.shlokaNumber
    );
    if (!verified || !verified.originalSanskrit?.trim()) continue;
    const sktNorm = normalizeSanskritKey(verified.originalSanskrit);
    if (!sktNorm || seenSanskrit.has(sktNorm)) continue;

    seenCoords.add(cand.coordinate);
    seenSanskrit.add(sktNorm);
    verifiedPool.push({
      ...cand,
      verifiedSanskrit: verified.originalSanskrit.trim(),
      verifiedKandaName: verified.kandaName,
    });
  }

  // Secondary problem-dimension coverage: never overrides strong relevance (> 0.10 gap)
  const chosen: typeof verifiedPool = [];
  const coveredDimIds = new Set<string>();
  const remaining = [...verifiedPool];

  while (chosen.length < 3 && remaining.length > 0) {
    let pickIdx = 0;
    if (chosen.length > 0 && activeDims.length > 1) {
      const topScore = remaining[0].score;
      const diversityIdx = remaining.findIndex(
        (c) =>
          c.score >= topScore - 0.1 &&
          c.score >= 0.34 &&
          c.matchedDimensions.some((d) => !coveredDimIds.has(d.id))
      );
      if (diversityIdx >= 0) {
        pickIdx = diversityIdx;
      }
    }

    const [picked] = remaining.splice(pickIdx, 1);
    chosen.push(picked);
    for (const d of picked.matchedDimensions) {
      coveredDimIds.add(d.id);
    }
  }

  // Final display order: sort the selected 3 shlokas by original Shloka number ascending
  chosen.sort((a, b) => a.shlokaNumber - b.shlokaNumber);

  return chosen.map((cand, idx) => {
    const translations = buildLocalizedTranslations(
      cand.kandaNumber,
      cand.sargaNumber,
      cand.shlokaNumber,
      cand.englishTranslation,
      cand.teluguTranslation
    );

    const relevanceReason =
      cand.matchedDimensions.length > 0
        ? cand.matchedDimensions[0].reasonLabel
        : cand.isPrimarySupporting
        ? `Relevant to ${sel.kanda} incident & your question`
        : "Relevant to your question";

    return {
      rank: idx + 1,
      kandaName: KANDA_NAMES[cand.kandaNumber] || cand.verifiedKandaName,
      kandaNumber: cand.kandaNumber,
      sargaNumber: cand.sargaNumber,
      shlokaNumber: cand.shlokaNumber,
      coordinate: cand.coordinate,
      originalSanskrit: cand.verifiedSanskrit,
      relevanceScore: cand.score,
      questionRelevance: cand.questionRelevance,
      incidentRelevance: cand.incidentRelevance,
      relevanceLabel: getRelevanceLabel(cand.score),
      relevanceReason,
      matchedDimensions: cand.matchedDimensions.map((d) => d.id),
      englishMeaning: translations.englishMeaning,
      englishAvailable: translations.englishAvailable,
      teluguMeaning: translations.teluguMeaning,
      teluguAvailable: translations.teluguAvailable,
      localizedTranslations: translations.localizedTranslations,
    };
  });
}
