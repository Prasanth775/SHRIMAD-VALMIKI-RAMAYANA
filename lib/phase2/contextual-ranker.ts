/**
 * Phase 2 — 4-Tier Relevance Classification & Transparent Contextual Ranking Engine
 *
 * Classifies every candidate incident into one of four categories:
 * - DIRECT_MATCH
 * - STRONG_THEMATIC_MATCH
 * - PARTIAL_MATCH
 * - UNRELATED
 *
 * Rules:
 * - Never promote PARTIAL_MATCH to DIRECT_MATCH.
 * - Never promote UNRELATED to a relevant result.
 * - Similar emotions alone are NOT sufficient evidence.
 * - Similar keywords alone are NOT sufficient evidence.
 * - Transparent rule-based contextual scoring (no ML trained on Q&A data or synthetic labels).
 * - Returns 0, 1, 2, or 3 incidents — NEVER forces 3 results.
 * - No arbitrary confidence percentages.
 */

import { QuestionUnderstanding } from "../nlp/question-understanding";
import { IntentProfile, computeIntentIncidentScore } from "../nlp/intent-profile";
import { RetrievedCandidate } from "./dynamic-retrieval";
import { TwelveDimensionRelevance } from "./relevance-analyzer";
import { evaluateIncidentEvidenceGate } from "./incident-evidence";

export type Phase2RelevanceCategory =
  | "DIRECT_MATCH"
  | "STRONG_THEMATIC_MATCH"
  | "PARTIAL_MATCH"
  | "UNRELATED";

export interface ClassifiedRankedCandidate {
  candidate: RetrievedCandidate;
  dimensions: TwelveDimensionRelevance;
  category: Phase2RelevanceCategory;
  contextualScore: number;
  classificationReason: string;
  whatMatches: string[];
  whatDoesNotMatch: string[];
  passesThreshold: boolean;
  rank: number;
}

// Separate calibrated thresholds per relevance category
const THRESHOLDS = {
  DIRECT_MATCH: 0.60,
  STRONG_THEMATIC_MATCH: 0.38,
  PARTIAL_MATCH: 0.23,
};

/**
 * Computes a transparent, rule-based contextual score from the 12 relevance dimensions
 * plus retrieval & intent-profile alignment (without arbitrary confidence percentages).
 */
function computeTransparentContextualScore(
  candidate: RetrievedCandidate,
  dim: TwelveDimensionRelevance,
  intentScore: number,
  hasSpecificFineIntent: boolean
): number {
  const coreMeaning =
    0.24 * dim.situationSimilarity +
    0.10 * dim.rootCauseSimilarity +
    0.14 * dim.contextSimilarity +
    0.08 * dim.emotionalSimilarity +
    0.08 * dim.characterActionRelevance +
    0.06 * dim.decisionSimilarity +
    0.05 * dim.consequenceSimilarity +
    0.07 * dim.outcomeRelevance +
    0.10 * dim.lifePrincipleRelevance +
    0.08 * dim.evidenceSupport;

  // Blend core meaning with intent-profile bridge (when a specific fine intent matched) and retrieval signal
  const raw = hasSpecificFineIntent
    ? 0.65 * coreMeaning + 0.20 * intentScore + 0.15 * candidate.scores.combinedRetrievalScore
    : 0.85 * coreMeaning + 0.15 * candidate.scores.combinedRetrievalScore;
  const penalized = raw - 0.55 * dim.contradictionPenalty - 0.20 * dim.missingContextPenalty;
  return Math.max(0, Math.min(1, Number(penalized.toFixed(4))));
}

/**
 * Classifies a candidate into DIRECT_MATCH, STRONG_THEMATIC_MATCH, PARTIAL_MATCH, or UNRELATED
 * with strict guardrails against keyword-only or emotion-only false positives.
 */
function classifyCandidate(
  understanding: QuestionUnderstanding,
  candidate: RetrievedCandidate,
  dim: TwelveDimensionRelevance,
  contextualScore: number,
  intentScore: number
): {
  category: Phase2RelevanceCategory;
  reason: string;
  whatMatches: string[];
  whatDoesNotMatch: string[];
} {
  const whatMatches = [...dim.positiveEvidence];
  const whatDoesNotMatch = [...dim.contradictions, ...dim.situationalLimits];

  // Hard reject on contradictions, gap incidents, or weak raw CORPUS_* passages
  if (dim.contradictionPenalty >= 0.45 || candidate.incident.isGap) {
    return {
      category: "UNRELATED",
      reason: dim.contradictions[0] || "Contradicts user situation or represents an unindexed gap.",
      whatMatches,
      whatDoesNotMatch,
    };
  }

  if (candidate.sourceOrigin === "corpus_sarga_group" && (contextualScore < 0.32 || dim.situationSimilarity < 0.15)) {
    return {
      category: "UNRELATED",
      reason: "Raw Sanskrit corpus passage lacks sufficient situational alignment and curated narrative.",
      whatMatches,
      whatDoesNotMatch,
    };
  }

  // Guardrail: emotions alone or keywords alone cannot produce DIRECT or STRONG_THEMATIC
  const hasSituationalOrPrincipleSubstance =
    dim.situationSimilarity >= 0.22 ||
    dim.contextSimilarity >= 0.25 ||
    dim.lifePrincipleRelevance >= 0.25 ||
    intentScore >= 0.45;

  if (!hasSituationalOrPrincipleSubstance) {
    if (
      contextualScore >= THRESHOLDS.PARTIAL_MATCH &&
      dim.emotionalSimilarity >= 0.5 &&
      (dim.situationSimilarity >= 0.14 || dim.lifePrincipleRelevance >= 0.16 || intentScore >= 0.28)
    ) {
      return {
        category: "PARTIAL_MATCH",
        reason: "Shares emotional tone with limited situational or principled alignment.",
        whatMatches,
        whatDoesNotMatch: [...whatDoesNotMatch, "Insufficient situational/root-cause correspondence."],
      };
    }
    return {
      category: "UNRELATED",
      reason: "Similar keywords or emotions alone are insufficient without situational or principled relevance.",
      whatMatches,
      whatDoesNotMatch,
    };
  }

  // Modern institutional & life-context queries (EN, Telugu script, Telugu transliteration) cannot be literally identical
  // to ancient events unless there is direct situational correspondence; otherwise classify as STRONG_THEMATIC_MATCH.
  const hasModernInstitution =
    /\b(exams?|examinations?|unemployed|unemployment|interviews?|salary|salaries|paycheck|corporate|manager|boss|director|colleagues?|batchmates?|classmates?|team\s+lead|office|workplace|career|college|university|faculty|professor|principal|administration|teacher|students?|business\s+ventures?|startup|loans?|debts?|mortgage|emis?|social\s+media|3\s*am|city|overseas|abroad|bribe|commission|safety\s+inspection|report|invoice|client|launch|deadlines?|shifts?|medical\s+debts?|work|study\s+routine|distractions?|phone|mobile|grandfather|grandmother|meeting|property|inheritance|rent|bills?|promotion|repeated\s+attempts?|failed\s+attempts?|udyoga|pariksha|appu|appulu|videshi|aasti|vivadam|aaphisu|prayatnam|gelupu|lancham|jeetham|onsite|routine)\b/i.test(
      understanding.originalQuestion
    ) ||
    /(?:ఉద్యోగ|పరీక్ష|అప్పు|విదేశీ|ఆస్తి|వివాదం|ఆఫీసు|మేనేజర్|బాస్|ప్రయత్నం|లంచం|జీతం|తాతయ్య|అనారోగ్యం|వైద్యం|నగర|ఒంటరి)/.test(
      understanding.originalQuestion
    );

  const evidenceGate = evaluateIncidentEvidenceGate(
    understanding,
    candidate.incident,
    dim,
    intentScore
  );

  // Incidents whose Valmiki context is a thematic parallel (never literal/direct equivalence) for modern life problems
  const THEMATIC_ONLY_FOR_LIFE_PROBLEMS = new Set([
    "INC_010",
    "INC_011",
    "INC_014",
    "INC_026",
    "INC_046",
    "INC_060",
    "EVT_BALA_002",
    "EVT_BALA_076",
  ]);
  const isThematicOnlyForLife =
    understanding.intent !== "FACTUAL_QUESTION" &&
    THEMATIC_ONLY_FOR_LIFE_PROBLEMS.has(candidate.incident.incidentId);

  if (
    evidenceGate.allEssentialPass &&
    !hasModernInstitution &&
    !isThematicOnlyForLife &&
    contextualScore >= THRESHOLDS.DIRECT_MATCH &&
    dim.situationSimilarity >= 0.45 &&
    dim.contextSimilarity >= 0.35 &&
    dim.contradictionPenalty === 0
  ) {
    return {
      category: "DIRECT_MATCH",
      reason: `Central human situation and context closely correspond to ${candidate.incident.kanda} Sarga ${candidate.incident.sarga}.`,
      whatMatches,
      whatDoesNotMatch,
    };
  }

  // Prevent general_life_confusion candidates from receiving STRONG_THEMATIC_MATCH
  // unless strong situation, conflict, and principle evidence all pass.
  const hasSpecificSituation =
    understanding.situationType !== "general_life_confusion" ||
    (isThematicOnlyForLife &&
      intentScore >= 0.45 &&
      contextualScore >= THRESHOLDS.DIRECT_MATCH &&
      dim.situationSimilarity >= 0.45 &&
      dim.contextSimilarity >= 0.35);

  if (
    evidenceGate.allEssentialPass &&
    hasSpecificSituation &&
    contextualScore >= THRESHOLDS.STRONG_THEMATIC_MATCH &&
    dim.contradictionPenalty < 0.20 &&
    (dim.situationSimilarity >= 0.24 || intentScore >= 0.45) &&
    (dim.lifePrincipleRelevance >= 0.20 || dim.characterActionRelevance >= 0.22 || intentScore >= 0.45) &&
    !(intentScore === 0 && dim.contextSimilarity < 0.20 && dim.situationSimilarity < 0.35)
  ) {
    return {
      category: "STRONG_THEMATIC_MATCH",
      reason: hasModernInstitution
        ? `Thematic parallel: modern context differs literally, but character actions, decisions, and dharma principles in ${candidate.incident.kanda} Sarga ${candidate.incident.sarga} directly illuminate the user's dilemma.`
        : `Actions, decisions, and ethical principles in ${candidate.incident.kanda} Sarga ${candidate.incident.sarga} provide a strong thematic parallel.`,
      whatMatches,
      whatDoesNotMatch,
    };
  }

  const hasPositiveSituationalAlignment =
    hasSpecificSituation ||
    dim.situationSimilarity >= 0.22 ||
    dim.lifePrincipleRelevance >= 0.25 ||
    intentScore >= 0.40;

  if (contextualScore >= THRESHOLDS.PARTIAL_MATCH && hasPositiveSituationalAlignment) {
    return {
      category: "PARTIAL_MATCH",
      reason: "Only a limited aspect of the user's situation aligns with this incident; not a complete solution.",
      whatMatches,
      whatDoesNotMatch: [...whatDoesNotMatch, "Partial alignment only — broader context differs."],
    };
  }

  return {
    category: "UNRELATED",
    reason: !evidenceGate.allEssentialPass
      ? evidenceGate.rejectionReasons[0] || "Failed multi-dimensional evidence gate."
      : "Below minimum contextual relevance threshold.",
    whatMatches,
    whatDoesNotMatch: !evidenceGate.allEssentialPass
      ? [...whatDoesNotMatch, ...evidenceGate.rejectionReasons]
      : whatDoesNotMatch,
  };
}

/**
 * Ranks and selects 0 to 3 genuinely relevant incidents.
 * Never forces 3 results and never promotes UNRELATED/weak matches.
 */
export function classifyAndRankCandidates(
  understanding: QuestionUnderstanding,
  intentProfile: IntentProfile,
  evaluatedCandidates: Array<{ candidate: RetrievedCandidate; dimensions: TwelveDimensionRelevance }>,
  maxResults = 3
): {
  allClassified: ClassifiedRankedCandidate[];
  selected: ClassifiedRankedCandidate[];
  rejected: ClassifiedRankedCandidate[];
} {
  const classified: ClassifiedRankedCandidate[] = evaluatedCandidates.map(({ candidate, dimensions }) => {
    const inc = candidate.incident;
    const intentScore = computeIntentIncidentScore(
      intentProfile,
      inc.sourceRecordId,
      inc.keywords,
      inc.backgroundContext
    );

    const contextualScore = computeTransparentContextualScore(
      candidate,
      dimensions,
      intentScore,
      intentProfile.fineProblemId !== "GENERAL_DISTRESS"
    );
    const { category, reason, whatMatches, whatDoesNotMatch } = classifyCandidate(
      understanding,
      candidate,
      dimensions,
      contextualScore,
      intentScore
    );

    const passesThreshold =
      dimensions.contradictionPenalty < 0.25 &&
      dimensions.lifePrincipleRelevance >= 0.22 &&
      dimensions.situationSimilarity >= 0.25 &&
      (category === "DIRECT_MATCH" || category === "STRONG_THEMATIC_MATCH");

    return {
      candidate,
      dimensions,
      category,
      contextualScore,
      classificationReason: reason,
      whatMatches,
      whatDoesNotMatch,
      passesThreshold,
      rank: 0,
    };
  });

  // Sort by category priority first (DIRECT > STRONG_THEMATIC > PARTIAL > UNRELATED), then contextualScore
  const tierWeight: Record<Phase2RelevanceCategory, number> = {
    DIRECT_MATCH: 3,
    STRONG_THEMATIC_MATCH: 2,
    PARTIAL_MATCH: 1,
    UNRELATED: 0,
  };

  classified.sort((a, b) => {
    if (tierWeight[b.category] !== tierWeight[a.category]) {
      return tierWeight[b.category] - tierWeight[a.category];
    }
    const aCurated = a.candidate.sourceOrigin === "incident_layer" ? 1 : 0;
    const bCurated = b.candidate.sourceOrigin === "incident_layer" ? 1 : 0;
    if (bCurated !== aCurated) {
      return bCurated - aCurated;
    }
    return b.contextualScore - a.contextualScore;
  });

  classified.forEach((c, idx) => {
    c.rank = idx + 1;
  });

  const passing = classified.filter((c) => c.passesThreshold && c.category !== "UNRELATED");
  const curatedPassing = passing.filter((c) => c.candidate.sourceOrigin === "incident_layer");
  // Never append raw CORPUS_* verse snippets as filler when curated Verified incidents already match
  const pool = curatedPassing.length > 0 ? curatedPassing : passing;

  // Prevent duplicate Shloka references or duplicate (kanda, sarga) in top results
  const selected: ClassifiedRankedCandidate[] = [];
  const seenRefs = new Set<string>();
  for (const cand of pool) {
    if (selected.length >= maxResults) break;
    const primaryRef = cand.candidate.incident.exactShlokaReferences[0] || cand.candidate.incident.incidentId;
    if (seenRefs.has(primaryRef)) continue;
    seenRefs.add(primaryRef);
    selected.push(cand);
  }

  const rejected = classified.filter((c) => !selected.includes(c));

  return { allClassified: classified, selected, rejected };
}
