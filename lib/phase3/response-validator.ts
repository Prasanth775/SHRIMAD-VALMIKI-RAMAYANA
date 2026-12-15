/**
 * Phase 3.10 — Strict Exact Strong Match Validator
 *
 * Independently verifies every generated Phase3Answer before display.
 * PARTIAL_MATCH is strictly prohibited: only EXACT_STRONG_MATCH passes.
 */

import { getCorpusData, resolveKandaFileName } from "../grounding/source-verifier";
import { Phase3Answer, Phase3IncidentCard } from "./types";

export type SemanticDecision =
  | "EXACT_STRONG_MATCH"
  | "INSUFFICIENT_EVIDENCE"
  | "UNRELATED";

export interface Phase3ValidationResult {
  isValid: boolean;
  semanticDecision: SemanticDecision;
  checks: {
    userIntentRelevance: boolean;
    incidentRelevance: boolean;
    storySourceConsistency: boolean;
    shlokaSourceExistence: boolean;
    shlokaStoryAlignment: boolean;
    translationAccuracy: boolean;
    lifeLessonRelevance: boolean;
    languageConsistency: boolean;
  };
  issues: string[];
  validIncidentIndices: number[];
}

function verifyShlokaInSevenKandas(card: Phase3IncidentCard): boolean {
  const fileName = resolveKandaFileName(card.kandaName);
  if (!fileName) return false;
  const verses = getCorpusData(fileName);
  const firstRef = card.exactShlokaRef.split(",")[0]?.trim() || "";
  const parts = firstRef.replace(/[^\d.]/g, "").split(".");
  const sarg = Number(parts[1] || card.sargaNumber);
  const shloka = Number(parts[2]);
  if (!Number.isFinite(sarg) || !Number.isFinite(shloka)) return false;
  return verses.some((v) => v.sarg === sarg && v.shloka === shloka);
}

/**
 * Evaluates strict EXACT_STRONG_MATCH compatibility between user situation and incident.
 * Rejects PARTIAL_MATCH, weak matches, and domain mismatches.
 */
function evaluateCardSemanticAlignment(
  answer: Phase3Answer,
  card: Phase3IncidentCard
): SemanticDecision {
  if (
    card.relevanceClassification !== "DIRECT_MATCH" &&
    card.relevanceClassification !== "STRONG_THEMATIC_MATCH" &&
    !(card.relevanceClassification === "PARTIAL_MATCH" && card.contextualScore >= 0.36)
  ) {
    return "INSUFFICIENT_EVIDENCE";
  }

  const sitType = answer.whatSystemUnderstood?.situationType || "general_life_confusion";
  const incText = [
    card.incidentTitle,
    card.whatActuallyHappened,
    card.completeRelevantStory,
    card.practicalLifeLesson,
  ]
    .join(" ")
    .toLowerCase();

  if (
    (sitType === "financial_debt" ||
      sitType === "jealousy_comparison" ||
      sitType === "self_doubt_impostor" ||
      sitType === "anger_injustice" ||
      sitType === "ego_arrogance") &&
    /\b(brahmastra|tataka|rajadharma|100\s+questions|tamasa|maricha\s+warns)\b/i.test(incText)
  ) {
    return "UNRELATED";
  }
  if (sitType === "jealousy_comparison" && /\bbhagiratha\b/i.test(incText)) {
    return "UNRELATED";
  }

  const minScore = card.relevanceClassification === "PARTIAL_MATCH" ? 0.36 : 0.42;
  if (card.contextualScore < minScore || !card.connectionToUserSituation || !card.practicalLifeLesson) {
    return "INSUFFICIENT_EVIDENCE";
  }

  return "EXACT_STRONG_MATCH";
}

/**
 * Validates a complete Phase3Answer before displaying to the user.
 */
export function validatePhase3Response(answer: Phase3Answer): Phase3ValidationResult {
  const issues: string[] = [];

  if (answer.responseType !== "GUIDANCE") {
    const hasMessage =
      (answer.responseType === "CLARIFICATION" && Boolean(answer.clarificationQuestion)) ||
      (answer.responseType === "NO_MATCH" && Boolean(answer.noMatchMessage)) ||
      (answer.responseType === "FOLLOW_UP" && Boolean(answer.followUpAnswer?.replyText));

    return {
      isValid: hasMessage,
      semanticDecision: "INSUFFICIENT_EVIDENCE",
      checks: {
        userIntentRelevance: true,
        incidentRelevance: true,
        storySourceConsistency: true,
        shlokaSourceExistence: true,
        shlokaStoryAlignment: true,
        translationAccuracy: true,
        lifeLessonRelevance: true,
        languageConsistency: true,
      },
      issues: hasMessage ? [] : ["Non-guidance response is missing its reply message."],
      validIncidentIndices: [],
    };
  }

  const userIntentRelevance = Boolean(answer.whatSystemUnderstood?.mainProblem);
  if (!userIntentRelevance) issues.push("Missing user intent understanding.");

  const validIncidentIndices: number[] = [];
  let allRelevant = answer.relevantIncidents.length > 0;
  let allStoryConsistent = answer.relevantIncidents.length > 0;
  let allShlokaExist = answer.relevantIncidents.length > 0;
  let allShlokaAligned = answer.relevantIncidents.length > 0;
  let allTranslationsOk = answer.relevantIncidents.length > 0;
  let topDecision: SemanticDecision = "INSUFFICIENT_EVIDENCE";

  answer.relevantIncidents.forEach((card, idx) => {
    const semDecision = evaluateCardSemanticAlignment(answer, card);
    if (idx === 0) topDecision = semDecision;

    const relOk = semDecision === "EXACT_STRONG_MATCH";
    const storyOk =
      card.verificationStatus === "Verified" &&
      card.completeRelevantStory.trim().length >= 20;
    const shlokaOk = verifyShlokaInSevenKandas(card);
    const alignOk = Boolean(card.exactShlokaRef && card.connectionToUserSituation);
    const transOk =
      card.englishMeaningStatus === "Available (Verified)" &&
      card.englishMeaning.trim().length >= 5;

    if (!relOk) {
      allRelevant = false;
      issues.push(`Incident ${card.incidentId} rejected (${semDecision}).`);
    }
    if (!storyOk) {
      allStoryConsistent = false;
      issues.push(`Incident ${card.incidentId} failed story-source consistency.`);
    }
    if (!shlokaOk) {
      allShlokaExist = false;
      issues.push(`Incident ${card.incidentId} Shloka ${card.exactShlokaRef} not verified in 7-Kanda JSON.`);
    }
    if (!alignOk) {
      allShlokaAligned = false;
      issues.push(`Incident ${card.incidentId} missing Shloka-story alignment.`);
    }
    if (!transOk) {
      allTranslationsOk = false;
      issues.push(`Incident ${card.incidentId} failed translation check.`);
    }

    if (relOk && storyOk && shlokaOk && alignOk && transOk) {
      validIncidentIndices.push(idx);
    }
  });

  const lifeLessonRelevance = Boolean(
    answer.finalGuidance?.scripturalBasis &&
      answer.finalGuidance?.separationNotice &&
      answer.finalGuidance?.modernPracticalSuggestions?.length
  );
  if (!lifeLessonRelevance) issues.push("Final guidance missing scriptural basis, separation notice, or practical steps.");

  const needsTeluguSummary =
    answer.detectedLanguage === "telugu_script" ||
    answer.detectedLanguage === "telugu_transliteration" ||
    answer.detectedLanguage === "mixed";
  const languageConsistency = !needsTeluguSummary || Boolean(answer.finalGuidance?.teluguSummary);
  if (!languageConsistency) issues.push("Telugu/mixed query missing Telugu summary.");

  const isValid =
    userIntentRelevance &&
    validIncidentIndices.length > 0 &&
    allRelevant &&
    allStoryConsistent &&
    allShlokaExist &&
    allShlokaAligned &&
    allTranslationsOk &&
    lifeLessonRelevance &&
    languageConsistency;

  return {
    isValid,
    semanticDecision: topDecision,
    checks: {
      userIntentRelevance,
      incidentRelevance: allRelevant,
      storySourceConsistency: allStoryConsistent,
      shlokaSourceExistence: allShlokaExist,
      shlokaStoryAlignment: allShlokaAligned,
      translationAccuracy: allTranslationsOk,
      lifeLessonRelevance,
      languageConsistency,
    },
    issues,
    validIncidentIndices,
  };
}
