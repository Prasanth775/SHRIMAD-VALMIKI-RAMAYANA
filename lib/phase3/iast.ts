/**
 * Deterministic Devanagari-to-IAST Transliterator for Valmiki Ramayana Shlokas.
 * Preserves verse punctuation (।, ॥) and converts Devanagari vowels, consonants,
 * matras, anusvara, visarga, and halant/virama into standard IAST.
 */

const INDEPENDENT_VOWELS: Record<string, string> = {
  "अ": "a", "आ": "ā", "इ": "i", "ई": "ī", "उ": "u", "ऊ": "ū",
  "ऋ": "ṛ", "ॠ": "ṝ", "ऌ": "ḷ", "ॡ": "ḹ",
  "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au",
};

const MATRAS: Record<string, string> = {
  "ा": "ā", "ि": "i", "ी": "ī", "ु": "u", "ू": "ū",
  "ृ": "ṛ", "ॄ": "ṝ", "ॢ": "ḷ", "ॣ": "ḹ",
  "े": "e", "ै": "ai", "ो": "o", "ौ": "au",
};

const CONSONANTS: Record<string, string> = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "ṅ",
  "च": "c", "छ": "ch", "ज": "j", "झ": "jh", "ञ": "ñ",
  "ट": "ṭ", "ठ": "ṭh", "ड": "ḍ", "ढ": "ḍh", "ण": "ṇ",
  "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
  "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m",
  "य": "y", "र": "r", "ल": "l", "व": "v",
  "श": "ś", "ष": "ṣ", "स": "s", "ह": "h",
  "ळ": "ḻ",
};

const MARKS: Record<string, string> = {
  "ं": "ṃ",
  "ः": "ḥ",
  "ँ": "m̐",
  "ऽ": "'",
};

const DEVANAGARI_DIGITS: Record<string, string> = {
  "०": "0", "१": "1", "२": "2", "३": "3", "४": "4",
  "५": "5", "६": "6", "७": "7", "८": "8", "९": "9",
};

const VIRAMA = "्";

/**
 * Converts a Devanagari Sanskrit string into standard IAST transliteration.
 */
export function devanagariToIAST(input: string): string {
  if (!input || input === "Unavailable in local source") return "";
  const chars = Array.from(input.normalize("NFC"));
  let out = "";

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (CONSONANTS[ch]) {
      const next = chars[i + 1];
      if (next === VIRAMA) {
        out += CONSONANTS[ch];
        i++; // consume virama
      } else if (next && MATRAS[next]) {
        out += CONSONANTS[ch] + MATRAS[next];
        i++; // consume matra
      } else {
        out += CONSONANTS[ch] + "a";
      }
    } else if (INDEPENDENT_VOWELS[ch]) {
      out += INDEPENDENT_VOWELS[ch];
    } else if (MARKS[ch]) {
      out += MARKS[ch];
    } else if (DEVANAGARI_DIGITS[ch]) {
      out += DEVANAGARI_DIGITS[ch];
    } else if (ch === "।") {
      out += "|";
    } else if (ch === "॥") {
      out += "||";
    } else if (ch !== VIRAMA && !MATRAS[ch]) {
      out += ch;
    }
  }

  return out.replace(/\s+/g, " ").trim();
}
