/**
 * Phase 2 — Verified Incident Understanding Layer
 *
 * Builds a structured representation of genuine Valmiki Ramayana incidents
 * exclusively from the local Seven Kandas (curated 7-Kanda index, comprehensive
 * 7-Kanda events, and grouped source-corpus Sargas).
 *
 * Rules:
 * - NOT a predefined Q&A database.
 * - Preserves traceability between every incident and its source Shlokas.
 * - Distinguishes explicit source facts from contextual interpretations.
 * - Marks uncertain/unestablished details as "Unknown" rather than guessing.
 * - Never fabricates dialogues, shlokas, or translations.
 */

import { getAllIncidents, RamayanaIncident } from "../incidents/seven-kanda-index";
import { getAllComprehensiveEvents, ComprehensiveEvent } from "../incidents/comprehensive-seven-kanda-index";
import { SourceVerse, KANDA_CANONICAL_NAMES } from "../grounding/source-verifier";

export type EvidenceVerificationStatus =
  | "Verified"
  | "Partially Verified"
  | "Unverified"
  | "Rejected";

export type IncidentEvidenceClass =
  | "curated_verified"
  | "comprehensive_event"
  | "sanskrit_corpus_sarga";

export interface ShlokaEvidenceItem {
  ref: string;
  kanda: string;
  sarga: number;
  shloka: number;
  sanskritText: string;
  iastText: string;
  englishTranslation: string;
  teluguTranslation: string;
  translationStatus: "Available" | "Unavailable in local source";
  sourceCitation: string;
}

export interface VerifiedIncidentRecord {
  incidentId: string;
  kanda: string;
  kandaNumber: number;
  sarga: string;
  exactShlokaReferences: string[];
  originalSanskritText: string;
  englishTranslation: string;
  teluguTranslation: string;
  charactersInvolved: string[];
  actualSituation: string;
  backgroundContext: string;
  /** Full chronological Ramayana story grounded in the local source (or honest disclosure if corpus-only). */
  completeStory?: string;
  rootCause: string; // "Unknown" if not explicitly established
  characterActions: string[];
  decisions: string[];
  consequences: string[];
  finalOutcome: string;
  relevantHumanSituation: string;
  valuesOrPrinciples: string[];
  practicalSteps?: string[];
  supportingShlokaEvidence: ShlokaEvidenceItem[];
  evidenceVerificationStatus: EvidenceVerificationStatus;
  /** Explicit distinction between source-grounded facts and interpretive notes. */
  sourceFacts: string[];
  contextualInterpretations: string[];
  keywords: string[];
  isGap: boolean;
  /** Underlying legacy/canonical record ID for interoperability. */
  sourceRecordId: string;
  /** Explicit separation of curated, comprehensive-event, and Sanskrit-only corpus evidence. */
  evidenceClass?: IncidentEvidenceClass;
}

const KNOWN_CHARACTER_TOKENS = [
  "Rama", "Sita", "Lakshmana", "Bharata", "Shatrughna", "Dasharatha",
  "Kausalya", "Kaikeyi", "Sumitra", "Janaka", "Hanuman", "Sugriva",
  "Vali", "Tara", "Angada", "Jambavan", "Vibhishana", "Ravana",
  "Kumbhakarna", "Indrajit", "Mandodari", "Maricha", "Jatayu",
  "Sampati", "Vishwamitra", "Vasistha", "Agastya", "Guha",
  "Shabari", "Parashurama", "Ahalya", "Bhagiratha", "Tataka",
];

function parseRefNumbers(ref: string, fallbackKandaNum: number, fallbackSarga: string): { sarga: number; shloka: number } {
  const dot = ref.match(/^(\d+)\.(\d+)\.(\d+)/);
  if (dot) {
    return { sarga: parseInt(dot[2], 10), shloka: parseInt(dot[3], 10) };
  }
  const prose = ref.match(/sarga\s+(\d+)[,\s]+verse\s+(\d+)/i);
  if (prose) {
    return { sarga: parseInt(prose[1], 10), shloka: parseInt(prose[2], 10) };
  }
  const firstSarga = parseInt((fallbackSarga || "0").replace(/[^0-9].*$/, ""), 10) || 0;
  return { sarga: firstSarga, shloka: 1 };
}

function extractCharactersFromText(text: string): string[] {
  const found: string[] = [];
  for (const name of KNOWN_CHARACTER_TOKENS) {
    if (new RegExp(`\\b${name}\\b`, "i").test(text)) {
      found.push(name);
    }
  }
  return found;
}

function extractSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10);
}

function extractRootCauseFromSummary(summary: string, story: string): string {
  const combined = `${summary} ${story}`;
  const causeMatch = combined.match(/\b(?:because|due to|after|when|triggered by|arising from|confronted with)\s+([^.]{10,110})\./i);
  if (causeMatch) {
    return causeMatch[1].trim();
  }
  return "Unknown (not explicitly isolated as a single cause in the index)";
}

function extractDecisionsAndActions(story: string): {
  actions: string[];
  decisions: string[];
  consequences: string[];
  outcome: string;
} {
  const sentences = extractSentences(story);
  const actions: string[] = [];
  const decisions: string[] = [];
  const consequences: string[] = [];

  for (const s of sentences) {
    const lower = s.toLowerCase();
    if (/\b(decided|resolved|chose|refused|accepted|agreed|vowed|determined)\b/.test(lower)) {
      decisions.push(s);
    } else if (/\b(resulted|consequence|caused|led to|therefore|consequently|hence|cost|suffered)\b/.test(lower)) {
      consequences.push(s);
    } else {
      actions.push(s);
    }
  }

  const outcome = sentences.length > 0 ? sentences[sentences.length - 1] : "Unknown";
  return {
    actions: actions.slice(0, 3),
    decisions: decisions.length > 0 ? decisions.slice(0, 2) : ["Unknown (no explicit decision statement isolated)"],
    consequences: consequences.length > 0 ? consequences.slice(0, 2) : ["Unknown (no explicit consequence isolated)"],
    outcome,
  };
}

function fromCuratedIncident(inc: RamayanaIncident): VerifiedIncidentRecord {
  const { sarga, shloka } = parseRefNumbers(inc.primarySloka.ref, inc.kandaNumber, inc.sargas);
  const eng = (inc.primarySloka.englishMeaning || "").trim();
  const tel = (inc.primarySloka.teluguMeaning || "").trim();
  const hasEng = eng.length > 5 && !eng.startsWith("[");
  const hasTel = tel.length > 5 && !tel.startsWith("[");
  const chars = extractCharactersFromText(`${inc.incidentTitle} ${inc.incidentSummary} ${inc.story}`);
  const parsed = extractDecisionsAndActions(inc.story);

  const evidenceItem: ShlokaEvidenceItem = {
    ref: inc.primarySloka.ref,
    kanda: inc.kanda,
    sarga,
    shloka,
    sanskritText: inc.primarySloka.sanskrit,
    iastText: inc.primarySloka.iast,
    englishTranslation: hasEng ? eng : "Unavailable in local source",
    teluguTranslation: hasTel ? tel : "Unavailable in local source",
    translationStatus: hasEng ? "Available" : "Unavailable in local source",
    sourceCitation: inc.primarySloka.source || `Valmiki Ramayana, ${inc.kanda} Sarga ${sarga}, Shloka ${shloka}`,
  };

  return {
    incidentId: inc.id,
    kanda: inc.kanda,
    kandaNumber: inc.kandaNumber,
    sarga: inc.sargas,
    exactShlokaReferences: [inc.primarySloka.ref],
    originalSanskritText: inc.primarySloka.sanskrit,
    englishTranslation: evidenceItem.englishTranslation,
    teluguTranslation: evidenceItem.teluguTranslation,
    charactersInvolved: chars.length > 0 ? chars : ["Unknown"],
    actualSituation: inc.incidentTitle,
    backgroundContext: inc.incidentSummary,
    completeStory: inc.story || inc.incidentSummary,
    rootCause: extractRootCauseFromSummary(inc.incidentSummary, inc.story),
    characterActions: parsed.actions,
    decisions: parsed.decisions,
    consequences: parsed.consequences,
    finalOutcome: parsed.outcome,
    relevantHumanSituation: inc.categoryName,
    valuesOrPrinciples: inc.practicalSteps.slice(0, 3),
    practicalSteps: inc.practicalSteps,
    supportingShlokaEvidence: [evidenceItem],
    evidenceVerificationStatus: inc.isGap ? "Partially Verified" : "Unverified", // Verified by strict source-verification stage
    sourceFacts: [
      `Source: ${inc.kanda}, Sarga ${inc.sargas}, Shloka ${inc.primarySloka.ref}`,
      inc.incidentSummary,
    ],
    contextualInterpretations: inc.lifeLessons ? [inc.lifeLessons] : [],
    keywords: Array.from(new Set([...inc.keywords, inc.categoryName.toLowerCase(), inc.groupName.toLowerCase()])),
    isGap: inc.isGap,
    sourceRecordId: inc.legacyAlias || inc.categoryId,
    evidenceClass: "curated_verified",
  };
}

function fromComprehensiveEvent(evt: ComprehensiveEvent): VerifiedIncidentRecord {
  const { sarga, shloka } = parseRefNumbers(evt.primarySloka.ref, evt.kandaNumber, evt.sargas);
  const eng = (evt.primarySloka.englishMeaning || "").trim();
  const tel = (evt.primarySloka.teluguMeaning || "").trim();
  const hasEng = eng.length > 5 && !eng.startsWith("[");
  const hasTel = tel.length > 5 && !tel.startsWith("[");
  const parsed = extractDecisionsAndActions(evt.story);

  const evidenceItem: ShlokaEvidenceItem = {
    ref: evt.primarySloka.ref,
    kanda: evt.kanda,
    sarga,
    shloka,
    sanskritText: evt.primarySloka.sanskrit,
    iastText: evt.primarySloka.iast,
    englishTranslation: hasEng ? eng : "Unavailable in local source",
    teluguTranslation: hasTel ? tel : "Unavailable in local source",
    translationStatus: hasEng ? "Available" : "Unavailable in local source",
    sourceCitation: evt.primarySloka.source || `Valmiki Ramayana, ${evt.kanda} Sarga ${sarga}, Shloka ${shloka}`,
  };

  return {
    incidentId: evt.id,
    kanda: evt.kanda,
    kandaNumber: evt.kandaNumber,
    sarga: evt.sargas,
    exactShlokaReferences: [evt.primarySloka.ref],
    originalSanskritText: evt.primarySloka.sanskrit,
    englishTranslation: evidenceItem.englishTranslation,
    teluguTranslation: evidenceItem.teluguTranslation,
    charactersInvolved: evt.characters.length > 0 ? evt.characters : ["Unknown"],
    actualSituation: evt.title,
    backgroundContext: evt.situationAndConflict || evt.summary,
    completeStory: evt.story || evt.summary,
    rootCause: extractRootCauseFromSummary(evt.situationAndConflict, evt.story),
    characterActions: parsed.actions,
    decisions: parsed.decisions,
    consequences: parsed.consequences,
    finalOutcome: parsed.outcome,
    relevantHumanSituation: evt.domains.join(", ") || evt.title,
    valuesOrPrinciples: evt.practicalSteps.slice(0, 3),
    practicalSteps: evt.practicalSteps,
    supportingShlokaEvidence: [evidenceItem],
    evidenceVerificationStatus: "Unverified",
    sourceFacts: [
      `Source: ${evt.kanda}, Sarga ${evt.sargas}, Shloka ${evt.primarySloka.ref}`,
      evt.summary,
    ],
    contextualInterpretations: evt.lifeLessons ? [evt.lifeLessons] : [],
    keywords: Array.from(new Set([...evt.keywords, ...evt.domains, ...evt.characters.map((c) => c.toLowerCase())])),
    isGap: false,
    sourceRecordId: evt.categoryId || evt.id,
    evidenceClass: "comprehensive_event",
  };
}

/**
 * Builds a VerifiedIncidentRecord directly from grouped raw corpus verses
 * when retrieved from the 7-Kanda JSON files.
 * Never fabricates translations or narrative interpretations.
 */
export function buildCorpusGroupIncident(
  kandaFile: string,
  kandaNumber: number,
  sarga: number,
  verses: SourceVerse[],
  matchedTerms: string[]
): VerifiedIncidentRecord {
  const kanda = KANDA_CANONICAL_NAMES[kandaFile] || `Kanda ${kandaNumber}`;
  const refs = verses.map((v) => `${kandaNumber}.${v.sarg}.${v.shloka}`);
  const lead = verses[0];
  const combinedSanskrit = verses.map((v) => `[${kandaNumber}.${v.sarg}.${v.shloka}] ${v.text}`).join("\n");

  const evidence: ShlokaEvidenceItem[] = verses.map((v) => ({
    ref: `${kandaNumber}.${v.sarg}.${v.shloka}`,
    kanda,
    sarga: v.sarg,
    shloka: v.shloka,
    sanskritText: v.text,
    iastText: "Unavailable in local source",
    englishTranslation: "Unavailable in local source",
    teluguTranslation: "Unavailable in local source",
    translationStatus: "Unavailable in local source",
    sourceCitation: `Valmiki Ramayana, ${kanda} Sarga ${v.sarg}, Shloka ${v.shloka}`,
  }));

  return {
    incidentId: `CORPUS_${kandaNumber}_${sarga}_${lead.shloka}`,
    kanda,
    kandaNumber,
    sarga: String(sarga),
    exactShlokaReferences: refs,
    originalSanskritText: combinedSanskrit,
    englishTranslation: "Unavailable in local source",
    teluguTranslation: "Unavailable in local source",
    charactersInvolved: ["Unknown (direct Sanskrit corpus passage)"],
    actualSituation: `${kanda}, Sarga ${sarga} (Shlokas ${verses.map((v) => v.shloka).join(", ")})`,
    backgroundContext: `Direct Sanskrit verses retrieved from ${kanda}, Sarga ${sarga} matching concepts: ${matchedTerms.join(", ")}.`,
    completeStory: `Direct Sanskrit source verses from ${kanda}, Sarga ${sarga} (${verses.map((v) => `${kandaNumber}.${v.sarg}.${v.shloka}`).join(", ")}). Note: Full chronological prose narrative and verified English/Telugu translations are unavailable in the local Sanskrit-only corpus for this passage.`,
    rootCause: "Unknown",
    characterActions: ["Direct Sanskrit verse passage — no synthetic action narrative added."],
    decisions: ["Unknown"],
    consequences: ["Unknown"],
    finalOutcome: "Unknown",
    relevantHumanSituation: matchedTerms.join(", ") || "Corpus Passage",
    valuesOrPrinciples: [],
    practicalSteps: [],
    supportingShlokaEvidence: evidence,
    evidenceVerificationStatus: "Partially Verified",
    sourceFacts: [
      `Source: ${kanda}, Sarga ${sarga}, Shlokas ${verses.map((v) => v.shloka).join(", ")}`,
    ],
    contextualInterpretations: [],
    keywords: matchedTerms,
    isGap: false,
    sourceRecordId: `CORPUS_${kandaNumber}_${sarga}_${lead.shloka}`,
    evidenceClass: "sanskrit_corpus_sarga",
  };
}

let cachedIncidentLayer: VerifiedIncidentRecord[] | null = null;

/**
 * Returns the complete Verified Incident Understanding Layer built strictly
 * from the 7-Kanda incident and comprehensive event indices (never Q&A CSV).
 */
export function getVerifiedIncidentLayer(options?: { legacyDedupeKey?: boolean }): VerifiedIncidentRecord[] {
  if (!options?.legacyDedupeKey && cachedIncidentLayer) return cachedIncidentLayer;

  const map = new Map<string, VerifiedIncidentRecord>();

  for (const inc of getAllIncidents()) {
    const rec = fromCuratedIncident(inc);
    const key = options?.legacyDedupeKey ? rec.sourceRecordId : rec.incidentId;
    map.set(key, rec);
  }

  for (const evt of getAllComprehensiveEvents()) {
    const rec = fromComprehensiveEvent(evt);
    const key = options?.legacyDedupeKey ? rec.sourceRecordId : rec.incidentId;
    if (!map.has(key)) {
      map.set(key, rec);
    }
  }

  const list = Array.from(map.values());
  if (!options?.legacyDedupeKey) {
    cachedIncidentLayer = list;
  }
  return list;
}
