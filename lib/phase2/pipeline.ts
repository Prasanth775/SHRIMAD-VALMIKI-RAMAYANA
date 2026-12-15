/**
 * Phase 2 — Modular Dynamic Retrieval, Relevance, Ranking & Verification Pipeline
 *
 * Implements the complete Section 11 flow:
 * User Question
 *   → Phase 1 NLP Question Understanding (situation, emotion, context, intent)
 *   → Semantic Concept Extraction
 *   → Seven Kanda Dynamic Retrieval (BM25, TF-IDF, N-gram, Phrase, Fuzzy, Concept, Context)
 *   → Incident Grouping & Duplicate Removal
 *   → 12-Dimension Contextual Relevance Analysis + Contradiction Detection
 *   → 4-Tier Relevance Classification & Transparent Contextual Ranking
 *   → Threshold Filtering (0–3 incidents; never forces 3)
 *   → Strict Source Verification against 7 Kanda JSONs
 *   → Source-Grounded Explanation & Evidence Output
 */

import {
  parseQuestion,
  checkOutOfDomain,
  checkAmbiguous,
  checkNotInValmikiSource,
  QuestionUnderstanding,
} from "../nlp/question-understanding";
import { extractIntentProfile, IntentProfile } from "../nlp/intent-profile";
import {
  extractRetrievalConcepts,
  retrieveCandidatesAcrossSevenKandas,
  RetrievedCandidate,
} from "./dynamic-retrieval";
import { analyzeMeaningRelevance, TwelveDimensionRelevance } from "./relevance-analyzer";
import {
  classifyAndRankCandidates,
  ClassifiedRankedCandidate,
} from "./contextual-ranker";
import {
  verifyIncidentAgainstSource,
  SourceVerificationReport,
} from "./source-verification";
import {
  buildSourceGroundedExplanation,
  SourceGroundedExplanation,
} from "./explanation-engine";
import { validateCandidateEndToEnd } from "./cross-validation";

export interface Phase2SelectedIncident {
  rank: number;
  incidentId: string;
  kanda: string;
  sarga: string;
  shlokaRefs: string[];
  relevanceCategory: ClassifiedRankedCandidate["category"];
  contextualScore: number;
  classificationReason: string;
  verificationStatus: SourceVerificationReport["status"];
  verificationReport: SourceVerificationReport;
  dimensions: TwelveDimensionRelevance;
  explanation: SourceGroundedExplanation;
}

export interface Phase2PipelineOutput {
  query: string;
  status: "COMPLETED" | "ABSTAINED" | "OUT_OF_DOMAIN" | "AMBIGUOUS" | "INVALID_INPUT";
  understanding: QuestionUnderstanding | null;
  intentProfile: IntentProfile | null;
  extractedConcepts: string[];
  totalCandidatesRetrieved: number;
  kandasSearched: string[];
  selectedIncidents: Phase2SelectedIncident[];
  rejectedCandidatesCount: number;
  rejectedSummary: Array<{
    incidentId: string;
    category: string;
    reason: string;
    verificationStatus?: string;
  }>;
  abstentionCategory?: "OUT_OF_DOMAIN" | "NOT_FOUND_IN_VALMIKI_SOURCE" | "INSUFFICIENT_EVIDENCE" | "NO_MATCH";
  abstentionReason?: string;
}

const ALL_SEVEN_KANDAS = [
  "Bala Kanda",
  "Ayodhya Kanda",
  "Aranya Kanda",
  "Kishkindha Kanda",
  "Sundara Kanda",
  "Yuddha Kanda",
  "Uttara Kanda",
];

/**
 * Executes the full Phase 2 dynamic retrieval, matching, ranking, and verification pipeline.
 */
export function runPhase2Pipeline(
  rawQuery: string,
  options: { maxResults?: number; includeCorpusGroups?: boolean } = {}
): Phase2PipelineOutput {
  const query = (rawQuery || "").trim();
  const maxResults = Math.min(3, Math.max(1, options.maxResults ?? 3));

  if (!query || query.length < 2) {
    return {
      query: rawQuery || "",
      status: "INVALID_INPUT",
      understanding: null,
      intentProfile: null,
      extractedConcepts: [],
      totalCandidatesRetrieved: 0,
      kandasSearched: [],
      selectedIncidents: [],
      rejectedCandidatesCount: 0,
      rejectedSummary: [],
      abstentionReason: "Question is empty or too short to process.",
    };
  }

  if (checkOutOfDomain(query)) {
    const parsed = parseQuestion(query);
    return {
      query,
      status: "OUT_OF_DOMAIN",
      understanding: parsed.understanding || null,
      intentProfile: extractIntentProfile(query),
      extractedConcepts: [],
      totalCandidatesRetrieved: 0,
      kandasSearched: [],
      selectedIncidents: [],
      rejectedCandidatesCount: 0,
      rejectedSummary: [],
      abstentionCategory: "OUT_OF_DOMAIN",
      abstentionReason: "Question is outside the Valmiki Ramayana guidance domain.",
    };
  }

  const notInValmikiReason = checkNotInValmikiSource(query);
  if (notInValmikiReason) {
    const parsed = parseQuestion(query);
    return {
      query,
      status: "ABSTAINED",
      understanding: parsed.understanding || null,
      intentProfile: extractIntentProfile(query),
      extractedConcepts: [],
      totalCandidatesRetrieved: 0,
      kandasSearched: ALL_SEVEN_KANDAS,
      selectedIncidents: [],
      rejectedCandidatesCount: 0,
      rejectedSummary: [],
      abstentionCategory: "NOT_FOUND_IN_VALMIKI_SOURCE",
      abstentionReason: notInValmikiReason,
    };
  }

  if (checkAmbiguous(query)) {
    const parsed = parseQuestion(query);
    return {
      query,
      status: "AMBIGUOUS",
      understanding: parsed.understanding || null,
      intentProfile: extractIntentProfile(query),
      extractedConcepts: [],
      totalCandidatesRetrieved: 0,
      kandasSearched: [],
      selectedIncidents: [],
      rejectedCandidatesCount: 0,
      rejectedSummary: [],
      abstentionCategory: "INSUFFICIENT_EVIDENCE",
      abstentionReason: "Question is too vague or underspecified to retrieve a meaningful Ramayana incident.",
    };
  }

  // 1. Phase 1 NLP Question Understanding & IntentProfile
  const parsed = parseQuestion(query);
  const understanding = parsed.understanding!;
  const sitContext =
    understanding.situationType &&
    understanding.situationType !== "general_life_confusion" &&
    understanding.situationType !== "out_of_domain" &&
    understanding.situationType !== "underspecified_emotion"
      ? `${understanding.actualProblem || ""} ${understanding.expectedGuidance || ""}`
      : "";
  const intentProfile = extractIntentProfile(`${query} ${parsed.normalized || ""} ${sitContext}`.trim());
  const extractedConcepts = extractRetrievalConcepts(understanding);

  // 2. Dynamic Seven-Kanda Retrieval (all 7 Kandas searched)
  const candidates: RetrievedCandidate[] = retrieveCandidatesAcrossSevenKandas(
    query,
    understanding,
    { maxCandidates: 20, includeCorpusGroups: options.includeCorpusGroups ?? true }
  );

  if (candidates.length === 0) {
    return {
      query,
      status: "ABSTAINED",
      understanding,
      intentProfile,
      extractedConcepts,
      totalCandidatesRetrieved: 0,
      kandasSearched: ALL_SEVEN_KANDAS,
      selectedIncidents: [],
      rejectedCandidatesCount: 0,
      rejectedSummary: [],
      abstentionReason: "No relevant incident candidates were retrieved across the Seven Kandas.",
    };
  }

  // 3. 12-Dimension Meaning-Based Relevance Analysis
  const evaluated = candidates.map((candidate) => ({
    candidate,
    dimensions: analyzeMeaningRelevance(understanding, intentProfile, candidate),
  }));

  // 4. 4-Tier Classification & Transparent Contextual Ranking (fetch up to 6 passing so cross-validation can fall back)
  const { selected, rejected } = classifyAndRankCandidates(
    understanding,
    intentProfile,
    evaluated,
    Math.max(maxResults, 6)
  );

  // 5. Strict Source Verification, Explanation Generation & End-to-End Cross-Validation
  const verifiedSelected: Phase2SelectedIncident[] = [];
  const rejectedSummary: Phase2PipelineOutput["rejectedSummary"] = rejected.map((r) => ({
    incidentId: r.candidate.incident.incidentId,
    category: r.category,
    reason: r.classificationReason,
  }));

  for (const sel of selected) {
    if (verifiedSelected.length >= maxResults) break;
    const verificationReport = verifyIncidentAgainstSource(sel.candidate.incident);
    if (verificationReport.status === "Rejected") {
      rejectedSummary.push({
        incidentId: sel.candidate.incident.incidentId,
        category: sel.category,
        reason: `Failed strict source verification: ${verificationReport.issues.join("; ")}`,
        verificationStatus: "Rejected",
      });
      continue;
    }

    const explanation = buildSourceGroundedExplanation(sel, verificationReport);
    const crossVal = validateCandidateEndToEnd(understanding, sel, verificationReport, explanation);
    if (!crossVal.passed) {
      rejectedSummary.push({
        incidentId: sel.candidate.incident.incidentId,
        category: sel.category,
        reason: `Failed cross-validation checks: ${crossVal.failedChecks.join(", ")}`,
        verificationStatus: verificationReport.status,
      });
      continue;
    }

    verifiedSelected.push({
      rank: verifiedSelected.length + 1,
      incidentId: sel.candidate.incident.incidentId,
      kanda: sel.candidate.incident.kanda,
      sarga: sel.candidate.incident.sarga,
      shlokaRefs: sel.candidate.incident.exactShlokaReferences,
      relevanceCategory: sel.category,
      contextualScore: sel.contextualScore,
      classificationReason: sel.classificationReason,
      verificationStatus: verificationReport.status,
      verificationReport,
      dimensions: sel.dimensions,
      explanation,
    });
  }

  if (verifiedSelected.length === 0) {
    return {
      query,
      status: "ABSTAINED",
      understanding,
      intentProfile,
      extractedConcepts,
      totalCandidatesRetrieved: candidates.length,
      kandasSearched: ALL_SEVEN_KANDAS,
      selectedIncidents: [],
      rejectedCandidatesCount: rejectedSummary.length,
      rejectedSummary,
      abstentionReason:
        "No candidate incidents passed both the contextual relevance threshold and strict source verification.",
    };
  }

  return {
    query,
    status: "COMPLETED",
    understanding,
    intentProfile,
    extractedConcepts,
    totalCandidatesRetrieved: candidates.length,
    kandasSearched: ALL_SEVEN_KANDAS,
    selectedIncidents: verifiedSelected,
    rejectedCandidatesCount: rejectedSummary.length,
    rejectedSummary,
  };
}
