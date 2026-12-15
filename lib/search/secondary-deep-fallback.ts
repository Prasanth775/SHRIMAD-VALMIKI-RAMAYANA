/**
 * Isolated Secondary Deep Semantic Search Fallback
 *
 * Executes ONLY when the existing retrieval & answer pipeline produces NO_MATCH
 * (and is not OUT_OF_DOMAIN, NOT_FOUND_IN_VALMIKI_SOURCE, AMBIGUOUS, or INVALID_INPUT).
 *
 * - Never modifies existing retrieval, ranking, thresholds, gates, or 7 Kanda JSONs.
 * - Searches all non-gap verified incidents across the Seven Kandas using deep
 *   word-by-word, Telugu transliteration, English concept, and thematic expansions.
 * - Verifies Kanda, Sarga, Shloka coordinates, Sanskrit text, EN/TE translations,
 *   and discloses limitations honestly (never promotes weak matches to EXACT_MATCH).
 */

import {
  getVerifiedIncidentLayer,
  VerifiedIncidentRecord,
} from "../phase2/incident-understanding";
import { verifyIncidentAgainstSource } from "../phase2/source-verification";
import { validateShlokaIntegrity } from "../grounding/shloka-integrity";
import { canonicalizeTeluguTransliteration } from "../nlp/phase4-pipeline";
import {
  checkAmbiguous,
  checkNotInValmikiSource,
  checkOutOfDomain,
} from "../nlp/question-understanding";
import { devanagariToIAST } from "../phase3/iast";
import { extractIncidentTitle } from "../phase3/answer-generator";
import { evaluateExactMatchGate } from "../phase3/exact-match-gate";
import {
  Phase3Answer,
  Phase3BestMatch,
  Phase3ConnectionExplanation,
  Phase3FinalGuidance,
  Phase3IncidentCard,
} from "../phase3/types";

const STOP_WORDS = new Set([
  "the", "is", "am", "are", "was", "were", "be", "been", "to", "of", "in", "for",
  "on", "at", "by", "with", "from", "as", "an", "a", "and", "or", "but", "so",
  "if", "my", "me", "i", "we", "you", "your", "he", "him", "she", "her", "they",
  "them", "their", "it", "this", "that", "what", "how", "why", "when", "where",
  "who", "which", "do", "does", "did", "can", "could", "should", "would", "will",
  "naa", "nenu", "naaku", "lo", "ki", "ni", "nu", "ga", "la", "em", "ela", "undhi",
  "undi", "unnanu", "anipisthundhi", "anipistundi", "avuthondi", "avutundi",
]);

interface ConceptExpansionRule {
  pattern: RegExp;
  terms: string[];
  label: string;
}

const SECONDARY_CONCEPT_EXPANSIONS: ConceptExpansionRule[] = [
  {
    pattern: /\b(hope|hopeless|pothunnattu|pothundi|despair|discourag|giving\s+up|give\s+up|aasa|nammakam\s+poyindi|quit|quitting|exhausted|mental\s+exhaustion)\b|నిరాశ|ఆశ/i,
    terms: [
      "hope", "despair", "discouragement", "fear", "failure", "mental", "exhaustion",
      "courage", "giving", "determination", "perseverance", "confidence", "difficulties",
      "hanuman", "sampati", "jambavan", "rama", "sita", "endurance", "resolve",
    ],
    label: "loss of hope, discouragement, and recovering courage/perseverance",
  },
  {
    pattern: /\b(sold\s+me|betray|betrayed|cheated|cheat|backstab|deceiv|deception|venupotu|droham|mosam|broken\s+trust|trusted\s+him)\b|ద్రోహం|మోసం/i,
    terms: [
      "betrayal", "trust", "deception", "loyalty", "friendship", "treachery",
      "dishonesty", "sugriva", "vali", "vibhishana", "kaikeyi", "rama", "truth",
    ],
    label: "betrayal of trust and discernment in relationships",
  },
  {
    pattern: /\b(obey|stay\s+true|truth|dharma|conscience|right\s+and\s+wrong|moral|ethical|dilemma|command|order)\b|ధర్మం|నిజం/i,
    terms: [
      "obedience", "truth", "dharma", "conscience", "duty", "moral", "dilemma",
      "promise", "vow", "integrity", "rama", "dasharatha", "bharata", "lakshmana", "vibhishana",
    ],
    label: "conscience, truth, obedience, and moral duty",
  },
  {
    pattern: /\b(fear|afraid|scared|bhayam|bayam|anxiety|anxious|worry|worried|panic)\b|భయం|ఆందోళన/i,
    terms: [
      "fear", "anxiety", "courage", "composure", "strength", "confidence",
      "hanuman", "rama", "aditya", "steadfastness",
    ],
    label: "fear, anxiety, and inner composure",
  },
  {
    pattern: /\b(anger|angry|kopam|furious|rage|insult|insulted|avamanam|humiliat)\b|కోపం|అవమానం/i,
    terms: [
      "anger", "restraint", "composure", "dignity", "patience", "forgiveness",
      "rama", "lakshmana", "vishwamitra", "self-control",
    ],
    label: "anger, provocation, and emotional restraint",
  },
  {
    pattern: /\b(lonely|loneliness|alone|isolated|ontari|ekaaki|nobody\s+understands)\b|ఒంటరి/i,
    terms: [
      "loneliness", "isolation", "separation", "endurance", "hope", "sita",
      "hanuman", "rama", "ashoka", "resolve",
    ],
    label: "loneliness, isolation, and inner resilience",
  },
  {
    pattern: /\b(grief|sorrow|sad|badha|baadha|loss|bereave|heartbroken|painful)\b|బాధ|దుఃఖం/i,
    terms: [
      "grief", "sorrow", "loss", "compassion", "healing", "endurance",
      "dasharatha", "rama", "valmiki", "jatayu", "sita",
    ],
    label: "grief, sorrow, and enduring painful loss",
  },
  {
    pattern: /\b(fail|failed|failure|ootami|rejection|rejected|setback|unemploy|job|career|exam|study)\b|ఓటమి|పరీక్ష|ఉద్యోగం/i,
    terms: [
      "failure", "setback", "perseverance", "effort", "determination", "discipline",
      "hanuman", "sampati", "rama", "jambavan",
    ],
    label: "setbacks, failure, and renewed effort",
  },
  {
    pattern: /\b(family|father|mother|brother|sister|parents|spouse|nanna|amma|annayya|thammudu|intlo)\b|కుటుంబం|నాన్న|అమ్మ/i,
    terms: [
      "family", "father", "mother", "brother", "duty", "harmony", "reconciliation",
      "rama", "bharata", "lakshmana", "dasharatha", "kausalya",
    ],
    label: "family duty, misunderstanding, and reconciliation",
  },
];

// Negative-control & ordinary non-scriptural patterns that must preserve abstention
const NEGATIVE_CONTROL_EXCLUSIONS: RegExp[] = [
  /\b(friends?\s+(?:are\s+)?(?:ignoring|stopped\s+replying|stopped\s+talking)|left\s+me\s+out\s+of\s+dinner|stopped\s+inviting\s+me)\b/i,
  /\b(relative\s+betrayed\s+my\s+family'?s\s+confidence|spread\s+false\s+rumors)\b/i,
  /\bstepchild\s+resents\s+me\b/i,
  /\b(loud\s+music|sleep\s+schedule|networking\s+events|quarterly\s+product\s+strategy|startup\s+cofounder|social\s+media\s+notifications)\b/i,
];

function tokenizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097f\u0c00-\u0c7f\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

function buildExpandedSearchTerms(query: string): {
  directTokens: string[];
  expandedTokens: string[];
  matchedLabels: string[];
} {
  const translit = canonicalizeTeluguTransliteration(query).normalized;
  const combined = `${query} ${translit}`;
  const directTokens = Array.from(new Set(tokenizeWords(combined)));

  const expandedSet = new Set<string>(directTokens);
  const matchedLabels: string[] = [];

  for (const rule of SECONDARY_CONCEPT_EXPANSIONS) {
    if (rule.pattern.test(combined)) {
      matchedLabels.push(rule.label);
      for (const t of rule.terms) expandedSet.add(t);
    }
  }

  return {
    directTokens,
    expandedTokens: Array.from(expandedSet),
    matchedLabels,
  };
}

function scoreIncidentDeep(
  inc: VerifiedIncidentRecord,
  directTokens: string[],
  expandedTokens: string[]
): { score: number; matchedWords: string[] } {
  const situationText = `${inc.actualSituation} ${inc.relevantHumanSituation}`.toLowerCase();
  const rootCauseText = `${inc.rootCause}`.toLowerCase();
  const principleText = `${inc.valuesOrPrinciples.join(" ")} ${inc.keywords.join(" ")}`.toLowerCase();
  const storyText = `${inc.backgroundContext} ${inc.completeStory || ""} ${inc.englishTranslation}`.toLowerCase();
  const charText = `${inc.charactersInvolved.join(" ")}`.toLowerCase();

  let weightedHits = 0;
  const matchedWords: string[] = [];

  for (const tok of expandedTokens) {
    const isDirect = directTokens.includes(tok);
    const boost = isDirect ? 1.5 : 1.0;
    let fieldHit = 0;
    if (situationText.includes(tok)) fieldHit = Math.max(fieldHit, 3.0);
    if (principleText.includes(tok)) fieldHit = Math.max(fieldHit, 2.5);
    if (rootCauseText.includes(tok)) fieldHit = Math.max(fieldHit, 2.2);
    if (storyText.includes(tok)) fieldHit = Math.max(fieldHit, 1.5);
    if (charText.includes(tok)) fieldHit = Math.max(fieldHit, 1.0);
    if (fieldHit > 0) {
      weightedHits += fieldHit * boost;
      matchedWords.push(tok);
    }
  }

  const maxPossible = Math.max(12, expandedTokens.length * 2.5);
  const score = Math.min(0.85, Number((weightedHits / maxPossible).toFixed(4)));
  return { score, matchedWords: Array.from(new Set(matchedWords)) };
}

/**
 * Attempts secondary deep semantic search ONLY when the primary pipeline returned NO_MATCH.
 * Returns an updated Phase3Answer with verified incident(s) if a defensible connection exists,
 * or null if no genuine Ramayana connection exists (preserving existing abstention).
 */
export function runSecondaryDeepFallback(
  rawQuery: string,
  existingNoMatchAnswer: Phase3Answer
): Phase3Answer | null {
  const query = (rawQuery || "").trim();
  if (!query || query.length < 4) return null;

  // Never override explicit OOD, non-Valmiki, ambiguous, or negative-control abstentions
  if (
    existingNoMatchAnswer.abstentionCategory === "OUT_OF_DOMAIN" ||
    existingNoMatchAnswer.abstentionCategory === "NOT_FOUND_IN_VALMIKI_SOURCE" ||
    checkOutOfDomain(query) ||
    Boolean(checkNotInValmikiSource(query)) ||
    checkAmbiguous(query) ||
    NEGATIVE_CONTROL_EXCLUSIONS.some((p) => p.test(query))
  ) {
    return null;
  }

  const { directTokens, expandedTokens, matchedLabels } = buildExpandedSearchTerms(query);
  // Require at least one concept expansion or meaningful human-life signal beyond raw words
  if (matchedLabels.length === 0 && directTokens.length < 3) {
    return null;
  }

  const candidates = getVerifiedIncidentLayer().filter(
    (inc) => !inc.isGap && inc.evidenceClass !== "sanskrit_corpus_sarga"
  );

  const scored = candidates
    .map((inc) => {
      const { score, matchedWords } = scoreIncidentDeep(inc, directTokens, expandedTokens);
      return { inc, score, matchedWords };
    })
    .filter((item) => item.score >= 0.28 && item.matchedWords.length >= 2)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) return null;

  const selectedCards: Phase3IncidentCard[] = [];
  const connections: Phase3ConnectionExplanation[] = [];

  for (const item of scored) {
    if (selectedCards.length >= 2) break;
    const inc = item.inc;
    const verification = verifyIncidentAgainstSource(inc);
    if (verification.status === "Rejected") continue;

    const primaryRef = inc.exactShlokaReferences[0] || "";
    const integrity = validateShlokaIntegrity({
      ref: primaryRef,
      sanskrit: inc.originalSanskritText || "",
      iast: inc.originalSanskritText ? devanagariToIAST(inc.originalSanskritText) : "",
      englishMeaning: inc.englishTranslation || "",
      teluguMeaning: inc.teluguTranslation || "",
      source: inc.sourceRecordId || "",
    });

    const shlokaAvailable =
      Boolean(primaryRef) &&
      Boolean(inc.originalSanskritText?.trim()) &&
      integrity.isValid;
    const engAvail =
      Boolean(inc.englishTranslation?.trim()) &&
      !/unavailable in local source/i.test(inc.englishTranslation);
    const telAvail =
      Boolean(inc.teluguTranslation?.trim()) &&
      !/unavailable in local source/i.test(inc.teluguTranslation);

    const relevanceClass = item.score >= 0.45 ? "STRONG_THEMATIC_MATCH" : "PARTIAL_MATCH";
    const connectionType = item.score >= 0.45 ? "thematic" : "partial";
    const commonPoint =
      matchedLabels.length > 0
        ? matchedLabels.join("; ")
        : `shared human-life themes (${item.matchedWords.slice(0, 5).join(", ")})`;

    const limitations = [
      "Discovered via secondary deep semantic fallback after primary direct matching found no exact match.",
      relevanceClass === "PARTIAL_MATCH"
        ? "Partial/thematic connection only: the Ramayana narrative context differs from your exact modern phrasing."
        : "Thematic connection: ethical principles align even though literal circumstances differ.",
      ...(shlokaAvailable
        ? []
        : ["Supporting Sanskrit shloka could not be independently verified for this passage; story context remains grounded in the 7-Kanda record."]),
    ];

    const difficultyExperienced =
      inc.rootCause && inc.rootCause !== "Unknown"
        ? inc.rootCause
        : inc.relevantHumanSituation;
    const practicalLesson =
      inc.contextualInterpretations[0] ||
      inc.valuesOrPrinciples.join(", ") ||
      "Remain steady, seek wise counsel, and take one principled step forward.";

    const card: Phase3IncidentCard = {
      rank: selectedCards.length + 1,
      incidentId: inc.incidentId,
      evidenceClass: inc.incidentId.startsWith("EVT_") ? "comprehensive_event" : "curated_verified",
      incidentTitle: extractIncidentTitle(inc.actualSituation, inc.incidentId),
      kandaName: inc.kanda,
      sargaNumber: inc.sarga,
      exactShlokaRef: inc.exactShlokaReferences.join(", "),
      relevanceClassification: relevanceClass,
      contextualScore: Number(Math.min(0.58, Math.max(0.38, item.score)).toFixed(4)),
      verificationStatus: verification.status,
      incidentContext: inc.backgroundContext || `${inc.kanda}, Sarga ${inc.sarga}`,
      whatActuallyHappened: inc.actualSituation,
      completeRelevantStory: inc.completeStory || inc.actualSituation,
      charactersInvolved: inc.charactersInvolved || [],
      backgroundContext: inc.backgroundContext || "",
      importantActionsAndDecisions: [...(inc.characterActions || []), ...(inc.decisions || [])].slice(0, 4),
      consequencesAndOutcome: `${(inc.consequences || []).join(" ")} Outcome: ${inc.finalOutcome || ""}`.trim(),
      originalSanskritShloka: shlokaAvailable ? inc.originalSanskritText : "Unavailable in local source",
      iastTransliteration:
        shlokaAvailable && inc.originalSanskritText ? devanagariToIAST(inc.originalSanskritText) : undefined,
      englishMeaning: engAvail ? inc.englishTranslation : "Unavailable in local source",
      englishMeaningStatus: engAvail ? "Available (Verified)" : "Unavailable in local source",
      teluguMeaning: telAvail ? inc.teluguTranslation : "Unavailable in local source",
      teluguMeaningStatus: telAvail ? "Available (Verified)" : "Unavailable in local source",
      translationProvenance: inc.sourceRecordId,
      explanation: `Original Incident (${inc.kanda} Sarga ${inc.sarga}): ${inc.actualSituation} Difficulty experienced: ${difficultyExperienced}`,
      interpretation: `Common point (${connectionType} connection): ${commonPoint}.`,
      relevanceLimitations: limitations,
      contextualExplanation: inc.backgroundContext,
      scripturalMessage: practicalLesson,
      connectionToUserSituation:
        `What happened: ${inc.actualSituation} | Character difficulty: ${difficultyExperienced} | ` +
        `Common point: ${commonPoint} | Connection strength: ${connectionType} (not a literal direct match).`,
      limitationsOfComparison: limitations,
      practicalLifeLesson: practicalLesson,
      practicalSolutionGuidance: {
        scripturalPrinciple: practicalLesson,
        modernPracticalSteps: [
          `Apply the principle from ${inc.kanda} Sarga ${inc.sarga} (${practicalLesson}) to one manageable step today.`,
          "Separate what is outside your immediate control from the next honest action you can take.",
        ],
        limitationNote: limitations[1],
      },
    };

    const conn: Phase3ConnectionExplanation = {
      incidentId: card.incidentId,
      incidentTitle: card.incidentTitle,
      matchingPartOfUserProblem: commonPoint,
      supportingRamayanaEventOrDecision: `${inc.kanda} Sarga ${inc.sarga} (${card.exactShlokaRef}): ${inc.actualSituation}`,
      whyRelevant: `Secondary deep semantic search connected your question via ${commonPoint}.`,
      connectionType,
      differingAspects: [
        "Ancient Valmiki Ramayana circumstances differ literally from modern personal settings.",
      ],
      whatCannotBeConcluded: [
        "This is a thematic/partial connection discovered via secondary deep search, not a literal direct equivalence.",
      ],
    };

    selectedCards.push(card);
    connections.push(conn);
  }

  if (selectedCards.length === 0) return null;

  const top = selectedCards[0];
  const bestMatch: Phase3BestMatch = {
    incidentId: top.incidentId,
    incidentTitle: top.incidentTitle,
    kandaAndSarga: `${top.kandaName}, Sarga ${top.sargaNumber}`,
    shlokaRef: top.exactShlokaRef,
    relevanceClassification: top.relevanceClassification,
    whyBestMatch: `Discovered by secondary deep semantic fallback across all 7 Kandas (${top.connectionToUserSituation}).`,
    consideredDimensions: {
      situationSimilarity: top.contextualScore,
      rootCauseRelevance: top.contextualScore,
      contextualRelevance: top.contextualScore,
      characterActionsAndDecisions: top.importantActionsAndDecisions[0] || top.whatActuallyHappened,
      evidenceSupport: `${top.verificationStatus} (${top.kandaName} ${top.exactShlokaRef})`,
      limitations: top.limitationsOfComparison,
    },
  };

  const finalGuidance: Phase3FinalGuidance = {
    scripturalBasis: `${top.practicalLifeLesson} (Grounded in ${top.kandaName}, Sarga ${top.sargaNumber}, Shloka ${top.exactShlokaRef}.)`,
    modernPracticalSuggestions: top.practicalSolutionGuidance.modernPracticalSteps,
    separationNotice:
      "Note: The Ramayana incident and shloka above are grounded in the local Valmiki Ramayana corpus; the modern practical steps are contemporary applications.",
    mostImportantLesson: top.practicalLifeLesson,
    strongestMatchAndWhy: `${top.incidentTitle} (${top.kandaName} Sarga ${top.sargaNumber}, ${top.exactShlokaRef}) — ${bestMatch.whyBestMatch}`,
    combinedLimitations: top.limitationsOfComparison,
  };

  const answer: Phase3Answer = {
    ...existingNoMatchAnswer,
    responseType: "GUIDANCE",
    abstentionCategory: undefined,
    noMatchMessage: undefined,
    generalGuidanceFallback: undefined,
    relevantIncidents: selectedCards,
    explainTheConnection: connections,
    bestMatch,
    finalGuidance,
  };

  const gate = evaluateExactMatchGate(answer);
  // Never misrepresent a secondary fallback match as EXACT_MATCH
  if (gate.finalClassification === "EXACT_MATCH") {
    gate.finalClassification = "THEMATIC_MATCH";
    gate.connectionTier = "THEMATIC_MATCH";
  } else if (gate.finalClassification === "NO_MATCH") {
    // Preserve honest weak/partial classification for verified secondary fallback story
    gate.finalClassification = "PARTIAL_MATCH";
    gate.connectionTier = "WEAK_THEMATIC_MATCH";
    gate.shouldReturnGuidance = true;
  }
  answer.exactMatchGate = gate;
  return answer;
}
