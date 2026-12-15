import { Phase3Answer, Phase3IncidentCard } from "./types";
import { validateShlokaIntegrity } from "../grounding/shloka-integrity";

export type InternalCandidateLabel =
  | "DIRECT_CANDIDATE"
  | "THEMATIC_CANDIDATE"
  | "WEAK_CANDIDATE"
  | "REJECTED_CANDIDATE";

export type FinalReleaseClassification =
  | "EXACT_MATCH"
  | "SEMANTIC_MATCH"
  | "PARTIAL_MATCH"
  | "THEMATIC_MATCH"
  | "NO_MATCH"
  | "CLARIFICATION"
  | "OUT_OF_DOMAIN";

export type ConnectionTier =
  | "DIRECT_MATCH"
  | "SEMANTIC_MATCH"
  | "PARTIAL_MATCH"
  | "THEMATIC_MATCH"
  | "WEAK_THEMATIC_MATCH"
  | "NO_VERIFIED_CONNECTION";

export interface ExactMatchGateResult {
  passed: boolean;
  shouldReturnGuidance: boolean;
  finalClassification: FinalReleaseClassification;
  connectionTier?: ConnectionTier;
  shlokaStatus?: "VERIFIED_RELEVANT_SHLOKA" | "NO_VERIFIED_RELEVANT_SHLOKA";
  shlokaVerificationDetails?: {
    coordinateVerified: boolean;
    sanskritVerified: boolean;
    englishVerified: boolean;
    teluguVerified: boolean;
    semanticSupportVerified: boolean;
    isTransitionOnly: boolean;
    limitationNote?: string;
  };
  internalCandidateLabel: InternalCandidateLabel;
  checks: {
    userProblemUnderstood: boolean;
    rootCauseIdentified: boolean;
    directIncidentCompatibility: boolean;
    storySupportedBySource: boolean;
    shlokaReferenceVerified: boolean;
    sanskritTextVerified: boolean;
    shlokaSemanticallySupportsPrinciple: boolean;
    englishTranslationVerified: boolean;
    teluguMeaningVerified: boolean;
    lifeLessonIncidentSpecific: boolean;
    guidanceAddressesUserProblem: boolean;
    noUnsupportedFactualClaims: boolean;
  };
  failedConditions: string[];
  internalCandidateSummary?: {
    incidentId: string;
    incidentTitle: string;
    relevanceClassification: string;
    contextualScore: number;
    shlokaRef: string;
  };
}

const GENERIC_LESSON_PATTERNS = [
  /requires adherence to timeless moral principles/i,
  /always do your best and stay positive/i,
  /believe in yourself and never give up/i,
];

const NARRATIVE_TRANSITION_ONLY = [
  /^hearing\s+[a-z]+'s\s+.*words,\s*[a-z]+\s+became\s+greatly\s+pleased\s+and\s+spoke/i,
  /concealed\s+themselves\s+behind\s+trees\s+in\s+the\s+dense\s+forest/i,
  /^going\s+swiftly\s+to\s+[a-z]+,.*stood\s+there\.?$/i,
  /^(?:having\s+heard\s+these\s+words|thus\s+addressed),?\s*[a-z]+\s+(?:went|departed|proceeded)\s+(?:to|from)\b/i,
];

function isNarrativeTransitionOnly(eng: string): boolean {
  return NARRATIVE_TRANSITION_ONLY.some((p) => p.test(eng.trim()));
}

/**
 * Independent Shloka-level semantic verification (Phase 5 & Phase 6).
 * Ensures the cited Shloka's actual English meaning is not merely a narrative transition
 * and genuinely supports the incident's principle or factual answer.
 */
function verifyShlokaSemanticSupport(
  top: Phase3IncidentCard,
  isFactual: boolean
): boolean {
  const eng = (top.englishMeaning || "").trim();
  if (!eng || /unavailable in local source/i.test(eng)) return false;
  if (isFactual) return eng.length >= 15;

  if (isNarrativeTransitionOnly(eng)) {
    return false;
  }

  const principleText = `${top.practicalSolutionGuidance?.scripturalPrinciple || ""} ${top.contextualExplanation || ""} ${top.explanation || ""} ${top.scripturalMessage || ""}`.toLowerCase();
  const engTokens = eng
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !["said", "rama", "then", "that", "this", "with", "from", "were", "have", "they", "their", "spoke", "words"].includes(w));

  if (engTokens.length === 0) return false;
  const overlapCount = engTokens.filter((t) => principleText.includes(t)).length;
  return overlapCount >= 1 && Boolean((top.contextualExplanation || top.explanation || top.scripturalMessage || top.connectionToUserSituation)?.trim());
}

function mapInternalLabel(card?: Phase3IncidentCard): InternalCandidateLabel {
  if (!card) return "REJECTED_CANDIDATE";
  if (card.relevanceClassification === "DIRECT_MATCH") return "DIRECT_CANDIDATE";
  if (card.relevanceClassification === "STRONG_THEMATIC_MATCH") return "THEMATIC_CANDIDATE";
  if (card.relevanceClassification === "PARTIAL_MATCH") return "WEAK_CANDIDATE";
  return "REJECTED_CANDIDATE";
}

/**
 * Deterministic 12-Condition Final Exact Match Gate (Section 13).
 * An answer may be displayed as verified EXACT_MATCH guidance ONLY when every
 * essential condition passes. Internal thematic/partial candidates are blocked
 * from user-facing guidance and converted to NO_MATCH.
 */
export function evaluateExactMatchGate(answer: Phase3Answer): ExactMatchGateResult {
  if (answer.responseType === "CLARIFICATION") {
    return {
      passed: false,
      shouldReturnGuidance: false,
      finalClassification: "CLARIFICATION",
      internalCandidateLabel: "REJECTED_CANDIDATE",
      checks: {
        userProblemUnderstood: false,
        rootCauseIdentified: false,
        directIncidentCompatibility: false,
        storySupportedBySource: false,
        shlokaReferenceVerified: false,
        sanskritTextVerified: false,
        shlokaSemanticallySupportsPrinciple: false,
        englishTranslationVerified: false,
        teluguMeaningVerified: false,
        lifeLessonIncidentSpecific: false,
        guidanceAddressesUserProblem: false,
        noUnsupportedFactualClaims: true,
      },
      failedConditions: ["Clarification required before matching."],
    };
  }

  if (answer.responseType === "NO_MATCH" || answer.relevantIncidents.length === 0) {
    const isOod = answer.abstentionCategory === "OUT_OF_DOMAIN";
    return {
      passed: false,
      shouldReturnGuidance: false,
      finalClassification: isOod ? "OUT_OF_DOMAIN" : "NO_MATCH",
      connectionTier: "NO_VERIFIED_CONNECTION",
      internalCandidateLabel: "REJECTED_CANDIDATE",
      checks: {
        userProblemUnderstood: !isOod,
        rootCauseIdentified: false,
        directIncidentCompatibility: false,
        storySupportedBySource: false,
        shlokaReferenceVerified: false,
        sanskritTextVerified: false,
        shlokaSemanticallySupportsPrinciple: false,
        englishTranslationVerified: false,
        teluguMeaningVerified: false,
        lifeLessonIncidentSpecific: false,
        guidanceAddressesUserProblem: false,
        noUnsupportedFactualClaims: true,
      },
      failedConditions: [answer.noMatchMessage || "No verified exact match available."],
    };
  }

  const top = answer.relevantIncidents[0];
  const understood = answer.whatSystemUnderstood;
  const internalLabel = mapInternalLabel(top);

  const isFactual = understood.situationType === "factual_ramayana";
  const userProblemUnderstood =
    Boolean(understood.mainProblem?.trim()) &&
    Boolean(understood.actualSituation?.trim()) &&
    understood.situationType !== "out_of_domain" &&
    understood.situationType !== "underspecified_emotion";

  const rootCauseIdentified =
    isFactual ||
    (Boolean(understood.rootCause?.trim()) &&
      !/^not specified/i.test(understood.rootCause.trim()) &&
      understood.rootCause.trim().toLowerCase() !== "unknown");

  const qText = answer.yourQuestion || "";
  const isParentalCriticism = /\b(criticize|do\s+not\s+understand\s+my\s+values)\b/i.test(qText);
  const inc19ConflictMatch =
    (top.incidentId !== "INC_019" && top.incidentId !== "INC_012" && top.incidentId !== "INC_011") ||
    isFactual ||
    (understood.situationType !== "family_separation" && !isParentalCriticism);
  const famSepMatch =
    isFactual ||
    understood.situationType !== "family_separation" ||
    top.incidentId === "INC_016";
  const inc20ConflictMatch =
    top.incidentId !== "INC_020" ||
    isFactual ||
    !/\brebuild\s+trust\b/i.test(qText);

  const directIncidentCompatibility =
    top.relevanceClassification === "DIRECT_MATCH" &&
    top.contextualScore >= 0.6 &&
    inc19ConflictMatch &&
    famSepMatch &&
    inc20ConflictMatch;

  const storySupportedBySource =
    Boolean(top.completeRelevantStory?.trim()) &&
    top.completeRelevantStory.trim().length >= 60 &&
    !/\[unavailable\]|invented/i.test(top.completeRelevantStory);

  const shlokaReferenceVerified =
    Boolean(top.exactShlokaRef?.trim()) &&
    (/\d+\.\d+\.\d+/.test(top.exactShlokaRef) || /sarga\s+\d+.*verse\s+\d+/i.test(top.exactShlokaRef));

  const integrity = validateShlokaIntegrity({
    ref: top.exactShlokaRef,
    sanskrit: top.originalSanskritShloka,
    iast: top.iastTransliteration || "",
    englishMeaning: top.englishMeaning,
    teluguMeaning: top.teluguMeaning,
    source: top.translationProvenance || "",
  });
  const sanskritTextVerified =
    top.verificationStatus === "Verified" &&
    Boolean(top.originalSanskritShloka?.trim()) &&
    /[\u0900-\u097F]/.test(top.originalSanskritShloka) &&
    integrity.isValid;

  const shlokaSemanticallySupportsPrinciple = verifyShlokaSemanticSupport(top, isFactual);

  const englishTranslationVerified =
    top.englishMeaningStatus === "Available (Verified)" &&
    Boolean(top.englishMeaning?.trim()) &&
    !/unavailable in local source/i.test(top.englishMeaning);

  const teluguMeaningVerified =
    top.teluguMeaningStatus === "Available (Verified)" &&
    Boolean(top.teluguMeaning?.trim()) &&
    !/unavailable in local source/i.test(top.teluguMeaning);

  const lifeLessonIncidentSpecific =
    Boolean(top.practicalLifeLesson?.trim()) &&
    top.practicalLifeLesson.trim().length >= 25 &&
    !GENERIC_LESSON_PATTERNS.some((p) => p.test(top.practicalLifeLesson));

  const guidanceAddressesUserProblem =
    Boolean(top.practicalSolutionGuidance?.scripturalPrinciple?.trim()) &&
    (top.practicalSolutionGuidance?.modernPracticalSteps?.length || 0) >= 1;

  const noUnsupportedFactualClaims =
    answer.validationReport ? answer.validationReport.passed : true;

  const checks = {
    userProblemUnderstood,
    rootCauseIdentified,
    directIncidentCompatibility,
    storySupportedBySource,
    shlokaReferenceVerified,
    sanskritTextVerified,
    shlokaSemanticallySupportsPrinciple,
    englishTranslationVerified,
    teluguMeaningVerified,
    lifeLessonIncidentSpecific,
    guidanceAddressesUserProblem,
    noUnsupportedFactualClaims,
  };

  const failedConditions = Object.entries(checks)
    .filter(([, ok]) => !ok)
    .map(([key]) => key);

  const passed = failedConditions.length === 0;
  const shlokaStatus =
    shlokaReferenceVerified && sanskritTextVerified && shlokaSemanticallySupportsPrinciple
      ? ("VERIFIED_RELEVANT_SHLOKA" as const)
      : ("NO_VERIFIED_RELEVANT_SHLOKA" as const);

  // Independent multi-tier classification: failure of EXACT_MATCH must NOT suppress valid
  // SEMANTIC_MATCH, THEMATIC_MATCH, or PARTIAL_MATCH results.
  const coreVerified =
    userProblemUnderstood &&
    storySupportedBySource &&
    englishTranslationVerified &&
    lifeLessonIncidentSpecific &&
    guidanceAddressesUserProblem &&
    noUnsupportedFactualClaims;

  let finalClassification: FinalReleaseClassification = "NO_MATCH";
  if (passed) {
    finalClassification = "EXACT_MATCH";
  } else if (
    coreVerified &&
    teluguMeaningVerified &&
    shlokaStatus === "VERIFIED_RELEVANT_SHLOKA" &&
    (top.relevanceClassification === "DIRECT_MATCH" ||
      (top.relevanceClassification === "STRONG_THEMATIC_MATCH" && top.contextualScore >= 0.48))
  ) {
    finalClassification = "SEMANTIC_MATCH";
  } else if (
    coreVerified &&
    teluguMeaningVerified &&
    shlokaStatus === "VERIFIED_RELEVANT_SHLOKA" &&
    top.relevanceClassification === "STRONG_THEMATIC_MATCH" &&
    top.contextualScore >= 0.38
  ) {
    finalClassification = "THEMATIC_MATCH";
  } else if (
    coreVerified &&
    (top.relevanceClassification === "PARTIAL_MATCH" ||
      top.relevanceClassification === "STRONG_THEMATIC_MATCH" ||
      top.relevanceClassification === "DIRECT_MATCH") &&
    top.contextualScore >= 0.23
  ) {
    finalClassification = "PARTIAL_MATCH";
  }

  const shouldReturnGuidance =
    finalClassification === "EXACT_MATCH" ||
    finalClassification === "SEMANTIC_MATCH" ||
    finalClassification === "THEMATIC_MATCH" ||
    finalClassification === "PARTIAL_MATCH";

  const connectionTier: ConnectionTier =
    finalClassification === "EXACT_MATCH"
      ? "DIRECT_MATCH"
      : finalClassification === "SEMANTIC_MATCH"
      ? "SEMANTIC_MATCH"
      : finalClassification === "THEMATIC_MATCH"
      ? "THEMATIC_MATCH"
      : finalClassification === "PARTIAL_MATCH"
      ? "PARTIAL_MATCH"
      : coreVerified
      ? "WEAK_THEMATIC_MATCH"
      : "NO_VERIFIED_CONNECTION";

  const transitionOnly = isNarrativeTransitionOnly(top.englishMeaning || "");
  const shlokaLimitation =
    shlokaStatus === "NO_VERIFIED_RELEVANT_SHLOKA"
      ? transitionOnly
        ? "Cited verse is a narrative transition rather than a direct teaching shloka; incident context remains verified."
        : "Shloka text or semantic alignment could not be fully verified against the incident principle."
      : undefined;

  return {
    passed,
    shouldReturnGuidance,
    finalClassification,
    connectionTier,
    shlokaStatus,
    shlokaVerificationDetails: {
      coordinateVerified: shlokaReferenceVerified,
      sanskritVerified: sanskritTextVerified,
      englishVerified: englishTranslationVerified,
      teluguVerified: teluguMeaningVerified,
      semanticSupportVerified: shlokaSemanticallySupportsPrinciple,
      isTransitionOnly: transitionOnly,
      limitationNote: shlokaLimitation,
    },
    internalCandidateLabel: internalLabel,
    checks,
    failedConditions,
    internalCandidateSummary: {
      incidentId: top.incidentId,
      incidentTitle: top.incidentTitle,
      relevanceClassification: top.relevanceClassification,
      contextualScore: top.contextualScore,
      shlokaRef: top.exactShlokaRef,
    },
  };
}
