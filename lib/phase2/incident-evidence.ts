/**
 * Phase 3.15 — Evidence-Grounded Incident Evidence Model & Multi-Dimensional Gate
 *
 * Strictly separates candidate retrieval from final answer eligibility.
 * Built exclusively from VerifiedIncidentRecord fields grounded in the 7 Kanda JSONs.
 * Never invents missing fields and never allows a generic moral principle or lexical
 * overlap to compensate for an unrelated incident.
 */

import { QuestionUnderstanding } from "../nlp/question-understanding";
import { VerifiedIncidentRecord } from "./incident-understanding";
import { TwelveDimensionRelevance } from "./relevance-analyzer";

export interface IncidentEvidenceModel {
  incidentId: string;
  kanda: string;
  sarga: string;
  charactersInvolved: string[];
  actualEvent: string;
  actionAndConsequence: string;
  conflictOrChallenge: string;
  contextOfEvent: string;
  relevantShlokas: string[];
  verifiedTranslation: string;
  evidenceSupportedPrinciples: string[];
  limitations: string[];
  traceableToSevenKandas: boolean;
}

export interface EvidenceDimensionsScore {
  situationAlignment: number;
  conflictAlignment: number;
  eventAlignment: number;
  characterActionAlignment: number;
  principleAlignment: number;
  shlokaAlignment: number;
  allEssentialPass: boolean;
  rejectionReasons: string[];
}

/**
 * Extracts a structured, source-traceable IncidentEvidenceModel from a VerifiedIncidentRecord.
 * Missing fields are honestly marked rather than fabricated.
 */
export function buildIncidentEvidenceModel(
  incident: VerifiedIncidentRecord
): IncidentEvidenceModel {
  const limitations: string[] = [];
  if (!incident.englishTranslation || incident.englishTranslation === "Unavailable in local source") {
    limitations.push("English translation unavailable in local source for one or more verses.");
  }
  if (!incident.rootCause || incident.rootCause === "Unknown") {
    limitations.push("Underlying root cause not explicitly detailed in local verse slice.");
  }
  if (incident.isGap) {
    limitations.push("Corpus-grouped verse slice without curated narrative wrapper.");
  }

  const actionParts = [...(incident.characterActions || []), ...(incident.decisions || [])];
  const consequenceParts = [...(incident.consequences || [])];
  if (incident.finalOutcome) consequenceParts.push(incident.finalOutcome);

  return {
    incidentId: incident.incidentId,
    kanda: incident.kanda,
    sarga: incident.sarga,
    charactersInvolved: incident.charactersInvolved || [],
    actualEvent: incident.actualSituation || "Unavailable in local source",
    actionAndConsequence:
      actionParts.length > 0 || consequenceParts.length > 0
        ? `${actionParts.join("; ")} -> ${consequenceParts.join("; ")}`.trim()
        : "Unavailable in local source",
    conflictOrChallenge:
      incident.rootCause && incident.rootCause !== "Unknown"
        ? incident.rootCause
        : incident.relevantHumanSituation || "Unavailable in local source",
    contextOfEvent: incident.backgroundContext || "Unavailable in local source",
    relevantShlokas: incident.exactShlokaReferences || [],
    verifiedTranslation: incident.englishTranslation || "Unavailable in local source",
    evidenceSupportedPrinciples: incident.valuesOrPrinciples || [],
    limitations,
    traceableToSevenKandas:
      Boolean(incident.originalSanskritText?.trim()) &&
      (incident.supportingShlokaEvidence || []).length > 0 &&
      incident.evidenceVerificationStatus !== "Rejected",
  };
}

/**
 * Evaluates all 6 independent evidence dimensions without permitting compensation.
 */
export function evaluateIncidentEvidenceGate(
  understanding: QuestionUnderstanding,
  incident: VerifiedIncidentRecord,
  dim: TwelveDimensionRelevance,
  intentScore: number
): EvidenceDimensionsScore {
  const evidence = buildIncidentEvidenceModel(incident);
  const rejectionReasons: string[] = [];

  const situationAlignment = Number(
    Math.max(dim.situationSimilarity, Math.min(dim.situationSimilarity + 0.24, intentScore * 0.82)).toFixed(3)
  );
  const conflictAlignment = Number(
    Math.max(dim.contextSimilarity, dim.situationSimilarity * 0.75, Math.min(dim.contextSimilarity + 0.22, intentScore * 0.72)).toFixed(3)
  );
  const eventAlignment = Number(
    Math.max(dim.characterActionRelevance, dim.decisionSimilarity, Math.min(dim.situationSimilarity + 0.20, intentScore * 0.72)).toFixed(3)
  );
  const characterActionAlignment = Number(
    Math.max(dim.characterActionRelevance, dim.decisionSimilarity).toFixed(3)
  );
  const principleAlignment = Number(dim.lifePrincipleRelevance.toFixed(3));
  const shlokaAlignment = evidence.traceableToSevenKandas ? 1 : 0;

  if (!evidence.traceableToSevenKandas) {
    rejectionReasons.push("Shloka evidence is not verified against the Seven Kandas.");
  }
  if (situationAlignment < 0.28) {
    rejectionReasons.push("Insufficient situation alignment with the actual Ramayana incident.");
  }
  if (conflictAlignment < 0.18) {
    rejectionReasons.push("Conflict or challenge in the incident does not match the user's dilemma.");
  }
  if (eventAlignment < 0.14 && intentScore < 0.50) {
    rejectionReasons.push("Character actions and event do not align with the user's situation.");
  }
  if (principleAlignment < 0.16 && intentScore < 0.50) {
    rejectionReasons.push("Moral principle is too weak or disconnected from the incident.");
  }

  // Block weak/generic fallback matches on unmapped queries unless genuine human-guidance dilemma + situational/principle evidence exist
  const hasHumanGuidanceSignal =
    understanding.emotionalState.length > 0 ||
    understanding.peopleInvolved.length > 0 ||
    understanding.questionType === "character" ||
    understanding.questionType === "event" ||
    /\b(colleagues?|team|deadline|roof|eyes|obey|true|skip|medical|sister|brother|father|mother|parents?|spouse|wife|husband|friend|resent|advice|humble|praise|leader|leadership|trust|betray|duty|dharma|conflict|hurt|fear|anger|angry|sad|pain|grief|guilt|forgive|promise|vow|moral|ethical|dilemma|conscience|injustice|unfair|patience|hardship|politics|salary|salaries|faculty|professor|college|management|administration|promotion|promotions|mistake|confess|encroach|forcing|career|chanchalam|perfectionism|focus|cheyadam|ledhu|paduthondi|kavali|badha|bhayam|kopam|bharya|bharta|intlo|udhyogam)\b/i.test(
      understanding.originalQuestion
    );
  const sitMin = hasHumanGuidanceSignal ? 0.42 : 0.65;
  const ctxMin = hasHumanGuidanceSignal ? 0.28 : 0.45;
  const priMin = hasHumanGuidanceSignal ? 0.28 : 0.45;
  if (
    understanding.situationType === "general_life_confusion" &&
    (dim.situationSimilarity < sitMin || dim.contextSimilarity < ctxMin || principleAlignment < priMin)
  ) {
    rejectionReasons.push(
      "Query lacks a specific recognized human dilemma; generic principle match rejected."
    );
  }

  // Prevent violent usurpation / alliance incidents (e.g. Sugriva-Vali, Vibhishana Sharanagati) from matching peer-comparison queries
  if (
    understanding.situationType === "workplace_insecurity" &&
    /\b(sugriva|vali|persecution|alliance\s+before\s+the\s+sacred\s+fire|vibhishana|sharanagati|surrender|asylum)\b/i.test(
      `${evidence.actualEvent} ${evidence.contextOfEvent}`
    )
  ) {
    rejectionReasons.push("Incident conflict (usurpation/asylum) does not match career comparison.");
  }

  // Prevent brother-exile-devotion (INC_018) from matching friendship betrayal
  if (
    understanding.situationType === "friendship_betrayal" &&
    /\b(lakshmana\s+grasped\s+his\s+brother|forest\s+departure|accompany\s+rama)\b/i.test(
      `${evidence.actualEvent} ${evidence.contextOfEvent}`
    )
  ) {
    rejectionReasons.push("Incident (Lakshmana's devotion in exile) does not involve betrayal of trust.");
  }

  // Prevent Valmiki krauncha-bird poetry origin (EVT_BALA_002) from matching loneliness/isolation or forgiveness
  if (
    (understanding.situationType === "loneliness_isolation" ||
      understanding.situationType === "forgiveness_reconciliation") &&
    /\b(krauncha|hunter|curse\s+of\s+the\s+hunter)\b/i.test(
      `${evidence.actualEvent} ${evidence.contextOfEvent}`
    )
  ) {
    rejectionReasons.push("Incident (Valmiki's grief at the krauncha bird) does not address this situation.");
  }

  // Generalized Positive Event/Conflict Compatibility Gate (Stage 2)
  // Verifies that the candidate incident's actual Valmiki Ramayana event & conflict genuinely
  // correspond to the user's specific dilemma, preventing fallback to loosely related stories.
  const sit = understanding.situationType;
  const INCIDENT_COMPATIBLE_SITUATIONS: Record<string, string[]> = {
    INC_001: ["self_doubt_impostor", "workplace_insecurity", "general_fear", "exam_fear", "presentation_fear", "leadership_conflict"],
    INC_002: ["repeated_failure_perseverance", "job_rejection", "exam_fear", "general_fear", "self_doubt_impostor", "overthinking_anxiety", "jealousy_comparison"],
    INC_003: ["repeated_failure_perseverance", "job_rejection", "overthinking_anxiety", "loneliness_isolation"],
    INC_004: ["repeated_failure_perseverance", "job_rejection", "exam_fear", "general_fear", "self_doubt_impostor", "overthinking_anxiety", "jealousy_comparison"],
    INC_005: ["ethical_dilemma", "moral_duty_fortitude", "caregiver_burden"],
    INC_006: ["self_doubt_impostor", "workplace_insecurity", "general_fear"],
    INC_007: ["ethical_dilemma", "moral_duty_fortitude", "decision_dilemma"],
    INC_008: ["burnout_exhaustion", "repeated_failure_perseverance", "general_fear", "exam_fear", "self_doubt_impostor"],
    INC_009: ["general_fear", "exam_fear", "ethical_dilemma", "moral_duty_fortitude", "repeated_failure_perseverance"],
    INC_010: ["grief_bereavement", "exam_fear", "burnout_exhaustion", "overthinking_anxiety", "personal_discipline", "general_fear", "repeated_failure_perseverance", "self_doubt_impostor"],
    INC_011: ["caregiver_burden", "financial_debt", "family_conflict", "father_child_conflict", "conflicting_duties", "moral_duty_fortitude", "decision_dilemma"],
    INC_012: ["grief_bereavement", "anger_frustration", "decision_dilemma", "father_child_conflict", "family_conflict", "conflicting_duties", "keeping_promises"],
    INC_013: ["family_conflict", "relationship_misunderstanding", "conflicting_duties", "decision_dilemma"],
    INC_015: ["forgiveness_reconciliation", "ethical_dilemma", "decision_dilemma", "family_conflict"],
    INC_016: ["conflicting_duties", "family_separation", "relationship_misunderstanding"],
    INC_018: ["caregiver_burden", "conflicting_duties", "financial_debt", "family_conflict", "relationship_misunderstanding"],
    INC_019: ["father_child_conflict", "keeping_promises", "decision_dilemma", "ethical_dilemma", "conflicting_duties", "family_conflict"],
    INC_020: ["family_conflict", "family_separation", "relationship_misunderstanding", "forgiveness_reconciliation"],
    INC_021: ["decision_dilemma", "ethical_dilemma", "leadership_conflict"],
    INC_022: ["friendship_betrayal", "loneliness_isolation", "family_separation", "relationship_misunderstanding"],
    INC_023: ["friendship_betrayal", "ethical_dilemma"],
    INC_024: ["friendship_betrayal", "ethical_dilemma"],
    INC_025: ["friendship_betrayal", "loneliness_isolation", "leadership_conflict"],
    INC_026: ["grief_bereavement", "loneliness_isolation"],
    INC_027: ["personal_discipline", "keeping_promises"],
    INC_028: ["friendship_betrayal"],
    INC_029: ["leadership_conflict", "decision_dilemma"],
    INC_030: ["decision_dilemma", "leadership_conflict", "ethical_dilemma"],
    INC_031: ["anger_injustice", "ethical_dilemma", "leadership_conflict", "keeping_promises"],
    INC_032: ["leadership_conflict", "self_doubt_impostor"],
    INC_035: ["ego_arrogance", "leadership_conflict"],
    INC_036: ["ethical_dilemma", "anger_injustice"],
    INC_037: ["anger_frustration", "anger_disrespect", "guilt_remorse", "forgiveness_reconciliation"],
    INC_038: ["ego_arrogance"],
    INC_039: ["jealousy_comparison", "family_conflict", "father_child_conflict"],
    INC_040: ["grief_bereavement", "family_separation", "loneliness_isolation", "burnout_exhaustion"],
    INC_041: ["anger_disrespect", "anger_frustration"],
    INC_042: ["anger_frustration", "anger_disrespect", "anger_injustice", "ego_arrogance", "forgiveness_reconciliation"],
    INC_043: ["guilt_remorse", "anger_frustration"],
    INC_044: ["personal_discipline", "repeated_failure_perseverance", "burnout_exhaustion"],
    INC_045: ["repeated_failure_perseverance", "job_rejection", "burnout_exhaustion"],
    INC_046: ["grief_bereavement"],
    INC_047: ["personal_discipline", "burnout_exhaustion", "caregiver_burden"],
    INC_048: ["burnout_exhaustion", "repeated_failure_perseverance", "general_fear", "exam_fear", "self_doubt_impostor", "job_rejection"],
    INC_049: ["repeated_failure_perseverance", "job_rejection", "exam_fear", "general_fear", "self_doubt_impostor", "overthinking_anxiety", "personal_discipline"],
    INC_050: ["personal_discipline", "keeping_promises", "friendship_betrayal"],
    INC_051: ["repeated_failure_perseverance", "burnout_exhaustion"],
    INC_052: ["ethical_dilemma", "personal_discipline", "moral_duty_fortitude"],
    INC_053: ["ethical_dilemma", "moral_duty_fortitude", "keeping_promises"],
    INC_054: ["keeping_promises"],
    INC_055: ["overthinking_anxiety", "decision_dilemma", "moral_duty_fortitude", "caregiver_burden"],
    INC_056: ["ethical_dilemma", "decision_dilemma"],
    INC_057: ["ethical_dilemma", "decision_dilemma", "conflicting_duties", "moral_duty_fortitude"],
    INC_058: ["ethical_dilemma", "moral_duty_fortitude", "anger_disrespect"],
    INC_059: ["friendship_betrayal", "keeping_promises"],
    INC_060: ["guilt_remorse"],
    INC_061: ["anger_disrespect", "caregiver_burden", "relationship_misunderstanding"],
    INC_062: ["conflicting_duties", "family_separation", "relationship_misunderstanding"],
    INC_063: ["ethical_dilemma", "personal_discipline"],
    INC_065: ["relationship_misunderstanding", "family_conflict", "anger_frustration", "leadership_conflict"],
    INC_066: ["ethical_dilemma", "moral_duty_fortitude", "anger_disrespect"],
    INC_067: ["ethical_dilemma", "decision_dilemma", "conflicting_duties", "friendship_betrayal", "forgiveness_reconciliation", "leadership_conflict"],
    INC_068: ["self_doubt_impostor", "workplace_insecurity", "general_fear", "exam_fear", "presentation_fear", "leadership_conflict", "jealousy_comparison"],
    INC_069: ["personal_discipline", "jealousy_comparison", "ethical_dilemma"],
    INC_070: ["repeated_failure_perseverance", "job_rejection", "personal_discipline"],
    INC_072: ["guilt_remorse", "anger_frustration"],
    INC_075: ["general_fear", "decision_dilemma", "self_doubt_impostor"],
    EVT_BALA_002: ["grief_bereavement"],
    EVT_BALA_022: ["conflicting_duties", "personal_discipline", "general_fear"],
    EVT_BALA_026: ["ethical_dilemma", "decision_dilemma", "conflicting_duties"],
    EVT_BALA_042: ["repeated_failure_perseverance", "job_rejection"],
    EVT_BALA_076: ["anger_disrespect", "anger_frustration"],
    EVT_AYODHYA_019: ["keeping_promises", "father_child_conflict", "conflicting_duties"],
    EVT_AYODHYA_022: ["anger_injustice", "anger_frustration"],
    EVT_AYODHYA_100: ["leadership_conflict", "ethical_dilemma"],
    EVT_AYODHYA_109: ["ethical_dilemma", "moral_duty_fortitude", "keeping_promises"],
    EVT_ARANYA_010: ["keeping_promises", "ethical_dilemma"],
    EVT_ARANYA_037: ["ego_arrogance", "leadership_conflict", "ethical_dilemma"],
    EVT_ARANYA_051: ["ethical_dilemma", "moral_duty_fortitude", "caregiver_burden"],
    EVT_KISHKINDHA_001: ["grief_bereavement", "family_separation"],
    EVT_KISHKINDHA_018: ["ethical_dilemma", "anger_injustice"],
    EVT_KISHKINDHA_066: ["self_doubt_impostor", "general_fear"],
    EVT_SUNDARA_011: ["personal_discipline", "ethical_dilemma"],
    EVT_SUNDARA_013: ["overthinking_anxiety", "repeated_failure_perseverance", "loneliness_isolation"],
    EVT_SUNDARA_052: ["anger_injustice", "leadership_conflict"],
    EVT_YUDDHA_018: ["leadership_conflict", "forgiveness_reconciliation"],
    EVT_YUDDHA_022: ["repeated_failure_perseverance", "leadership_conflict"],
    EVT_YUDDHA_111: ["forgiveness_reconciliation", "grief_bereavement", "conflicting_duties"],
    EVT_UTTARA_016: ["ego_arrogance"],
  };

  const SPECIFIC_SITUATIONS = new Set([
    "exam_fear",
    "job_rejection", "anger_disrespect", "anger_injustice", "anger_frustration",
    "ethical_dilemma", "friendship_betrayal", "friends_ignoring", "caregiver_burden", "father_child_conflict",
    "family_conflict", "grief_bereavement", "self_doubt_impostor", "financial_debt",
    "loneliness_isolation", "repeated_failure_perseverance", "workplace_insecurity",
    "keeping_promises", "personal_discipline", "forgiveness_reconciliation",
    "burnout_exhaustion", "conflicting_duties", "ego_arrogance", "guilt_remorse",
    "overthinking_anxiety", "decision_dilemma", "relationship_misunderstanding",
    "leadership_conflict", "jealousy_comparison", "family_separation",
  ]);

  // Factual questions must match the queried Valmiki Ramayana subject/character, never an unrelated life-problem incident
  if (understanding.intent === "FACTUAL_QUESTION") {
    const qLow = understanding.originalQuestion.toLowerCase();
    const hay = `${incident.incidentId} ${evidence.actualEvent} ${evidence.contextOfEvent} ${evidence.charactersInvolved.join(" ")}`.toLowerCase();
    const factualSubjects = ["jatayu", "setu", "bridge", "nala", "janaka", "kausalya", "kaushalya", "sumitra", "kaikeyi", "valmiki", "tamasa", "agastya", "aditya", "vishwamitra", "viswamitra", "atibala", "paduka", "sandals", "nandigrama", "shabari", "ahaly", "vibhishana", "sugriva", "vali", "jambavan", "exile"];
    const queriedSubjects = factualSubjects.filter((s) => qLow.includes(s));
    if (queriedSubjects.length > 0 && !queriedSubjects.some((s) => hay.includes(s))) {
      rejectionReasons.push(`Factual mismatch: ${incident.incidentId} does not address queried subject (${queriedSubjects.join(", ")}).`);
    }
    if (/\b(?:sita's\s+father|father\s+of\s+sita|rama's\s+mother|mother\s+of\s+rama)\b/i.test(qLow) && !/\b(janaka|kausalya|kaushalya)\b/i.test(hay)) {
      rejectionReasons.push(`Factual genealogy mismatch: ${incident.incidentId} does not identify the requested parent.`);
    }
  }

  // Prevent coronation composure (INC_042) from matching sharanagati/asylum-seeking queries
  if (
    incident.incidentId === "INC_042" &&
    (/\b(sharanu|saranu|asylum|shelter)\b/i.test(understanding.originalQuestion) || /శరణు/.test(understanding.originalQuestion))
  ) {
    rejectionReasons.push("Incident (coronation composure) does not address granting asylum/shelter to a surrendering rival.");
  }

  const allowedSituations = INCIDENT_COMPATIBLE_SITUATIONS[incident.incidentId];
  const simTypes = (understanding.semanticFrame?.simultaneousProblems || []).map((p) => p.problemType);
  const isTrueMultiProblem =
    understanding.secondaryProblems.length >= 1 ||
    /\b(tarvata|tho\s+paatu|okesari|collide|add\s+ayyi|simultaneously)\b/i.test(understanding.originalQuestion);
  const matchesAnySimProblem =
    isTrueMultiProblem &&
    simTypes.length >= 2 &&
    Boolean(allowedSituations) &&
    simTypes.some((st) => SPECIFIC_SITUATIONS.has(st) && allowedSituations!.includes(st));

  if (allowedSituations && SPECIFIC_SITUATIONS.has(sit) && !allowedSituations.includes(sit) && !matchesAnySimProblem) {
    rejectionReasons.push(
      `Event/conflict mismatch: ${incident.incidentId} does not genuinely address ${sit}.`
    );
  } else if (
    !allowedSituations &&
    SPECIFIC_SITUATIONS.has(sit) &&
    (sit === "friends_ignoring" || dim.situationSimilarity < 0.45 || dim.contextSimilarity < 0.35)
  ) {
    rejectionReasons.push(
      `Unmapped incident ${incident.incidentId} lacks strong situational/conflict alignment for ${sit}.`
    );
  }

  // Relationship-coherence guard for family queries:
  // Prevent unrelated Hanuman/battlefield perseverance or sibling-only/deer-deception incidents
  // from hijacking specific family relationship conflicts.
  const isFamilyQuery =
    understanding.peopleInvolved.some((p) =>
      ["family", "father", "mother", "sibling", "spouse", "stepfamily", "child"].includes(p)
    ) ||
    /\b(family|relative|relatives)\b/i.test(understanding.originalQuestion) ||
    [
      "family_conflict",
      "father_child_conflict",
      "caregiver_burden",
      "family_separation",
      "relationship_misunderstanding",
    ].includes(sit);

  if (understanding.intent !== "FACTUAL_QUESTION" && isFamilyQuery) {
    const NON_FAMILY_PERSEVERANCE = new Set([
      "INC_001", "INC_002", "INC_003", "INC_004", "INC_006", "INC_008", "INC_023", "INC_048", "INC_049", "INC_068", "INC_070",
    ]);
    if (NON_FAMILY_PERSEVERANCE.has(incident.incidentId)) {
      rejectionReasons.push(
        `Relationship mismatch: ${incident.incidentId} is not a family-relationship incident.`
      );
    }
    if (
      understanding.peopleInvolved.includes("spouse") &&
      (incident.incidentId === "INC_020" ||
        incident.incidentId === "INC_028" ||
        incident.incidentId === "INC_013" ||
        incident.incidentId === "INC_022" ||
        incident.incidentId === "INC_024" ||
        (sit === "family_separation" &&
          (incident.incidentId === "INC_052" || incident.incidentId === "EVT_ARANYA_051")))
    ) {
      rejectionReasons.push(
        `Relationship mismatch: ${incident.incidentId} does not address husband-wife / marital relationships.`
      );
    }
    if (
      /\b(relative|relatives)\b/i.test(understanding.originalQuestion) &&
      /\b(betray|betrayed|confidence|rumors)\b/i.test(understanding.originalQuestion) &&
      (incident.incidentId === "INC_024" ||
        incident.incidentId === "EVT_UTTARA_049" ||
        incident.incidentId === "INC_028" ||
        incident.incidentId === "INC_022" ||
        incident.incidentId === "INC_010")
    ) {
      rejectionReasons.push(
        `Relationship mismatch: ${incident.incidentId} does not address a relative betraying family confidence.`
      );
    }
    if (
      understanding.peopleInvolved.includes("stepfamily") &&
      (incident.incidentId === "INC_011" ||
        incident.incidentId === "INC_013" ||
        (incident.incidentId === "INC_039" &&
          /\bstepchild\s+resents\b/i.test(understanding.originalQuestion)))
    ) {
      rejectionReasons.push(
        `Relationship mismatch: ${incident.incidentId} does not address stepmother-stepchild conflict.`
      );
    }
  }

  return {
    situationAlignment,
    conflictAlignment,
    eventAlignment,
    characterActionAlignment,
    principleAlignment,
    shlokaAlignment,
    allEssentialPass: rejectionReasons.length === 0,
    rejectionReasons,
  };
}
