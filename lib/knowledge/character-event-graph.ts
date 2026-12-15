/**
 * Character-Event Knowledge Graph for Valmiki Ramayana GPT.
 *
 * Provides dynamic traversal of relationships between:
 * - Characters (from factual-knowledge-base)
 * - Incidents (from seven-kanda-index)
 * - Events (from comprehensive-seven-kanda-index)
 * - Corpus Sargas (from ValmikiRamayana/*.json)
 *
 * Supports queries like:
 * - "Tell me all events connected to Bharata"
 * - "Which Kandas does Vibhishana appear in?"
 * - "What is the relationship between Sugriva and Vali?"
 * - "List all events where Hanuman plays a key role"
 *
 * Strict Constraints:
 * - Zero RAG, zero embeddings
 * - Graph is built dynamically from existing data structures
 * - No hardcoded character-event mappings beyond what the KBs already contain
 * - Every relationship is sourced from the indexed data
 */

import { CHARACTERS_KNOWLEDGE_BASE, CharacterFact, FACTUAL_EVENTS_KNOWLEDGE_BASE, FactualEvent } from "../knowledge/factual-knowledge-base";
import { getAllIncidents, RamayanaIncident } from "../incidents/seven-kanda-index";
import { getAllComprehensiveEvents, ComprehensiveEvent } from "../incidents/comprehensive-seven-kanda-index";
import { findCharacterInCorpus, CorpusMatch } from "../nlp/corpus-search";

export interface CharacterNode {
  id: string;
  name: string;
  aliases: string[];
  role: string;
  kandasAppearing: string[];
  relationships: CharacterRelationship[];
  relatedIncidents: IncidentRef[];
  relatedEvents: EventRef[];
}

export interface CharacterRelationship {
  relationType: "father" | "mother" | "spouse" | "sibling" | "child" | "teacher" | "enemy" | "ally" | "devotee";
  characterName: string;
  sourceRef: string;
}

export interface IncidentRef {
  id: string;
  title: string;
  kanda: string;
  sargas: string;
  characterRole: string; // "primary", "secondary", "mentioned"
}

export interface EventRef {
  id: string;
  title: string;
  kanda: string;
  sargas: string;
  characterRole: string;
}

export interface GraphQuery {
  characterName?: string;
  kandaFilter?: string;
  relationshipType?: string;
  themeFilter?: string;
}

export interface GraphResult {
  queryType: "character_events" | "character_relations" | "kanda_events" | "theme_events";
  character?: CharacterNode;
  incidents: RamayanaIncident[];
  events: ComprehensiveEvent[];
  factualEvents: FactualEvent[];
  corpusMatches: CorpusMatch[];
  summary: string;
  sourceRefs: string[];
}

// Known character aliases for fuzzy matching
const CHARACTER_ALIASES: Record<string, string[]> = {
  "rama": ["ram", "raghava", "ramachandra", "raghu", "kakutstha", "dasharathi", "sri rama"],
  "sita": ["janaki", "vaidehi", "maithili", "seetha"],
  "lakshmana": ["lakshmana", "saumitra", "lakshman"],
  "bharata": ["bharat"],
  "shatrughna": ["satrughna", "shatrughna"],
  "hanuman": ["anjaneya", "maruti", "pavanputra", "vajrang", "anjani putra"],
  "ravana": ["dashanana", "dashagriva", "ravana"],
  "sugriva": ["sugreevas"],
  "vali": ["valin", "bali", "baalin"],
  "vibhishana": ["vibhishan", "vibhishana"],
  "jatayu": ["jatayu", "vulture king"],
  "dasharatha": ["dasaratha"],
  "kaikeyi": ["kaikeyi", "kekaya princess"],
  "kausalya": ["kousalya"],
  "vishwamitra": ["viswamitra", "vishvamitra"],
  "jambavan": ["jambavantha", "jambavant"],
  "ahalya": ["ahilya"],
  "shabari": ["sabari", "shabaree"],
  "mandodari": ["mandodhari"],
  "indrajit": ["meghanada", "meghanad"],
};

/**
 * Resolves a character name (with spelling variants) to canonical form.
 */
export function resolveCharacterName(input: string): string | null {
  const lower = input.toLowerCase().trim();
  for (const [canonical, aliases] of Object.entries(CHARACTER_ALIASES)) {
    if (canonical === lower || aliases.includes(lower)) return canonical;
    if (aliases.some(a => lower.includes(a) || a.includes(lower))) return canonical;
  }
  // Direct substring match on character KB
  for (const char of CHARACTERS_KNOWLEDGE_BASE) {
    if (
      char.name.toLowerCase() === lower ||
      char.aliases.some(a => a.toLowerCase() === lower || lower.includes(a.toLowerCase()))
    ) {
      return char.name.toLowerCase();
    }
  }
  return null;
}

/**
 * Builds a CharacterNode by joining character KB data with incident/event indexes.
 */
export function buildCharacterNode(characterName: string): CharacterNode | null {
  const canonical = resolveCharacterName(characterName);
  if (!canonical) return null;

  const charFact = CHARACTERS_KNOWLEDGE_BASE.find(c =>
    c.name.toLowerCase() === canonical ||
    c.aliases.some(a => a.toLowerCase() === canonical)
  );

  if (!charFact) return null;

  // Build relationships from family data
  const relationships: CharacterRelationship[] = [];
  const addRel = (type: CharacterRelationship["relationType"], name?: string) => {
    if (name) relationships.push({ relationType: type, characterName: name, sourceRef: charFact.primarySource });
  };
  addRel("father", charFact.father);
  addRel("mother", charFact.mother);
  charFact.spouses?.forEach(s => addRel("spouse", s));
  charFact.siblings?.forEach(s => addRel("sibling", s));
  charFact.children?.forEach(c => addRel("child", c));
  charFact.teachers?.forEach(t => addRel("teacher", t));

  // Find incidents where this character is mentioned
  const allIncidents = getAllIncidents();
  const relatedIncidents: IncidentRef[] = allIncidents
    .filter(inc => {
      const text = `${inc.incidentTitle} ${inc.incidentSummary} ${inc.story} ${inc.keywords.join(" ")}`.toLowerCase();
      return text.includes(canonical) ||
        (charFact.aliases || []).some(a => text.includes(a.toLowerCase()));
    })
    .map(inc => ({
      id: inc.categoryId,
      title: inc.incidentTitle || inc.categoryName,
      kanda: inc.kanda,
      sargas: inc.sargas,
      characterRole: inc.incidentSummary.toLowerCase().includes(canonical) ? "primary" : "secondary",
    }));

  // Find comprehensive events
  const allEvents = getAllComprehensiveEvents();
  const relatedEvents: EventRef[] = allEvents
    .filter(evt => {
      const text = `${evt.title} ${evt.summary} ${evt.characters.join(" ")} ${evt.keywords.join(" ")}`.toLowerCase();
      return text.includes(canonical) ||
        evt.characters.some(c => c.toLowerCase() === canonical) ||
        (charFact.aliases || []).some(a => text.includes(a.toLowerCase()));
    })
    .map(evt => ({
      id: evt.id,
      title: evt.title,
      kanda: evt.kanda,
      sargas: evt.sargas,
      characterRole: evt.characters.some(c => c.toLowerCase() === canonical) ? "primary" : "mentioned",
    }));

  return {
    id: charFact.id,
    name: charFact.name,
    aliases: charFact.aliases,
    role: charFact.role,
    kandasAppearing: charFact.kandasAppearing,
    relationships,
    relatedIncidents: relatedIncidents.slice(0, 15),
    relatedEvents: relatedEvents.slice(0, 10),
  };
}

/**
 * Finds all incidents and events connected to a named character.
 * Optionally filters by Kanda.
 */
export function getCharacterEvents(
  characterName: string,
  kandaFilter?: string
): GraphResult {
  const canonical = resolveCharacterName(characterName) || characterName.toLowerCase();
  const charNode = buildCharacterNode(characterName);

  const allIncidents = getAllIncidents();
  const allEvents = getAllComprehensiveEvents();

  // Filter incidents by character
  let matchedIncidents = allIncidents.filter(inc => {
    const text = `${inc.incidentTitle} ${inc.incidentSummary} ${inc.story} ${inc.keywords.join(" ")}`.toLowerCase();
    return text.includes(canonical);
  });

  // Filter events by character
  let matchedEvents = allEvents.filter(evt => {
    const text = `${evt.title} ${evt.summary} ${evt.characters.join(" ")} ${evt.keywords.join(" ")}`.toLowerCase();
    return text.includes(canonical) || evt.characters.some(c => c.toLowerCase() === canonical);
  });

  // Filter factual events
  let matchedFactual = FACTUAL_EVENTS_KNOWLEDGE_BASE.filter(evt => {
    const text = `${evt.title} ${evt.keyFact} ${evt.explanation} ${evt.characters.join(" ")}`.toLowerCase();
    return text.includes(canonical);
  });

  // Apply Kanda filter if specified
  if (kandaFilter) {
    const kandaLower = kandaFilter.toLowerCase();
    matchedIncidents = matchedIncidents.filter(i => i.kanda.toLowerCase().includes(kandaLower));
    matchedEvents = matchedEvents.filter(e => e.kanda.toLowerCase().includes(kandaLower));
    matchedFactual = matchedFactual.filter(e => e.kanda.toLowerCase().includes(kandaLower));
  }

  // Also search corpus for character mentions
  const corpusMatches = findCharacterInCorpus(canonical, 3);

  const totalEvents = matchedIncidents.length + matchedEvents.length + matchedFactual.length;
  const kandaMsg = kandaFilter ? ` in ${kandaFilter}` : " across all Seven Kandas";

  const summary = totalEvents > 0
    ? `Found ${totalEvents} indexed event(s) connected to ${characterName}${kandaMsg}: ` +
      `${matchedIncidents.length} life-problem incidents, ${matchedEvents.length} narrative events, ` +
      `${matchedFactual.length} factual records. Corpus search found ${corpusMatches.length} additional verse occurrences.`
    : `No indexed incidents found for ${characterName}${kandaMsg}. Corpus direct search may help.`;

  const sourceRefs = [
    ...matchedIncidents.map(i => `${i.kanda} Sarga ${i.sargas} (${i.categoryId})`),
    ...matchedEvents.map(e => `${e.kanda} Sarga ${e.sargas} (${e.id})`),
  ].slice(0, 10);

  return {
    queryType: "character_events",
    character: charNode || undefined,
    incidents: matchedIncidents,
    events: matchedEvents,
    factualEvents: matchedFactual,
    corpusMatches,
    summary,
    sourceRefs,
  };
}

/**
 * Finds all incidents and events in a specific Kanda.
 */
export function getKandaEvents(kandaName: string): GraphResult {
  const kandaLower = kandaName.toLowerCase();
  const allIncidents = getAllIncidents();
  const allEvents = getAllComprehensiveEvents();

  const incidents = allIncidents.filter(i => i.kanda.toLowerCase().includes(kandaLower));
  const events = allEvents.filter(e => e.kanda.toLowerCase().includes(kandaLower));
  const factual = FACTUAL_EVENTS_KNOWLEDGE_BASE.filter(e => e.kanda.toLowerCase().includes(kandaLower));

  const summary = `Found ${incidents.length} incidents, ${events.length} narrative events, and ${factual.length} factual records in ${kandaName}.`;

  return {
    queryType: "kanda_events",
    incidents,
    events,
    factualEvents: factual,
    corpusMatches: [],
    summary,
    sourceRefs: incidents.slice(0, 5).map(i => `${i.kanda} Sarga ${i.sargas}`),
  };
}

/**
 * Finds events by theme/keyword across all indexes.
 */
export function getThemeEvents(theme: string, topK = 10): GraphResult {
  const themeLower = theme.toLowerCase();
  const allIncidents = getAllIncidents();
  const allEvents = getAllComprehensiveEvents();

  const incidents = allIncidents
    .filter(i => {
      const text = `${i.categoryName} ${i.incidentSummary} ${i.lifeLessons} ${i.keywords.join(" ")}`.toLowerCase();
      return text.includes(themeLower);
    })
    .slice(0, topK);

  const events = allEvents
    .filter(e => {
      const text = `${e.title} ${e.summary} ${e.domains.join(" ")} ${e.keywords.join(" ")}`.toLowerCase();
      return text.includes(themeLower);
    })
    .slice(0, topK);

  const factual = FACTUAL_EVENTS_KNOWLEDGE_BASE
    .filter(e => `${e.title} ${e.keyFact} ${e.explanation}`.toLowerCase().includes(themeLower))
    .slice(0, 5);

  const total = incidents.length + events.length + factual.length;
  const summary = `Found ${total} indexed records related to theme "${theme}": ${incidents.length} incidents, ${events.length} events, ${factual.length} factual records.`;

  return {
    queryType: "theme_events",
    incidents,
    events,
    factualEvents: factual,
    corpusMatches: [],
    summary,
    sourceRefs: incidents.slice(0, 5).map(i => `${i.kanda} Sarga ${i.sargas}`),
  };
}

/**
 * Formats a GraphResult into a readable summary string.
 */
export function formatGraphResult(result: GraphResult): string {
  const lines: string[] = [result.summary, ""];

  if (result.character) {
    const c = result.character;
    lines.push(`**${c.name}** — ${c.role}`);
    lines.push(`Kandas: ${c.kandasAppearing.join(", ")}`);

    if (c.relationships.length > 0) {
      lines.push(`\nRelationships:`);
      for (const r of c.relationships) {
        lines.push(`  • ${r.relationType}: ${r.characterName}`);
      }
    }
    lines.push("");
  }

  if (result.incidents.length > 0) {
    lines.push(`**Life Problem Incidents (${result.incidents.length}):**`);
    for (const inc of result.incidents.slice(0, 8)) {
      lines.push(`  • [${inc.categoryId}] ${inc.categoryName} — ${inc.kanda}, Sarga ${inc.sargas}`);
    }
    lines.push("");
  }

  if (result.events.length > 0) {
    lines.push(`**Narrative Events (${result.events.length}):**`);
    for (const evt of result.events.slice(0, 6)) {
      lines.push(`  • [${evt.id}] ${evt.title} — ${evt.kanda}, Sarga ${evt.sargas}`);
    }
    lines.push("");
  }

  if (result.factualEvents.length > 0) {
    lines.push(`**Factual Records (${result.factualEvents.length}):**`);
    for (const f of result.factualEvents.slice(0, 4)) {
      lines.push(`  • [${f.id}] ${f.title} — ${f.kanda}, Sarga ${f.sargas}`);
    }
  }

  return lines.join("\n");
}
