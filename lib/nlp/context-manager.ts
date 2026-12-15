/**
 * Conversation Context Manager for Valmiki Ramayana GPT.
 *
 * Provides lightweight stateless context passing for follow-up question handling.
 * Uses a request-scoped context object (no persistent session storage).
 *
 * Supports:
 * - Pronoun resolution ("he", "she", "this character", "that incident")
 * - Follow-up question detection ("what happened next?", "tell me more")
 * - Last-mentioned character/event tracking
 * - Multi-turn enriched query construction
 *
 * Strict Constraints:
 * - Zero external storage, zero database, zero session persistence
 * - Context is passed explicitly as a plain JS object
 * - Privacy-preserving: context lives only in-process for one request chain
 * - No RAG, no embeddings
 */

export interface ConversationTurn {
  question: string;
  resolvedCharacters: string[];
  resolvedEvents: string[];
  resolvedKanda: string | null;
  resolvedSarga: number | null;
  intent: string;
  timestamp: number;
}

export interface ConversationContext {
  turns: ConversationTurn[];
  lastCharacter: string | null;
  lastEvent: string | null;
  lastKanda: string | null;
  lastSarga: number | null;
  lastIntent: string | null;
}

/**
 * Creates an empty conversation context.
 */
export function createContext(): ConversationContext {
  return {
    turns: [],
    lastCharacter: null,
    lastEvent: null,
    lastKanda: null,
    lastSarga: null,
    lastIntent: null,
  };
}

// Pronoun → reference patterns
const PRONOUN_PATTERNS = [
  /\b(he|his|him)\b/i,
  /\b(she|her|hers)\b/i,
  /\b(they|their|them)\b/i,
  /\b(this character|that character)\b/i,
  /\b(this person|that person)\b/i,
  /\b(this incident|that incident|this event|that event)\b/i,
  /\b(it|its)\b/i,
];

// Follow-up question patterns
const FOLLOWUP_PATTERNS = [
  /^(what happened (next|after(ward)?|then|later))\??$/i,
  /^(tell me more( about (this|that|it|him|her|them))?)\.?$/i,
  /^(and then\??)$/i,
  /^(continue|go on|proceed|next)\??\.?$/i,
  /^(what (else|more) (did|happened|can you tell))\??/i,
  /\b(as mentioned|you mentioned|the one you described|the story you told)\b/i,
  /^(why did (he|she|they|rama|hanuman|sita) do that)\??$/i,
  /^(how did (he|she|they|it) (do|achieve|overcome) that)\??$/i,
];

/**
 * Checks if a question appears to be a follow-up referencing prior context.
 */
export function isFollowUpQuestion(question: string, context: ConversationContext): boolean {
  if (context.turns.length === 0) return false;

  const q = question.trim();

  // Check explicit follow-up patterns
  if (FOLLOWUP_PATTERNS.some(p => p.test(q))) return true;

  // Check pronoun usage without resolved entity
  const hasUnresolvedPronoun = PRONOUN_PATTERNS.some(p => p.test(q));
  const hasMentionedEntity = !!(context.lastCharacter || context.lastEvent);

  return hasUnresolvedPronoun && hasMentionedEntity;
}

/**
 * Enriches a follow-up question by substituting pronouns with the last-mentioned entity.
 * Returns the enriched question string.
 */
export function enrichFollowUpQuestion(question: string, context: ConversationContext): string {
  if (!isFollowUpQuestion(question, context)) return question;

  let enriched = question;
  const entity = context.lastCharacter || context.lastEvent || "";

  // Replace common follow-up stubs
  if (/^(what happened (next|after|then|later))\??$/i.test(enriched)) {
    const kandaPart = context.lastKanda ? ` in ${context.lastKanda}` : "";
    const sargaPart = context.lastSarga ? ` Sarga ${context.lastSarga + 1}` : "";
    return `${entity} story${kandaPart}${sargaPart} continuation`;
  }

  if (/^(tell me more( about (this|that|it|him|her|them))?)\??\.?$/i.test(enriched)) {
    return `tell me more about ${entity}`;
  }

  // Replace pronouns with the last-known entity
  if (context.lastCharacter) {
    enriched = enriched.replace(/\b(he|his|him|she|her|hers|they|their|them|this character|that character)\b/gi, context.lastCharacter);
  }

  if (context.lastEvent) {
    enriched = enriched.replace(/\b(this incident|that incident|this event|that event|it|its)\b/gi, context.lastEvent);
  }

  return enriched;
}

/**
 * Extracts character names from a question using simple pattern matching.
 * Returns the canonical names found.
 */
const KNOWN_CHARS_LOWER = [
  "rama", "sita", "lakshmana", "bharata", "shatrughna", "hanuman", "ravana",
  "sugriva", "vali", "vibhishana", "jatayu", "dasharatha", "kaikeyi", "kausalya",
  "vishwamitra", "jambavan", "ahalya", "shabari", "mandodari", "indrajit",
  "sampati", "angada", "tara", "agastya", "vasistha", "nala"
];

export function extractCharactersFromQuestion(question: string): string[] {
  const lower = question.toLowerCase();
  return KNOWN_CHARS_LOWER.filter(c => lower.includes(c));
}

/**
 * Extracts Kanda references from a question.
 */
export function extractKandaFromQuestion(question: string): string | null {
  const lower = question.toLowerCase();
  if (lower.includes("bala kanda") || lower.includes("balakanda")) return "Bala Kanda";
  if (lower.includes("ayodhya kanda") || lower.includes("ayodhyakanda")) return "Ayodhya Kanda";
  if (lower.includes("aranya kanda") || lower.includes("aranyakanda")) return "Aranya Kanda";
  if (lower.includes("kishkindha kanda") || lower.includes("kishkindhakanda")) return "Kishkindha Kanda";
  if (lower.includes("sundara kanda") || lower.includes("sundarakanda")) return "Sundara Kanda";
  if (lower.includes("yuddha kanda") || lower.includes("yuddhakanda") || lower.includes("yudhha")) return "Yuddha Kanda";
  if (lower.includes("uttara kanda") || lower.includes("uttarakanda")) return "Uttara Kanda";
  return null;
}

/**
 * Records a completed turn into the context.
 */
export function recordTurn(
  context: ConversationContext,
  question: string,
  intent: string,
  resolvedCharacters: string[],
  resolvedEvents: string[],
  kandaResult?: string | null,
  sargaResult?: number | null
): ConversationContext {
  const turn: ConversationTurn = {
    question,
    resolvedCharacters,
    resolvedEvents,
    resolvedKanda: kandaResult ?? null,
    resolvedSarga: sargaResult ?? null,
    intent,
    timestamp: Date.now(),
  };

  const updatedTurns = [...context.turns, turn].slice(-5); // Keep last 5 turns only

  return {
    turns: updatedTurns,
    lastCharacter: resolvedCharacters[0] ?? context.lastCharacter,
    lastEvent: resolvedEvents[0] ?? context.lastEvent,
    lastKanda: kandaResult ?? context.lastKanda,
    lastSarga: sargaResult ?? context.lastSarga,
    lastIntent: intent,
  };
}

/**
 * Builds context summary string for embedding in answer generation.
 * Used to give the answer generator awareness of conversation state.
 */
export function buildContextSummary(context: ConversationContext): string {
  if (context.turns.length === 0) return "";

  const parts: string[] = ["[Conversation Context]"];
  if (context.lastCharacter) parts.push(`Last character discussed: ${context.lastCharacter}`);
  if (context.lastEvent) parts.push(`Last event discussed: ${context.lastEvent}`);
  if (context.lastKanda) parts.push(`Last Kanda referenced: ${context.lastKanda}`);
  if (context.lastIntent) parts.push(`Previous intent: ${context.lastIntent}`);

  const recentQ = context.turns[context.turns.length - 1]?.question;
  if (recentQ) parts.push(`Previous question: "${recentQ}"`);

  return parts.join(" | ");
}
