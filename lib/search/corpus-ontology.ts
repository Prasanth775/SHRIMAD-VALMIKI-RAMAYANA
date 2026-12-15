/**
 * Corpus-Driven Semantic Ontology for Valmiki Ramayana GPT
 *
 * Maps human situations, actions, causes, relationships, conflicts, and resolutions
 * across English, Telugu script, and Telugu transliteration to traceable Valmiki
 * Ramayana canonical concepts — without any hardcoded question-to-story lookups.
 */

import { DeepQuestionProfile } from "./deep-search-types";
import { VerifiedIncidentRecord } from "../phase2/incident-understanding";

export interface OntologyConceptNode {
  conceptId: string;
  label: string;
  /** Traceable Kanda/Sarga evidence in the 7 original JSONs */
  traceableKandas: string[];
  /** Canonical situation types associated with this concept */
  situationTypes: string[];
  /** Required or compatible relationship roles (empty = general) */
  relationshipHints: string[];
  /** Multilingual expressions (EN + Telugu script + Telugu transliteration) */
  patterns: RegExp[];
  /** Corpus-grounded vocabulary terms for query expansion & conceptual matching */
  corpusTerms: string[];
  /** Canonical incident IDs whose verified narrative embodies this concept */
  traceableIncidentIds: string[];
}

export const CORPUS_ONTOLOGY: OntologyConceptNode[] = [
  {
    conceptId: "ONT_ACUTE_FEAR_EXAM_TEST",
    label: "Acute fear, nervousness, or self-doubt before an exam, evaluation, or daunting challenge",
    traceableKandas: ["Yuddha Kanda (6.107)", "Kishkindha Kanda (4.66)", "Sundara Kanda (5.1)"],
    situationTypes: ["exam_fear", "presentation_fear", "self_doubt_impostor", "new_office_anxiety", "fear_of_failure", "general_fear"],
    relationshipHints: [],
    patterns: [
      /\b(exam|exams|examination|viva|finals|test|syllabus|thesis|board\s+exam|competitive|entrance|qualifying|licensing|stage\s+fright|public\s+speaking|nervous|tremble|blank\s+out|freeze|impostor|paralyz\w*|afraid\s+of\s+failing|powerful\s+opponent)\b/i,
      /\b(pariksha|parikshalu|bayam|bhayam|matladalante|saamarthyam|sandeham|dhairyam\s+saripovatledhu)\b/i,
      /పరీక్ష|భయం|గొంతు\s*ఎండిపో|సందేహ|సామర్థ్య/,
    ],
    corpusTerms: ["Aditya Hridayam", "Agastya", "Jambavan", "Hanuman", "latent strength", "fear", "hesitation", "battlefield", "ocean", "composure"],
    traceableIncidentIds: ["INC_002", "INC_008", "INC_068", "INC_010", "INC_049"],
  },
  {
    conceptId: "ONT_REPEATED_SETBACK_PERSEVERANCE",
    label: "Repeated failure, job rejection, or stalled progress despite sincere sustained effort",
    traceableKandas: ["Sundara Kanda (5.11, 5.13)", "Kishkindha Kanda (4.56)"],
    situationTypes: ["repeated_failure_perseverance", "job_rejection", "workplace_insecurity", "exam_failure_past", "burnout_exhaustion", "personal_discipline"],
    relationshipHints: [],
    patterns: [
      /\b(repeated\s+fail\w*|rejected|rejection|resume|callback|unemployed|job\s+offer|laid\s+off|layoff|scores\s+have\s+not\s+budged|lost\s+.*\s+competition|stalled|promotions?|tempted\s+to\s+quit|give\s+up|procrastinat\w*|burnt\s+out)\b/i,
      /\b(udyogam|udhyogam|dorakatledhu|ravatledhu|phalitam|odipoyanu|aapeseyalanipisthondi|kramashikshana|alasipoyanu)\b/i,
      /ఉద్యోగ|ఆఫర్|ఓడిపో|ఫలితం|ఆపేయాలని|క్రమశిక్షణ/,
    ],
    corpusTerms: ["Hanuman", "Lanka search", "Sampati", "Vanaras", "perseverance", "renewed resolve", "steadfast effort", "discouragement"],
    traceableIncidentIds: ["INC_002", "INC_004", "INC_045", "INC_048", "INC_070"],
  },
  {
    conceptId: "ONT_UNRECOGNIZED_EFFORT_CREDIT",
    label: "Hard work ignored, praise withheld, or credit unfairly claimed by another",
    traceableKandas: ["Ayodhya Kanda (2.100)", "Bala Kanda (1.26)"],
    situationTypes: ["anger_injustice"],
    relationshipHints: ["colleagues", "boss/manager"],
    patterns: [
      /\b(credit|recogni[zs]\w*|appreciat\w*|unappreciated|unnoticed|applause|under\s+his\s+name|praises?\s+only\s+favorites)\b/i,
      /\b(appreciate\s+cheyatled|gurthinchatled|credit\s+vere|credit\s+colleague|peru\s+tho|pattinchukovatled)\b/i,
      /గుర్తింపు|క్రెడిట్|శ్రమను|విలువ\s+ఇవ్వడం\s+లేదు/,
    ],
    corpusTerms: ["injustice", "accountability", "merit", "impartial justice", "royal authority", "fairness", "dharma", "responsibility"],
    traceableIncidentIds: ["INC_031", "INC_036", "INC_057"],
  },
  {
    conceptId: "ONT_LEADERSHIP_COUNCIL_DELEGATION",
    label: "Team conflict, silos, delegation, morale, and consultative leadership decisions",
    traceableKandas: ["Yuddha Kanda (6.17, 6.22)", "Ayodhya Kanda (2.100)", "Kishkindha Kanda (4.5)"],
    situationTypes: ["leadership_conflict", "forgiveness_reconciliation"],
    relationshipHints: ["colleagues", "boss/manager"],
    patterns: [
      /\b(team|department|subordinates?|coworkers?|colleagues?|leader\w*|administrator|delegate|deadlines?|silos|flatter\w*|advisor|feedback|defector|shelter|project)\b/i,
      /\b(kalipi|nadapalo|blame\s+chesukun)\b/i,
      /జట్టు|సహకరించ|నిందించుకుం|నడపాలి/,
    ],
    corpusTerms: ["Nala", "Setu", "managing a team", "Vibhishana", "council", "consultation", "delegation", "shelter", "cooperation", "authority"],
    traceableIncidentIds: ["INC_032", "INC_031", "INC_036", "INC_067", "INC_025"],
  },
  {
    conceptId: "ONT_ANGER_SELF_CONTROL",
    label: "Sudden anger, harsh speech, or public insult requiring composure",
    traceableKandas: ["Ayodhya Kanda (2.22)", "Bala Kanda (1.76)", "Yuddha Kanda (6.18)"],
    situationTypes: ["anger_disrespect", "anger_frustration", "anger_disappointment", "ego_arrogance"],
    relationshipHints: [],
    patterns: [
      /\b(anger|angry|temper|rage|fury|insult\w*|humiliat\w*|mock\w*|blunt\s+words|harsh\s+words|composure|arrogance|pride|falsely\s+accused)\b/i,
      /\b(kopam|aagraham|adupu|avamaninch|ahankaram)\b/i,
      /కోపం|అవమాన|నియంత్రణ|మాటలపై/,
    ],
    corpusTerms: ["anger", "composure", "restraint", "calm speech", "Lakshmana", "Rama", "pride", "humility"],
    traceableIncidentIds: ["INC_042", "INC_033"],
  },
  {
    conceptId: "ONT_FAMILY_DUTY_PROMISE",
    label: "Honoring parental vows, caring for aging/ailing parents, and household duty",
    traceableKandas: ["Ayodhya Kanda (2.19, 2.100)", "Bala Kanda (1.26)"],
    situationTypes: ["father_child_conflict", "caregiver_burden", "keeping_promises", "conflicting_duties", "financial_debt"],
    relationshipHints: ["family", "father", "mother"],
    patterns: [
      /\b(father|mother|parents?|elders?|aging|ailing|sick\s+(?:mother|father)|paycheck|debt|debts|vow|promise|pledge|inheritance|overseas\s+(?:job|offer))\b/i,
      /\b(naanna|nanna|amma|aarogyam|baadhyata\w*|maata|ichina\s+maata|appulu)\b/i,
      /నాన్న|తండ్రి|అమ్మ|తల్లిదండ్రు|వైద్యం|మాట|వాగ్దాన|అప్పు/,
    ],
    corpusTerms: ["Dasharatha", "Rama", "Chitrakuta", "Kausalya", "promise", "vow", "exile", "duty", "parents", "elders"],
    traceableIncidentIds: ["INC_019", "INC_011", "INC_054", "INC_053"],
  },
  {
    conceptId: "ONT_SIBLING_BOND_REUNION",
    label: "Sibling misunderstanding, property feud, loyalty, or family reconciliation",
    traceableKandas: ["Ayodhya Kanda (2.22, 2.31, 2.112)"],
    situationTypes: ["relationship_misunderstanding", "family_conflict", "family_separation"],
    relationshipHints: ["sibling", "family"],
    patterns: [
      /\b(brother|sister|sibling|feud|reunite|reunion|rebuild\s+trust|unjustly\s+blamed|stopped\s+speaking|ancestral\s+property|sacrificed\s+his\s+comfort)\b/i,
      /\b(thammudu|thammudi|annayya|anna|apardham|matalu\s+aagipoyayi|kalavali)\b/i,
      /తమ్ముడు|తమ్ముడి|అన్న|అన్నదమ్ము|అపార్థం|మాటలు\s+ఆగిపో/,
    ],
    corpusTerms: ["Bharata", "Lakshmana", "Rama", "Chitrakuta", "sandals", "trustee", "reconciliation", "brother"],
    traceableIncidentIds: ["INC_013", "INC_020", "INC_018", "INC_012"],
  },
  {
    conceptId: "ONT_MARITAL_SEPARATION_DEVOTION",
    label: "Husband-wife separation, mutual devotion in hardship, or marital distance",
    traceableKandas: ["Ayodhya Kanda (2.27)", "Uttara Kanda (7.49)"],
    situationTypes: ["family_separation", "relationship_misunderstanding"],
    relationshipHints: ["spouse"],
    patterns: [
      /\b(husband|wife|spouse|marriage|marital|partner|comfort\s+while.*hardship|devoted\s+to\s+my\s+spouse)\b/i,
      /\b(bhartha|bharya)\b/i,
      /భర్త|భార్య|భార్యాభర్త/,
    ],
    corpusTerms: ["Sita", "Rama", "exile", "devotion", "hardship", "companionship", "separation"],
    traceableIncidentIds: ["INC_016", "INC_024", "INC_026", "INC_062"],
  },
  {
    conceptId: "ONT_STEPFAMILY_JEALOUSY",
    label: "Stepmother favoritism, envy, or poisoning a parent's mind",
    traceableKandas: ["Ayodhya Kanda (2.7)"],
    situationTypes: ["jealousy_comparison", "family_conflict"],
    relationshipHints: ["stepfamily"],
    patterns: [
      /\b(stepmother|step-?mother|stepchild|jealousy|envy|bitter|poisoned\s+my\s+father)\b/i,
      /\b(savati\s+talli|asuya|asuya\s+ga)\b/i,
      /సవతి\s*తల్లి|అసూయ/,
    ],
    corpusTerms: ["Kaikeyi", "Manthara", "jealousy", "poisoned mind", "Dasharatha"],
    traceableIncidentIds: ["INC_039", "INC_012", "INC_020"],
  },
  {
    conceptId: "ONT_ETHICS_CONSCIENCE_DILEMMA",
    label: "Ethical refusal against pressure, bribery, falsification, or moral crossroads",
    traceableKandas: ["Ayodhya Kanda (2.19, 2.109)", "Yuddha Kanda (6.17)"],
    situationTypes: ["ethical_dilemma", "decision_dilemma", "moral_duty_fortitude"],
    relationshipHints: [],
    patterns: [
      /\b(bribe|kickback|backdate|falsify|compliance|safety\s+defects|pads?\s+expense|unethical|conscience|dharma\s+sankatam|moral\s+crossroads|both\s+choices\s+hurt|two\s+.*duties\s+collide)\b/i,
      /\b(tappu\s+report|manassakshi|unethical|dharma\s+sankatam|nirnayam|ayomayam)\b/i,
      /తప్పుడు|లంచం|ధర్మానికి\s+విరుద్ధ|ధర్మ\s+సంకట|నిర్ణయం/,
    ],
    corpusTerms: ["dharma", "truth", "conscience", "ethical", "severe situational pressure", "Rama", "moral duty", "refusal"],
    traceableIncidentIds: ["INC_057", "INC_067", "INC_019", "INC_036"],
  },
  {
    conceptId: "ONT_BETRAYAL_DECEPTION",
    label: "Breach of trust, leaked secrets, or treacherous ally",
    traceableKandas: ["Aranya Kanda (3.43)", "Kishkindha Kanda (4.1, 4.5)"],
    situationTypes: ["friendship_betrayal"],
    relationshipHints: ["friends"],
    patterns: [
      /\b(betray\w*|leaked|secret|malicious\s+gossip|diverted\s+client|undermine\s+me|pretended\s+to\s+be\s+my\s+ally|cheated)\b/i,
      /\b(mosam|droham|pracharam|nammina\s+snehithudu)\b/i,
      /ద్రోహం|మోసం|రహస్యాన్ని|ప్రచారం/,
    ],
    corpusTerms: ["betrayal", "deception", "Maricha", "Sugriva", "breach of trust"],
    traceableIncidentIds: ["INC_028", "INC_010", "INC_057"],
  },
  {
    conceptId: "ONT_OVERTHINKING_UNCERTAINTY",
    label: "Sleepless overthinking, anxiety about future uncertainty, or paralysis of choice",
    traceableKandas: ["Sundara Kanda (5.21)", "Ayodhya Kanda (2.19)"],
    situationTypes: ["overthinking_anxiety", "decision_dilemma"],
    relationshipHints: [],
    patterns: [
      /\b(overthinking|3\s*am|lie\s+awake|worst-case|future\s+uncertainty|afraid\s+of\s+my\s+future|anxious\s+all\s+day|cannot\s+commit|beyond\s+my\s+control)\b/i,
      /\b(bhavishyattu|rathrantha|nidra\s+pattatledhu|alochisthu)\b/i,
      /భవిష్యత్తు|అతిగా\s+ఆలోచి|నిద్రలేకుండా/,
    ],
    corpusTerms: ["uncertainty", "overthinking", "moral duty", "responsibility", "mental strength", "steadiness", "Rama"],
    traceableIncidentIds: ["INC_055", "INC_010", "INC_008", "INC_007"],
  },
  {
    conceptId: "ONT_FORGIVENESS_GUILT_HEALING",
    label: "Letting go of resentment, forgiving wrongdoers, or healing from guilt/grief/isolation",
    traceableKandas: ["Yuddha Kanda (6.17, 6.111)", "Ayodhya Kanda (2.22)", "Uttara Kanda (7.49)", "Bala Kanda (1.2)"],
    situationTypes: ["forgiveness_reconciliation", "guilt_remorse", "grief_bereavement", "loneliness_isolation"],
    relationshipHints: [],
    patterns: [
      /\b(forgive|forgiveness|resentment|bitterness|guilt|remorse|passed\s+away|grief|grieving|lonely|loneliness|isolated|new\s+city|no\s+one\s+to\s+talk)\b/i,
      /\b(kshaminch|ontariga|edupu|chanipoyina|dukham)\b/i,
      /క్షమించ|ఒంటరి|దుఃఖం|కోల్పోయిన/,
    ],
    corpusTerms: ["forgiveness", "compassion", "composure", "Vibhishana", "Valmiki", "Tamasa", "shelter", "grief", "solitude"],
    traceableIncidentIds: ["INC_042", "INC_067", "INC_026", "EVT_BALA_002"],
  },
];

export interface OntologyMatchResult {
  matchedConcepts: OntologyConceptNode[];
  conceptOverlapScore: number;
  expandedTerms: string[];
}

/**
 * Matches a DeepQuestionProfile against the corpus-driven ontology and computes
 * conceptual alignment with a candidate VerifiedIncidentRecord.
 */
export function matchProfileToOntology(profile: DeepQuestionProfile): OntologyConceptNode[] {
  const hay = `${profile.originalQuestion} ${profile.normalizedQuestion} ${profile.conflictOrDifficulty}`;
  const sit = profile.conflictOrDifficulty;
  const matched: OntologyConceptNode[] = [];

  for (const node of CORPUS_ONTOLOGY) {
    const sitMatch = node.situationTypes.includes(sit);
    const patMatch = node.patterns.some((p) => p.test(hay));
    // If a specific situationType is already identified, prefer ontology nodes aligned with it
    if (sit !== "general_life_confusion") {
      if (sitMatch) matched.push(node);
    } else if (patMatch) {
      matched.push(node);
    }
  }
  return matched;
}

export function scoreIncidentOntologyAlignment(
  matchedNodes: OntologyConceptNode[],
  inc: VerifiedIncidentRecord,
  profile: DeepQuestionProfile
): number {
  if (matchedNodes.length === 0) return 0;

  let best = 0;
  const incText = `${inc.actualSituation} ${inc.relevantHumanSituation} ${inc.rootCause} ${inc.valuesOrPrinciples.join(" ")}`.toLowerCase();

  for (const node of matchedNodes) {
    let score = 0;
    if (node.traceableIncidentIds.includes(inc.incidentId)) {
      const rankIdx = node.traceableIncidentIds.indexOf(inc.incidentId);
      score += Math.max(0.45, 0.85 - rankIdx * 0.12);
    }
    let termHits = 0;
    for (const ct of node.corpusTerms) {
      if (incText.includes(ct.toLowerCase())) termHits++;
    }
    score += Math.min(0.35, termHits * 0.08);

    // Relationship alignment boost
    if (
      node.relationshipHints.length > 0 &&
      profile.peopleInvolved.some((p) => node.relationshipHints.includes(p))
    ) {
      score += 0.15;
    }
    if (score > best) best = score;
  }

  return Number(Math.min(1, best).toFixed(4));
}
