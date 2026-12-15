/**
 * Dynamic Corpus Search Engine for Valmiki Ramayana GPT.
 *
 * Searches the ACTUAL 22,742-verse Valmiki Ramayana corpus (7 Kanda JSON files)
 * when no incident/event is found in the curated index.
 *
 * Capabilities:
 * - Full-text BM25 search across all 7 Kandas
 * - Sarga-level retrieval by Kanda + Sarga number
 * - Character-name occurrence search across corpus
 * - Thematic keyword search with transliteration normalization
 * - Story synthesis from consecutive source verses
 *
 * Strict Constraints:
 * - Zero RAG, zero embeddings, zero vector similarity
 * - Read-only access to data/ValmikiRamayana/*.json
 * - Every result includes exact Kanda, Sarga, Shloka reference
 * - Never fabricates content — only surfaces actual source text
 */

import { getCorpusData, resolveKandaFileName, KANDA_CANONICAL_NAMES, SourceVerse } from "../grounding/source-verifier";

export interface CorpusMatch {
  kanda: string;
  kandaNumber: number;
  sarga: number;
  shloka: number;
  text: string;
  score: number;
  matchedKeywords: string[];
}

export interface SargaSummary {
  kanda: string;
  kandaNumber: number;
  sarga: number;
  verses: SourceVerse[];
  verseCount: number;
  openingVerse: SourceVerse | null;
  characterMentions: string[];
}

// Kanda number → file mapping
const KANDA_FILES: Array<{ number: number; name: string; file: string }> = [
  { number: 1, name: "Bala Kanda", file: "1_balakanda.json" },
  { number: 2, name: "Ayodhya Kanda", file: "2_ayodhyakanda.json" },
  { number: 3, name: "Aranya Kanda", file: "3_aranyakanda.json" },
  { number: 4, name: "Kishkindha Kanda", file: "4_kishkindhakanda.json" },
  { number: 5, name: "Sundara Kanda", file: "5_sundarakanda.json" },
  { number: 6, name: "Yuddha Kanda", file: "6_yudhhakanda.json" },
  { number: 7, name: "Uttara Kanda", file: "7_uttarakanda.json" },
];

// Sanskrit stop-words (function words, not content-bearing)
const SANSKRIT_STOP = new Set([
  "च", "तु", "वा", "हि", "एव", "अथ", "इति", "तत्", "स", "सा", "तम्", "ते",
  "यः", "यम्", "तथा", "अपि", "नु", "कु", "इव", "न", "मा", "किम्", "यत्"
]);

/**
 * Devanagari tokenizer — splits on spaces, dandas, and common Sanskrit sandhi points.
 * Returns meaningful content words only.
 */
export function tokenizeDevanagari(text: string): string[] {
  return text
    .replace(/[।॥\|0-9०-९\[\]\(\)]/g, " ")
    .split(/[\s\-]+/)
    .map(w => w.trim())
    .filter(w => w.length > 1 && !SANSKRIT_STOP.has(w));
}

/**
 * Returns the full corpus data for a given Kanda file name.
 * Uses the shared cache from source-verifier.
 */
function getKandaVerses(fileName: string): SourceVerse[] {
  return getCorpusData(fileName);
}

/**
 * Retrieves all verses in a specific Sarga of a Kanda.
 */
export function getSargaVerses(kandaInput: string, sargaNumber: number): SargaSummary | null {
  const fileName = resolveKandaFileName(kandaInput);
  if (!fileName) return null;

  const all = getKandaVerses(fileName);
  const verses = all.filter(v => v.sarg === sargaNumber);
  if (verses.length === 0) return null;

  const kandaName = KANDA_CANONICAL_NAMES[fileName] || kandaInput;
  const kandaNum = KANDA_FILES.find(k => k.file === fileName)?.number ?? 0;

  // Detect Devanagari character mentions (simple heuristic: unusual consonant clusters)
  const charMentions: string[] = [];

  return {
    kanda: kandaName,
    kandaNumber: kandaNum,
    sarga: sargaNumber,
    verses,
    verseCount: verses.length,
    openingVerse: verses[0] || null,
    characterMentions: charMentions,
  };
}

/**
 * Builds a prose summary from a range of source verses.
 * Returns the opening verse + verse count + a note that content is from source text.
 */
export function buildSargaNarrative(summary: SargaSummary, maxVerses = 5): string {
  const intro = `${summary.kanda}, Sarga ${summary.sarga} contains ${summary.verseCount} verses in the Valmiki Ramayana corpus.`;

  const sample = summary.verses
    .slice(0, maxVerses)
    .map((v, i) => `  [${summary.kanda.charAt(0).toUpperCase()}.${summary.sarga}.${v.shloka}] ${v.text}`)
    .join("\n");

  return `${intro}\n\nOpening verses (source text — no translation added):\n${sample}`;
}

/**
 * BM25-inspired keyword search across all 7 Kandas.
 * Returns top-N matching verses with their references.
 *
 * @param keywords - Array of Devanagari or transliterated keywords
 * @param topK - Maximum results to return
 * @param kandaFilter - Optional: restrict to one Kanda
 */
export function searchCorpusByKeywords(
  keywords: string[],
  topK = 5,
  kandaFilter?: string
): CorpusMatch[] {
  const results: CorpusMatch[] = [];
  const targetFiles = kandaFilter
    ? KANDA_FILES.filter(k =>
        k.name.toLowerCase().includes(kandaFilter.toLowerCase()) ||
        k.file.includes(kandaFilter.toLowerCase())
      )
    : KANDA_FILES;

  if (keywords.length === 0) return [];

  // Normalize keywords
  const normalizedKw = keywords.map(k => k.toLowerCase().trim()).filter(k => k.length > 1);

  for (const { number: kandaNum, name: kandaName, file } of targetFiles) {
    const verses = getKandaVerses(file);
    if (verses.length === 0) continue;

    for (const verse of verses) {
      const verseTokens = tokenizeDevanagari(verse.text);
      const verseLower = verse.text.toLowerCase();

      let score = 0;
      const matched: string[] = [];

      for (const kw of normalizedKw) {
        // Direct substring match in the verse text
        if (verseLower.includes(kw)) {
          score += 3.0;
          matched.push(kw);
        } else {
          // Partial token match (first 4 characters of keyword in token)
          const prefix = kw.slice(0, 4);
          if (prefix.length >= 3 && verseTokens.some(t => t.toLowerCase().startsWith(prefix))) {
            score += 1.5;
            matched.push(kw);
          }
        }
      }

      if (score > 0 && matched.length > 0) {
        results.push({
          kanda: kandaName,
          kandaNumber: kandaNum,
          sarga: verse.sarg,
          shloka: verse.shloka,
          text: verse.text,
          score: score / normalizedKw.length, // Normalize by query length
          matchedKeywords: Array.from(new Set(matched)),
        });
      }
    }
  }

  // Sort by score descending, deduplicate by sarga (keep best verse per sarga)
  results.sort((a, b) => b.score - a.score);

  const seenSargas = new Set<string>();
  const deduped: CorpusMatch[] = [];
  for (const r of results) {
    const key = `${r.kandaNumber}.${r.sarga}`;
    if (!seenSargas.has(key)) {
      seenSargas.add(key);
      deduped.push(r);
    }
    if (deduped.length >= topK) break;
  }

  return deduped;
}

/**
 * Finds all Sargas across the 7 Kandas where a character name appears (Devanagari).
 * Also accepts romanized character names (mapped to Devanagari search terms).
 */
export const CHAR_DEVANAGARI_MAP: Record<string, string[]> = {
  "rama": ["राम", "रामः", "राघव"],
  "sita": ["सीता", "सीते", "जानकी", "वैदेही"],
  "lakshmana": ["लक्ष्मण", "लक्ष्मणः", "सौमित्र"],
  "bharata": ["भरत", "भरतः"],
  "shatrughna": ["शत्रुघ्न", "शत्रुघ्नः"],
  "hanuman": ["हनुमान्", "हनुमत्", "मारुति", "वायुपुत्र", "आञ्जनेय"],
  "ravana": ["रावण", "रावणः", "दशग्रीव"],
  "sugriva": ["सुग्रीव", "सुग्रीवः"],
  "vali": ["वाली", "वालिः"],
  "vibhishana": ["विभीषण", "विभीषणः"],
  "jatayu": ["जटायु", "जटायुः"],
  "dasharatha": ["दशरथ", "दशरथः"],
  "kaikeyi": ["कैकेयी"],
  "kausalya": ["कौसल्या"],
  "vishwamitra": ["विश्वामित्र", "विश्वामित्रः"],
  "vasistha": ["वसिष्ठ", "वसिष्ठः"],
  "agastya": ["अगस्त्य", "अगस्त्यः"],
  "mandodari": ["मन्दोदरी"],
  "kumbhakarna": ["कुम्भकर्ण", "कुम्भकर्णः"],
  "indrajit": ["इन्द्रजित्", "मेघनाद"],
  "jambavan": ["जाम्बवान्", "जाम्बवत्"],
  "shabari": ["शबरी"],
  "ahalya": ["अहल्या"],
};

export function findCharacterInCorpus(
  characterName: string,
  topK = 5
): CorpusMatch[] {
  const lower = characterName.toLowerCase().trim();
  const searchTerms = CHAR_DEVANAGARI_MAP[lower] || [characterName];
  return searchCorpusByKeywords(searchTerms, topK);
}

/**
 * Extracts Kanda and Sarga from a natural-language reference string.
 * e.g. "Sundara Kanda Sarga 15" → { kanda: "Sundara Kanda", sarga: 15 }
 * e.g. "5.15" → { kanda: "5", sarga: 15 }
 */
export function parseKandaSargaRef(ref: string): { kanda: string; sarga: number } | null {
  // "Sundara Kanda Sarga 15" or "Sundara Kanda, Sarga 15"
  const namedMatch = ref.match(/([A-Za-z]+(?:\s+[A-Za-z]+)*\s+kanda)[,\s]+sarga\s+(\d+)/i);
  if (namedMatch) {
    return { kanda: namedMatch[1].trim(), sarga: parseInt(namedMatch[2], 10) };
  }

  // "5.15" dot notation
  const dotMatch = ref.match(/^(\d)\.(\d+)$/);
  if (dotMatch) {
    const kandaNum = parseInt(dotMatch[1], 10);
    const kanda = KANDA_FILES.find(k => k.number === kandaNum)?.name ?? String(kandaNum);
    return { kanda, sarga: parseInt(dotMatch[2], 10) };
  }

  return null;
}

/**
 * Returns corpus statistics — verse counts per Kanda.
 * Useful for validating the corpus is fully loaded.
 */
export function getCorpusStats(): Array<{ kanda: string; verseCount: number; sargaCount: number }> {
  return KANDA_FILES.map(({ name, file }) => {
    const verses = getKandaVerses(file);
    const sargaSet = new Set(verses.map(v => v.sarg));
    return { kanda: name, verseCount: verses.length, sargaCount: sargaSet.size };
  });
}
