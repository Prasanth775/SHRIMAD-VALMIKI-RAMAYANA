/**
 * Phase 4 — Advanced Multilingual NLP Question Understanding Pipeline
 *
 * Pure deterministic NLP (NO RAG, NO embeddings, NO vector DB, NO external LLMs).
 * Integrates cleanly with Phase 3.16 without weakening the Phase 3.15 evidence gate
 * or the 0.42 EXACT_STRONG_MATCH threshold.
 */

import { QueryLanguage } from "./question-understanding";

export type PosTag = "NOUN" | "VERB" | "ADJ" | "ADV" | "PRON" | "CONJ" | "NEG" | "OTHER";

export type Phase4Emotion =
  | "fear"
  | "anger"
  | "sadness"
  | "disappointment"
  | "jealousy"
  | "guilt"
  | "loneliness"
  | "shame"
  | "anxiety"
  | "confusion"
  | "frustration"
  | "betrayal"
  | "self_doubt"
  | "ethical_conflict";

export interface SentenceLanguageTag {
  sentence: string;
  language: QueryLanguage;
}

export interface MorphologicalToken {
  surface: string;
  lemma: string;
  pos: PosTag;
  tense: "past" | "present" | "future" | "unknown";
  isNegated: boolean;
}

export interface NamedEntitiesPhase4 {
  valmikiCharacters: string[];
  relationships: string[];
  professions: string[];
  organizations: string[];
  locations: string[];
}

export interface DependencyAnalysisPhase4 {
  actor: string;
  experiencer: string;
  conflictSource: string;
  action: string;
  reason: string | null;
  expectedGuidance: string;
}

export interface CoreferenceResolution {
  pronoun: string;
  resolvedTo: string;
  source: "intra_sentence" | "previous_turn" | "unresolved";
}

export interface DirectionalNegationInfo {
  isNegated: boolean;
  direction: "user_to_other" | "other_to_user" | "lack_of_receipt" | "self_state" | "none";
  subject: string | null;
  object: string | null;
  action: string | null;
  negativeMorphology: string | null;
  negatedTerms: string[];
  negatedAction: string | null;
  positiveTerms: string[];
  scope: string;
}

export interface HumanSituationRepresentation {
  primarySituation: string;
  emotionalContext: Phase4Emotion[];
  primaryEmotion: Phase4Emotion | null;
  secondaryEmotions: Phase4Emotion[];
  trigger: string;
  conflict: string;
  userDifficulty: string;
  userRole: string;
  otherPeopleInvolved: string[];
  relationships: string[];
  mainAction: string;
  actionDirection: DirectionalNegationInfo["direction"];
  isNegated: boolean;
  contextFromPrevious: string | null;
  expectedAssistance: string;
}

export interface Phase4NlpAnalysis {
  originalQuery: string;
  normalizedText: string;
  language: QueryLanguage;
  sentenceLanguages: SentenceLanguageTag[];
  sentences: string[];
  tokens: string[];
  morphologicalTokens: MorphologicalToken[];
  entities: NamedEntitiesPhase4;
  dependency: DependencyAnalysisPhase4;
  coreferences: CoreferenceResolution[];
  negation: DirectionalNegationInfo;
  keyphrases: string[];
  emotions: Phase4Emotion[];
  situationRepresentation: HumanSituationRepresentation;
}

const CONTRACTION_RULES: Array<[RegExp, string]> = [
  [/\b(don't|dont)\b/gi, "do not"],
  [/\b(doesn't|doesnt)\b/gi, "does not"],
  [/\b(didn't|didnt)\b/gi, "did not"],
  [/\b(can't|cant)\b/gi, "cannot"],
  [/\b(won't|wont)\b/gi, "will not"],
  [/\b(isn't|isnt)\b/gi, "is not"],
  [/\b(aren't|arent)\b/gi, "are not"],
  [/\b(wasn't|wasnt)\b/gi, "was not"],
  [/\b(weren't|werent)\b/gi, "were not"],
  [/\b(haven't|havent)\b/gi, "have not"],
  [/\b(hasn't|hasnt)\b/gi, "has not"],
  [/\b(shouldn't|shouldnt)\b/gi, "should not"],
  [/\b(couldn't|couldnt)\b/gi, "could not"],
  [/\b(wouldn't|wouldnt)\b/gi, "would not"],
  [/\b(i'm|im)\b/gi, "i am"],
  [/\b(i've|ive)\b/gi, "i have"],
  [/\b(i'll|ill)\b/gi, "i will"],
  [/\b(i'd)\b/gi, "i would"],
  [/\b(it's)\b/gi, "it is"],
  [/\b(that's)\b/gi, "that is"],
  [/\b(there's)\b/gi, "there is"],
  [/\b(they're)\b/gi, "they are"],
  [/\b(we're)\b/gi, "we are"],
  [/\b(you're)\b/gi, "you are"],
];

const TYPO_RULES: Array<[RegExp, string]> = [
  [/\bsuffring\b/gi, "suffering"],
  [/\bbetrayl\b/gi, "betrayal"],
  [/\bfreind(s)?\b/gi, "friend$1"],
  [/\bdisapoint(ed|ment)?\b/gi, "disappoint$1"],
  [/\bimposter\b/gi, "impostor"],
  [/\brecieve(d)?\b/gi, "receive$1"],
  [/\bcollegue(s)?\b/gi, "colleague$1"],
  [/\bresponsiblity\b/gi, "responsibility"],
  [/\bembarass(ed|ing|ment)?\b/gi, "embarrass$1"],
  [/\bseperate(d)?\b/gi, "separate$1"],
];

const IRREGULAR_LEMMAS: Record<string, string> = {
  rejected: "reject",
  failed: "fail",
  got: "get",
  getting: "get",
  lost: "lose",
  losing: "lose",
  spoke: "speak",
  speaking: "speak",
  told: "tell",
  telling: "tell",
  broke: "break",
  broken: "break",
  took: "take",
  taking: "take",
  felt: "feel",
  feeling: "feel",
  made: "make",
  making: "make",
  did: "do",
  doing: "do",
  given: "give",
  giving: "give",
  went: "go",
  going: "go",
  leaked: "leak",
  leaking: "leak",
  cheated: "cheat",
  cheating: "cheat",
  betrayed: "betray",
  betraying: "betray",
  insulted: "insult",
  insulting: "insult",
  mocked: "mock",
  mocking: "mock",
  bullied: "bully",
  bullying: "bully",
  struggled: "struggle",
  struggling: "struggle",
  tried: "try",
  trying: "try",
  worried: "worry",
  worrying: "worry",
  studied: "study",
  studying: "study",
  apologized: "apologize",
  lingers: "linger",
  lingering: "linger",
  passed: "pass",
  passing: "pass",
  placed: "place",
  settled: "settle",
  ignored: "ignore",
  ignoring: "ignore",
  forced: "force",
  forcing: "force",
  pressured: "pressure",
  pressuring: "pressure",
  falsified: "falsify",
  falsifying: "falsify",
  ravatledu: "come_not",
  ravatledhu: "come_not",
  avvatledu: "happen_not",
  avvatledhu: "happen_not",
  chesthunnaru: "do",
  chestunnaru: "do",
  chesthunnadu: "do",
  chestunnadu: "do",
  chesadu: "do",
  chesaru: "do",
  chesanu: "do",
  pothondi: "lose",
  avuthondi: "become",
  avuthunna: "become",
  avuthunnanu: "become",
  వచ్చాయి: "came",
  రావడం: "come",
  లేదు: "not",
  చేస్తున్నారు: "do",
  చేశాడు: "did",
  అవమానిస్తున్నారు: "insult",
};

const PRONOUN_SET = new Set([
  "i", "me", "my", "mine", "we", "us", "our",
  "he", "him", "his", "she", "her", "hers", "they", "them", "their",
  "nenu", "naaku", "naku", "naa", "na", "vaadu", "vadu", "aame", "ame", "vallu", "vaallu", "tanu", "thanu",
  "నేను", "నాకు", "నా", "వాడు", "ఆమె", "వారు", "వాళ్ళు",
]);
const CONJ_SET = new Set(["and", "but", "yet", "or", "so", "because", "since", "while", "although", "kani", "mariyu", "leka", "valla", "కానీ", "మరియు", "లేక", "వల్ల"]);
const NEG_SET = new Set(["not", "no", "never", "neither", "nor", "cannot", "without", "ledhu", "ledu", "lenu", "kaadhu", "kadu", "లేదు", "లేను", "కాదు"]);
const ADJ_SET = new Set(["afraid", "scared", "anxious", "angry", "sad", "lonely", "guilty", "jealous", "bitter", "harsh", "unfair", "fake", "false", "elderly", "aging", "sick", "good", "senior", "repeated", "private", "personal", "confidential", "financial", "mental", "badha", "bhayam", "kopam", "ontari", "manchi"]);
const ADV_SET = new Set(["publicly", "unfairly", "constantly", "repeatedly", "secretly", "deeply", "always", "never", "still", "daily", "only", "chala", "chaala", "roju", "inka", "మాత్రం", "రోజూ", "చాలా"]);
const VERB_HINTS = new Set(["respect", "betray", "cheat", "leak", "insult", "mock", "bully", "ignore", "reject", "fail", "struggle", "try", "work", "study", "care", "support", "promise", "forgive", "apologize", "argue", "fight", "worry", "fear", "feel", "get", "lose", "claim", "force", "pressure", "falsify", "sign", "quit", "plan", "buy", "order", "watch", "won", "gelichindi", "chesadu", "cheppesadu", "vadilesanu", "ravatledhu", "pothondi"]);

const VALMIKI_CHARS = new Set([
  "rama", "sita", "lakshmana", "bharata", "shatrughna", "dasharatha", "kausalya", "kaikeyi", "sumitra",
  "janaka", "hanuman", "sugriva", "vali", "tara", "angada", "jambavan", "vibhishana", "ravana",
  "kumbhakarna", "indrajit", "mandodari", "surpanakha", "maricha", "jatayu", "sampati", "vishwamitra",
  "vasistha", "agastya", "guha", "shabari", "parashurama", "ahalya", "gautama", "ramudu", "రాముడు", "సీత", "హనుమంతు",
]);

const RELATIONSHIP_TERMS = new Set([
  "friend", "friends", "colleague", "colleagues", "coworker", "coworkers", "teammate", "teammates",
  "peer", "peers", "batchmate", "batchmates", "classmate", "classmates", "father", "mother", "parent", "parents",
  "brother", "sister", "sibling", "siblings", "uncle", "aunt", "cousin", "nephew", "niece", "relative", "relatives",
  "spouse", "husband", "wife", "partner", "boss", "manager", "supervisor", "director", "vp", "lead", "confidant",
  "amma", "nanna", "anna", "akka", "chelli", "thammudu", "babai", "attayya", "tatayya", "peddananna", "dost", "mithrudu", "bandhuvulu",
  "అమ్మ", "నాన్న", "అమ్మానాన్నల", "అన్నయ్య", "తమ్ముడు", "చెల్లి", "తాతయ్య", "అత్తయ్య", "స్నేహితుడు", "స్నేహితులు", "సహోద్యోగి", "బంధువు", "మేనేజర్", "బాస్",
]);

const PROFESSION_TERMS = new Set([
  "engineer", "architect", "developer", "doctor", "teacher", "student", "officer", "lead", "manager", "director", "analyst", "researcher",
]);

const ORG_TERMS = new Set([
  "company", "companies", "office", "workplace", "department", "team", "university", "college", "school", "hostel", "hospital", "client", "ఆఫీసు", "టీమ్",
]);

const LOCATION_TERMS = new Set([
  "city", "town", "home", "house", "abroad", "overseas", "foreign", "london", "kerala", "munnar", "alleppey", "hyderabad", "నగరంలో", "ఊరిలో", "ఇంట్లో",
]);

/**
 * A. Sentence-level + full-query language detection.
 */
export function detectLanguagePhase4(
  query: string,
  baseLanguageDetector: (q: string) => QueryLanguage
): { language: QueryLanguage; sentenceLanguages: SentenceLanguageTag[] } {
  const sentences = segmentSentencesPhase4(query);
  const sentenceLanguages = sentences.map((sentence) => ({
    sentence,
    language: baseLanguageDetector(sentence),
  }));
  return {
    language: baseLanguageDetector(query),
    sentenceLanguages,
  };
}

/**
 * B. Text normalization preserving original query, expanding English contractions and common typos.
 */
export function normalizeTextPhase4(rawQuery: string): string {
  let text = rawQuery.trim();
  for (const [pattern, replacement] of CONTRACTION_RULES) {
    text = text.replace(pattern, replacement);
  }
  for (const [pattern, replacement] of TYPO_RULES) {
    text = text.replace(pattern, replacement);
  }
  return text.replace(/\s+/g, " ").trim();
}

const ENGLISH_PROTECTED_WORDS = new Set([
  "the", "that", "this", "these", "those", "they", "them", "their", "there", "then", "than",
  "with", "without", "within", "both", "other", "another", "mother", "father", "brother", "sister",
  "death", "faith", "truth", "path", "math", "bath", "worth", "month", "months", "youth",
  "health", "wealth", "growth", "breath", "thought", "thoughts", "through", "though", "although",
  "enough", "tough", "rough", "laugh", "high", "right", "light", "night", "fight", "might",
  "sight", "bright", "weight", "eight", "phone", "photo", "phase", "good", "food", "mood",
  "wood", "book", "look", "took", "cook", "cool", "pool", "tool", "school", "room", "soon",
  "moon", "noon", "feel", "feeling", "keep", "deep", "sleep", "week", "seek", "need", "seed",
  "feed", "speed", "agree", "free", "three", "tree", "see", "been", "seen", "green", "screen",
  "between", "street", "meet", "sheet", "sweet", "teeth", "choose", "door", "poor", "floor",
  "blood", "flood", "stood", "shoot", "root", "boot", "foot", "proof", "group", "should",
  "would", "could", "about", "around", "sound", "found", "ground", "house", "out", "our",
  "your", "four", "hour", "hours", "course", "source", "work", "word", "world", "she", "he",
  "we", "me", "be", "each", "reach", "teach", "speech", "which", "such", "much", "rich",
  "touch", "watch", "catch", "match", "child", "children", "head", "dead", "read", "lead",
  "spread", "instead", "already", "ahead", "ready", "heavy", "steady", "heart", "earth",
  "learn", "heard", "search", "year", "years", "fear", "near", "dear", "clear", "hear",
  "tear", "bear", "wear", "break", "great", "treat", "create", "speak", "weak", "clean",
  "mean", "team", "dream", "reason", "peace", "please", "leave", "believe", "achieve",
  "receive", "grief", "brief", "chief", "relief", "friend", "friends", "field", "quiet",
  "patient", "shame", "share", "short", "show", "shadow", "shut", "shift", "choice",
  "check", "change", "chance", "charge", "cheat", "chest", "dharma", "karma", "rama", "sita",
  "lakshmana", "bharata", "shatrughna", "dasharatha", "kausalya", "kaikeyi", "sumitra",
  "manthara", "janaka", "hanuman", "sugriva", "vali", "tara", "angada", "jambavan",
  "vibhishana", "ravana", "kumbhakarna", "indrajit", "mandodari", "maricha", "jatayu",
  "vishwamitra", "vasistha", "ayodhya", "lanka", "kishkindha", "aranya", "sundara", "yuddha", "uttara", "bala", "valmiki", "ramayana",
  "thank", "thanks", "thing", "things", "think", "thinking", "third", "birthday", "method",
  "authority", "ethical", "ethics", "together", "either", "neither", "whether", "weather",
  "birthday", "something", "nothing", "anything", "everything", "someone", "anyone", "everyone",
  "afternoon", "understood", "neighborhood", "childhood", "brotherhood", "falsehood",
]);

const TELUGU_TRANSLIT_TOKEN_HINT =
  /(?:ledhu|ledu|unnanu|unnadu|unnaru|undi|undhi|avuthondi|avuthundi|avtundi|chesanu|chesaru|chesadu|chesthunnanu|chesthunnadu|chesthunnaru|chesthunna|cheyali|cheyalli|pothunnanu|pothundi|kaledhu|kaledu|ravatledhu|ravatledu|dorakatledhu|dorakatledu|matladatledhu|matladatledu|chesukovatledhu|chesukovatledu|pattinchukovatledhu|pattinchukovatledu|pedthunadu|peduthunadu|peduthunnadu|apardham|apardam|asooya|asuya|bhayam|bayam|kopam|badha|baadha|nyayam|anyayam|dharmam|adharmam|kutumbam|sambandham|udhyogam|udyogam|pariksha|chala|chaala|manasu|manasulo|nannu|naaku|naku|naa|natho|nenu|vaadu|vadu|vallu|vaallu|intlo|enduku|epudu|ekkada|gurinchi|valla|nunchi|kosam|annayya|thammudu|tammudu|chelli|akka|amma|nanna|thandri|tandri|thalli|talli|dhuram|dooram|okkadine|ontari|ekaaki|venupotu|droham|mosam|abaddham|nijam|opika|oopika|dhairyam|balam|kashtam|sukham|shanti|prema|dwesham|kshama|pattatledhu|pattatledu|saripovadam|velthunte|vasthondi|cheppalekapothunnanu|nilabadataniki|unnayi)$/i;

const TELUGU_PHONEME_CLUSTER_AND_ENDING =
  /^(?=.*(?:dh|th|bh|kh|gh|ph|chh|aa|ee|oo|uu))[a-z]+(?:u|a|i|o|am|an|lo|ni|ki|ga|tho|du|nu|ru|di)$/i;

export interface TransliterationNormalizationResult {
  original: string;
  normalized: string;
  changedTokens: Array<{ original: string; normalized: string }>;
}

const TELUGU_ORTHOGRAPHIC_EQUIVALENTS: Record<string, string> = {
  naaku: "naku",
  udhyogam: "udyogam",
  bhayam: "bayam",
  baadha: "badha",
  apardham: "apardam",
  asooya: "asuya",
  thammudu: "tammudu",
  chaala: "chala",
  kooda: "kuda",
  avuthondi: "avutundi",
  avuthundi: "avutundi",
  avtundi: "avutundi",
  teesukunnaru: "tisukunnaru",
  peruguthunnayi: "perugutunayi",
  chesthunnaru: "chestunnaru",
  chesthunnadu: "chestunnadu",
  chesthunnanu: "chestunnanu",
  pattatledhu: "pattatledu",
  taggatledhu: "taggatledu",
  dorakatledhu: "dorakatledu",
  ravatledhu: "ravatledu",
  kaledhu: "kaledu",
  ledhu: "ledu",
  undhi: "undi",
  kaadhu: "kadu",
  maata: "mata",
  kaani: "kani",
  vaallu: "vallu",
  valla: "valla",
  endhuku: "enduku",
  eppudu: "epudu",
  ekkada: "ekkada",
  prayathnam: "prayatnam",
  parikshalu: "parikshalu",
  dhuram: "dooram",
  pedthunadu: "peduthunnadu",
  peduthunadu: "peduthunnadu",
  cheyalli: "cheyali",
  natho: "nato",
  matladatledhu: "matladatledu",
  chesukovatledhu: "chesukovatledu",
  pattinchukovatledhu: "pattinchukovatledu",
  thandri: "tandri",
  thalli: "talli",
  chesthunna: "chestunna",
  unnayi: "unayi",
};

/**
 * Token-safe, strictly meaning-preserving Telugu transliteration normalizer.
 * Only normalizes demonstrably equivalent orthographic spelling variants of Telugu
 * transliterated tokens; preserves English words, Telugu Unicode script, possessive
 * forms (naa), and concessive/conditional aspect suffixes (-aa like chesinaa).
 */
export function canonicalizeTeluguTransliteration(rawQuery: string): TransliterationNormalizationResult {
  const original = rawQuery;
  const changedTokens: Array<{ original: string; normalized: string }> = [];

  const normalized = rawQuery.replace(/[A-Za-z]+/g, (token) => {
    const lower = token.toLowerCase();
    if (lower.length < 3 || ENGLISH_PROTECTED_WORDS.has(lower)) {
      return token;
    }

    // Preserve concessive/conditional -aa (e.g. chesinaa = even though done) and possessive naa (my)
    if (lower === "naa" || /(?:sinaa|yinaa|nnaa|teenaa)$/i.test(lower)) {
      return token;
    }

    let norm = TELUGU_ORTHOGRAPHIC_EQUIVALENTS[lower] || lower;
    if (norm === lower && TELUGU_TRANSLIT_TOKEN_HINT.test(lower)) {
      norm = lower
        .replace(/ledhu$/i, "ledu")
        .replace(/undhi$/i, "undi")
        .replace(/kaadhu$/i, "kadu")
        .replace(/thunn([a-z]+)$/i, "tunn$1");
    }

    if (norm !== lower) {
      changedTokens.push({ original: token, normalized: norm });
      return norm;
    }
    return token;
  });

  return {
    original,
    normalized,
    changedTokens,
  };
}

/**
 * C. Sentence segmentation & Telugu/English tokenization.
 */
export function segmentSentencesPhase4(text: string): string[] {
  const parts = text
    .split(/(?<=[.!?।])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [text.trim()].filter(Boolean);
}

export function tokenizePhase4(text: string): string[] {
  const matches = text.toLowerCase().match(/[\u0C00-\u0C7F]+|[a-z0-9]+(?:-[a-z0-9]+)*/g);
  return matches || [];
}

/**
 * D & E. Morphological stemmer/lemmatizer + POS tagger.
 */
export function analyzeMorphologyPhase4(tokens: string[]): MorphologicalToken[] {
  return tokens.map((surface) => {
    let lemma = IRREGULAR_LEMMAS[surface] || surface;
    let tense: MorphologicalToken["tense"] = "unknown";
    let isNegated = NEG_SET.has(surface);

    if (surface === lemma && /^[a-z]+$/.test(surface) && surface.length > 4) {
      if (surface.endsWith("ies")) lemma = `${surface.slice(0, -3)}y`;
      else if (surface.endsWith("ing")) {
        lemma = surface.slice(0, -3);
        tense = "present";
      } else if (surface.endsWith("ed")) {
        lemma = surface.slice(0, -2);
        tense = "past";
      } else if (surface.endsWith("ly")) {
        lemma = surface.slice(0, -2);
      } else if (surface.endsWith("s") && !surface.endsWith("ss")) {
        lemma = surface.slice(0, -1);
      }
    }

    if (/^(was|were|did|had|chesanu|chesadu|chesaru|ayyanu|ayyindi|vadilesanu|చేశాడు|చేశారు)$/.test(surface)) {
      tense = "past";
    } else if (/^(am|is|are|feel|unnanu|undi|undhi|avuthondi|chesthunnaru|చేస్తున్నారు)$/.test(surface)) {
      tense = "present";
    } else if (/^(will|going|avthanu|chestanu)$/.test(surface)) {
      tense = "future";
    }

    if (/(ledhu|ledu|lenu|ravatledhu|ravatledu|avvatledhu|avvatledu|లేదు|లేను)$/.test(surface)) {
      isNegated = true;
    }

    let pos: PosTag = "OTHER";
    if (NEG_SET.has(surface) || isNegated) pos = "NEG";
    else if (PRONOUN_SET.has(surface)) pos = "PRON";
    else if (CONJ_SET.has(surface)) pos = "CONJ";
    else if (ADV_SET.has(surface) || (surface.endsWith("ly") && surface.length > 4)) pos = "ADV";
    else if (ADJ_SET.has(surface)) pos = "ADJ";
    else if (VERB_HINTS.has(lemma) || VERB_HINTS.has(surface) || tense !== "unknown") pos = "VERB";
    else if (surface.length > 1) pos = "NOUN";

    return { surface, lemma, pos, tense, isNegated };
  });
}

/**
 * F. Named Entity Recognition distinguishing Valmiki characters from user entities.
 */
export function extractEntitiesPhase4(tokens: string[]): NamedEntitiesPhase4 {
  const valmikiCharacters = new Set<string>();
  const relationships = new Set<string>();
  const professions = new Set<string>();
  const organizations = new Set<string>();
  const locations = new Set<string>();

  for (const tok of tokens) {
    if (VALMIKI_CHARS.has(tok)) valmikiCharacters.add(tok);
    if (RELATIONSHIP_TERMS.has(tok)) relationships.add(tok);
    if (PROFESSION_TERMS.has(tok)) professions.add(tok);
    if (ORG_TERMS.has(tok)) organizations.add(tok);
    if (LOCATION_TERMS.has(tok)) locations.add(tok);
  }

  return {
    valmikiCharacters: Array.from(valmikiCharacters),
    relationships: Array.from(relationships),
    professions: Array.from(professions),
    organizations: Array.from(organizations),
    locations: Array.from(locations),
  };
}

/**
 * H. Intra-sentence & cross-turn coreference resolution.
 */
export function resolveCoreferencesPhase4(
  tokens: string[],
  entities: NamedEntitiesPhase4,
  previousQuery?: string
): CoreferenceResolution[] {
  const resolutions: CoreferenceResolution[] = [];
  const antecedentPool = [...entities.relationships, ...entities.professions];
  const prevEntities = previousQuery ? extractEntitiesPhase4(tokenizePhase4(normalizeTextPhase4(previousQuery))) : null;
  const prevPool = prevEntities ? [...prevEntities.relationships, ...prevEntities.valmikiCharacters] : [];

  const thirdPersonPronouns = ["he", "him", "his", "she", "her", "hers", "they", "them", "their", "vaadu", "vadu", "aame", "ame", "vallu", "vaallu", "వాడు", "ఆమె", "వారు", "వాళ్ళు"];
  for (const tok of tokens) {
    if (!thirdPersonPronouns.includes(tok)) continue;
    const intra = antecedentPool[0];
    if (intra) {
      resolutions.push({ pronoun: tok, resolvedTo: intra, source: "intra_sentence" });
    } else if (prevPool[0]) {
      resolutions.push({ pronoun: tok, resolvedTo: prevPool[0], source: "previous_turn" });
    } else {
      resolutions.push({ pronoun: tok, resolvedTo: "unspecified_person", source: "unresolved" });
    }
  }
  return resolutions;
}

/**
 * I. Generalized Directional Negation Detection (SVO English + SOV Telugu script/translit).
 * Extracts subject, object, action, negative morphology, and action direction.
 */
export function detectNegationPhase4(normalizedText: string): DirectionalNegationInfo {
  const lower = normalizedText.toLowerCase().trim();

  // 1. English "lack_of_receipt" (not getting/receiving/finding, cannot get, haven't received)
  const lackReceipt =
    lower.match(/\b(?:i\s+am|we\s+are|nenu)\s+not\s+(?:getting|receiving|finding)\s+(?:any\s+)?([a-z]+)/i) ||
    lower.match(/\b(?:i|we)\s+(?:do|did|have|has|can)\s+not\s+(?:get|got|receive|received|find|found)\s+(?:a\s+single\s+|any\s+|fair\s+)?([a-z]+)/i) ||
    lower.match(/\b(?:i|we)\s+cannot\s+(?:get|receive|find)\s+(?:a\s+|any\s+)?([a-z]+)/i);
  if (lackReceipt) {
    return {
      isNegated: true,
      direction: "lack_of_receipt",
      subject: "user",
      object: null,
      action: lackReceipt[1],
      negativeMorphology: "not getting/receiving",
      negatedTerms: [lackReceipt[1]],
      negatedAction: lackReceipt[1],
      positiveTerms: ["user"],
      scope: `lack_of_${lackReceipt[1]}`,
    };
  }

  // 2. English "Other does/is/will/never <verb> me/us/my <noun>"
  const otherToUser =
    lower.match(/\b([a-z]+(?:\s+[a-z]+)?)\s+(?:does|do|did|will|would|is|are)\s+not\s+([a-z]+)\s+(?:to\s+)?(?:me|us|my\s+[a-z]+)\b/i) ||
    lower.match(/\b([a-z]+(?:\s+[a-z]+)?)\s+(?:is|are|was|were)\s+not\s+([a-z]+ing)\s+(?:to\s+)?(?:me|us)\b/i) ||
    lower.match(/\b([a-z]+(?:\s+[a-z]+)?)\s+never\s+([a-z]+)\s+(?:me|us|my\s+[a-z]+)\b/i);
  if (otherToUser && !/^(?:i|we|it|that\s+i|that\s+we)$/i.test(otherToUser[1].trim())) {
    const action = otherToUser[2].replace(/ing$/, "");
    return {
      isNegated: true,
      direction: "other_to_user",
      subject: otherToUser[1],
      object: "user",
      action,
      negativeMorphology: "aux_not_verb",
      negatedTerms: [action],
      negatedAction: action,
      positiveTerms: [otherToUser[1]],
      scope: `other_not_${action}_user`,
    };
  }

  // 3. English "I/We" self-state negation (cannot/unable/not able + self-verb, or do not feel/know)
  const userSelfState =
    lower.match(/\b(i|we)\s+(?:do|did)\s+not\s+(feel|know)\b/i) ||
    lower.match(/\b(i|we)\s+(?:am|are)\s+(?:unable|not\s+able)\s+to\s+([a-z]+)/i) ||
    lower.match(/\b(i|we)\s+(?:cannot|can\s+not|could\s+not)\s+(control|focus|stop|stay|sleep|let|handle|decide|concentrate|calm)\b/i);
  if (userSelfState) {
    const action = userSelfState[2];
    return {
      isNegated: true,
      direction: "self_state",
      subject: "user",
      object: null,
      action,
      negativeMorphology: "self_state_neg",
      negatedTerms: [action],
      negatedAction: action,
      positiveTerms: [],
      scope: `self_state_${action}`,
    };
  }

  // 4. English "I/We do/did/will/can/never <verb> him/her/them/<other>"
  const userToOther =
    lower.match(/\b(i|we)\s+(?:do|did|will|cannot|can\s+not|could|never)\s+(?:not\s+)?([a-z]+)\s+(him|her|them|anyone|my\s+[a-z]+|[a-z]+)\b/i) ||
    lower.match(/\b(i|we)\s+(?:am|are|was|were)\s+not\s+([a-z]+ing)\s+(him|her|them|anyone|my\s+[a-z]+|[a-z]+)\b/i);
  if (userToOther) {
    const action = userToOther[2].replace(/ing$/, "");
    return {
      isNegated: true,
      direction: "user_to_other",
      subject: "user",
      object: userToOther[3],
      action,
      negativeMorphology: "aux_not_verb",
      negatedTerms: [action],
      negatedAction: action,
      positiveTerms: [userToOther[3]],
      scope: `user_not_${action}_${userToOther[3]}`,
    };
  }

  // 5. Telugu Transliteration & Mixed SOV Generalized Morphological Negation
  const teAuxNeg = lower.match(/\b([a-z]+)\s+(cheyy?anu|cheyy?aledu|cheyy?aledhu|cheyy?atledu|cheyy?atledhu|cheyy?akudadhu|cheyy?adam\s+ledhu?|cheyatledhu?|cheyy?atam\s+ledhu?|cheyalekapothunn\w*|chesukolekapothunn\w*|avvanu|avvatled(?:u|hu)|avvaled(?:u|hu)|ivvanu|ivvatled(?:u|hu)|ivvaled(?:u|hu)|ledhu|ledu|lenu|kaadhu|kadu)\b/i);
  const teInflectedNeg = lower.match(/\b([a-z]{2,}(?:inchanu|inchaledu|inchaledhu|inchatled(?:u|hu)|inchakudadhu|inchalekapothunn\w*|inchadam\s+led(?:u|hu)|chaled(?:u|hu)|chanu|chatled(?:u|hu)|ttanu|mmanu|llanu|yyanu|vvanu|ladanu|ladaledu|ladatled(?:u|hu)|ladakudadhu|chukonu|chukoled(?:u|hu)|chukovatled(?:u|hu)|lekapothunn\w*|yalenu|yatled(?:u|hu)|atled(?:u|hu)|adam\s+led(?:u|hu)|atam\s+led(?:u|hu)|akudadhu)|(?:ka|vel|cheya|chuda|vina|unda)lanu|cheyagalana\s+ani\s+doubt)\b/i);

  // 6. Telugu Script SOV Generalized Morphological Negation
  const tsAuxNeg = lower.match(/([\u0C00-\u0C7F]+)\s+(చేయను|చేయలేదు|చేయడం\s+లేదు|చేయట్లేదు|చేయకూడదు|చేసుకోలేకపోతున్నాను|లేను|లేదు|కాదు|రావడం\s+లేదు|దొరకడం\s+లేదు|కనిపించడం\s+లేదు|దక్కడం\s+లేదు|పట్టడం\s+లేదు|సరిపోవడం\s+లేదు|ఇవ్వడం\s+లేదు|వినడం\s+లేదు)/);
  const tsInflectedNeg = lower.match(/([\u0C00-\u0C7F]{1,}(?:ంచను|ంచలేదు|ంచడం\s+లేదు|ంచట్లేదు|ంచకూడదు|ట్టను|మ్మను|ల్లను|య్యను|వ్వను|లెను|లేను|లేకపోతున్నాను|డం\s+లేదు|ట్లేదు|కూడదు))/);

  const hasTeNeg = Boolean(teAuxNeg || teInflectedNeg || tsAuxNeg || tsInflectedNeg);
  if (hasTeNeg) {
    const userSubjMatch = lower.match(/\b(nenu|memu)\b/) || lower.match(/(నేను|మేము)/);
    const otherSubjMatch = lower.match(/\b(atanu|athanu|vaadu|vadu|aame|ame|vallu|vaallu|tanu|thanu|manager|director|lead|partner|boss|friend|friends|snehithudu|snehithulu|colleague|colleagues|sahodhyogi|nanna|amma|father|parents?|family|kutumbam|relatives|bandhuvulu|supervisor|teammate|teammates|team\s+members|evaru)\b/) ||
                           lower.match(/(అతను|ఆమె|వారు|వాళ్ళు|వాడు|స్నేహితుడు|స్నేహితులు|మేనేజర్|బాస్|నాన్నగారు|నాన్న|అమ్మ|సహోద్యోగులు|బంధువులు|జట్టు\s+సభ్యులు|ఎవరూ)/);
    const userObjMatch = lower.match(/\b(nannu|mammalni|naatho|natho)\b/) || lower.match(/(నన్ను|మమ్మల్ని|నాతో)/);
    const otherObjMatch = lower.match(/\b(atanini|athanini|ataniki|athaniki|vaadini|vadini|vaadiki|aameni|amenu|aameki|vallani|vaallani|vallaki|thanani|tanani|colleague|teammate|brother|sister|friend|parents|team\s+members|boss|manager)\s*(?:ni|nu|ki|tho)?\b/) ||
                          lower.match(/(అతనిని|అతన్ని|అతనికి|ఆమెను|ఆమెకు|వారిని|వాళ్ళని|వాడిని|సహోద్యోగిని|తమ్ముడిని|మిత్రుడిని|తల్లిదండ్రులను|బాస్‌ను|స్నేహితుడిని)/);

    const action = teAuxNeg
      ? teAuxNeg[1]
      : teInflectedNeg
        ? teInflectedNeg[1].replace(/(?:anu|aledu|aledhu|atledu|atledhu|akudadhu|adam\s+led(?:u|hu)|onu|oled(?:u|hu)|ovatled(?:u|hu)|lekapothunn\w*)$/, "")
        : tsAuxNeg
          ? tsAuxNeg[1]
          : tsInflectedNeg![1];
    const negMorph = teAuxNeg ? teAuxNeg[2] : teInflectedNeg ? teInflectedNeg[1] : tsAuxNeg ? tsAuxNeg[2] : tsInflectedNeg![1];

    let direction: DirectionalNegationInfo["direction"] = "self_state";
    let subject: string | null = userSubjMatch?.[1] || otherSubjMatch?.[1] || null;
    let object: string | null = otherObjMatch?.[1] || userObjMatch?.[1] || null;

    const isReceiptQuery =
      (!otherSubjMatch || /\b(?:nundi|nunchi|from)\b/.test(lower)) &&
      !otherObjMatch &&
      (/\b(?:naku|naaku)\b/.test(lower) || /నాకు|నా\s+కష్టానికి/.test(lower)) &&
      (/\b(ravatledhu?|dorakatledhu?|kanipinchatledhu?|dakkatam|pattatledhu?|saripovatledhu?)\b/.test(lower) ||
       /రావడం\s+లేదు|దొరకడం\s+లేదు|కనిపించడం\s+లేదు|దక్కడం\s+లేదు|పట్టడం\s+లేదు|సరిపోవడం\s+లేదు/.test(lower));

    const isSelfNounFocus =
      /\b(kopanni|anger|focus|bhayanni|nirnayam|stress|distraction|bitterness|anxiety|manasu|self-confidence|leadership|cheyagalana\s+ani\s+doubt)\b/.test(lower) ||
      /(?:కోపాన్ని|దృష్టి|మనసు|ఒత్తిడి|బాధను|నిర్ణయం|భయాన్ని|తప్పి\s+సంతకం|ఏమీ\s+చేయలేకపోతున్నాను)/.test(lower);

    if (isReceiptQuery) {
      direction = "lack_of_receipt";
      subject = "user";
      object = null;
    } else if (userSubjMatch && !userObjMatch && isSelfNounFocus) {
      direction = "self_state";
      subject = "user";
      object = null;
    } else if (otherSubjMatch && !userSubjMatch && (userObjMatch || /\b(?:naa?|naku|naaku|ma)\b/.test(lower) || /(?:నా|నాకు|మా)/.test(lower))) {
      direction = "other_to_user";
      subject = otherSubjMatch[1];
      object = userObjMatch?.[1] || "user";
    } else if (userObjMatch && !userSubjMatch) {
      direction = "other_to_user";
      subject = otherSubjMatch?.[1] || "other";
      object = userObjMatch[1];
    } else if ((userSubjMatch || /\b(?:naaku|naku)\b/.test(lower)) && (otherObjMatch || /\b(?:abaddham|unethical|thappudu|dishonest|report)\b/.test(lower) || /తప్పుడు\s+పనిని/.test(lower))) {
      direction = "user_to_other";
      subject = "user";
      object = otherObjMatch?.[1] || "other";
    } else if (userSubjMatch && !isSelfNounFocus && !/లేకపోతున్నాను|lekapothunn\w*|alenu/.test(lower)) {
      direction = "user_to_other";
      subject = "user";
      object = "other";
    }

    return {
      isNegated: true,
      direction,
      subject,
      object,
      action,
      negativeMorphology: negMorph,
      negatedTerms: [action],
      negatedAction: action,
      positiveTerms: [],
      scope: `${direction}_${action}`,
    };
  }

  const enGenericNeg = lower.match(/\b(?:not|no|never|cannot|unable)\s+([a-z]+)\b/i);
  if (enGenericNeg) {
    return {
      isNegated: true,
      direction: "self_state",
      subject: null,
      object: null,
      action: enGenericNeg[1],
      negativeMorphology: "not/no/never",
      negatedTerms: [enGenericNeg[1]],
      negatedAction: enGenericNeg[1],
      positiveTerms: [],
      scope: `negated_${enGenericNeg[1]}`,
    };
  }

  return {
    isNegated: false,
    direction: "none",
    subject: null,
    object: null,
    action: null,
    negativeMorphology: null,
    negatedTerms: [],
    negatedAction: null,
    positiveTerms: [],
    scope: "affirmative",
  };
}

/**
 * J. N-gram & linguistic keyphrase extraction (no incident mappings).
 */
export function extractKeyphrasesPhase4(normalizedText: string, tokens: string[]): string[] {
  const lower = normalizedText.toLowerCase();
  const phrases = new Set<string>();

  const conceptualPatterns: Array<[RegExp, string]> = [
    [/\b(job\s+rejection|rejected.*interviews?|unable\s+to\s+get\s+a\s+job|job\s+ravatledhu|ఉద్యోగం\s+రావడం\s+లేదు)\b/i, "repeated job rejection"],
    [/\b(family\s+responsibilit\w+|care\s+for\s+my\s+(?:elderly|aging|ailing)|కుటుంబ\s+బాధ్యత)\b/i, "family responsibility"],
    [/\b(publicly\s+(?:insult|mock|belittle)|disrespect|humiliat|అవమాన|తక్కువ\s+చేసి)\b/i, "workplace humiliation"],
    [/\b(betray|leaked\s+my|cheppesadu|మోసం|ద్రోహ)\b/i, "friendship betrayal"],
    [/\b(fear\s+of\s+fail|exam.*(?:fear|panic|dread|bhayam)|పరీక్ష.*భయ)\b/i, "fear of failure"],
    [/\b(falsify|fake\s+(?:data|audit|report)|bribe|unethical|తప్పుడు\s+(?:ఆడిట్|బిల్లు))\b/i, "ethical pressure"],
    [/\b(batchmates|friends|colleagues).*(?:packages?|promotions?|placements?|placed|roles?|వచ్చాయి|స్థిరపడ్డారు)|(?:స్నేహితులంతా|స్నేహితులు).*(?:స్థిరపడ్డారు|ప్యాకేజీ)|venakapaddanu|వెనుకబడిపో/i, "peer career comparison"],
    [/\b(hospital\s+(?:bills?|expenses?)|mortgage|loan\s+emi|financial\s+(?:burden|stress)|అప్పు|ఆర్థిక\s+భార)\b/i, "financial hardship"],
    [/\b(lonely|loneliness|isolating|ontari|ఒంటరి)\b/i, "loneliness and isolation"],
    [/\b(self[\s-]doubt|capable|deserve\s+chesthana|సందేహ)\b/i, "self-doubt"],
  ];

  for (const [re, label] of conceptualPatterns) {
    if (re.test(lower)) phrases.add(label);
  }

  // Add informative content bigrams
  const stop = new Set(["the", "is", "am", "are", "was", "were", "to", "of", "in", "on", "for", "a", "an", "and", "my", "me", "i", "lo", "ki", "ni"]);
  const content = tokens.filter((t) => t.length > 2 && !stop.has(t));
  for (let i = 0; i + 1 < content.length && phrases.size < 12; i++) {
    phrases.add(`${content[i]} ${content[i + 1]}`);
  }

  return Array.from(phrases);
}

/**
 * Fine-grained emotion extraction (14 emotions, multi-emotion + implicit inference).
 */
export function extractFineEmotionsPhase4(
  normalizedText: string,
  keyphrases: string[],
  negation: DirectionalNegationInfo
): Phase4Emotion[] {
  const lower = normalizedText.toLowerCase();
  const emotions = new Set<Phase4Emotion>();

  if (/\b(fear|afraid|scared|terrified|terrifying|dread|panic\w*|chest\s+tightens|freeze\s+up|tremble|bhayam\w*|bayam|gunde\s+dada\w*)\b|భయ|గుండె\s+దడ/.test(lower)) emotions.add("fear");
  if (/\b(anxiety|anxious|stress\w*|tension|nervous|mind\s+blank|sleepless|cannot\s+sleep|replaying|awake\s+(?:all\s+)?night|overthink\w*|worry|worrying|mounting|strained|overwhelming|dialysis|bedridden|ailing|disabled|emergency|urgent|barely\s+covers|household\s+debt|drowning\s+in\s+loan|dependents|aandolana|ottiidi|nidra\s+(?:pattatled\w*|ravatled\w*)|bharam|kramashikshana|serious\s+risk|naligipothunn\w*)\b|టెన్షన్|ఆందోళన|ఒత్తిడి|నిద్ర\s*పట్టడం\s*లేదు|నిద్రలేకుండా|కలత|భారం|వైద్యం|అనారోగ్య|అత్యవసర|పదే\s*పదే\s*ఆలోచిస్తూ|నలిగిపోతున్నాను/.test(lower)) emotions.add("anxiety");
  if (/\b(anger|angry|furious|rage|temper|lash\s+out|resentment|bitterness|let\s+go\s+of\s+the\s+past\s+hurt|old\s+betrayal|ego|pride|arrogance|arrogant|looking\s+down\s+on|harsh\w*|argue\s+bitterly|fights?|dispute|shouting\s+matches|aagraham|kop[ae]\w*|ahamkaram|ahankaram|garvam|anyayam|dwesh\w*|kalaham|godava|took\s+credit|own\s+work|claimed\s+.*\s+as\s+his\s+own|submitted\s+.*\s+under\s+his\s+name|never\s+acknowledges|zero\s+recognition)\b|కోప|ఆగ్రహ|అన్యాయ|అహంకార|గర్వ|ద్వేష|దొంగిలించి|గొడవ|కలహ|తన\s+పేరుతో|పేరు\s+కూడా\s+ఎత్తలేదు/.test(lower)) emotions.add("anger");
  if (/\b(sad|sadness|grief|grieving|sorrow|hollow|empty|passed\s+away|losing\s+my|tears|defeated|burnout|burnt\s+out|burned\s+out|drained|exhausted|chronic\s+exhaustion|drifted\s+away|suffocating|no\s+one\s+to\s+talk\s+to|far\s+from\s+home|difficult\s+days|left\s+a\s+silence|unnoticed|selfish|chanipoy\w*|maranam|kolpoy\w*|badha\w*|dukk?ham|alasipoy\w*|kungipo\w*|shunyam|tyagam|vruddhaapyam|vadilesanu|udyogam\s+lekapovadam)\b|బాధ|దుఃఖ|మరణ|చనిపో|కోల్పో|శూన్య|కుంగిపో|అలసిపో|లోటు|త్యాగం|వదులుకున్నాను|అనారోగ్య|నశించిపోయింది/.test(lower)) emotions.add("sadness");
  if (/\b(disappoint\w*|reject\w*|fail\w*|unsuccessful|want\s+to\s+quit|give\s+up|tempting\s+me\s+to\s+quit|losing\s+hope|hope\s+(?:is\s+)?fading|hope\s+pothondi|zero\s+callbacks|turning\s+me\s+down|ghosts\s+me|without\s+a\s+single\s+offer|haven't\s+budged|tempted\s+to\s+quit|setbacks?|struggling\s+to\s+(?:get|catch)|venakapadd\w*|raledhu|raaledhu|ravatledhu|dorakatled\w*|clear\s+avvatled\w*|pass\s+kaled\w*|quit\s+avvalani|ootam\w*|vrudha)\b|నిరాశ|విఫల|తిరస్కరణ|రాలేదు|రావడం\s+లేదు|దొరకడం\s+లేదు|పాస్\s+కాలేదు|వదిలేయాలనిపిస్తోంది|వెనుకబడి|ఓటమ|వృథా|ఆశ\s*లేద/.test(lower)) {
    emotions.add("disappointment");
  }
  if (/\b(jealous\w*|envy|envious|asuya|batchmates|peers|colleagues\s+get\s+promoted|ahead\s+of\s+me|fast\s+ga\s+promote|coworkers\s+land\s+big\s+offers)\b|అసూయ|ఉన్నత\s+స్థానాల్లో|పదోన్నతులు/.test(lower)) emotions.add("jealousy");
  if (/\b(guilt\w*|remorse|regret\w*|procrastin\w*|waste\s+hours|mind\s+wanders|self-discipline|lose\s+consistency|looking\s+down\s+on|vayidha|pashchathapam|aparadha|siggu|vyasanam)\b|పశ్చాత్తాప|అపరాధ|వాయిదా|సిగ్గు|వ్యసనం/.test(lower)) emotions.add("guilt");
  if (/\b(lonely|loneliness|isolated|isolating|isolation|alone|no\s+one\s+to\s+talk\s+to|drifted\s+away|suffocating|far\s+from\s+home|without\s+a\s+support\s+network|ontari\w*|ekaaki\w*)\b|ఒంటరి|ఏకాకి/.test(lower)) emotions.add("loneliness");
  if (/\b(shame|ashamed|humiliat\w*|belittl\w*|mock\w*|insult\w*|disrespect|spoken\s+down|laugh\s+off|worthless|avaman\w*|takkuva\s+chesi|thakkuva\s+chesi|chinna\s+choopu|egathali|siggu)\b|అవమాన|అవమాని|ఎగతాళి|తక్కువ\s+చేసి|చులకన|సిగ్గు/.test(lower)) emotions.add("shame");
  if (/\b(confus\w*|dilemma|torn\s+between|crossroads|conflicting\s+duties|which\s+responsibility|cannot\s+decide|cannot\s+find\s+clarity|don't\s+know\s+what|sick\s+child|emergency|teliyatledhu|artham\s+kavatledhu|ayomayam)\b|అయోమయ|గందరగోళ|ధర్మ\s+సంకట|తెలియడం\s+లేదు|అర్థం\s+కావడం\s+లేదు/.test(lower)) emotions.add("confusion");
  if (/\b(frustrat\w*|constantly\s+fighting|argue\s+bitterly|disapproves|fights?|dispute|shouting\s+matches|arguments?|godava|distract\w*|waste\s+hours|mind\s+wanders|self-discipline|lose\s+consistency|fatigue|laziness|unnoticed|zero\s+recognition|own\s+work|nilakada\s+ga\s+ledhu|ardham\s+chesk?ovatled\w*|kramashikshana|burnout|exhausted|chronic\s+exhaustion|drained|criticize|vimarshisthunnaru)\b|గొడవ|వాదన|దృష్టి\s+మళ్ళుతోంది|అర్థం\s+చేసుకోవడం\s+లేదు|క్రమశిక్షణ|విమర్శిస్తున్నారు|తప్పు\s+పడుతున్నారు|తన\s+పేరుతో|పేరు\s+కూడా\s+ఎత్తలేదు/.test(lower)) emotions.add("frustration");
  if (/\b(betray\w*|leak\w*|cheat\w*|diverted|behind\s+my\s+back|confided|backstab\w*|spread\s+false\s+rumors|cheppesadu|rahasy\w*|droham|mosam|bayatapett\w*)\b|ద్రోహ|మోస|రహస్య|బయటపెట్ట/.test(lower)) emotions.add("betrayal");
  if (/\b(self[\s-]doubt|impostor|imposter|fraud|pretending\s+to\s+be\s+competent|question\s+whether\s+i\s+truly\s+deserve|doubt\s+my|insecure|sandeham|anumaanam|capable|deserve\s+chesthana|nammakam\s+pothondi|aatmavishwasam|left\s+behind|venakapadd\w*)\b|సందేహ|అనుమాన|ఆత్మవిశ్వాస|అర్హత/.test(lower)) emotions.add("self_doubt");
  if (/\b(falsify|backdate|omit\s+defective|kickback|inflated\s+billing|violations|conscience|fake|bribe|unethical|compliance|promised|pledged|honoring\s+my\s+word|vow|commitment|abaddham|manasu\s+oppukovatled\w*|manassakshi|nijayithi|vagdanam|dharma\w*)\b|తప్పుడు|నకిలీ|ధర్మ|మనస్సాక్షి|నిజాయితీ|వాగ్దాన|మాట\s*తప్ప|లంచం|బలవంతం/.test(lower)) emotions.add("ethical_conflict");

  // Implicit emotion inference from keyphrases & directional negation
  if (keyphrases.includes("peer career comparison")) {
    emotions.add("disappointment");
    emotions.add("self_doubt");
  }
  if (negation.direction === "lack_of_receipt" || negation.direction === "other_to_user") {
    emotions.add("frustration");
  }

  return Array.from(emotions);
}

/**
 * G. Dependency & Relationship Analysis + Human Situation Representation.
 */
export function analyzeDependencyAndSituationPhase4(
  normalizedText: string,
  entities: NamedEntitiesPhase4,
  negation: DirectionalNegationInfo,
  keyphrases: string[],
  emotions: Phase4Emotion[],
  previousQuery?: string
): { dependency: DependencyAnalysisPhase4; situationRepresentation: HumanSituationRepresentation } {
  const lower = normalizedText.toLowerCase();

  const reasonMatch = lower.match(/\b(?:because|since|due\s+to|after)\s+(.{4,70})/i) ||
                      lower.match(/(.{4,40})\s+(?:valla|valana|వల్ల)\b/i);
  const reason = reasonMatch ? reasonMatch[1].trim() : null;

  const otherActor = entities.relationships[0] || (entities.organizations[0] ? `${entities.organizations[0]} peers` : "external circumstances");
  const actor = negation.direction === "other_to_user" || /\b(leaked|insulted|mocked|bullied|pressured|forced|got\s+placed|vachayi|placed)\b/i.test(lower)
    ? otherActor
    : "user";

  const conflictSource = keyphrases.includes("peer career comparison")
    ? "comparing personal career progress with peers"
    : keyphrases[0] || otherActor;

  const primarySituation = keyphrases.includes("repeated job rejection") || keyphrases.includes("peer career comparison")
    ? "Career difficulty"
    : keyphrases.includes("workplace humiliation")
      ? "Workplace or peer disrespect"
      : keyphrases.includes("friendship betrayal")
        ? "Betrayal and broken trust"
        : keyphrases.includes("family responsibility")
          ? "Family duty and responsibility"
          : keyphrases.includes("ethical pressure")
            ? "Ethical integrity under pressure"
            : keyphrases.includes("fear of failure")
              ? "Examination or performance anxiety"
              : keyphrases.includes("financial hardship")
                ? "Financial hardship and household duty"
                : keyphrases.includes("loneliness and isolation")
                  ? "Loneliness and social isolation"
                  : keyphrases[0] || "Personal human-life challenge";

  const trigger = reason || (keyphrases.includes("peer career comparison") ? "Peers/friends advancing or getting placed" : otherActor);
  const userDifficulty = emotions.length > 0
    ? `Experiencing ${emotions.join(", ")} regarding ${primarySituation.toLowerCase()}`
    : primarySituation;

  return {
    dependency: {
      actor,
      experiencer: "user",
      conflictSource,
      action: negation.negatedAction ? `not ${negation.negatedAction}` : keyphrases[0] || "seeking clarity",
      reason,
      expectedGuidance: "Relevant Valmiki Ramayana guidance grounded in verified incidents",
    },
    situationRepresentation: {
      primarySituation,
      emotionalContext: emotions,
      primaryEmotion: emotions[0] || null,
      secondaryEmotions: emotions.slice(1),
      trigger,
      conflict: conflictSource,
      userDifficulty,
      userRole: negation.direction === "other_to_user" || negation.direction === "lack_of_receipt" ? "recipient_experiencer" : "actor_experiencer",
      otherPeopleInvolved: entities.relationships,
      relationships: entities.relationships,
      mainAction: negation.action || keyphrases[0] || "seeking guidance",
      actionDirection: negation.direction,
      isNegated: negation.isNegated,
      contextFromPrevious: previousQuery || null,
      expectedAssistance: "Relevant guidance",
    },
  };
}

/**
 * Complete Phase 4 NLP Pipeline Entrypoint.
 */
export function runPhase4NlpPipeline(
  rawQuery: string,
  baseLanguageDetector: (q: string) => QueryLanguage,
  options: { previousQuery?: string } = {}
): Phase4NlpAnalysis {
  const { language, sentenceLanguages } = detectLanguagePhase4(rawQuery, baseLanguageDetector);
  const normalizedText = normalizeTextPhase4(rawQuery);
  const sentences = segmentSentencesPhase4(normalizedText);
  const tokens = tokenizePhase4(normalizedText);
  const morphologicalTokens = analyzeMorphologyPhase4(tokens);
  const entities = extractEntitiesPhase4(tokens);
  const coreferences = resolveCoreferencesPhase4(tokens, entities, options.previousQuery);
  const negation = detectNegationPhase4(normalizedText);
  const keyphrases = extractKeyphrasesPhase4(normalizedText, tokens);
  const emotions = extractFineEmotionsPhase4(normalizedText, keyphrases, negation);
  const { dependency, situationRepresentation } = analyzeDependencyAndSituationPhase4(
    normalizedText,
    entities,
    negation,
    keyphrases,
    emotions,
    options.previousQuery
  );

  return {
    originalQuery: rawQuery,
    normalizedText,
    language,
    sentenceLanguages,
    sentences,
    tokens,
    morphologicalTokens,
    entities,
    dependency,
    coreferences,
    negation,
    keyphrases,
    emotions,
    situationRepresentation,
  };
}
