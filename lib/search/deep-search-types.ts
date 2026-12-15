import { QuestionUnderstanding } from "../nlp/question-understanding";
import { IntentProfile } from "../nlp/intent-profile";
import { VerifiedIncidentRecord } from "../phase2/incident-understanding";
import { TwelveDimensionRelevance } from "../phase2/relevance-analyzer";

export type RelationshipContext =
  | "father_child"
  | "mother_child"
  | "siblings"
  | "spouse"
  | "stepfamily"
  | "family_general"
  | "friendship"
  | "workplace_leadership"
  | "none";

export interface DeepQuestionProfile {
  originalQuestion: string;
  normalizedQuestion: string;
  language: "en" | "te_script" | "te_translit" | "mixed";
  mainProblem: string;
  actualSituation: string;
  underlyingMeaning: string;
  emotionalState: string[];
  peopleInvolved: string[];
  relationshipContext: RelationshipContext;
  conflictOrDifficulty: string;
  causeOfProblem: string;
  actionsTaken: string[];
  desiredOutcome: string;
  guidanceRequested: string;
  negativeConstraints: string[];
  baseUnderstanding: QuestionUnderstanding;
  intentProfile: IntentProfile;
}

export interface ExpandedSearchQuery {
  queryText: string;
  strategy:
    | "original"
    | "multilingual_normalized"
    | "core_problem"
    | "situation_description"
    | "meaning_paraphrase"
    | "relevant_actions"
    | "relevant_relationships"
    | "causes_consequences"
    | "human_experience"
    | "corpus_concepts"
    | "translit_normalized"
    | "semantic_frame"
    | "adaptive_second_pass";
  weight: number;
}

export interface KandaRetrievalStats {
  kandaNumber: number;
  kandaName: string;
  sargaCountIndexed: number;
  shlokaCountIndexed: number;
  queriesExecuted: number;
  candidatesFound: number;
  topBm25fScore: number;
}

export interface DeepCandidateProvenance {
  kanda: string;
  kandaNumber: number;
  sarga: string;
  queriesMatched: string[];
  methodsMatched: Array<"bm25f" | "tfidf" | "phrase" | "metadata" | "semantic_frame" | "e5_semantic" | "corpus_sarga">;
  originalRanks: Record<string, number>;
  fusionRank: number;
  rrfScore: number;
}

export interface DeepSearchCandidate {
  incident: VerifiedIncidentRecord;
  provenance: DeepCandidateProvenance;
  bm25fScore: number;
  tfidfScore: number;
  phraseScore: number;
  semanticE5Score: number;
  contextualScore: number;
  mlScore: number;
  relevanceClassification: "DIRECT_MATCH" | "STRONG_THEMATIC_MATCH" | "PARTIAL_MATCH" | "NO_MATCH";
  dimensions: TwelveDimensionRelevance;
  gatePassed: boolean;
  gateReasons: string[];
  contradictionFlags: string[];
}

export type NoMatchDiagnosticOutcome =
  | "NO_INCIDENT_AFTER_COMPREHENSIVE_SEARCH"
  | "INCIDENT_FOUND_INSUFFICIENT_EVIDENCE"
  | "CANDIDATE_REJECTED_BY_RANKING"
  | "CANDIDATE_FAILED_SOURCE_VERIFICATION"
  | "INCOMPLETE_SEARCH_OR_INDEXING"
  | "RETRIEVAL_MODEL_FAILED";

export interface DeepSearchDiagnostics {
  engineMode: "deep_search_v2" | "legacy_fallback";
  allSevenKandasSearched: boolean;
  totalSargasIndexed: number;
  totalShlokasIndexed: number;
  expandedQueries: ExpandedSearchQuery[];
  kandaStats: KandaRetrievalStats[];
  semanticModelId: string;
  semanticModelAvailable: boolean;
  adaptiveSecondSearchTriggered: boolean;
  adaptiveReason?: string;
  totalUniqueCandidatesFused: number;
  topRerankedCandidates: Array<{
    incidentId: string;
    kanda: string;
    sarga: string;
    fusionRank: number;
    rrfScore: number;
    bm25fScore: number;
    semanticE5Score: number;
    mlScore: number;
    contextualScore: number;
    relevanceClassification: string;
    gatePassed: boolean;
    methodsMatched: string[];
  }>;
  noMatchDiagnostic?: NoMatchDiagnosticOutcome;
  candidateIncidentIds?: string[];
  channelContributions?: Record<string, number>;
  corpusSargaDiscovery?: Array<{
    kandaNumber: number;
    kandaName: string;
    sarga: string;
    sampleRef: string;
    shlokaCount: number;
    matchedDevanagariTerms: string[];
    evidenceClass: "sanskrit_corpus_sarga";
  }>;
}
