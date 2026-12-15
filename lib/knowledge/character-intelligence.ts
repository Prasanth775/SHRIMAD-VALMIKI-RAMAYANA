/**
 * Phase 5 — Advanced Character Intelligence
 *
 * Dynamically builds a source-verified character knowledge profile from:
 * - CHARACTERS_KNOWLEDGE_BASE (factual-knowledge-base.ts)
 * - getCharacterEvents / buildCharacterEventGraph (character-event-graph.ts)
 * - getAllIncidents (seven-kanda-index.ts)
 * - getAllComprehensiveEvents (comprehensive-seven-kanda-index.ts)
 * - 7 Kanda JSON corpus verification (source-verifier.ts)
 *
 * Strictly distinguishes:
 * - EXPLICIT_SOURCE_FACT
 * - EVIDENCE_SUPPORTED_INTERPRETATION
 * - UNKNOWN
 */

import { CHARACTERS_KNOWLEDGE_BASE, CharacterFact } from "./factual-knowledge-base";
import { getCharacterEvents, resolveCharacterName, CharacterRelationship } from "./character-event-graph";
import { getAllIncidents, RamayanaIncident } from "../incidents/seven-kanda-index";
import { getAllComprehensiveEvents, ComprehensiveEvent } from "../incidents/comprehensive-seven-kanda-index";
import { getCorpusData } from "../grounding/source-verifier";

export type EvidenceClassification =
  | "EXPLICIT_SOURCE_FACT"
  | "EVIDENCE_SUPPORTED_INTERPRETATION"
  | "UNKNOWN";

export interface CharacterFactRecord {
  characterId: string;
  factType:
    | "sanskrit_name"
    | "alias"
    | "role"
    | "family"
    | "friendship"
    | "alliance"
    | "conflict"
    | "kanda_presence"
    | "sarga_presence"
    | "action"
    | "decision"
    | "motivation"
    | "quality"
    | "dialogue"
    | "development"
    | "event";
  factValue: string;
  kanda: string;
  sarga: string;
  shlokaRef: string;
  supportingIncident: string;
  evidenceClassification: EvidenceClassification;
  verificationStatus: "Verified" | "Unverified";
}

export interface CharacterIntelligenceProfile {
  characterId: string;
  name: string;
  sanskritName: string;
  aliasesAndTitles: string[];
  role: string;
  lineage: string;
  familyRelationships: CharacterRelationship[];
  friendships: CharacterRelationship[];
  alliances: CharacterRelationship[];
  conflicts: CharacterRelationship[];
  kandaPresence: string[];
  sargaPresence: Array<{ kanda: string; sarga: string; shlokaRef: string; incidentId: string }>;
  importantActions: Array<{ action: string; incidentId: string; citation: string }>;
  decisions: Array<{ decision: string; incidentId: string; citation: string }>;
  motivations: Array<{ motivation: string; classification: EvidenceClassification; citation: string }>;
  qualities: Array<{ quality: string; supportingIncident: string; citation: string }>;
  dialogues: Array<{ summary: string; kanda: string; sarga: string; shlokaRef: string }>;
  characterDevelopment: string[];
  relatedEvents: Array<{ id: string; title: string; kanda: string; sarga: string; shlokaRef: string }>;
  facts: CharacterFactRecord[];
  unknownFields: string[];
}

const SANSKRIT_NAME_MAP: Record<string, string> = {
  rama: "श्रीरामः (Śrī Rāmaḥ)",
  sita: "सीता (Sītā)",
  lakshmana: "लक्ष्मणः (Lakṣmaṇaḥ)",
  bharata: "भरतः (Bharataḥ)",
  shatrughna: "शत्रुघ्नः (Śatrughnaḥ)",
  hanuman: "हनुमान् (Hanumān)",
  ravana: "रावणः (Rāvaṇaḥ)",
  sugriva: "सुग्रीवः (Sugrīvaḥ)",
  vali: "वाली (Vālī)",
  vibhishana: "विभीषणः (Vibhīṣaṇaḥ)",
  jatayu: "जटायुः (Jaṭāyuḥ)",
  dasharatha: "दशरथः (Daśarathaḥ)",
  kaikeyi: "कैकेयी (Kaikeyī)",
  kausalya: "कौसल्या (Kausalyā)",
  sumitra: "सुमित्रा (Sumitrā)",
  vishwamitra: "विश्वामित्रः (Viśvāmitraḥ)",
  jambavan: "जाम्बवान् (Jāmbavān)",
  ahalya: "अहल्या (Ahalyā)",
  shabari: "शबरी (Śabarī)",
  mandodari: "मन्दोदरी (Mandodarī)",
  indrajit: "इन्द्रजित् (Indrajit)",
  angada: "अङ्गदः (Aṅgadaḥ)",
  maricha: "मारीचः (Mārīcaḥ)",
  valmiki: "वाल्मीकिः (Vālmīkiḥ)",
};

const KANDA_FILE_MAP: Array<[string, string]> = [
  ["Bala Kanda", "1_balakanda.json"],
  ["Ayodhya Kanda", "2_ayodhyakanda.json"],
  ["Aranya Kanda", "3_aranyakanda.json"],
  ["Kishkindha Kanda", "4_kishkindhakanda.json"],
  ["Sundara Kanda", "5_sundarakanda.json"],
  ["Yuddha Kanda", "6_yudhhakanda.json"],
  ["Uttara Kanda", "7_uttarakanda.json"],
];

let cachedCorpusSet: Set<string> | null = null;
function getCorpusRefSet(): Set<string> {
  if (cachedCorpusSet) return cachedCorpusSet;
  const set = new Set<string>();
  KANDA_FILE_MAP.forEach(([kandaName, fileName], idx) => {
    const kNum = idx + 1;
    for (const v of getCorpusData(fileName)) {
      set.add(`${kNum}.${v.sarg}.${v.shloka}`);
      set.add(`${kandaName}:${v.sarg}.${v.shloka}`);
    }
  });
  cachedCorpusSet = set;
  return set;
}

function verifyRefInCorpus(kanda: string, ref: string): "Verified" | "Unverified" {
  const set = getCorpusRefSet();
  const m1 = ref.match(/\b([1-7])\.(\d+)\.(\d+)\b/);
  if (m1 && set.has(`${m1[1]}.${m1[2]}.${m1[3]}`)) return "Verified";
  const m2 = ref.match(/Sarga\s*(\d+).*?(?:Verse|Shloka)\s*(\d+)/i);
  if (m2 && set.has(`${kanda}:${m2[1]}.${m2[2]}`)) return "Verified";
  return "Unverified";
}

function parseKandaSarga(primarySource: string, verseRef?: string): { kanda: string; sarga: string; shlokaRef: string } {
  const kMatch = primarySource.match(/\b(Bala|Ayodhya|Aranya|Kishkindha|Sundara|Yuddha|Uttara)\s+Kanda\b/i);
  const kanda = kMatch ? `${kMatch[1][0].toUpperCase()}${kMatch[1].slice(1).toLowerCase()} Kanda` : "Unknown";
  const sMatch = (verseRef || primarySource).match(/(?:Sarga\s*|^[1-7]\.)(\d+)/i);
  const sarga = sMatch ? sMatch[1] : "Unknown";
  const shlokaRef = verseRef || primarySource || "Unavailable";
  return { kanda, sarga, shlokaRef };
}

function findCharacterRecord(query: string): CharacterFact | undefined {
  const canonical = resolveCharacterName(query) || query.toLowerCase().trim();
  return CHARACTERS_KNOWLEDGE_BASE.find(
    (c) =>
      c.id.toLowerCase() === canonical ||
      c.name.toLowerCase() === canonical ||
      c.aliases.some((a) => a.toLowerCase() === canonical)
  );
}

/**
 * Builds a complete, source-verified Phase 5 Character Intelligence profile.
 */
export function buildCharacterIntelligence(characterQuery: string): CharacterIntelligenceProfile | null {
  const charFact = findCharacterRecord(characterQuery);
  const graph = getCharacterEvents(characterQuery);
  if (!charFact && !graph.character) return null;

  const charId = charFact?.id || graph.character?.id || characterQuery.toUpperCase();
  const name = charFact?.name || graph.character?.name || characterQuery;
  const canonicalLower = (resolveCharacterName(name) || name).toLowerCase();
  const sanskritName = SANSKRIT_NAME_MAP[canonicalLower] || "Unavailable in local Sanskrit lexicon";
  const aliases = Array.from(new Set([...(charFact?.aliases || []), ...(graph.character?.aliases || [])]));
  const role = charFact?.role || graph.character?.role || "Unknown";
  const lineage = charFact?.lineage || "Unknown";

  const allRels = graph.character?.relationships || [];
  const familyRelationships = allRels.filter((r) =>
    ["father", "mother", "spouse", "sibling", "child"].includes(r.relationType)
  );
  const friendships = allRels.filter((r) => r.relationType === "devotee" || r.relationType === "teacher");
  const alliances = allRels.filter((r) => r.relationType === "ally");
  const conflicts = allRels.filter((r) => r.relationType === "enemy");

  const extractCharsFromText = (txt: string): string[] => {
    const known = ["Rama", "Sita", "Lakshmana", "Hanuman", "Bharata", "Shatrughna", "Dasharatha", "Kaikeyi", "Kausalya", "Sumitra", "Ravana", "Vibhishana", "Kumbhakarna", "Indrajit", "Sugriva", "Vali", "Jatayu", "Sampati", "Shabari", "Guha", "Vishwamitra", "Vasishtha", "Janaka", "Mandodari", "Tara", "Angada", "Jambavan", "Maricha", "Surpanakha", "Tataka", "Ahalya", "Lava", "Kusha", "Valmiki"];
    return known.filter((n) => new RegExp(`\\b${n}\\b`, "i").test(txt));
  };

  const incidents: RamayanaIncident[] = graph.incidents.length > 0
    ? graph.incidents
    : getAllIncidents().filter((i) =>
        `${i.incidentTitle} ${i.incidentSummary} ${i.story}`.toLowerCase().includes(canonicalLower)
      );

  const compEvents: ComprehensiveEvent[] = graph.events.length > 0
    ? graph.events
    : getAllComprehensiveEvents().filter((e) =>
        (e.characters || []).some((c) => c.toLowerCase().includes(canonicalLower))
      );

  // Enrich alliances & conflicts from verified incidents & comprehensive events when not already in static KB
  for (const inc of incidents) {
    const txt = `${inc.incidentTitle} ${inc.incidentSummary || ""} ${inc.story || ""}`;
    const chars = extractCharsFromText(txt);
    const firstRef = inc.primarySloka?.ref || `${inc.kanda} Sarga ${inc.sargas}`;
    const lowerTxt = txt.toLowerCase();
    if (/\b(alliance|covenant|clasp\s+hands|accepts?\s+him|ally|friend|surrender|friendship)\b/i.test(lowerTxt)) {
      for (const other of chars) {
        if (!other.toLowerCase().includes(canonicalLower) && !alliances.some((a) => a.characterName.toLowerCase() === other.toLowerCase())) {
          alliances.push({ relationType: "ally", characterName: other, sourceRef: firstRef });
        }
      }
    }
    if (/\b(confront|defeat|battle|combat|slay|enemy|ravana|wrath|war)\b/i.test(lowerTxt)) {
      for (const other of chars) {
        if (
          !other.toLowerCase().includes(canonicalLower) &&
          /ravana|vali|tataka|maricha|indrajit|kumbhakarna/i.test(other) &&
          !conflicts.some((c) => c.characterName.toLowerCase() === other.toLowerCase())
        ) {
          conflicts.push({ relationType: "enemy", characterName: other, sourceRef: firstRef });
        }
      }
    }
  }
  for (const ce of compEvents) {
    const chars = ce.characters || [];
    const ref = ce.primarySloka?.ref || `${ce.kanda} Sarga ${ce.sargas}`;
    const txt = `${ce.title} ${ce.summary}`.toLowerCase();
    if (/\b(alliance|covenant|ally|friend|friendship|sugriva|vibhishana)\b/i.test(txt)) {
      for (const other of chars) {
        if (!other.toLowerCase().includes(canonicalLower) && !alliances.some((a) => a.characterName.toLowerCase() === other.toLowerCase())) {
          alliances.push({ relationType: "ally", characterName: other, sourceRef: ref });
        }
      }
    }
    if (/\b(confront|defeat|battle|combat|slay|enemy|ravana|vali|tataka|maricha|wrath|war|duel|abduct)\b/i.test(txt)) {
      for (const other of chars) {
        if (
          !other.toLowerCase().includes(canonicalLower) &&
          /ravana|vali|tataka|maricha|indrajit|kumbhakarna|khara|kabandha|surpanakha/i.test(other) &&
          !conflicts.some((c) => c.characterName.toLowerCase() === other.toLowerCase())
        ) {
          conflicts.push({ relationType: "enemy", characterName: other, sourceRef: ref });
        }
      }
    }
  }

  const kandaSet = new Set<string>(charFact?.kandasAppearing || []);
  const sargaPresence: CharacterIntelligenceProfile["sargaPresence"] = [];
  const seenSarga = new Set<string>();
  const importantActions: CharacterIntelligenceProfile["importantActions"] = [];
  const decisions: CharacterIntelligenceProfile["decisions"] = [];
  const motivations: CharacterIntelligenceProfile["motivations"] = [];
  const qualities: CharacterIntelligenceProfile["qualities"] = [];
  const dialogues: CharacterIntelligenceProfile["dialogues"] = [];
  const characterDevelopment: string[] = [];
  const relatedEvents: CharacterIntelligenceProfile["relatedEvents"] = [];
  const facts: CharacterFactRecord[] = [];
  const unknownFields: string[] = [];

  const primaryLoc = parseKandaSarga(charFact?.primarySource || "", charFact?.verseRef);
  const primaryVerified = verifyRefInCorpus(primaryLoc.kanda, primaryLoc.shlokaRef);

  if (SANSKRIT_NAME_MAP[canonicalLower]) {
    facts.push({
      characterId: charId,
      factType: "sanskrit_name",
      factValue: sanskritName,
      kanda: primaryLoc.kanda,
      sarga: primaryLoc.sarga,
      shlokaRef: primaryLoc.shlokaRef,
      supportingIncident: charFact?.id || "CHARACTER_KB",
      evidenceClassification: "EXPLICIT_SOURCE_FACT",
      verificationStatus: primaryVerified,
    });
  } else {
    unknownFields.push("sanskritName");
  }

  for (const al of aliases) {
    facts.push({
      characterId: charId,
      factType: "alias",
      factValue: al,
      kanda: primaryLoc.kanda,
      sarga: primaryLoc.sarga,
      shlokaRef: primaryLoc.shlokaRef,
      supportingIncident: charFact?.id || "CHARACTER_KB",
      evidenceClassification: "EXPLICIT_SOURCE_FACT",
      verificationStatus: primaryVerified,
    });
  }

  facts.push({
    characterId: charId,
    factType: "role",
    factValue: role,
    kanda: primaryLoc.kanda,
    sarga: primaryLoc.sarga,
    shlokaRef: primaryLoc.shlokaRef,
    supportingIncident: charFact?.id || "CHARACTER_KB",
    evidenceClassification: "EXPLICIT_SOURCE_FACT",
    verificationStatus: primaryVerified,
  });

  for (const rel of allRels) {
    const fType: CharacterFactRecord["factType"] =
      rel.relationType === "enemy"
        ? "conflict"
        : rel.relationType === "ally"
        ? "alliance"
        : rel.relationType === "devotee" || rel.relationType === "teacher"
        ? "friendship"
        : "family";
    const relLoc = parseKandaSarga(rel.sourceRef, rel.sourceRef);
    facts.push({
      characterId: charId,
      factType: fType,
      factValue: `${rel.relationType}: ${rel.characterName}`,
      kanda: relLoc.kanda !== "Unknown" ? relLoc.kanda : primaryLoc.kanda,
      sarga: relLoc.sarga !== "Unknown" ? relLoc.sarga : primaryLoc.sarga,
      shlokaRef: rel.sourceRef,
      supportingIncident: charFact?.id || "CHARACTER_KB",
      evidenceClassification: "EXPLICIT_SOURCE_FACT",
      verificationStatus: verifyRefInCorpus(relLoc.kanda !== "Unknown" ? relLoc.kanda : primaryLoc.kanda, rel.sourceRef),
    });
  }

  for (const inc of incidents) {
    kandaSet.add(inc.kanda);
    const sargaKey = `${inc.kanda}:${inc.sargas}`;
    const firstRef = inc.primarySloka?.ref || `${inc.kanda} Sarga ${inc.sargas}`;
    const ver = verifyRefInCorpus(inc.kanda, firstRef);
    if (!seenSarga.has(sargaKey)) {
      seenSarga.add(sargaKey);
      sargaPresence.push({ kanda: inc.kanda, sarga: inc.sargas, shlokaRef: firstRef, incidentId: inc.id });
      facts.push({
        characterId: charId,
        factType: "sarga_presence",
        factValue: `${inc.kanda}, Sarga ${inc.sargas}`,
        kanda: inc.kanda,
        sarga: inc.sargas,
        shlokaRef: firstRef,
        supportingIncident: inc.id,
        evidenceClassification: "EXPLICIT_SOURCE_FACT",
        verificationStatus: ver,
      });
    }

    if (inc.incidentSummary) {
      importantActions.push({ action: inc.incidentSummary, incidentId: inc.id, citation: firstRef });
      facts.push({
        characterId: charId,
        factType: "action",
        factValue: inc.incidentSummary,
        kanda: inc.kanda,
        sarga: inc.sargas,
        shlokaRef: firstRef,
        supportingIncident: inc.id,
        evidenceClassification: "EXPLICIT_SOURCE_FACT",
        verificationStatus: ver,
      });
    }

    if (inc.lifeLessons) {
      const decText = inc.lifeLessons;
      decisions.push({ decision: inc.incidentTitle, incidentId: inc.id, citation: firstRef });
      motivations.push({
        motivation: decText,
        classification: "EVIDENCE_SUPPORTED_INTERPRETATION",
        citation: firstRef,
      });
      facts.push({
        characterId: charId,
        factType: "motivation",
        factValue: decText,
        kanda: inc.kanda,
        sarga: inc.sargas,
        shlokaRef: firstRef,
        supportingIncident: inc.id,
        evidenceClassification: "EVIDENCE_SUPPORTED_INTERPRETATION",
        verificationStatus: ver,
      });
    }

    if (inc.keywords.length > 0) {
      const qual = inc.keywords.slice(0, 3).join(", ");
      qualities.push({ quality: qual, supportingIncident: inc.id, citation: firstRef });
      facts.push({
        characterId: charId,
        factType: "quality",
        factValue: qual,
        kanda: inc.kanda,
        sarga: inc.sargas,
        shlokaRef: firstRef,
        supportingIncident: inc.id,
        evidenceClassification: "EVIDENCE_SUPPORTED_INTERPRETATION",
        verificationStatus: ver,
      });
    }

    if (inc.primarySloka?.sanskrit) {
      dialogues.push({
        summary: inc.primarySloka.englishMeaning || inc.incidentTitle,
        kanda: inc.kanda,
        sarga: inc.sargas,
        shlokaRef: firstRef,
      });
      facts.push({
        characterId: charId,
        factType: "dialogue",
        factValue: inc.primarySloka.englishMeaning || inc.incidentTitle,
        kanda: inc.kanda,
        sarga: inc.sargas,
        shlokaRef: firstRef,
        supportingIncident: inc.id,
        evidenceClassification: "EXPLICIT_SOURCE_FACT",
        verificationStatus: ver,
      });
    }

    relatedEvents.push({
      id: inc.id,
      title: inc.incidentTitle,
      kanda: inc.kanda,
      sarga: inc.sargas,
      shlokaRef: firstRef,
    });
    characterDevelopment.push(`${inc.kanda} (Sarga ${inc.sargas}): ${inc.incidentTitle}`);
  }

  for (const ce of compEvents) {
    kandaSet.add(ce.kanda);
    const ref = ce.primarySloka?.ref || `${ce.kanda} Sarga ${ce.sargas}`;
    if (!relatedEvents.some((r) => r.id === ce.id)) {
      relatedEvents.push({ id: ce.id, title: ce.title, kanda: ce.kanda, sarga: ce.sargas, shlokaRef: ref });
    }
    facts.push({
      characterId: charId,
      factType: "event",
      factValue: ce.title,
      kanda: ce.kanda,
      sarga: ce.sargas,
      shlokaRef: ref,
      supportingIncident: ce.id,
      evidenceClassification: "EXPLICIT_SOURCE_FACT",
      verificationStatus: verifyRefInCorpus(ce.kanda, ref),
    });
  }

  for (const kp of Array.from(kandaSet)) {
    facts.push({
      characterId: charId,
      factType: "kanda_presence",
      factValue: kp,
      kanda: kp,
      sarga: "All",
      shlokaRef: primaryLoc.shlokaRef,
      supportingIncident: charFact?.id || "CHARACTER_KB",
      evidenceClassification: "EXPLICIT_SOURCE_FACT",
      verificationStatus: primaryVerified,
    });
  }

  if (lineage === "Unknown") unknownFields.push("lineage");
  if (dialogues.length === 0) unknownFields.push("dialogues");
  if (motivations.length === 0) unknownFields.push("motivations");

  return {
    characterId: charId,
    name,
    sanskritName,
    aliasesAndTitles: aliases,
    role,
    lineage,
    familyRelationships,
    friendships,
    alliances,
    conflicts,
    kandaPresence: Array.from(kandaSet),
    sargaPresence,
    importantActions,
    decisions,
    motivations,
    qualities,
    dialogues,
    characterDevelopment,
    relatedEvents,
    facts,
    unknownFields,
  };
}

/**
 * Lists all characters with Phase 5 intelligence summaries for explorer views.
 */
export function listAllCharactersIntelligence(): CharacterIntelligenceProfile[] {
  const profiles: CharacterIntelligenceProfile[] = [];
  for (const c of CHARACTERS_KNOWLEDGE_BASE) {
    const p = buildCharacterIntelligence(c.name);
    if (p) profiles.push(p);
  }
  return profiles;
}
