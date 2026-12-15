/**
 * Phase 3 — TypeScript Interfaces for Dynamic Answer Generation & UI
 */

import { QueryLanguage } from "../nlp/question-understanding";
import { Phase2RelevanceCategory } from "../phase2/contextual-ranker";
import { EvidenceVerificationStatus } from "../phase2/incident-understanding";

export type Phase3ResponseType =
  | "GUIDANCE"
  | "NO_MATCH"
  | "CLARIFICATION"
  | "FOLLOW_UP";

export interface Phase3UnderstoodSection {
  mainProblem: string;
  actualSituation: string;
  situationType?: string;
  mainConflict?: string;
  rootCause: string; // "Not specified in your question" if absent
  emotionalContext: string[];
  peopleInvolved: string[];
  userActions: string[];
  expectedOutcome: string;
  expectedGuidance?: string;
  contextualDetails?: string[];
  guidanceSeeking: string;
  missingInformation: string[];
}

export interface Phase3RelevantShloka {
  rank: number;
  kandaName: string;
  kandaNumber: number;
  sargaNumber: number;
  shlokaNumber: number;
  coordinate: string;
  originalSanskrit: string;
  relevanceScore: number;
  questionRelevance?: number;
  incidentRelevance?: number;
  relevanceLabel: string;
  relevanceReason?: string;
  matchedDimensions?: string[];
  englishMeaning: string;
  englishAvailable: boolean;
  teluguMeaning: string;
  teluguAvailable: boolean;
  localizedTranslations?: Record<string, { translation: string; available: boolean }>;
}

export interface Phase3IncidentCard {
  rank: number;
  incidentId: string;
  incidentTitle: string;
  kandaName: string;
  sargaNumber: string;
  exactShlokaRef: string;
  relevanceClassification: Phase2RelevanceCategory;
  contextualScore: number;
  verificationStatus: EvidenceVerificationStatus;
  whatActuallyHappened: string;
  /** C. Complete chronological Ramayana story grounded in the local source */
  completeRelevantStory: string;
  charactersInvolved: string[];
  backgroundContext: string;
  importantActionsAndDecisions: string[];
  consequencesAndOutcome: string;
  originalSanskritShloka: string;
  iastTransliteration?: string;
  mostRelevantShlokas?: Phase3RelevantShloka[];
  englishMeaning: string;
  englishMeaningStatus: "Available (Verified)" | "Unavailable in local source";
  teluguMeaning: string;
  teluguMeaningStatus: "Available (Verified)" | "Unavailable in local source";
  translationProvenance?: string;
  wordByWordMeaning?: Array<{ devanagari: string; iast: string; role: string; meaning: string }>;
  /** Phase 6: Separate structured answer fields */
  evidenceClass?: "curated_verified" | "comprehensive_event" | "sanskrit_corpus_sarga";
  incidentContext?: string;
  explanation?: string;
  interpretation?: string;
  relevanceLimitations?: string[];
  contextualExplanation?: string;
  scripturalMessage?: string;
  storyContext?: string;
  modernLifeApplication?: string;
  connectionToUserSituation: string;
  limitationsOfComparison: string[];
  practicalLifeLesson: string;
  /** H. Practical Solution / Guidance clearly separating scripture from modern steps */
  practicalSolutionGuidance: {
    scripturalPrinciple: string;
    modernPracticalSteps: string[];
    limitationNote: string;
  };
}

export interface Phase3ConnectionExplanation {
  incidentId: string;
  incidentTitle: string;
  matchingPartOfUserProblem: string;
  supportingRamayanaEventOrDecision: string;
  whyRelevant: string;
  connectionType: "direct" | "thematic" | "partial";
  differingAspects: string[];
  whatCannotBeConcluded: string[];
}

export interface Phase3BestMatch {
  incidentId: string;
  incidentTitle: string;
  kandaAndSarga: string;
  shlokaRef: string;
  relevanceClassification: Phase2RelevanceCategory;
  whyBestMatch: string;
  consideredDimensions: {
    situationSimilarity: number;
    rootCauseRelevance: number;
    contextualRelevance: number;
    characterActionsAndDecisions: string;
    evidenceSupport: string;
    limitations: string[];
  };
}

export interface Phase3FinalGuidance {
  scripturalBasis: string;
  modernPracticalSuggestions: string[];
  separationNotice: string;
  mostImportantLesson: string;
  strongestMatchAndWhy: string;
  combinedLimitations: string[];
  teluguSummary?: string;
}

export interface Phase3Answer {
  responseType: Phase3ResponseType;
  detectedLanguage: QueryLanguage;
  /** Section A: Exact question submitted by the user */
  yourQuestion: string;
  /** Section B: What the system understood from Phase 1 */
  whatSystemUnderstood: Phase3UnderstoodSection;
  /** Section C: Up to 3 verified Ramayana incidents from Phase 2 */
  relevantIncidents: Phase3IncidentCard[];
  /** Section D: Mandatory per-incident connection explanation */
  explainTheConnection: Phase3ConnectionExplanation[];
  /** Section E: Single best match (null when no incident passes threshold) */
  bestMatch: Phase3BestMatch | null;
  /** Section F: Practical guidance separating scripture from modern advice */
  finalGuidance: Phase3FinalGuidance | null;
  /** Honest no-match / abstention message */
  noMatchMessage?: string;
  abstentionCategory?: "OUT_OF_DOMAIN" | "NOT_FOUND_IN_VALMIKI_SOURCE" | "INSUFFICIENT_EVIDENCE" | "NO_MATCH";
  /** Phase 5: Non-empty general guidance fallback clearly separated from Valmiki Ramayana evidence */
  generalGuidanceFallback?: {
    notice: string;
    isScripturalEvidence: false;
    steps: string[];
    limitation: string;
  };
  /** Single targeted clarifying question when input is too broad/ambiguous */
  clarificationQuestion?: string;
  /** Follow-up answer payload when responseType === "FOLLOW_UP" */
  followUpAnswer?: {
    followUpIntent: string;
    targetIncidentId?: string;
    replyText: string;
    referencedShlokas?: Array<{
      ref: string;
      sanskrit: string;
      englishMeaning: string;
      teluguMeaning: string;
    }>;
  };
  /** Pre-display 8-dimension response validation report */
  validationReport?: {
    passed: boolean;
    checks: Record<string, boolean>;
    issues: string[];
  };
  /** Deterministic 12-condition Exact Match & Multi-Tier Relevance Gate result */
  exactMatchGate?: {
    passed: boolean;
    shouldReturnGuidance?: boolean;
    finalClassification:
      | "EXACT_MATCH"
      | "SEMANTIC_MATCH"
      | "PARTIAL_MATCH"
      | "THEMATIC_MATCH"
      | "NO_MATCH"
      | "CLARIFICATION"
      | "OUT_OF_DOMAIN";
    /** Phase 5 progressive 5-level + abstention classification */
    connectionTier?:
      | "DIRECT_MATCH"
      | "SEMANTIC_MATCH"
      | "PARTIAL_MATCH"
      | "THEMATIC_MATCH"
      | "WEAK_THEMATIC_MATCH"
      | "NO_VERIFIED_CONNECTION";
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
    internalCandidateLabel: "DIRECT_CANDIDATE" | "THEMATIC_CANDIDATE" | "WEAK_CANDIDATE" | "REJECTED_CANDIDATE";
    checks: Record<string, boolean>;
    failedConditions: string[];
    internalCandidateSummary?: {
      incidentId: string;
      incidentTitle: string;
      relevanceClassification: string;
      contextualScore: number;
      shlokaRef: string;
    };
  };
}
