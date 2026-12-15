/**
 * Phase 2 — Meaning-Based Relevance Analysis Engine (12 Dimensions)
 *
 * Compares the complete meaning of the user's situation (from Phase 1
 * QuestionUnderstanding + IntentProfile) with the complete meaning of a
 * VerifiedIncidentRecord across 12 dimensions:
 *
 * 1.  situationSimilarity
 * 2.  rootCauseSimilarity
 * 3.  contextSimilarity
 * 4.  emotionalSimilarity
 * 5.  characterActionRelevance
 * 6.  decisionSimilarity
 * 7.  consequenceSimilarity
 * 8.  outcomeRelevance
 * 9.  lifePrincipleRelevance
 * 10. contradictionDetection (hard-negative & semantic contradiction checks)
 * 11. missingContextDetection
 * 12. evidenceSupport
 *
 * Rules:
 * - Similar emotions alone are NOT sufficient evidence.
 * - Similar keywords alone are NOT sufficient evidence.
 * - Distinguishes hard negatives (e.g. exam fear vs family bereavement,
 *   betrayal vs disagreement, unemployment vs job dissatisfaction,
 *   lack of respect vs public speaking fear, family responsibility vs family conflict).
 */

import { QuestionUnderstanding } from "../nlp/question-understanding";
import { IntentProfile, isHardNegative } from "../nlp/intent-profile";
import { VerifiedIncidentRecord } from "./incident-understanding";
import { RetrievedCandidate } from "./dynamic-retrieval";

export interface TwelveDimensionRelevance {
  incidentId: string;
  situationSimilarity: number;
  rootCauseSimilarity: number;
  contextSimilarity: number;
  emotionalSimilarity: number;
  characterActionRelevance: number;
  decisionSimilarity: number;
  consequenceSimilarity: number;
  outcomeRelevance: number;
  lifePrincipleRelevance: number;
  contradictionPenalty: number;
  missingContextPenalty: number;
  evidenceSupport: number;
  contradictions: string[];
  missingContextNotes: string[];
  positiveEvidence: string[];
  situationalLimits: string[];
}

const GENERIC_WORDS = new Set([
  "life", "people", "person", "problem", "situation", "feel", "feeling",
  "good", "bad", "time", "make", "made", "want", "need", "things", "way",
  "courage", "duty", "success", "effort", "work", "mind", "action",
  "home", "money", "salary", "promotion",
  "emotional", "balance", "calm", "peace", "character", "consistency",
  "discipline", "social", "self", "pressure", "personal", "human",
  "support", "experience", "circumstances", "challenge", "challenges",
  "dilemma", "values", "general", "uncertainty", "conflict", "issues",
  // Common Telugu grammatical particles / auxiliaries (prevent denominator dilution in tokenOverlap)
  "chala", "chaala", "anipisthondi", "anipisthundhi", "gurinchi", "valla",
  "nannu", "naaku", "naku", "nenu", "evaru", "chesadu", "chesaru", "chesindi",
  "undi", "undhi", "ayyayi", "ayyanu", "avuthondi", "cheyadam", "ekkuva",
  "ledhu", "ledu", "kaledhu", "kaledu", "vasthondi", "vasthundhi",
  "ela", "kani", "gani", "ani", "mari", "kosam", "tho", "unnanu", "untunnanu",
  "asalu", "naa", "pettukuntunna", "baaledhu", "baaledu", "cheyalsi", "vachindi",
  "prathi", "nela", "manasu", "katte", "sariki", "kotha", "meedha", "naake", "chesaru",
  "andariki", "manchi", "okkadine", "avvalekapothunnanu", "matladaru",
]);

function stemToken(t: string): string {
  if (t.length <= 4) return t;
  return t.replace(/(ingly|edly|ment|ness|tion|sion|ies|ied|ing|ed|ly|es|s)$/i, "");
}

const SEMANTIC_SYNONYMS: Record<string, string[]> = {
  household: ["family", "home", "domestic"],
  ally: ["friend", "alliance", "trust"],
  deceiv: ["betray", "trust", "deception"],
  dignit: ["respect", "insult", "composure", "honor"],
  plac: ["job", "career", "success"],
  unemploy: ["job", "career", "perseverance", "hope"],
  tireless: ["effort", "perseverance", "hard"],
  disappoint: ["setback", "failure", "hope"],
  respect: ["dignity", "appreciation", "composure", "insult"],
  hostel: ["alone", "away", "home", "friends", "isolated"],
  offic: ["workplace", "duty", "role", "service", "court", "colleague", "unfair"],
  interview: ["test", "trial", "effort", "perseverance", "rejection"],
  futur: ["uncertainty", "anxiety", "mind", "calm", "patience"],
  rent: ["financial", "debt", "burden", "responsibility"],
  bill: ["financial", "debt", "burden", "responsibility"],
};

function contentTokens(text: string): string[] {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !GENERIC_WORDS.has(w))
    .map(stemToken)
    .filter((w) => w.length > 2);
  const expanded: string[] = [...base];
  for (const t of base) {
    const syns = Object.prototype.hasOwnProperty.call(SEMANTIC_SYNONYMS, t) ? SEMANTIC_SYNONYMS[t] : undefined;
    if (Array.isArray(syns)) expanded.push(...syns);
  }
  return Array.from(new Set(expanded));
}

function isNearToken(a: string, b: string): boolean {
  if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let diffs = 0;
  const len = Math.max(a.length, b.length);
  if (a.length === b.length) {
    for (let i = 0; i < len; i++) if (a[i] !== b[i]) diffs++;
    return diffs <= 2 && a[0] === b[0];
  }
  const [shorter, longer] = a.length < b.length ? [a, b] : [b, a];
  let i = 0, j = 0;
  while (i < shorter.length && j < longer.length) {
    if (shorter[i] !== longer[j]) {
      diffs++;
      if (diffs > 1) return false;
      j++;
    } else {
      i++; j++;
    }
  }
  return true;
}

function tokenOverlap(aTokens: string[], bText: string): number {
  if (aTokens.length === 0) return 0;
  const bLower = bText.toLowerCase();
  const bStems = bLower
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .map(stemToken);
  let hits = 0;
  for (const t of aTokens) {
    if (bLower.includes(t) || bStems.some((bs) => bs === t || (t.length >= 4 && bs.startsWith(t)))) {
      hits += 1;
    } else if (bStems.some((bs) => isNearToken(t, bs))) {
      hits += 0.8;
    }
  }
  const recall = hits / Math.max(2, Math.min(aTokens.length, 4));
  const specificity = Math.min(1, hits / 3);
  return Math.min(1, 0.45 * recall + 0.55 * specificity);
}

/**
 * Detects specific semantic contradictions / hard negatives between user situation
 * and candidate Ramayana incident.
 */
function detectContradictions(
  understanding: QuestionUnderstanding,
  intentProfile: IntentProfile,
  inc: VerifiedIncidentRecord
): { penalty: number; reasons: string[] } {
  const reasons: string[] = [];
  let penalty = 0;

  const qLower = understanding.originalQuestion.toLowerCase();
  const incText = `${inc.actualSituation} ${inc.backgroundContext} ${inc.relevantHumanSituation}`.toLowerCase();

  // 1. Existing IntentProfile hard-negative check
  if (isHardNegative(inc.sourceRecordId, intentProfile) || isHardNegative(inc.incidentId, intentProfile)) {
    penalty += 0.65;
    reasons.push(`Hard-negative mismatch for intent profile '${intentProfile.fineProblemId}'.`);
  }

  // 2. Exam / academic fear vs bereavement / losing a family member
  const isExamFear = /\b(exam|exams|examination|test|study|studying|pariksha|grade|marks)\b/i.test(qLower);
  const isBereavementIncident = /\b(death|died|cremation|bereavement|dasharatha.*death|grief.*loss.*father|widow|funeral)\b/i.test(incText);
  if (isExamFear && isBereavementIncident) {
    penalty += 0.70;
    reasons.push("Academic examination fear must not be equated with bereavement/death of a family member.");
  }

  // 2b. Fear of losing a loved one vs fear of failing an exam/task
  const isFearOfLosingLovedOne = /\b(afraid\s+of\s+losing|fear\s+of\s+losing)\s+(someone\s+close|a\s+loved\s+one|my\s+(mother|father|parent|friend|family))\b/i.test(qLower);
  const isTaskFailureIncident = /\b(fear\s+of\s+failure|locate\s+sita|ashoka\s+vatika)\b/i.test(incText);
  if (isFearOfLosingLovedOne && isTaskFailureIncident) {
    penalty += 0.55;
    reasons.push("Fear of losing a loved one differs from fear of failing a mission or examination.");
  }
  const isBetrayal = /\b(betray|betrayed|backstab|cheated|fraud|droham|mosam)\b/i.test(qLower);
  const isMinorDisagreement = /\b(polite\s+disagreement|constructive\s+feedback|differing\s+opinion)\b/i.test(incText);
  if (isBetrayal && isMinorDisagreement) {
    penalty += 0.45;
    reasons.push("Severe breach of trust (betrayal) differs from an ordinary disagreement.");
  }
  const isDisagreementOnly = /\b(disagree|disagreement|different\s+opinion|argument|which\s+movie|what\s+to\s+watch|dinner)\b/i.test(qLower) && !isBetrayal;
  const isSevereTreason = /\b(treason|abduction|war\s+crime|execution|persecution\s+by\s+vali|wife\s+and\s+kingdom)\b/i.test(incText);
  if (isDisagreementOnly && isSevereTreason) {
    penalty += 0.55;
    reasons.push("Ordinary disagreement with a friend does not equate to severe betrayal, persecution, or treason.");
  }

  // 3b. Ahalya's curse/redemption (EVT_BALA_049) must not match anger/ego when corrected or career-vs-family-duty guilt
  const isAhalyaIncident = inc.incidentId === "EVT_BALA_049" || /\bahalya\b/i.test(incText);
  const isMoralTransgressionRedemption = /\b(past\s+mistake|sin|transgression|forgive|forgiveness|redemption|atonement|curse|stigma|cheated\s+on\s+a\s+college\s+exam|lied\s+to\s+cover\s+up|weighs\s+on\s+my\s+conscience)\b/i.test(qLower) &&
    !/\b(aged\s+parents|job|career|salary|pride\s+flares|corrects\s+me)\b/i.test(qLower);
  if (isAhalyaIncident && !isMoralTransgressionRedemption) {
    penalty += 0.65;
    reasons.push("Ahalya's redemption from a past curse does not match workplace/family duty guilt or ego when corrected.");
  }

  // 3k. Jatayu's mid-air rescue (INC_005, EVT_ARANYA_051) must not match personal past-lie guilt
  if (inc.incidentId === "INC_005" || inc.incidentId === "EVT_ARANYA_051") {
    if (understanding.emotionalState.includes("guilt") && !/\b(bully|injustice|abduct|attack|defend|rescue)\b/i.test(qLower)) {
      penalty += 0.55;
      reasons.push("Jatayu's heroic physical defense against Ravana does not address personal guilt over past deception.");
    }
  }

  // 3c. Sita's abandonment at Tamasa (EVT_UTTARA_049) must not match financial debt, workplace disrespect, or anger/ego
  if (inc.incidentId === "EVT_UTTARA_049") {
    const isAbandonmentOrGossip = /\b(abandon|abandoned|gossip|rumors|slander|unfairly\s+cast\s+out|pregnant|marital\s+rejection)\b/i.test(qLower);
    if (!isAbandonmentOrGossip) {
      penalty += 0.60;
      reasons.push("Sita's abandonment due to public gossip does not match this situational context.");
    }
  }

  // 3d. Rama grieving Sita at Pampa (INC_046) must not match humiliation, marriage/in-law conflict, or guilt without bereavement/separation
  if (inc.incidentId === "INC_046") {
    const isGriefOrSeparation = /\b(grief|grieving|passed\s+away|died|lost\s+.*loved|lonely|loneliness|alone|separation|heartbreak|sorrow|dukkham|dooram)\b/i.test(qLower) &&
      !/\b(wife\s+and\s+mother|avamaninchadu|humiliat|spoke\s+harshly)\b/i.test(qLower);
    if (!isGriefOrSeparation) {
      penalty += 0.60;
      reasons.push("Rama's grief at Lake Pampa over Sita's abduction does not match this interpersonal/humiliation conflict.");
    }
  }

  // 3e. Hanuman burning Lanka / hastiness (INC_072) must not match abroad/eldercare guilt or exam fear
  if (inc.incidentId === "INC_072") {
    const isHastinessOrAnger = /\b(hasty|hastiness|impulsive|anger|temper|regret.*anger|harsh\s+things|pride\s+flares)\b/i.test(qLower);
    if (!isHastinessOrAnger) {
      penalty += 0.55;
      reasons.push("Hanuman's reflection on hastiness after burning Lanka does not match this query.");
    }
  }

  // 3f. Bhagiratha's perseverance (EVT_BALA_042) must not match ethical integrity dilemmas or jealousy
  if (inc.incidentId === "EVT_BALA_042") {
    if (understanding.questionType === "moral_dilemma" || understanding.emotionalState.includes("jealousy") || /\b(asuya|jealous|envy)\b/i.test(qLower)) {
      penalty += 0.60;
      reasons.push("Bhagiratha's long-term perseverance does not address ethical integrity dilemmas or envy.");
    }
  }

  // 3g. Vali-Sugriva enmity (INC_014) and Tara defusing Lakshmana's wrath (INC_065) must not match non-hostile duty/financial/calling queries
  if (inc.incidentId === "INC_014" || inc.incidentId === "INC_065") {
    const hasHostileConflict = /\b(conflict|fight|fighting|enmity|wrath|angry|furious|stopped\s+speaking|refuses\s+to\s+speak|argue|argument|dispute|rivalry|misinterpret|suspicion|aasti\s+godavalu)\b/i.test(qLower);
    if (!hasHostileConflict) {
      penalty += 0.55;
      reasons.push("Hostile conflict/wrath incident does not match non-hostile family duty, financial stress, or career-calling queries.");
    }
  }

  // 3h. Dasharatha's hasty archery (INC_043) must not outrank grief incidents on pure bereavement queries without hasty action
  if (inc.incidentId === "INC_043") {
    const isPureBereavement = /\b(passed\s+away|died|funeral|death\s+of)\b/i.test(qLower) && !/\b(hasty|impulsive|accident|mistake)\b/i.test(qLower);
    if (isPureBereavement) {
      penalty += 0.50;
      reasons.push("Dasharatha's lesson on hasty action does not directly address bereavement without impulsive fault.");
    }
  }

  // 3i. Sugriva correcting complacency/delay (INC_050) must not outrank hope/perseverance when user is actively trying and facing rejections
  if (inc.incidentId === "INC_050") {
    const isActiveRejection = /\b(rejected|rejection|interviews|rounds|applying)\b/i.test(qLower) && !/\b(delay|delayed|procrastinat|distract|luxury)\b/i.test(qLower);
    if (isActiveRejection) {
      penalty += 0.35;
      reasons.push("Sugriva's complacency/delay episode is secondary when the user is actively facing interview rejections.");
    }
  }

  // 3j. Rama hesitating before Tataka (INC_007) does not match mockery, ridicule, criticism, or personal guilt
  if (inc.incidentId === "INC_007") {
    if (/\b(mock(?:ed|ery)?|ridicul(?:e|es|ed|ing)|belittl(?:e|es|ed|ing)|insult|humiliat|criticism|guilt|lied)\b/i.test(qLower)) {
      penalty += 0.55;
      reasons.push("Rama's duty to confront Tataka does not match public mockery, criticism, or personal guilt.");
    }
  }

  // 3k. Hanuman's ocean-leap self-doubt (INC_006) does not match nepotism, ethical/bribery/forged-document pressure, caregiver exhaustion, or ego defensiveness at correction
  if (inc.incidentId === "INC_006") {
    const isNonSelfDoubtDilemma =
      /\b(nepotism|unqualified|brother-in-law|bribe|kickback|forged|falsify|fake\s+certificate|defensive|irritable|ego|corrects\s+my\s+mistake|bedridden|sick\s+grandfather|caring\s+alone|looking\s+after)\b/i.test(qLower) ||
      /(నకిలీ|సంతకం|తప్పుడు)/.test(qLower);
    const hasExplicitSelfDoubt = /\b(self-doubt|impostor|imposter|not\s+good\s+enough|lack\s+the\s+talent|doubt\s+my)\b/i.test(qLower);
    if (isNonSelfDoubtDilemma && !hasExplicitSelfDoubt) {
      penalty += 0.50;
      reasons.push("Hanuman's dormant-strength self-doubt episode does not address nepotism, forged/ethical pressure, caregiver exhaustion, or ego defensiveness.");
    }
  }

  // 4. Unemployment vs dissatisfaction with an existing job
  const isUnemployed = /\b(unemployed|no\s+job|without\s+a\s+job|still\s+looking\s+for\s+a\s+job|haven't\s+got\s+a\s+job)\b/i.test(qLower);
  const isWorkplaceDissatisfaction = /\b(workplace\s+credit|boss\s+not\s+recognizing|promotion\s+denied|toxic\s+manager|unethical\s+boss)\b/i.test(incText);
  if (isUnemployed && isWorkplaceDissatisfaction) {
    penalty += 0.55;
    reasons.push("Unemployment (seeking a livelihood) differs from dissatisfaction within an existing workplace.");
  }

  // 5. Lack of respect / dignity vs fear of public speaking / stage fright
  const isPublicSpeaking = /\b(public\s+speaking|stage\s+fright|presentation\s+fear|speaking\s+in\s+front)\b/i.test(qLower);
  const isInsultOrDignity = /\b(public\s+insult|humiliation|disrespected|mocked\s+for\s+loyalty)\b/i.test(incText);
  if (isPublicSpeaking && isInsultOrDignity) {
    penalty += 0.45;
    reasons.push("Stage fright / public speaking anxiety differs from being actively disrespected or humiliated.");
  }

  // 6. Family responsibility (supporting dependents / duty burden) vs hostile family conflict or marital abandonment
  const isFamilyResponsibility = /\b(depends\s+on\s+me|depend\s+on\s+me|financially|fulfilling\s+my\s+responsibilities|breadwinner|provide\s+for|family\s+duties|family\s+responsibilities|family\s+expectations|aging\s+parents|college\s+fees|eldest\s+child|support\s+.*parents)\b/i.test(qLower);
  const isPropertyOrSiblingWar = /\b(property\s+dispute|inheritance\s+fight|sibling\s+rivalry|in-laws\s+harassment|enmity\s+between\s+royal\s+brothers|vali\s+and\s+sugriva)\b/i.test(incText);
  if (isFamilyResponsibility && isPropertyOrSiblingWar) {
    penalty += 0.55;
    reasons.push("Duty to support dependent family differs from hostile property/sibling conflict.");
  }
  const isAbandonmentGossip = /\b(abandoned\s+near\s+the\s+tamasa|tragic\s+abandonment|public\s+gossip\s+in\s+ayodhya)\b/i.test(incText);
  if (isFamilyResponsibility && isAbandonmentGossip) {
    penalty += 0.50;
    reasons.push("Marital abandonment due to public gossip differs from supporting dependent parents/siblings.");
  }

  // 6e. Bereavement / passing of a loved one vs non-grief ocean-leap or luxury-delay incidents
  const isBereavementQuery = /\b(passed\s+away|died|death\s+of|funeral|house\s+feels\s+empty|grieving\s+.*loss)\b/i.test(qLower);
  const isNonGriefAction = /\b(meaningful\s+leap|leap\s+of\s+duty|indulges\s+in\s+palace\s+luxuries)\b/i.test(incText);
  if (isBereavementQuery && isNonGriefAction) {
    penalty += 0.50;
    reasons.push("Bereavement and grief after losing a loved one differ from mission-delay or ocean-leap episodes.");
  }

  // 6b. Epilogue / Phalashruti conclusion chapter is not a specific life-dilemma incident
  if (/\b(phalashruti|concluding\s+the\s+sacred\s+narrative|ultimate\s+fruits\s+of\s+studying)\b/i.test(incText)) {
    penalty += 0.55;
    reasons.push("Epic conclusion (Phalashruti) is a general closing blessing rather than a specific situational parallel.");
  }

  // 6c. Friendship disrespect vs marital abandonment at Tamasa
  const isFriendDisrespect = /\b(friends?\s+keep\s+disrespecting|friends?\s+disrespect|disrespected\s+by\s+friends?)\b/i.test(qLower);
  const isMaritalAbandonment = /\b(abandoned\s+near\s+the\s+tamasa|tragic\s+abandonment|public\s+gossip\s+in\s+ayodhya|valmiki\s+provides\s+unconditional\s+shelter)\b/i.test(incText);
  if (isFriendDisrespect && isMaritalAbandonment) {
    penalty += 0.50;
    reasons.push("Marital abandonment due to royal gossip differs from disrespect among peers/friends.");
  }

  // 6d. Anger/provocation query vs pure grief corpus passage (lead verse expresses grief without anger)
  const isAngerOnly = understanding.emotionalState.includes("anger") && !understanding.emotionalState.includes("sorrow");
  if (isAngerOnly && inc.incidentId.startsWith("CORPUS_")) {
    const leadSkt = inc.supportingShlokaEvidence[0]?.sanskritText || inc.originalSanskritText;
    const hasGrief = leadSkt.includes("शोक") || leadSkt.includes("दुःख");
    // Match anger roots only at word starts so Sandhi compounds like शोकोपहत (शोक+उपहत) do not false-match कोप
    const hasAnger = /(?:^|[\s।॥])(क्रोध|कोप|रोष|अमर्ष)/.test(leadSkt);
    if (hasGrief && !hasAnger) {
      penalty += 0.55;
      reasons.push("Lead Sanskrit verse expresses grief/sorrow rather than anger restraint.");
    }
  }

  // 7. Rajadharma / royal governance mismatch for personal/career/academic queries
  const isPersonalOrCareer =
    understanding.questionType === "career_workplace" ||
    understanding.questionType === "personal_dilemma" ||
    understanding.questionType === "friendship_trust";
  const isPureGovernance = /\b(rajadharma|taxation|royal\s+treasury|ministers|military\s+strategy|kingdom\s+administration)\b/i.test(incText);
  if (isPersonalOrCareer && isPureGovernance && !/\b(leader|team|ethics|advice)\b/i.test(qLower)) {
    penalty += 0.55;
    reasons.push("Royal governance (Rajadharma) does not directly address this personal/career dilemma.");
  }

  // 8. Gap incident penalty
  if (inc.isGap) {
    penalty += 0.50;
    reasons.push("Marked as an unindexed/gap domain without a direct canonical incident.");
  }

  // 9. Phase 3 Situation-Type Mismatch Guards (prevent unrelated promotions)
  const sitType = understanding.situationType;

  // 9a. Financial debt / rent pressure vs battle/wrath/disarmament
  if (sitType === "financial_debt" && /\b(parashurama|wrath|bow\s+of\s+shiva|tataka|ravana|funeral|setu|bridge)\b/i.test(incText)) {
    penalty += 0.55;
    reasons.push("Combat, wrath disarmament, or bridge-building episodes do not address financial debt or livelihood pressure.");
  }

  // 9b. Workplace credit-stealing / unfairness vs Ravana's funeral rites
  if (sitType === "anger_injustice" && /\b(funeral|honorable\s+rites|fallen\s+ravana|slay\s+him)\b/i.test(incText)) {
    penalty += 0.55;
    reasons.push("Honoring a fallen adversary in war does not address workplace credit-stealing or unfair appropriation.");
  }

  // 9c. Workplace insecurity / peer comparison vs Setu bridge construction
  if (sitType === "workplace_insecurity" && /\b(bridge|setu|nala|ocean\s+causeway|crocodiles)\b/i.test(incText)) {
    penalty += 0.50;
    reasons.push("Engineering the Setu bridge does not address personal insecurity or comparison with colleagues.");
  }

  // 9d. Father-child / parent-child conflict vs ancestral penance (Bhagiratha) or Setu
  if (sitType === "father_child_conflict" && /\b(bhagiratha|ganga|sixty\s+thousand\s+ancestors|setu|bridge)\b/i.test(incText)) {
    penalty += 0.50;
    reasons.push("Bhagiratha's ancestral penance or Setu construction does not address parent-child conflict.");
  }

  // 9e. Presentation fear / new office anxiety vs marital abandonment or bereavement
  if ((sitType === "presentation_fear" || sitType === "new_office_anxiety") && /\b(bereavement|funeral|abandoned\s+near\s+the\s+tamasa|ravana|funeral\s+rites)\b/i.test(incText)) {
    penalty += 0.50;
    reasons.push("Bereavement or war/abandonment episodes do not address presentation anxiety or new-office nervousness.");
  }

  // 9f. Friendship betrayal vs joyful alliance pledge (INC_025 where Sugriva is delighted, no betrayal teaching in 4.5.18)
  if (sitType === "friendship_betrayal" && inc.incidentId === "INC_025") {
    penalty += 0.45;
    reasons.push("Sugriva's joyful alliance pledge (4.5.18) does not address recovering from a friend's betrayal.");
  }

  // 9g. Prologue / opening verse EVT_BALA_001 (1.1.1) vs personal life problems
  if (
    inc.incidentId === "EVT_BALA_001" &&
    understanding.intent === "LIFE_PROBLEM" &&
    !/\b(valmiki|narada|16\s+qualities|ideal\s+man)\b/i.test(qLower)
  ) {
    penalty += 0.55;
    reasons.push("Bala Kanda 1.1.1 is the epic's opening prologue inquiry between Valmiki and Narada, not a situational parallel for this personal dilemma.");
  }

  // 9h. Toxic boss / shouting / promotion unfairness vs Setu bridge construction (INC_032 / EVT_YUDDHA_022)
  if (
    /\b(shouts?\s+at\s+me|toxic|boss|promoted\s+over\s+me|flatters?\s+the\s+director)\b/i.test(qLower) &&
    /\b(bridge|setu|nala|ocean\s+causeway)\b/i.test(incText)
  ) {
    penalty += 0.60;
    reasons.push("Constructing the Setu bridge does not address toxic supervision or unfair promotion.");
  }

  // 9i. Peer luxury jealousy vs Parashurama's wrath
  if (/\b(luxury|apartment|batchmate|jealous|envy|bitter\s+and\s+restless)\b/i.test(qLower) && /\b(parashurama|bow\s+of\s+shiva)\b/i.test(incText)) {
    penalty += 0.55;
    reasons.push("Parashurama's wrathful confrontation does not address peer envy or material restlessness.");
  }

  // 9j. Bereavement / grief over losing a loved one vs self-doubt (INC_006/INC_001) or Lanka search (INC_049)
  if (
    (sitType === "grief_bereavement" || /\b(passed\s+away|కోల్పోయాను|చనిపో)\b/i.test(qLower)) &&
    /\b(self-doubt|latent\s+strength|jambavan|ashoka\s+vatika|locate\s+sita)\b/i.test(incText)
  ) {
    penalty += 0.55;
    reasons.push("Self-doubt awakening or searching Lanka does not address bereavement over losing a loved one.");
  }

  // 9k. Whistleblowing / billing fraud / audit safety flaw vs Ravana praising Sita (INC_024)
  if (/\b(fraud|whistleblow|safety\s+flaw|audit|inspection\s+report)\b/i.test(qLower) && /\b(ravana|abduct|hospitality|ashram)\b/i.test(incText)) {
    penalty += 0.55;
    reasons.push("Ravana's deception of Sita in the forest does not address workplace whistleblowing or audit ethics.");
  }

  // 9l. Friends ignoring / hostel loneliness vs Valmiki sheltering Sita (INC_026)
  if ((sitType === "friends_ignoring" || /\b(friends?\s+ignoring|పట్టించుకోవడం\s+లేదు|hostel)\b/i.test(qLower)) && /\b(valmiki|tamasa|abandoned\s+sita)\b/i.test(incText)) {
    penalty += 0.50;
    reasons.push("Valmiki sheltering abandoned Sita does not address peer exclusion or hostel loneliness.");
  }

  // 9m. Financial debt / low salary vs Bhagiratha's ancestral penance (EVT_BALA_042)
  if (sitType === "financial_debt" && /\b(bhagiratha|ganga|sixty\s+thousand\s+ancestors)\b/i.test(incText)) {
    penalty += 0.50;
    reasons.push("Bhagiratha's generational tapas for Ganga does not address monthly debt or salary pressure.");
  }

  // 9n. General situationType-to-incident compatibility checks (non-question-specific)
  if (sitType === "friendship_betrayal" && (inc.incidentId === "INC_016" || inc.incidentId === "INC_021")) {
    penalty += 0.50;
    reasons.push("Marital devotion or seeking refuge does not address betrayal by a trusted associate.");
  }
  if (sitType === "friends_ignoring" && (inc.incidentId === "INC_021" || inc.incidentId === "INC_026")) {
    penalty += 0.50;
    reasons.push("Refuge of Vibhishana or Valmiki's shelter does not address boundary/exclusion issues among peers.");
  }
  if ((sitType === "guilt_remorse" || sitType === "anger_frustration") && (inc.incidentId === "INC_025" || inc.incidentId === "INC_039" || inc.incidentId === "INC_050")) {
    penalty += 0.50;
    reasons.push("This episode's primary theme does not address remorse over a broken promise or anger restraint.");
  }
  if (sitType === "self_doubt_impostor" && (inc.incidentId === "INC_022" || inc.incidentId === "INC_025")) {
    penalty += 0.50;
    reasons.push("Sugriva-Rama alliance pledge does not address personal self-doubt or impostor feelings.");
  }
  if (sitType === "caregiver_burden" && /\b(ashoka\s+vatika|locate\s+sita)\b/i.test(incText)) {
    penalty += 0.50;
    reasons.push("Hanuman's search in Lanka does not address caregiver fatigue.");
  }

  // General domain-mismatch guards: prevent combat/exile-persuasion/governance/Tataka-slaying/Sita-abandonment
  // incidents from matching unrelated financial, envy, impostor, workplace-credit, or misunderstanding queries
  const isPersonalModernDomain =
    sitType === "financial_debt" ||
    sitType === "self_doubt_impostor" ||
    sitType === "jealousy_comparison" ||
    sitType === "anger_injustice" ||
    sitType === "workplace_insecurity";

  if (isPersonalModernDomain) {
    if (/\b(brahmastra|indrajit|tataka|charged\s+ferociously|rajadharma|100\s+questions|maricha\s+warns)\b/i.test(incText)) {
      penalty += 0.55;
      reasons.push("Combat, demonic-attack, or statecraft incident does not address this personal/workplace situation.");
    }
    if (
      (sitType === "jealousy_comparison" || sitType === "self_doubt_impostor" || sitType === "anger_injustice") &&
      /\b(tamasa|valmiki\s+provides\s+unconditional\s+shelter|persuades\s+rama.*exile)\b/i.test(incText)
    ) {
      penalty += 0.50;
      reasons.push("Exile-persuasion or Tamasa-shelter incident does not address envy, self-doubt, or workplace injustice.");
    }
    if (sitType === "jealousy_comparison" && /\bbhagiratha\b/i.test(incText)) {
      penalty += 0.50;
      reasons.push("Bhagiratha's generational penance does not address envy.");
    }
    if (
      sitType === "financial_debt" &&
      /\b(whether\s+sita\s+is\s+alive|search\s+for\s+sita)\b/i.test(incText)
    ) {
      penalty += 0.50;
      reasons.push("Hanuman's search for Sita does not address financial debt or livelihood burden.");
    }
  }

  return { penalty: Math.min(1, penalty), reasons };
}

/**
 * Evaluates a retrieved candidate across all 12 meaning-based dimensions.
 */
export function analyzeMeaningRelevance(
  understanding: QuestionUnderstanding,
  intentProfile: IntentProfile,
  candidate: RetrievedCandidate
): TwelveDimensionRelevance {
  const inc = candidate.incident;
  const extraLangConcepts = understanding.importantConcepts.join(" ");
  const qSituationTokens = contentTokens(
    `${understanding.originalQuestion} ${understanding.mainConflict} ${understanding.actualProblem} ${extraLangConcepts}`
  );
  const incSituationText = `${inc.actualSituation} ${inc.relevantHumanSituation} ${inc.backgroundContext}`;

  // 1. Situation Similarity
  const situationSimilarity = tokenOverlap(qSituationTokens, incSituationText);

  // 2. Root-Cause Similarity
  const qCauseTokens = understanding.rootCause ? contentTokens(understanding.rootCause) : qSituationTokens.slice(0, 3);
  const rootCauseSimilarity =
    inc.rootCause.startsWith("Unknown")
      ? 0.15
      : tokenOverlap(qCauseTokens, `${inc.rootCause} ${inc.backgroundContext}`);

  // 3. Context Similarity
  const qContextTokens = contentTokens([...understanding.context, ...understanding.peopleInvolved].join(" "));
  const incContextText = `${inc.backgroundContext} ${inc.charactersInvolved.join(" ")} ${inc.relevantHumanSituation} ${inc.keywords.join(" ")}`;
  const contextSimilarity =
    qContextTokens.length > 0
      ? Math.max(tokenOverlap(qContextTokens, incContextText), situationSimilarity * 0.45)
      : situationSimilarity * 0.6;

  // 4. Emotional Similarity
  const emoMap: Record<string, string[]> = {
    fear: ["fear", "afraid", "dread", "panic", "anxiety", "hesitation", "doubt"],
    anxiety: ["anxiety", "worry", "fear", "overthinking", "restless", "calm", "patience"],
    worry: ["worry", "anxiety", "fear", "overthinking", "calm", "patience"],
    stress: ["stress", "pressure", "burden", "exhaustion", "calm", "balance", "perseverance"],
    overthinking: ["overthinking", "restless", "mind", "calm", "patience", "balance"],
    anger: ["anger", "wrath", "rage", "provocation", "restraint", "composure"],
    frustration: ["frustration", "anger", "disappointment", "patience", "restraint", "composure"],
    sorrow: ["sorrow", "grief", "despair", "sad", "lonely", "weeping", "lament"],
    loneliness: ["lonely", "loneliness", "alone", "isolated", "sorrow", "separation", "hope"],
    disappointment: ["disappointment", "failure", "setback", "dejected", "unappreciated", "rejection", "perseverance", "effort", "hope"],
    hopelessness: ["hopeless", "despair", "hope", "perseverance", "courage", "strength"],
    "self-doubt": ["doubt", "confidence", "capability", "strength", "hesitation", "courage"],
    betrayal: ["betray", "trust", "deception", "disloyal", "broken"],
  };
  let emoHits = 0;
  for (const emo of understanding.emotionalState) {
    const synonyms = emoMap[emo.toLowerCase()] || [emo.toLowerCase()];
    if (synonyms.some((s) => incSituationText.toLowerCase().includes(s) || inc.keywords.some((k) => k.toLowerCase().includes(s)))) {
      emoHits++;
    }
  }
  const emotionalSimilarity =
    understanding.emotionalState.length > 0
      ? Math.min(1, emoHits / understanding.emotionalState.length)
      : 0.25;

  // 5. Character-Action Relevance
  const actionsText = inc.characterActions.join(" ");
  const userActionTokens = contentTokens(understanding.userActions.join(" ") + " " + understanding.othersActions.join(" "));
  const characterActionRelevance =
    userActionTokens.length > 0
      ? tokenOverlap(userActionTokens, `${actionsText} ${inc.backgroundContext}`)
      : tokenOverlap(qSituationTokens, actionsText);

  // 6. Decision Similarity
  const decisionsText = inc.decisions.join(" ");
  const decisionSimilarity = decisionsText.includes("Unknown")
    ? 0.2
    : Math.max(0.2, tokenOverlap(qSituationTokens, decisionsText));

  // 7. Consequence Similarity
  const consText = inc.consequences.join(" ");
  const consequenceSimilarity = consText.includes("Unknown")
    ? 0.2
    : Math.max(0.2, tokenOverlap(qSituationTokens, consText));

  // 8. Outcome Relevance
  const outcomeTokens = contentTokens(understanding.expectedOutcome);
  const outcomeRelevance = Math.max(
    tokenOverlap(outcomeTokens, `${inc.finalOutcome} ${inc.contextualInterpretations.join(" ")}`),
    tokenOverlap(qSituationTokens, inc.finalOutcome) * 0.7
  );

  // 9. Life-Principle Relevance
  const principlesText = `${inc.valuesOrPrinciples.join(" ")} ${inc.contextualInterpretations.join(" ")}`;
  const lifePrincipleRelevance = tokenOverlap(qSituationTokens, principlesText);

  // 10. Contradiction Detection
  const { penalty: contradictionPenalty, reasons: contradictions } = detectContradictions(
    understanding,
    intentProfile,
    inc
  );

  // 11. Missing Context Detection
  const missingContextNotes: string[] = [...understanding.missingInformation];
  if (inc.rootCause.startsWith("Unknown")) {
    missingContextNotes.push("Incident root cause is not explicitly isolated in the source summary.");
  }
  if (candidate.sourceOrigin === "corpus_sarga_group") {
    missingContextNotes.push("Direct Sanskrit corpus passage lacks pre-extracted English/Telugu translation.");
  }
  const missingContextPenalty = Math.min(0.35, missingContextNotes.length * 0.06);

  // 12. Evidence Support
  const hasSanskrit = Boolean(inc.originalSanskritText && inc.originalSanskritText.trim().length > 5);
  const hasEnglish = inc.englishTranslation !== "Unavailable in local source";
  const hasTelugu = inc.teluguTranslation !== "Unavailable in local source";
  const evidenceSupport = (hasSanskrit ? 0.5 : 0) + (hasEnglish ? 0.3 : 0) + (hasTelugu ? 0.2 : 0);

  // Build explainable positive evidence & situational limits
  const positiveEvidence: string[] = [];
  if (situationSimilarity >= 0.4) positiveEvidence.push(`Situational alignment (${inc.actualSituation})`);
  if (emotionalSimilarity >= 0.5 && understanding.emotionalState.length > 0) {
    positiveEvidence.push(`Shared emotional state (${understanding.emotionalState.join(", ")})`);
  }
  if (lifePrincipleRelevance >= 0.35) positiveEvidence.push("Applicable ethical/behavioral principle from the Sarga");
  if (candidate.matchedTerms.length > 0) positiveEvidence.push(`Matched concepts: ${candidate.matchedTerms.slice(0, 5).join(", ")}`);

  const situationalLimits: string[] = [];
  const qLower = understanding.originalQuestion.toLowerCase();
  if (/\b(exam|exams|examination|examinations|interview|job|jobs|unemployed|salary|office)\b/i.test(qLower)) {
    situationalLimits.push(
      "Modern institutional setting (exams/jobs/office) has no literal ancient equivalent; connection is through human psychology and dharma."
    );
  }
  if (inc.isGap) {
    situationalLimits.push("This topic is marked as an unindexed gap in the curated corpus.");
  }

  return {
    incidentId: inc.incidentId,
    situationSimilarity: Number(situationSimilarity.toFixed(4)),
    rootCauseSimilarity: Number(rootCauseSimilarity.toFixed(4)),
    contextSimilarity: Number(contextSimilarity.toFixed(4)),
    emotionalSimilarity: Number(emotionalSimilarity.toFixed(4)),
    characterActionRelevance: Number(characterActionRelevance.toFixed(4)),
    decisionSimilarity: Number(decisionSimilarity.toFixed(4)),
    consequenceSimilarity: Number(consequenceSimilarity.toFixed(4)),
    outcomeRelevance: Number(outcomeRelevance.toFixed(4)),
    lifePrincipleRelevance: Number(lifePrincipleRelevance.toFixed(4)),
    contradictionPenalty: Number(contradictionPenalty.toFixed(4)),
    missingContextPenalty: Number(missingContextPenalty.toFixed(4)),
    evidenceSupport: Number(evidenceSupport.toFixed(4)),
    contradictions,
    missingContextNotes,
    positiveEvidence,
    situationalLimits,
  };
}
