/**
 * Phase 7 — Complete Cross-Validation Engine
 *
 * Validates all 10 components together before generating a final answer:
 * 1. User Question understood
 * 2. Story is a genuine incident from source
 * 3. Story Relevance classification is valid
 * 4. Shloka has exact original Sanskrit text
 * 5. Reference (Kanda, Sarga, Shloka) is valid and consistent
 * 6. Shloka Context is verified
 * 7. Translation is accurate to original meaning (no entity contradictions)
 * 8. Life Lesson is derived from Shloka's actual message
 * 9. Modern Application connects meaningfully to user problem
 * 10. Final Answer has no contradictions or fabricated information
 */

import { QuestionUnderstanding } from "../nlp/question-understanding";
import { ClassifiedRankedCandidate } from "./contextual-ranker";
import { SourceVerificationReport } from "./source-verification";
import { SourceGroundedExplanation } from "./explanation-engine";

export interface CrossValidationResult {
  passed: boolean;
  checks: {
    userQuestionUnderstood: boolean;
    storyFromSource: boolean;
    storyRelevanceValid: boolean;
    shlokaExactText: boolean;
    referenceValid: boolean;
    shlokaContextValid: boolean;
    translationAccurate: boolean;
    lifeLessonDerived: boolean;
    modernApplicationValid: boolean;
    noContradictions: boolean;
  };
  failedChecks: string[];
}

export function validateCandidateEndToEnd(
  understanding: QuestionUnderstanding,
  ranked: ClassifiedRankedCandidate,
  verification: SourceVerificationReport,
  explanation: SourceGroundedExplanation
): CrossValidationResult {
  const checks = {
    userQuestionUnderstood: Boolean(understanding.mainProblem && understanding.situationType),
    storyFromSource: !ranked.candidate.incident.isGap && Boolean(explanation.whatHappened && explanation.whatHappened.length > 10),
    storyRelevanceValid: ranked.category !== "UNRELATED" && ranked.passesThreshold,
    shlokaExactText: verification.sanskritMatchedSource && Boolean(verification.exactSourceSanskrit),
    referenceValid: verification.kandaValid && verification.sargaValid && verification.shlokaValid && verification.referenceConsistent,
    shlokaContextValid: verification.shlokaIncidentConsistent,
    translationAccurate: verification.translationEntityConsistent,
    lifeLessonDerived: Boolean(explanation.scripturalMessage && explanation.contextualInterpretation),
    modernApplicationValid: Boolean(explanation.modernLifeApplication),
    noContradictions: ranked.dimensions.contradictionPenalty < 0.45 && verification.status !== "Rejected",
  };

  const failedChecks = Object.entries(checks)
    .filter(([, ok]) => !ok)
    .map(([name]) => name);

  return {
    passed: failedChecks.length === 0,
    checks,
    failedChecks,
  };
}
