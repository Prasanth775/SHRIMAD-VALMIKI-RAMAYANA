/**
 * Phase 2 — Incident Explanation & Evidence Engine
 *
 * Generates structured, source-grounded explanations for verified incidents.
 * Strictly separates:
 * - Original source facts
 * - English translation
 * - Telugu translation
 * - Contextual interpretation
 * - Modern life application
 *
 * Never invents conversations or converts events into fabricated motivational stories.
 */

import { ClassifiedRankedCandidate } from "./contextual-ranker";
import { SourceVerificationReport } from "./source-verification";
import { explainShlokaWordByWord } from "../nlp/shloka-explainer";

export interface SourceGroundedExplanation {
  incidentId: string;
  citation: string;
  verificationStatus: string;
  relevanceCategory: string;
  whatHappened: string;
  completeStory: string;
  whoWasInvolved: string[];
  whyItOccurred: string;
  decisionsMade: string[];
  actionsFollowed: string[];
  consequencesOccurred: string[];
  finalOutcome: string;
  practicalSteps: string[];
  supportingShlokas: Array<{
    ref: string;
    sanskrit: string;
    englishTranslation: string;
    teluguTranslation: string;
  }>;
  /** Clearly separated layers */
  sourceFacts: string[];
  englishTranslation: string;
  teluguTranslation: string;
  translationProvenance: string;
  wordByWordMeaning: Array<{ devanagari: string; iast: string; role: string; meaning: string }>;
  surroundingContext: {
    prevRef?: string;
    prevSanskrit?: string;
    nextRef?: string;
    nextSanskrit?: string;
  };
  scripturalMessage: string;
  storyContext: string;
  contextualInterpretation: string;
  modernLifeApplication: string;
  limitsOfComparison: string[];
}

export function buildSourceGroundedExplanation(
  ranked: ClassifiedRankedCandidate,
  verification: SourceVerificationReport
): SourceGroundedExplanation {
  const inc = ranked.candidate.incident;

  const supportingShlokas = inc.supportingShlokaEvidence.map((ev, idx) => ({
    ref: ev.ref,
    sanskrit:
      verification.verifiedShlokaTexts[ev.ref] ||
      (idx === 0 ? verification.exactSourceSanskrit : null) ||
      ev.sanskritText,
    englishTranslation: ev.englishTranslation,
    teluguTranslation: ev.teluguTranslation,
  }));

  const primarySkt = supportingShlokas[0]?.sanskrit || inc.originalSanskritText;
  const primaryEng = inc.englishTranslation;
  const translationProvenance =
    primaryEng && primaryEng !== "Unavailable in local source"
      ? "Curated / AI-Generated Rendering (local 7-Kanda JSON files contain Sanskrit verses only)"
      : "Unavailable in local source";

  const primaryIast = inc.supportingShlokaEvidence[0]?.iastText || "";
  // Word-by-word meaning from curated Sanskrit vocabulary (when available)
  const breakdown = primarySkt
    ? explainShlokaWordByWord(primarySkt, primaryIast, primaryEng, supportingShlokas[0]?.ref || "")
    : null;
  const wordByWordMeaning = breakdown
    ? breakdown.words
        .filter((w) => w.confidence !== "unknown")
        .slice(0, 10)
        .map((w) => ({
          devanagari: w.devanagari,
          iast: w.iast,
          role: w.grammaticalRole,
          meaning: w.meaning,
        }))
    : [];

  // Strict derivation order:
  // Original Shloka -> Verified Translation -> Actual Context -> Core Principle -> Life Lesson -> Modern Application
  const scripturalMessage =
    primaryEng && primaryEng !== "Unavailable in local source"
      ? `In ${verification.canonicalCitation}, the verse states: "${primaryEng}"`
      : `Grounded in Sanskrit verse at ${verification.canonicalCitation} (literal translation unavailable in local source).`;

  const storyContext = inc.backgroundContext || inc.completeStory || "";

  const contextualInterpretation =
    inc.contextualInterpretations.length > 0
      ? inc.contextualInterpretations.join(" ")
      : "No interpretive commentary available beyond the direct Sanskrit source.";

  const modernLifeApplication =
    ranked.category === "DIRECT_MATCH"
      ? `Direct guidance: ${inc.valuesOrPrinciples.join(" ") || contextualInterpretation}`
      : ranked.category === "STRONG_THEMATIC_MATCH"
        ? `Thematic principle (${ranked.classificationReason}): ${inc.valuesOrPrinciples.join(" ") || contextualInterpretation}`
        : `Limited partial reflection: ${ranked.classificationReason}`;

  return {
    incidentId: inc.incidentId,
    citation: verification.canonicalCitation,
    verificationStatus: verification.status,
    relevanceCategory: ranked.category,
    whatHappened: inc.backgroundContext,
    completeStory: inc.completeStory || inc.backgroundContext,
    whoWasInvolved: inc.charactersInvolved,
    whyItOccurred: inc.rootCause,
    decisionsMade: inc.decisions,
    actionsFollowed: inc.characterActions,
    consequencesOccurred: inc.consequences,
    finalOutcome: inc.finalOutcome,
    practicalSteps: inc.practicalSteps || inc.valuesOrPrinciples,
    supportingShlokas,
    sourceFacts: [
      ...inc.sourceFacts,
      `Verified against ${verification.sourceFile || "local source"} (${verification.canonicalCitation}).`,
    ],
    englishTranslation: inc.englishTranslation,
    teluguTranslation: inc.teluguTranslation,
    translationProvenance,
    wordByWordMeaning,
    surroundingContext: verification.surroundingContext,
    scripturalMessage,
    storyContext,
    contextualInterpretation,
    modernLifeApplication,
    limitsOfComparison: ranked.whatDoesNotMatch,
  };
}
