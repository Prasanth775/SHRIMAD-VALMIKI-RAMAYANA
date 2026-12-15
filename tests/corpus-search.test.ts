/**
 * Tests for the dynamic corpus search engine (lib/nlp/corpus-search.ts).
 *
 * These tests validate that the corpus search functions correctly query
 * the actual 22,742-verse Valmiki Ramayana JSON files.
 */

import { describe, it, expect } from "vitest";
import {
  searchCorpusByKeywords,
  getSargaVerses,
  parseKandaSargaRef,
  getCorpusStats,
  findCharacterInCorpus,
  buildSargaNarrative,
  tokenizeDevanagari,
  CHAR_DEVANAGARI_MAP,
} from "../lib/nlp/corpus-search";

describe("parseKandaSargaRef", () => {
  it("parses human-readable 'Sundara Kanda Sarga 15' format", () => {
    const result = parseKandaSargaRef("Sundara Kanda Sarga 15");
    expect(result).not.toBeNull();
    expect(result!.kanda).toMatch(/Sundara/i);
    expect(result!.sarga).toBe(15);
  });

  it("parses dot-notation '5.15' format", () => {
    const result = parseKandaSargaRef("5.15");
    expect(result).not.toBeNull();
    expect(result!.kanda).toMatch(/Sundara/i);
    expect(result!.sarga).toBe(15);
  });

  it("parses 'Bala Kanda Sarga 1' format", () => {
    const result = parseKandaSargaRef("Bala Kanda Sarga 1");
    expect(result).not.toBeNull();
    expect(result!.kanda).toMatch(/Bala/i);
    expect(result!.sarga).toBe(1);
  });

  it("parses 'Yuddha Kanda Sarga 100' format", () => {
    const result = parseKandaSargaRef("Yuddha Kanda Sarga 100");
    expect(result).not.toBeNull();
    expect(result!.kanda).toMatch(/Yuddha/i);
    expect(result!.sarga).toBe(100);
  });

  it("returns null for unrecognised input", () => {
    const result = parseKandaSargaRef("random nonsense");
    expect(result).toBeNull();
  });
});

describe("getCorpusStats", () => {
  it("returns stats for all 7 Kandas", () => {
    const stats = getCorpusStats();
    expect(stats.length).toBe(7);
  });

  it("every Kanda has a non-zero verse count", () => {
    const stats = getCorpusStats();
    for (const stat of stats) {
      expect(stat.verseCount).toBeGreaterThan(0);
    }
  });

  it("every Kanda has a non-zero sarga count", () => {
    const stats = getCorpusStats();
    for (const stat of stats) {
      expect(stat.sargaCount).toBeGreaterThan(0);
    }
  });

  it("total verse count is at least 22000 (Valmiki Ramayana scale)", () => {
    const stats = getCorpusStats();
    const total = stats.reduce((sum, s) => sum + s.verseCount, 0);
    expect(total).toBeGreaterThan(22000);
  });
});

describe("getSargaVerses", () => {
  it("returns verses for Sundara Kanda Sarga 15", () => {
    const summary = getSargaVerses("Sundara Kanda", 15);
    expect(summary).not.toBeNull();
    expect(summary!.verseCount).toBeGreaterThan(0);
    expect(summary!.sarga).toBe(15);
  });

  it("opening verse is a non-empty Sanskrit text", () => {
    const summary = getSargaVerses("Sundara Kanda", 15);
    expect(summary!.openingVerse).not.toBeNull();
    expect(summary!.openingVerse!.text.trim().length).toBeGreaterThan(5);
  });

  it("returns verses for Bala Kanda Sarga 1", () => {
    const summary = getSargaVerses("Bala Kanda", 1);
    expect(summary).not.toBeNull();
    expect(summary!.verseCount).toBeGreaterThan(0);
  });

  it("returns null for an out-of-range sarga", () => {
    const summary = getSargaVerses("Bala Kanda", 9999);
    expect(summary).toBeNull();
  });
});

describe("searchCorpusByKeywords", () => {
  it("finds matches for Sanskrit keyword 'राम'", () => {
    const results = searchCorpusByKeywords(["राम"], 5);
    expect(results.length).toBeGreaterThan(0);
  });

  it("every result includes kanda, sarga, shloka and text", () => {
    const results = searchCorpusByKeywords(["राम"], 5);
    for (const r of results) {
      expect(typeof r.kanda).toBe("string");
      expect(r.sarga).toBeGreaterThan(0);
      expect(r.shloka).toBeGreaterThan(0);
      expect(r.text.trim().length).toBeGreaterThan(0);
    }
  });

  it("respects topK limit", () => {
    const results = searchCorpusByKeywords(["राम"], 3);
    expect(results.length).toBeLessThanOrEqual(3);
  });

  it("filters by kanda when kandaFilter is provided", () => {
    const results = searchCorpusByKeywords(["राम"], 10, "Sundara Kanda");
    for (const r of results) {
      expect(r.kanda).toMatch(/Sundara/i);
    }
  });

  it("returns empty array for nonsense keyword", () => {
    const results = searchCorpusByKeywords(["xyznonexistenttoken123"], 5);
    expect(results.length).toBe(0);
  });
});

describe("findCharacterInCorpus", () => {
  it("finds Hanuman mentions in corpus", () => {
    const results = findCharacterInCorpus("hanuman", 5);
    expect(results.length).toBeGreaterThan(0);
  });

  it("returns results with valid references", () => {
    const results = findCharacterInCorpus("rama", 5);
    for (const r of results) {
      expect(r.sarga).toBeGreaterThan(0);
      expect(r.shloka).toBeGreaterThan(0);
    }
  });
});

describe("buildSargaNarrative", () => {
  it("builds non-empty narrative from Sundara Kanda Sarga 15", () => {
    const summary = getSargaVerses("Sundara Kanda", 15)!;
    const narrative = buildSargaNarrative(summary, 5);
    expect(typeof narrative).toBe("string");
    expect(narrative.length).toBeGreaterThan(20);
  });
});

describe("tokenizeDevanagari", () => {
  it("splits simple Sanskrit text into tokens", () => {
    const tokens = tokenizeDevanagari("राम लक्ष्मण सीता");
    expect(tokens).toContain("राम");
    expect(tokens).toContain("लक्ष्मण");
    expect(tokens).toContain("सीता");
  });

  it("filters danda punctuation", () => {
    const tokens = tokenizeDevanagari("राम लक्ष्मण सीता ।");
    expect(tokens).not.toContain("।");
  });
});

describe("CHAR_DEVANAGARI_MAP", () => {
  it("contains entries for major characters", () => {
    expect(CHAR_DEVANAGARI_MAP["hanuman"]).toBeDefined();
    expect(CHAR_DEVANAGARI_MAP["rama"]).toBeDefined();
    expect(CHAR_DEVANAGARI_MAP["sita"]).toBeDefined();
    expect(CHAR_DEVANAGARI_MAP["ravana"]).toBeDefined();
    expect(CHAR_DEVANAGARI_MAP["lakshmana"]).toBeDefined();
  });

  it("every entry is a non-empty array of Devanagari strings", () => {
    for (const [, terms] of Object.entries(CHAR_DEVANAGARI_MAP)) {
      expect(Array.isArray(terms)).toBe(true);
      expect((terms as string[]).length).toBeGreaterThan(0);
    }
  });
});
