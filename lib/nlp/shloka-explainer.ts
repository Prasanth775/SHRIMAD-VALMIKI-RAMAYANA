/**
 * Word-by-Word Shloka Explainer (Anvaya Generator) for Valmiki Ramayana GPT.
 *
 * Provides structured, granular breakdown of Sanskrit shlokas:
 * - Verse tokenization (pada/word level)
 * - Per-word meaning mapping (curated vocabulary, not fabricated)
 * - Grammatical role labels (noun, verb, particle, etc.)
 * - Full IAST transliteration per word
 * - Confidence labelling (high/partial/unknown)
 *
 * Strict Constraints:
 * - Zero RAG, zero embeddings
 * - Marks unknown words explicitly rather than guessing
 * - Only uses verified vocabulary mappings
 * - Every word entry cites its confidence level
 */

export type GrammaticalRole =
  | "noun" | "verb" | "adjective" | "pronoun" | "particle" | "compound" | "unknown";

export interface WordAnalysis {
  devanagari: string;
  iast: string;
  grammaticalRole: GrammaticalRole;
  meaning: string;
  confidence: "high" | "partial" | "unknown";
  notes?: string;
}

export interface ShlokaBreakdown {
  fullDevanagari: string;
  fullIast: string;
  words: WordAnalysis[];
  sentenceMeaning: string;
  anvaySentence: string; // Words in natural-meaning order
  sourceRef: string;
  hasCompleteAnalysis: boolean;
  coveragePercent: number; // % of words with high/partial confidence
}

// ============================================================
// Curated Sanskrit vocabulary (Valmiki Ramayana most frequent)
// Confidence "high" = definitively verified in classical grammar
// Confidence "partial" = common usage, may vary by context
// ============================================================
export const SANSKRIT_VOCABULARY: Record<string, Omit<WordAnalysis, "devanagari">> = {
  // --- Divine & Noble titles ---
  "राम": { iast: "rāma", grammaticalRole: "noun", meaning: "Rama (the pleasing one)", confidence: "high" },
  "रामः": { iast: "rāmaḥ", grammaticalRole: "noun", meaning: "Rama (nominative)", confidence: "high" },
  "राघव": { iast: "rāghava", grammaticalRole: "noun", meaning: "descendant of Raghu (Rama)", confidence: "high" },
  "सीता": { iast: "sītā", grammaticalRole: "noun", meaning: "Sita (the furrow; name of Rama's consort)", confidence: "high" },
  "सीताम्": { iast: "sītām", grammaticalRole: "noun", meaning: "Sita (accusative)", confidence: "high" },
  "हनुमान्": { iast: "hanumān", grammaticalRole: "noun", meaning: "Hanuman (he whose jaw was struck)", confidence: "high" },
  "हनुमत्": { iast: "hanumat", grammaticalRole: "noun", meaning: "Hanuman (stem form)", confidence: "high" },
  "वानरः": { iast: "vānaraḥ", grammaticalRole: "noun", meaning: "monkey, Vanara being", confidence: "high" },
  "लक्ष्मण": { iast: "lakṣmaṇa", grammaticalRole: "noun", meaning: "Lakshmana (of auspicious marks)", confidence: "high" },
  "रावण": { iast: "rāvaṇa", grammaticalRole: "noun", meaning: "Ravana (the roarer)", confidence: "high" },
  "दशरथ": { iast: "daśaratha", grammaticalRole: "noun", meaning: "Dasharatha (of ten chariots)", confidence: "high" },
  "विभीषण": { iast: "vibhīṣaṇa", grammaticalRole: "noun", meaning: "Vibhishana (the terrifying)", confidence: "high" },
  "सुग्रीव": { iast: "sugrīva", grammaticalRole: "noun", meaning: "Sugriva (of beautiful neck)", confidence: "high" },
  "अगस्त्य": { iast: "agastya", grammaticalRole: "noun", meaning: "Agastya (the sage who moves mountains)", confidence: "high" },
  "जाम्बवान्": { iast: "jāmbavān", grammaticalRole: "noun", meaning: "Jambavan (the bear king)", confidence: "high" },
  // --- Core concepts ---
  "धर्म": { iast: "dharma", grammaticalRole: "noun", meaning: "righteousness, moral duty, cosmic order", confidence: "high" },
  "धर्मः": { iast: "dharmaḥ", grammaticalRole: "noun", meaning: "righteousness (nominative)", confidence: "high" },
  "सत्य": { iast: "satya", grammaticalRole: "noun", meaning: "truth, that which is real", confidence: "high" },
  "सत्यम्": { iast: "satyam", grammaticalRole: "noun", meaning: "truth (accusative/neuter)", confidence: "high" },
  "सत्यमेव": { iast: "satyameva", grammaticalRole: "noun", meaning: "truth alone, verily truth", confidence: "high" },
  "अर्थ": { iast: "artha", grammaticalRole: "noun", meaning: "purpose, wealth, meaning", confidence: "high" },
  "काम": { iast: "kāma", grammaticalRole: "noun", meaning: "desire, love", confidence: "high" },
  "मोक्ष": { iast: "mokṣa", grammaticalRole: "noun", meaning: "liberation, release from cycle", confidence: "high" },
  "बल": { iast: "bala", grammaticalRole: "noun", meaning: "strength, power, force", confidence: "high" },
  "बलम्": { iast: "balam", grammaticalRole: "noun", meaning: "strength (accusative)", confidence: "high" },
  "बुद्धि": { iast: "buddhi", grammaticalRole: "noun", meaning: "intellect, discernment, understanding", confidence: "high" },
  "बुद्धिः": { iast: "buddhiḥ", grammaticalRole: "noun", meaning: "intellect (nominative)", confidence: "high" },
  "तेजस्": { iast: "tejas", grammaticalRole: "noun", meaning: "radiance, brilliance, vital energy", confidence: "high" },
  "तेजः": { iast: "tejaḥ", grammaticalRole: "noun", meaning: "radiance (nominative)", confidence: "high" },
  "सत्त्व": { iast: "sattva", grammaticalRole: "noun", meaning: "being, goodness, courage, purity", confidence: "high" },
  "सत्त्वम्": { iast: "sattvam", grammaticalRole: "noun", meaning: "essential being, fortitude", confidence: "high" },
  "उत्साह": { iast: "utsāha", grammaticalRole: "noun", meaning: "enthusiasm, vigour, determined effort", confidence: "high" },
  "उत्साहः": { iast: "utsāhaḥ", grammaticalRole: "noun", meaning: "enthusiasm (nominative)", confidence: "high" },
  "पराक्रम": { iast: "parākrama", grammaticalRole: "noun", meaning: "valour, prowess, heroic effort", confidence: "high" },
  "विक्रम": { iast: "vikrama", grammaticalRole: "noun", meaning: "step, valour, prowess", confidence: "high" },
  "शौर्य": { iast: "śaurya", grammaticalRole: "noun", meaning: "heroism, bravery", confidence: "high" },
  "धैर्य": { iast: "dhairya", grammaticalRole: "noun", meaning: "fortitude, steadiness, patience", confidence: "high" },
  "क्षमा": { iast: "kṣamā", grammaticalRole: "noun", meaning: "patience, forgiveness, forbearance", confidence: "high" },
  "क्रोध": { iast: "krodha", grammaticalRole: "noun", meaning: "anger, wrath", confidence: "high" },
  "क्रोधः": { iast: "krodhaḥ", grammaticalRole: "noun", meaning: "anger (nominative)", confidence: "high" },
  "शोक": { iast: "śoka", grammaticalRole: "noun", meaning: "grief, sorrow, lamentation", confidence: "high" },
  "भय": { iast: "bhaya", grammaticalRole: "noun", meaning: "fear, danger", confidence: "high" },
  "काल": { iast: "kāla", grammaticalRole: "noun", meaning: "time, destiny, death", confidence: "high" },
  "नीति": { iast: "nīti", grammaticalRole: "noun", meaning: "policy, statecraft, ethical conduct", confidence: "high" },
  "राज": { iast: "rāja", grammaticalRole: "noun", meaning: "king, royal", confidence: "high" },
  "राजा": { iast: "rājā", grammaticalRole: "noun", meaning: "the king", confidence: "high" },
  "पिता": { iast: "pitā", grammaticalRole: "noun", meaning: "father", confidence: "high" },
  "माता": { iast: "mātā", grammaticalRole: "noun", meaning: "mother", confidence: "high" },
  "पुत्र": { iast: "putra", grammaticalRole: "noun", meaning: "son", confidence: "high" },
  "पुत्रः": { iast: "putraḥ", grammaticalRole: "noun", meaning: "son (nominative)", confidence: "high" },
  "भार्या": { iast: "bhāryā", grammaticalRole: "noun", meaning: "wife, one to be maintained", confidence: "high" },
  "वन": { iast: "vana", grammaticalRole: "noun", meaning: "forest, woodland", confidence: "high" },
  "लङ्का": { iast: "laṅkā", grammaticalRole: "noun", meaning: "Lanka (the island kingdom)", confidence: "high" },
  "समुद्र": { iast: "samudra", grammaticalRole: "noun", meaning: "ocean, sea", confidence: "high" },
  "सेतु": { iast: "setu", grammaticalRole: "noun", meaning: "bridge, causeway", confidence: "high" },
  // --- Common verbs ---
  "पश्यामि": { iast: "paśyāmi", grammaticalRole: "verb", meaning: "I see", confidence: "high" },
  "पश्यति": { iast: "paśyati", grammaticalRole: "verb", meaning: "he/she sees", confidence: "high" },
  "गच्छति": { iast: "gacchati", grammaticalRole: "verb", meaning: "he/she goes", confidence: "high" },
  "करोति": { iast: "karoti", grammaticalRole: "verb", meaning: "he/she does, makes", confidence: "high" },
  "अब्रवीत्": { iast: "abravīt", grammaticalRole: "verb", meaning: "said, spoke (aorist)", confidence: "high" },
  "उवाच": { iast: "uvāca", grammaticalRole: "verb", meaning: "said, spoke (perfect)", confidence: "high" },
  "बभञ्ज": { iast: "babhañja", grammaticalRole: "verb", meaning: "broke, shattered (perfect)", confidence: "high" },
  "जगाम": { iast: "jagāma", grammaticalRole: "verb", meaning: "went, departed (perfect)", confidence: "high" },
  "ददर्श": { iast: "dadarśa", grammaticalRole: "verb", meaning: "saw, beheld (perfect)", confidence: "high" },
  "चिन्तयाम्": { iast: "cintayām", grammaticalRole: "verb", meaning: "reflected, pondered (periphrastic)", confidence: "high" },
  "समीक्ष्य": { iast: "samīkṣya", grammaticalRole: "verb", meaning: "having observed, having examined (gerund)", confidence: "high" },
  "तर्कयाम्": { iast: "tarkayām", grammaticalRole: "verb", meaning: "reasoned, deduced (periphrastic)", confidence: "high" },
  "आस": { iast: "āsa", grammaticalRole: "verb", meaning: "was (aorist of as)", confidence: "high" },
  "अस्ति": { iast: "asti", grammaticalRole: "verb", meaning: "is, exists", confidence: "high" },
  // --- Adjectives & participles ---
  "महान्": { iast: "mahān", grammaticalRole: "adjective", meaning: "great, mighty (masc. nom.)", confidence: "high" },
  "महत्": { iast: "mahat", grammaticalRole: "adjective", meaning: "great, large (neuter)", confidence: "high" },
  "दिव्य": { iast: "divya", grammaticalRole: "adjective", meaning: "divine, heavenly", confidence: "high" },
  "शुभ": { iast: "śubha", grammaticalRole: "adjective", meaning: "auspicious, good, beautiful", confidence: "high" },
  "परम": { iast: "parama", grammaticalRole: "adjective", meaning: "supreme, highest, ultimate", confidence: "high" },
  "सर्व": { iast: "sarva", grammaticalRole: "pronoun", meaning: "all, every, whole", confidence: "high" },
  "सर्वाणि": { iast: "sarvāṇi", grammaticalRole: "pronoun", meaning: "all (neuter plural)", confidence: "high" },
  "विशाल": { iast: "viśāla", grammaticalRole: "adjective", meaning: "wide, broad, large", confidence: "high" },
  "विशाल अक्षीम्": { iast: "viśālākṣīm", grammaticalRole: "adjective", meaning: "large-eyed (accusative feminine)", confidence: "high" },
  "अनिन्दिताम्": { iast: "aninditām", grammaticalRole: "adjective", meaning: "blameless, faultless one (accusative feminine)", confidence: "high" },
  "राज पुत्रीम्": { iast: "rājaputrīm", grammaticalRole: "noun", meaning: "princess, king's daughter (accusative)", confidence: "high" },
  "वीर्यवान्": { iast: "vīryavān", grammaticalRole: "adjective", meaning: "possessing valour, heroic", confidence: "high" },
  "यशस्विनीम्": { iast: "yaśasvinīm", grammaticalRole: "adjective", meaning: "glorious, renowned (accusative feminine)", confidence: "high" },
  // --- Particles & indeclinables ---
  "च": { iast: "ca", grammaticalRole: "particle", meaning: "and (connective)", confidence: "high" },
  "तु": { iast: "tu", grammaticalRole: "particle", meaning: "but, however (contrastive)", confidence: "high" },
  "वा": { iast: "vā", grammaticalRole: "particle", meaning: "or (disjunctive)", confidence: "high" },
  "हि": { iast: "hi", grammaticalRole: "particle", meaning: "indeed, verily, because", confidence: "high" },
  "एव": { iast: "eva", grammaticalRole: "particle", meaning: "alone, only, just, verily", confidence: "high" },
  "अपि": { iast: "api", grammaticalRole: "particle", meaning: "also, even, though", confidence: "high" },
  "न": { iast: "na", grammaticalRole: "particle", meaning: "not, no (negation)", confidence: "high" },
  "इव": { iast: "iva", grammaticalRole: "particle", meaning: "like, as if (simile)", confidence: "high" },
  "यदि": { iast: "yadi", grammaticalRole: "particle", meaning: "if (conditional)", confidence: "high" },
  "तथा": { iast: "tathā", grammaticalRole: "particle", meaning: "so, thus, likewise", confidence: "high" },
  "यावत्": { iast: "yāvat", grammaticalRole: "particle", meaning: "as long as, until, while", confidence: "high" },
  "इति": { iast: "iti", grammaticalRole: "particle", meaning: "thus (closing quotation marker)", confidence: "high" },
  "एतत्": { iast: "etat", grammaticalRole: "pronoun", meaning: "this (neuter)", confidence: "high" },
  "लोके": { iast: "loke", grammaticalRole: "noun", meaning: "in the world (locative of loka)", confidence: "high" },
  "लोकः": { iast: "lokaḥ", grammaticalRole: "noun", meaning: "world (nominative)", confidence: "high" },
  "नास्ति": { iast: "nāsti", grammaticalRole: "verb", meaning: "there is not, does not exist", confidence: "high" },
  "परम्": { iast: "param", grammaticalRole: "adjective", meaning: "highest, supreme (accusative)", confidence: "high" },
  "पदम्": { iast: "padam", grammaticalRole: "noun", meaning: "foot, step, state, position", confidence: "high" },
  "सदा": { iast: "sadā", grammaticalRole: "particle", meaning: "always, ever", confidence: "high" },
  "सदाश्रित": { iast: "sadāśrita", grammaticalRole: "adjective", meaning: "ever-resting upon, always founded in", confidence: "partial" },
  "आर्य": { iast: "ārya", grammaticalRole: "noun", meaning: "noble one, O honourable sir", confidence: "high" },
  "किम्": { iast: "kim", grammaticalRole: "pronoun", meaning: "what? why?", confidence: "high" },
  "आत्मान": { iast: "ātmāna", grammaticalRole: "noun", meaning: "oneself, the self", confidence: "high" },
  "आत्मा": { iast: "ātmā", grammaticalRole: "noun", meaning: "the self, soul", confidence: "high" },
  "परा": { iast: "parā", grammaticalRole: "adjective", meaning: "highest, supreme, distant", confidence: "high" },
  "कारणैः": { iast: "kāraṇaiḥ", grammaticalRole: "noun", meaning: "by reasons, by causes (instrumental plural)", confidence: "high" },
  "उपपादयन्": { iast: "upapādayan", grammaticalRole: "verb", meaning: "establishing, substantiating (present participle)", confidence: "partial" },
};

/**
 * Tokenizes a Devanagari shloka into individual words/compounds.
 * Handles sandhi splits approximately (not exhaustive — marks compounds as "partial").
 */
export function tokenizeShloka(text: string): string[] {
  return text
    .replace(/[।॥\|[\]()]/g, " ")
    .replace(/[0-9०-९]/g, " ")
    .split(/[\s\-]+/)
    .map(w => w.trim())
    .filter(w => w.length > 0);
}

/**
 * Looks up a Devanagari word in the vocabulary.
 * Falls back to partial prefix matching, then marks as unknown.
 */
function lookupWord(word: string): WordAnalysis {
  // Exact match
  if (SANSKRIT_VOCABULARY[word]) {
    return { devanagari: word, ...SANSKRIT_VOCABULARY[word] };
  }

  // Try common morphological variants (remove common suffixes)
  const variants = [
    word.replace(/म्$/, ""), // accusative neuter
    word.replace(/ः$/, ""),  // nominative masculine
    word.replace(/ाम्$/, "ा"), // genitive/accusative
    word.replace(/त्$/, ""),
    word.replace(/न्$/, ""),
  ];

  for (const v of variants) {
    if (v !== word && SANSKRIT_VOCABULARY[v]) {
      const base = SANSKRIT_VOCABULARY[v];
      return {
        devanagari: word,
        iast: base.iast + "...",
        grammaticalRole: base.grammaticalRole,
        meaning: `${base.meaning} (inflected form)`,
        confidence: "partial",
        notes: `Base form: ${v}`,
      };
    }
  }

  // Unknown word
  return {
    devanagari: word,
    iast: "[transliteration pending]",
    grammaticalRole: "unknown",
    meaning: "[meaning not in curated vocabulary — consult Sanskrit dictionary]",
    confidence: "unknown",
  };
}

/**
 * Generates a word-by-word analysis (anvaya) of a Sanskrit shloka.
 *
 * @param devanagariText - The full Sanskrit shloka in Devanagari
 * @param fullIast - Pre-computed full IAST transliteration
 * @param sentenceMeaning - Pre-verified English sentence meaning
 * @param sourceRef - Citation string (Kanda.Sarga.Shloka)
 */
export function explainShlokaWordByWord(
  devanagariText: string,
  fullIast: string,
  sentenceMeaning: string,
  sourceRef: string
): ShlokaBreakdown {
  const tokens = tokenizeShloka(devanagariText);
  const wordAnalyses: WordAnalysis[] = tokens.map(lookupWord);

  // Calculate coverage
  const knownCount = wordAnalyses.filter(w => w.confidence !== "unknown").length;
  const coveragePercent = tokens.length > 0 ? Math.round((knownCount / tokens.length) * 100) : 0;
  const hasCompleteAnalysis = coveragePercent >= 70;

  // Build anvaya sentence (meaning-order reconstruction from known words)
  const nouns = wordAnalyses.filter(w => w.grammaticalRole === "noun" && w.confidence !== "unknown");
  const verbs = wordAnalyses.filter(w => w.grammaticalRole === "verb" && w.confidence !== "unknown");
  const adjectives = wordAnalyses.filter(w => w.grammaticalRole === "adjective" && w.confidence !== "unknown");

  let anvaySentence = sentenceMeaning; // Use the verified sentence meaning as the base
  if (nouns.length > 0 || verbs.length > 0) {
    const parts: string[] = [];
    if (adjectives.length > 0) parts.push(adjectives.map(a => a.meaning.split("(")[0].trim()).join(", "));
    if (nouns.length > 0) parts.push(nouns.map(n => n.meaning.split("(")[0].trim()).join(" + "));
    if (verbs.length > 0) parts.push(verbs.map(v => v.meaning.split("(")[0].trim()).join("; "));
    if (parts.length > 1) {
      anvaySentence = `[Anvaya key-words: ${parts.join(" → ")}] — Full meaning: ${sentenceMeaning}`;
    }
  }

  return {
    fullDevanagari: devanagariText,
    fullIast,
    words: wordAnalyses,
    sentenceMeaning,
    anvaySentence,
    sourceRef,
    hasCompleteAnalysis,
    coveragePercent,
  };
}

/**
 * Formats a ShlokaBreakdown into a human-readable string for display.
 */
export function formatShlokaBreakdown(breakdown: ShlokaBreakdown): string {
  const lines: string[] = [
    `📖 Sanskrit (Devanagari):`,
    `   ${breakdown.fullDevanagari}`,
    ``,
    `🔤 IAST Transliteration:`,
    `   ${breakdown.fullIast}`,
    ``,
    `📝 Word-by-Word Analysis (Anvaya):`,
  ];

  for (const w of breakdown.words) {
    if (w.confidence === "unknown") {
      lines.push(`   • ${w.devanagari} → [meaning unknown — complex sandhi or rare form]`);
    } else {
      const conf = w.confidence === "partial" ? " (approximate)" : "";
      lines.push(`   • ${w.devanagari} [${w.iast}] — ${w.grammaticalRole}: ${w.meaning}${conf}`);
    }
  }

  lines.push(``);
  lines.push(`📌 Sentence Meaning:`);
  lines.push(`   ${breakdown.sentenceMeaning}`);

  if (breakdown.coveragePercent < 70) {
    lines.push(``);
    lines.push(`⚠️  Word Coverage: ${breakdown.coveragePercent}% — ${100 - breakdown.coveragePercent}% of words require Paninian grammar analysis. Consult a Sanskrit scholar for complete anvaya.`);
  }

  lines.push(``);
  lines.push(`📚 Source: ${breakdown.sourceRef}`);

  return lines.join("\n");
}
