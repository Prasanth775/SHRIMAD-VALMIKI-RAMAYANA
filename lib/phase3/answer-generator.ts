/**
 * Phase 3 — Dynamic Answer Generation Engine
 *
 * Consumes ONLY Phase 1 (QuestionUnderstanding) and Phase 2 (runPhase2Pipeline)
 * outputs to produce the structured 6-section Phase3Answer:
 *   A. Your Question
 *   B. What the System Understood
 *   C. Relevant Valmiki Ramayana Incidents (0–3, never forced)
 *   D. Explain the Connection (mandatory per-incident)
 *   E. Best Match (selected only when >= 1 incident passes threshold)
 *   F. Final Guidance (scripture separated from modern practical advice)
 *
 * Strict Guarantees:
 * - Zero external LLM APIs, zero RAG, zero embeddings, zero Q&A CSV dataset.
 * - Never fabricates Sanskrit, shloka refs, dialogues, or missing translations.
 * - Handles No-Match, Ambiguous/Clarification, Multi-Problem, Multilingual, and Follow-Ups.
 */

import { QueryLanguage } from "../nlp/question-understanding";
import { runPhase2Pipeline, Phase2PipelineOutput, Phase2SelectedIncident } from "../phase2/pipeline";
import {
  Phase3Answer,
  Phase3BestMatch,
  Phase3ConnectionExplanation,
  Phase3FinalGuidance,
  Phase3IncidentCard,
  Phase3UnderstoodSection,
} from "./types";
import { handlePhase3FollowUp, isPhase3FollowUp } from "./followup-handler";
import { devanagariToIAST } from "./iast";
import { selectTopRelevantShlokasForIncident } from "./relevant-shlokas";
import { validatePhase3Response } from "./response-validator";
import { matchFactualQuestion } from "../knowledge/factual-knowledge-base";

const NO_MATCH_MESSAGE =
  "I could not verify a directly relevant incident in the available seven Kandas of Valmiki Ramayana for this specific situation.";

function buildClarificationQuestion(lang: QueryLanguage, query: string): string {
  const lower = query.toLowerCase();
  const isFear = /\b(fear|afraid|scared|bhayam|bayam)\b/i.test(lower) || /(భయం|భయంగా)/.test(query);
  const isWhatHappened = /\b(what\s+happened|feel\s+bad|upset|sad|worried|badha)\b/i.test(lower) || /(బాధ|ఏం\s*జరిగింది)/.test(query);
  const isPerson = /\b(my\s+)?(brother|sister|father|mother|parents|friend|boss|manager|partner|spouse|family)\b/i.test(lower);
  const isChar = /\b(rama|sita|lakshmana|bharata|hanuman|ravana|sugriva|vali|vibhishana|jatayu|shabari)\b/i.test(lower);

  if (lang === "telugu_transliteration" || lang === "mixed" || lower.includes("bhayam") || lower.includes("bayam")) {
    if (isFear) return "Meeku deni gurinchi bhayam ga undi? Exams, job, family, leka vere vishayam gurincha?";
    return "Mee situation gurinchi konchem vivaranga cheppandi — em jarigindi, leka mee problem enti?";
  }
  if (lang === "telugu_script") {
    if (isFear) return "మీకు దేని గురించి భయంగా ఉంది? (పరీక్షలు, ఉద్యోగం, కుటుంబం, లేదా వేరే విషయమా?)";
    return "మీరు ఎదుర్కొంటున్న పరిస్థితి ఏమిటో కొంచెం వివరంగా చెప్పండి (ఉదాహరణకు: కుటుంబం, ఉద్యోగం, చదువు, లేదా మనసులోని ఆందోళన).";
  }
  if (isFear) {
    return "What specifically are you afraid of (e.g., an upcoming exam, career uncertainty, a difficult decision, or a family situation)?";
  }
  if (isWhatHappened) {
    return "Could you share briefly what happened or what is troubling you so I can find a genuinely relevant Valmiki Ramayana incident?";
  }
  if (isPerson) {
    return "What situation or conflict are you facing with them right now?";
  }
  if (isChar) {
    return "What would you like to explore about them — a specific episode, their character virtues, or how their example applies to a life situation you are facing?";
  }
  return "Could you share a little more context about your situation (what happened, who is involved, or what decision you face) so I can find a genuinely relevant Valmiki Ramayana incident?";
}

function buildUnderstoodSection(
  query: string,
  understanding: ReturnType<typeof runPhase2Pipeline>["understanding"]
): Phase3UnderstoodSection {
  if (!understanding) {
    return {
      mainProblem: "Unclear or insufficient input",
      actualSituation: "Not specified in your question",
      rootCause: "Not specified in your question",
      emotionalContext: [],
      peopleInvolved: [],
      userActions: [],
      expectedOutcome: "Not specified in your question",
      guidanceSeeking: "General clarification needed",
      missingInformation: ["Please provide more context about what happened and how it affects you."],
    };
  }

  return {
    mainProblem: understanding.mainProblem || understanding.primaryProblem,
    actualSituation: understanding.situation || understanding.actualProblem,
    situationType: understanding.situationType,
    mainConflict: understanding.mainConflict,
    rootCause: understanding.rootCause || "Not specified in your question",
    emotionalContext: understanding.emotionalContext.length > 0 ? understanding.emotionalContext : [],
    peopleInvolved: understanding.peopleInvolved.length > 0 ? understanding.peopleInvolved : [],
    userActions: understanding.userActions.length > 0 ? understanding.userActions : [],
    expectedOutcome: understanding.expectedOutcome || "Ethical clarity and practical guidance",
    expectedGuidance: understanding.expectedGuidance,
    contextualDetails: understanding.contextualDetails,
    guidanceSeeking: understanding.desiredInformation,
    missingInformation: understanding.missingInformation,
  };
}

function toConnectionType(cat: Phase2SelectedIncident["relevanceCategory"]): "direct" | "thematic" | "partial" {
  if (cat === "DIRECT_MATCH") return "direct";
  if (cat === "STRONG_THEMATIC_MATCH") return "thematic";
  return "partial";
}

/**
 * Extracts a clean incident title from `whatHappened` without splitting inside
 * dotted Shloka references such as "(6.17.1)" or "5.13.18".
 */
export function extractIncidentTitle(whatHappened: string, fallbackId: string): string {
  const text = (whatHappened || "").trim();
  if (!text) return fallbackId;
  const sentences = text.split(/\.(?:\s+|$)/);
  const first = (sentences[0] || "").trim();
  return first || fallbackId;
}

function buildGeneralGuidanceFallback(
  query: string,
  understood: Phase3UnderstoodSection,
  abstentionCat: string
): NonNullable<Phase3Answer["generalGuidanceFallback"]> {
  const isOod = abstentionCat === "OUT_OF_DOMAIN";
  const isNotInValmiki = abstentionCat === "NOT_FOUND_IN_VALMIKI_SOURCE";
  const steps = isOod
    ? [
        "This question falls outside the Valmiki Ramayana scriptural guidance domain.",
        "For technical, medical, legal, or factual topics outside the Ramayana, consult a qualified domain resource or specialist.",
      ]
    : isNotInValmiki
    ? [
        "This specific story or character reference could not be verified in the seven Kandas of Valmiki Ramayana.",
        "If you are facing a personal or ethical dilemma behind this question, describe your situation directly so we can look for a verified Valmiki Ramayana parallel.",
      ]
    : [
        `Clarify the core decision or conflict in ${understood.mainProblem || "your situation"} by separating facts you can control from assumptions.`,
        "Take one calm, constructive step today and seek counsel from a trusted mentor or family member if needed.",
      ];

  return {
    notice: "General practical guidance (NOT from Valmiki Ramayana)",
    isScripturalEvidence: false,
    steps,
    limitation:
      "No verified Valmiki Ramayana incident met the relevance threshold for this query; no story or shloka has been fabricated.",
  };
}

const STORY_MIN_WORDS = 180;
const STORY_TARGET_WORDS = 200;
const STORY_MAX_WORDS = 220;

export function countStoryWords(text: string): number {
  return (text || "").trim().split(/\s+/).filter(Boolean).length;
}

function ensureSentenceEnding(text: string): string {
  const t = (text || "").trim().replace(/\s+/g, " ");
  if (!t) return "";
  return /[.!?।॥"]$/.test(t) ? t : `${t}.`;
}

function splitSentences(text: string): string[] {
  return (text || "")
    .trim()
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function isRedundantSentence(candidate: string, existingLower: string): boolean {
  const norm = candidate
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!norm || norm.length < 12) return true;
  if (existingLower.includes(norm)) return true;
  // Check high word-overlap with existing text to avoid duplicating actions already in completeStory
  const words = norm.split(" ").filter((w) => w.length > 3);
  if (words.length >= 5) {
    const matched = words.filter((w) => existingLower.includes(w)).length;
    if (matched / words.length >= 0.75) return true;
  }
  return false;
}

function trimToMaxWords(text: string, maxWords: number): string {
  if (countStoryWords(text) <= maxWords) return text;
  const sentences = splitSentences(text);
  const kept: string[] = [];
  for (const s of sentences) {
    const next = [...kept, s].join(" ");
    if (countStoryWords(next) <= maxWords) {
      kept.push(s);
    } else {
      break;
    }
  }
  if (kept.length > 0) return kept.join(" ");
  return text.trim().split(/\s+/).slice(0, maxWords).join(" ");
}

/**
 * Shapes Complete Relevant Story toward the 180–220 word target (~200 words)
 * strictly from verified local corpus/incident fields without inventing details.
 */
export function buildBoundedCompleteRelevantStory(
  sel: Phase2SelectedIncident,
  engAvail: boolean,
  engText: string
): string {
  const exp = sel.explanation;
  const baseRaw = (exp.completeStory || exp.whatHappened || "").trim();

  // Do not pad Sanskrit-only corpus passages where narrative prose is unavailable
  if (sel.verificationStatus === "Partially Verified") {
    return trimToMaxWords(baseRaw, STORY_MAX_WORDS);
  }

  let current = trimToMaxWords(baseRaw, STORY_MAX_WORDS);
  if (countStoryWords(current) >= STORY_MIN_WORDS) {
    return current;
  }

  const candidates: string[] = [];

  if (exp.whoWasInvolved && exp.whoWasInvolved.length > 0) {
    candidates.push(
      `Recorded in Valmiki Ramayana, ${sel.kanda}, Sarga ${sel.sarga} (${sel.shlokaRefs.join(", ")}), this episode involves ${exp.whoWasInvolved.slice(0, 4).join(", ")}.`
    );
  }

  if (exp.whatHappened && !/unknown|not specified|unavailable/i.test(exp.whatHappened)) {
    for (const s of splitSentences(exp.whatHappened)) {
      candidates.push(ensureSentenceEnding(s));
    }
  }

  if (exp.storyContext && !/unknown|not specified|unavailable/i.test(exp.storyContext)) {
    for (const s of splitSentences(exp.storyContext)) {
      candidates.push(ensureSentenceEnding(s));
    }
  }

  for (const sf of exp.sourceFacts || []) {
    if (sf && !/^Verified against /i.test(sf) && !/unknown|not specified|unavailable/i.test(sf)) {
      candidates.push(ensureSentenceEnding(sf));
    }
  }

  if (exp.whyItOccurred && !/unknown|not specified|unavailable/i.test(exp.whyItOccurred)) {
    candidates.push(ensureSentenceEnding(exp.whyItOccurred));
  }

  for (const d of exp.decisionsMade || []) {
    if (d && !/unknown|not specified|unavailable/i.test(d)) {
      candidates.push(ensureSentenceEnding(d));
    }
  }

  for (const a of exp.actionsFollowed || []) {
    if (a && !/unknown|not specified|unavailable/i.test(a)) {
      candidates.push(ensureSentenceEnding(a));
    }
  }

  for (const c of exp.consequencesOccurred || []) {
    if (c && !/unknown|not specified|unavailable/i.test(c)) {
      candidates.push(ensureSentenceEnding(c));
    }
  }

  if (exp.finalOutcome && !/unknown|not specified|unavailable/i.test(exp.finalOutcome)) {
    candidates.push(ensureSentenceEnding(exp.finalOutcome));
  }

  if (engAvail && engText) {
    candidates.push(
      `The cited verse (${sel.shlokaRefs[0] || `${sel.kanda} ${sel.sarga}`}) conveys: "${engText.trim()}"`
    );
  }

  for (const cand of candidates) {
    const curWords = countStoryWords(current);
    if (curWords >= STORY_TARGET_WORDS) break;

    const existingLower = current
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ");
    if (isRedundantSentence(cand, existingLower)) continue;

    const next = current ? `${current} ${cand}` : cand;
    const nextWords = countStoryWords(next);
    if (nextWords <= STORY_MAX_WORDS) {
      current = next;
    } else if (curWords < STORY_MIN_WORDS) {
      // Fit within STORY_MAX_WORDS at sentence/clause boundary if still below minimum
      const remaining = STORY_MAX_WORDS - curWords;
      if (remaining >= 12) {
        const sub = trimToMaxWords(cand, remaining);
        if (countStoryWords(sub) >= 8) {
          current = `${current} ${ensureSentenceEnding(sub.replace(/[,;:\s]+$/, ""))}`;
        }
      }
      break;
    }
  }

  return trimToMaxWords(current, STORY_MAX_WORDS);
}

function buildIncidentCard(
  sel: Phase2SelectedIncident,
  understood: Phase3UnderstoodSection,
  rawQuery = ""
): Phase3IncidentCard {
  const exp = sel.explanation;
  const primaryShloka = exp.supportingShlokas[0];

  const eng = primaryShloka?.englishTranslation || exp.englishTranslation || "Unavailable in local source";
  const tel = primaryShloka?.teluguTranslation || exp.teluguTranslation || "Unavailable in local source";
  const engAvail = eng !== "Unavailable in local source" && eng.trim().length > 5;
  const telAvail = tel !== "Unavailable in local source" && tel.trim().length > 5;

  // Dynamic, situation-specific connection to the user's actual problem (never generic)
  const userCtxParts = [
    understood.mainProblem !== "General Life Situation" ? `your concern (${understood.mainProblem})` : "your situation",
    understood.emotionalContext.length > 0 ? `emotions (${understood.emotionalContext.join(", ")})` : "",
    understood.peopleInvolved.length > 0 ? `people involved (${understood.peopleInvolved.join(", ")})` : "",
  ].filter(Boolean);

  const keyDecisionOrAction =
    exp.decisionsMade.find((d) => !d.startsWith("Unknown")) ||
    exp.actionsFollowed[0] ||
    exp.whatHappened;

  const specificConnection =
    `Relates to ${userCtxParts.join(" and ")}: in ${sel.kanda} Sarga ${sel.sarga} (${sel.shlokaRefs.join(", ")}), ` +
    `${exp.whoWasInvolved.join(", ")} faced an analogous turning point — ${keyDecisionOrAction} ` +
    `Classification: ${sel.classificationReason}`;

  // Practical solution / guidance grounded in the incident's practicalSteps & lifeLesson
  const incidentSteps =
    exp.practicalSteps && exp.practicalSteps.length > 0
      ? exp.practicalSteps
      : [
          `Pause and examine the concrete facts of ${understood.mainProblem} before reacting.`,
          `Apply the principle from ${sel.kanda} Sarga ${sel.sarga} to one controllable step today.`,
        ];

  const limitationNote =
    sel.verificationStatus === "Partially Verified"
      ? "Local source JSON provides Sanskrit verses only; curated prose narrative and translations are unavailable for this passage."
      : exp.limitsOfComparison[0] ||
        "Ancient epic narrative context differs literally from modern institutional/medical/legal settings.";

  const relevanceLimitations =
    exp.limitsOfComparison.length > 0
      ? exp.limitsOfComparison
      : ["Ancient epic narrative context differs from modern institutional settings."];
  const evidenceClass: Phase3IncidentCard["evidenceClass"] = sel.incidentId.startsWith("EVT_")
    ? "comprehensive_event"
    : "curated_verified";
  const incidentContext =
    exp.storyContext ||
    exp.sourceFacts.join(" ") ||
    `${sel.kanda}, Sarga ${sel.sarga} (${sel.shlokaRefs.join(", ")}).`;
  const explanation =
    exp.scripturalMessage ||
    `${exp.whatHappened} Key decision/action: ${keyDecisionOrAction}`;
  const interpretation =
    exp.contextualInterpretation ||
    exp.modernLifeApplication ||
    "Reflect calmly on dharma, restraint, and duty before acting.";

  return {
    rank: sel.rank,
    incidentId: sel.incidentId,
    evidenceClass,
    incidentTitle: extractIncidentTitle(exp.whatHappened, sel.incidentId),
    kandaName: sel.kanda,
    sargaNumber: sel.sarga,
    exactShlokaRef: sel.shlokaRefs.join(", "),
    relevanceClassification: sel.relevanceCategory,
    contextualScore: sel.contextualScore,
    verificationStatus: sel.verificationStatus,
    incidentContext,
    whatActuallyHappened: exp.whatHappened,
    completeRelevantStory: buildBoundedCompleteRelevantStory(sel, engAvail, eng),
    charactersInvolved: exp.whoWasInvolved,
    backgroundContext: exp.sourceFacts.join(" "),
    importantActionsAndDecisions: [...exp.decisionsMade, ...exp.actionsFollowed].slice(0, 4),
    consequencesAndOutcome: `${exp.consequencesOccurred.join(" ")} Outcome: ${exp.finalOutcome}`,
    originalSanskritShloka: primaryShloka?.sanskrit || "Unavailable in local source",
    iastTransliteration: primaryShloka?.sanskrit ? devanagariToIAST(primaryShloka.sanskrit) : undefined,
    mostRelevantShlokas: selectTopRelevantShlokasForIncident(sel, understood, rawQuery),
    englishMeaning: engAvail ? eng : "Unavailable in local source",
    englishMeaningStatus: engAvail ? "Available (Verified)" : "Unavailable in local source",
    teluguMeaning: telAvail ? tel : "Unavailable in local source",
    teluguMeaningStatus: telAvail ? "Available (Verified)" : "Unavailable in local source",
    translationProvenance: exp.translationProvenance,
    wordByWordMeaning: exp.wordByWordMeaning,
    explanation,
    interpretation,
    relevanceLimitations,
    contextualExplanation: exp.storyContext,
    scripturalMessage: exp.scripturalMessage,
    storyContext: exp.storyContext,
    modernLifeApplication: exp.modernLifeApplication,
    connectionToUserSituation: specificConnection,
    limitationsOfComparison: relevanceLimitations,
    practicalLifeLesson: exp.contextualInterpretation,
    practicalSolutionGuidance: {
      scripturalPrinciple: exp.contextualInterpretation,
      modernPracticalSteps: incidentSteps,
      limitationNote,
    },
  };
}

function buildConnectionExplanation(
  sel: Phase2SelectedIncident,
  understood: Phase3UnderstoodSection
): Phase3ConnectionExplanation {
  const exp = sel.explanation;
  const matchedTerms = sel.dimensions.positiveEvidence.join("; ") || understood.mainProblem;

  return {
    incidentId: sel.incidentId,
    incidentTitle: extractIncidentTitle(exp.whatHappened, sel.incidentId),
    matchingPartOfUserProblem: matchedTerms,
    supportingRamayanaEventOrDecision: `${sel.kanda} Sarga ${sel.sarga} (${sel.shlokaRefs.join(", ")}): ${exp.decisionsMade[0] || exp.actionsFollowed[0] || exp.whatHappened}`,
    whyRelevant: sel.classificationReason,
    connectionType: toConnectionType(sel.relevanceCategory),
    differingAspects: exp.limitsOfComparison.length > 0
      ? exp.limitsOfComparison
      : ["Modern personal/social circumstances differ literally from the epic setting."],
    whatCannotBeConcluded: [
      "The Sanskrit source does not prescribe modern institutional, medical, or legal steps.",
      ...(sel.dimensions.missingContextNotes.slice(0, 2)),
    ],
  };
}

function buildBestMatch(best: Phase2SelectedIncident, all: Phase2SelectedIncident[]): Phase3BestMatch {
  const othersNote =
    all.length > 1
      ? `Ranked above ${all.slice(1).map((o) => `${o.incidentId} (${o.contextualScore})`).join(", ")} on combined situational alignment (${best.dimensions.situationSimilarity}), principle relevance (${best.dimensions.lifePrincipleRelevance}), and source verification (${best.verificationStatus}).`
      : `Selected as the sole incident passing the contextual relevance threshold (${best.contextualScore}) with ${best.verificationStatus} source verification.`;

  return {
    incidentId: best.incidentId,
    incidentTitle: extractIncidentTitle(best.explanation.whatHappened, best.incidentId),
    kandaAndSarga: `${best.kanda}, Sarga ${best.sarga}`,
    shlokaRef: best.shlokaRefs.join(", "),
    relevanceClassification: best.relevanceCategory,
    whyBestMatch: `${best.classificationReason} ${othersNote}`,
    consideredDimensions: {
      situationSimilarity: best.dimensions.situationSimilarity,
      rootCauseRelevance: best.dimensions.rootCauseSimilarity,
      contextualRelevance: best.dimensions.contextSimilarity,
      characterActionsAndDecisions: best.explanation.decisionsMade[0] || best.explanation.actionsFollowed[0] || "Grounded in Sarga narrative",
      evidenceSupport: `${best.verificationStatus} (${best.verificationReport.canonicalCitation})`,
      limitations: best.explanation.limitsOfComparison,
    },
  };
}

function buildFinalGuidance(
  allSelected: Phase2SelectedIncident[],
  best: Phase2SelectedIncident,
  bestMatch: Phase3BestMatch,
  understood: Phase3UnderstoodSection,
  lang: QueryLanguage
): Phase3FinalGuidance {
  const scripturalBasis = `${best.explanation.contextualInterpretation} (Grounded in ${best.kanda}, Sarga ${best.sarga}, Shloka ${best.shlokaRefs.join(", ")}.)`;

  // Combine incident-specific practical steps from selected stories first, then situational suggestions
  const incidentSteps = allSelected
    .flatMap((s) => s.explanation.practicalSteps || [])
    .filter(Boolean);

  const situationalSuggestions: string[] = [];
  if (understood.emotionalContext.includes("fear")) {
    situationalSuggestions.push("Separate immediate controllable next steps from worst-case fears, and act on one concrete task today.");
  }
  if (understood.emotionalContext.includes("anger")) {
    situationalSuggestions.push("Pause before responding to provocation so your speech and decisions remain aligned with your long-term dignity.");
  }
  if (understood.peopleInvolved.includes("friends") || understood.emotionalContext.includes("betrayal")) {
    situationalSuggestions.push("Evaluate relationships by consistent trustworthiness and mutual respect rather than past expectations alone.");
  }
  if (understood.peopleInvolved.includes("family")) {
    situationalSuggestions.push("Balance your duty toward dependents with calm communication and sustainable personal boundaries.");
  }

  const modernPracticalSuggestions = Array.from(
    new Set([
      ...incidentSteps.slice(0, 3),
      ...situationalSuggestions,
      ...(incidentSteps.length === 0 && situationalSuggestions.length === 0
        ? ["Reflect on the verified Ramayana principle above and apply one calm, ethical step to your immediate situation."]
        : []),
    ])
  ).slice(0, 5);

  const mostImportantLesson =
    best.explanation.contextualInterpretation ||
    "Steadfast discernment, emotional restraint, and adherence to dharma guide right action under pressure.";

  const combinedLimitations = Array.from(
    new Set([
      ...allSelected.flatMap((s) => s.explanation.limitsOfComparison || []),
      "Ancient Ramayana episodes illuminate ethical and psychological principles rather than prescribing modern institutional, medical, or legal steps.",
    ])
  ).slice(0, 4);

  let teluguSummary: string | undefined;
  if (lang === "telugu_script" || lang === "telugu_transliteration" || lang === "mixed") {
    teluguSummary =
      best.explanation.teluguTranslation !== "Unavailable in local source"
        ? `వాల్మీకి రామాయణ సూచన (${best.kanda} సర్గ ${best.sarga}): ${best.explanation.teluguTranslation}`
        : `వాల్మీకి రామాయణం (${best.kanda} సర్గ ${best.sarga}) ఆధారంగా ధైర్యంతో, ధర్మబద్ధమైన ఆలోచనతో ముందుకు సాగండి.`;
  }

  return {
    scripturalBasis,
    modernPracticalSuggestions,
    separationNotice:
      "Note: The scriptural basis above is grounded in the Valmiki Ramayana source; the modern practical suggestions are contemporary applications, not literal verses.",
    mostImportantLesson,
    strongestMatchAndWhy: `${bestMatch.incidentTitle} (${bestMatch.kandaAndSarga}, ${bestMatch.shlokaRef}) — ${bestMatch.whyBestMatch}`,
    combinedLimitations,
    teluguSummary,
  };
}

/**
 * Generates the complete Phase 3 structured answer from a user question.
 */
export function generatePhase3Answer(
  rawQuery: string,
  options: { previousAnswer?: Phase3Answer | null; precomputedPhase2?: Phase2PipelineOutput | null } = {}
): Phase3Answer {
  const query = (rawQuery || "").trim();

  // If user is responding to a previous CLARIFICATION request, combine with original question and re-run
  if (options.previousAnswer?.responseType === "CLARIFICATION" && query) {
    const combined = `${options.previousAnswer.yourQuestion} — ${query}`;
    return generatePhase3Answer(combined, { previousAnswer: null });
  }

  // Handle contextual follow-up if previousAnswer is supplied
  if (options.previousAnswer && isPhase3FollowUp(query, options.previousAnswer)) {
    return handlePhase3FollowUp(query, options.previousAnswer);
  }

  const p2 = options.precomputedPhase2 ?? runPhase2Pipeline(query, { maxResults: 3 });
  const lang: QueryLanguage = p2.understanding?.detectedLanguage || "english";
  const understood = buildUnderstoodSection(query, p2.understanding);

  // Ambiguous or underspecified query -> ask 1 helpful clarification
  if (p2.status === "AMBIGUOUS" || p2.status === "INVALID_INPUT" || p2.understanding?.isUnderspecified) {
    return {
      responseType: "CLARIFICATION",
      detectedLanguage: lang,
      yourQuestion: rawQuery,
      whatSystemUnderstood: understood,
      relevantIncidents: [],
      explainTheConnection: [],
      bestMatch: null,
      finalGuidance: null,
      clarificationQuestion: buildClarificationQuestion(lang, query),
    };
  }

  // If this is a factual Valmiki Ramayana question, check the verified factual knowledge base first
  if (p2.understanding?.intent === "FACTUAL_QUESTION") {
    const fact = matchFactualQuestion(query);
    if (fact && fact.found && fact.sanskritVerse && fact.sourceCitation) {
      const kandaName = fact.kanda || "Valmiki Ramayana";
      const sargaNumber = fact.sarga || "Verified Sarga";
      const kMap: Record<string, number> = { bala: 1, ayodhya: 2, aranya: 3, kishkindha: 4, sundara: 5, yuddha: 6, uttara: 7 };
      const kKey = kandaName.toLowerCase().split(/\s+/)[0];
      const sM = fact.sourceCitation.match(/Sarga\s*(\d+).*?Verses?\s*(\d+)/i);
      const canonicalRef = kMap[kKey] && sM ? `${kMap[kKey]}.${sM[1]}.${sM[2]}` : fact.sourceCitation;
      const card: Phase3IncidentCard = {
        rank: 1,
        incidentId: `FACT_${(fact.matchedEntityName || "RAMAYANA").toUpperCase().replace(/[^A-Z0-9]+/g, "_")}`,
        incidentTitle: `${kandaName} (${canonicalRef})`,
        kandaName,
        sargaNumber,
        exactShlokaRef: canonicalRef,
        relevanceClassification: "DIRECT_MATCH",
        contextualScore: 0.95,
        verificationStatus: "Verified",
        whatActuallyHappened: fact.directAnswer,
        completeRelevantStory: fact.directAnswer,
        charactersInvolved: fact.matchedEntityName ? [fact.matchedEntityName] : [],
        backgroundContext: `Direct scriptural fact from ${fact.sourceCitation}.`,
        importantActionsAndDecisions: [fact.directAnswer],
        consequencesAndOutcome: fact.sourceCitation,
        originalSanskritShloka: fact.sanskritVerse,
        iastTransliteration: fact.iastVerse || devanagariToIAST(fact.sanskritVerse),
        englishMeaning: fact.englishMeaning || "Unavailable in local source",
        englishMeaningStatus: fact.englishMeaning ? "Available (Verified)" : "Unavailable in local source",
        teluguMeaning: fact.teluguMeaning || "Unavailable in local source",
        teluguMeaningStatus: fact.teluguMeaning ? "Available (Verified)" : "Unavailable in local source",
        connectionToUserSituation: `Directly answers the factual Valmiki Ramayana question using ${fact.sourceCitation}.`,
        limitationsOfComparison: ["Factual scriptural query answered directly from the verified seven-Kanda source."],
        practicalLifeLesson: fact.englishMeaning || fact.directAnswer,
        practicalSolutionGuidance: {
          scripturalPrinciple: fact.directAnswer,
          modernPracticalSteps: ["Verify the cited Kanda and Sarga directly in the Scripture Explorer."],
          limitationNote: "Direct factual reference from Valmiki Ramayana.",
        },
      };
      const conn = {
        incidentId: card.incidentId,
        incidentTitle: card.incidentTitle,
        matchingPartOfUserProblem: query,
        supportingRamayanaEventOrDecision: fact.directAnswer,
        whyRelevant: `Directly answers the factual query from ${fact.sourceCitation}.`,
        connectionType: "direct" as const,
        differingAspects: [],
        whatCannotBeConcluded: [],
      };
      const bestMatch: Phase3BestMatch = {
        incidentId: card.incidentId,
        incidentTitle: card.incidentTitle,
        kandaAndSarga: `${kandaName}, ${sargaNumber}`,
        shlokaRef: fact.sourceCitation,
        relevanceClassification: "DIRECT_MATCH",
        whyBestMatch: `Direct verified factual match from ${fact.sourceCitation}.`,
        consideredDimensions: {
          situationSimilarity: 1,
          rootCauseRelevance: 1,
          contextualRelevance: 1,
          characterActionsAndDecisions: fact.directAnswer,
          evidenceSupport: fact.sourceCitation,
          limitations: [],
        },
      };
      return {
        responseType: "GUIDANCE",
        detectedLanguage: lang,
        yourQuestion: rawQuery,
        whatSystemUnderstood: understood,
        relevantIncidents: [card],
        explainTheConnection: [conn],
        bestMatch,
        finalGuidance: {
          scripturalBasis: `${fact.sourceCitation}: ${fact.directAnswer}`,
          modernPracticalSuggestions: ["Verify the cited Kanda and Sarga directly in the Scripture Explorer."],
          separationNotice: "Scriptural source facts are presented directly from Valmiki Ramayana.",
          mostImportantLesson: fact.englishMeaning || fact.directAnswer,
          strongestMatchAndWhy: `${card.incidentTitle} — direct factual match.`,
          combinedLimitations: [],
        },
      };
    }
  }

  // Out-of-domain or no incident passed relevance & verification -> honest abstention
  if (p2.status === "OUT_OF_DOMAIN" || p2.status === "ABSTAINED" || p2.selectedIncidents.length === 0) {
    const abstentionCat =
      p2.abstentionCategory ||
      (p2.status === "OUT_OF_DOMAIN" ? "OUT_OF_DOMAIN" : "NO_MATCH");
    const msg =
      abstentionCat === "NOT_FOUND_IN_VALMIKI_SOURCE" && p2.abstentionReason
        ? p2.abstentionReason
        : NO_MATCH_MESSAGE;
    return {
      responseType: "NO_MATCH",
      abstentionCategory: abstentionCat,
      detectedLanguage: lang,
      yourQuestion: rawQuery,
      whatSystemUnderstood: understood,
      relevantIncidents: [],
      explainTheConnection: [],
      bestMatch: null,
      finalGuidance: null,
      noMatchMessage: msg,
      generalGuidanceFallback: buildGeneralGuidanceFallback(rawQuery, understood, abstentionCat),
    };
  }

  const relevantIncidents = p2.selectedIncidents.map((s) => buildIncidentCard(s, understood, query));
  const explainTheConnection = p2.selectedIncidents.map((s) => buildConnectionExplanation(s, understood));
  const bestMatch = buildBestMatch(p2.selectedIncidents[0], p2.selectedIncidents);
  const finalGuidance = buildFinalGuidance(p2.selectedIncidents, p2.selectedIncidents[0], bestMatch, understood, lang);

  let answer: Phase3Answer = {
    responseType: "GUIDANCE",
    detectedLanguage: lang,
    yourQuestion: rawQuery,
    whatSystemUnderstood: understood,
    relevantIncidents,
    explainTheConnection,
    bestMatch,
    finalGuidance,
  };

  // Pre-display Response Validation Layer
  const validation = validatePhase3Response(answer);
  if (!validation.isValid) {
    if (validation.validIncidentIndices.length > 0) {
      const keptSelected = validation.validIncidentIndices.map((i) => p2.selectedIncidents[i]);
      const keptCards = validation.validIncidentIndices.map((i) => relevantIncidents[i]);
      const keptConn = validation.validIncidentIndices.map((i) => explainTheConnection[i]);
      const keptBest = buildBestMatch(keptSelected[0], keptSelected);
      const keptGuidance = buildFinalGuidance(keptSelected, keptSelected[0], keptBest, understood, lang);
      answer = {
        ...answer,
        relevantIncidents: keptCards,
        explainTheConnection: keptConn,
        bestMatch: keptBest,
        finalGuidance: keptGuidance,
      };
      const recheck = validatePhase3Response(answer);
      answer.validationReport = { passed: recheck.isValid, checks: recheck.checks, issues: recheck.issues };
      return answer;
    }

    return {
      responseType: "NO_MATCH",
      abstentionCategory: "NO_MATCH",
      detectedLanguage: lang,
      yourQuestion: rawQuery,
      whatSystemUnderstood: understood,
      relevantIncidents: [],
      explainTheConnection: [],
      bestMatch: null,
      finalGuidance: null,
      noMatchMessage: NO_MATCH_MESSAGE,
      generalGuidanceFallback: buildGeneralGuidanceFallback(rawQuery, understood, "NO_MATCH"),
      validationReport: { passed: false, checks: validation.checks, issues: validation.issues },
    };
  }

  answer.validationReport = { passed: validation.isValid, checks: validation.checks, issues: validation.issues };
  return answer;
}
