/**
 * Tests for the word-by-word Shloka explainer (lib/nlp/shloka-explainer.ts).
 *
 * Validates that the explainer produces structured, accurate breakdowns
 * without fabricating meanings for unknown words.
 */

import { describe, it, expect } from "vitest";
import {
  explainShlokaWordByWord,
  formatShlokaBreakdown,
  tokenizeShloka,
  SANSKRIT_VOCABULARY,
} from "../lib/nlp/shloka-explainer";

// A real verse from Valmiki Ramayana Sundara Kanda 15.40
const SAMPLE_DEVANAGARI = "ताम् समीक्ष्य विशाल अक्षीम् भास्करस्येव रश्मिभिः";
const SAMPLE_IAST = "tām samīkṣya viśāla akṣīm bhāskarasyeva raśmibhiḥ";
const SAMPLE_MEANING = "Seeing her with large eyes, like the rays of the sun";
const SAMPLE_REF = "Valmiki Ramayana, Sundara Kanda, Sarga 15, Verse 40";

describe("SANSKRIT_VOCABULARY", () => {
  it("contains 'धर्म' with high confidence", () => {
    expect(SANSKRIT_VOCABULARY["धर्म"]).toBeDefined();
    expect(SANSKRIT_VOCABULARY["धर्म"].confidence).toBe("high");
  });

  it("contains major character names", () => {
    expect(SANSKRIT_VOCABULARY["राम"]).toBeDefined();
    expect(SANSKRIT_VOCABULARY["सीता"]).toBeDefined();
    expect(SANSKRIT_VOCABULARY["हनुमान्"]).toBeDefined();
    expect(SANSKRIT_VOCABULARY["रावण"]).toBeDefined();
  });

  it("every entry has required fields", () => {
    for (const [, entry] of Object.entries(SANSKRIT_VOCABULARY)) {
      expect(typeof entry.iast).toBe("string");
      expect(typeof entry.meaning).toBe("string");
      expect(["high", "partial", "unknown"]).toContain(entry.confidence);
      expect(["noun", "verb", "adjective", "pronoun", "particle", "compound", "unknown"]).toContain(
        entry.grammaticalRole
      );
    }
  });
});

describe("tokenizeShloka", () => {
  it("splits on spaces and dandas", () => {
    const tokens = tokenizeShloka("राम लक्ष्मण सीता ।");
    expect(tokens).toContain("राम");
    expect(tokens).toContain("लक्ष्मण");
    expect(tokens).toContain("सीता");
  });

  it("does not include empty strings", () => {
    const tokens = tokenizeShloka("राम  सीता");
    for (const t of tokens) {
      expect(t.trim().length).toBeGreaterThan(0);
    }
  });

  it("strips danda punctuation", () => {
    const tokens = tokenizeShloka("धर्मः क्षेत्रे ।।");
    expect(tokens).not.toContain("।।");
    expect(tokens).not.toContain("।");
  });
});

describe("explainShlokaWordByWord", () => {
  it("returns a ShlokaBreakdown with correct structure", () => {
    const breakdown = explainShlokaWordByWord(
      SAMPLE_DEVANAGARI,
      SAMPLE_IAST,
      SAMPLE_MEANING,
      SAMPLE_REF
    );
    expect(breakdown).toHaveProperty("fullDevanagari");
    expect(breakdown).toHaveProperty("fullIast");
    expect(breakdown).toHaveProperty("words");
    expect(breakdown).toHaveProperty("sentenceMeaning");
    expect(breakdown).toHaveProperty("anvaySentence");
    expect(breakdown).toHaveProperty("sourceRef");
    expect(breakdown).toHaveProperty("hasCompleteAnalysis");
    expect(breakdown).toHaveProperty("coveragePercent");
  });

  it("stores the source reference correctly", () => {
    const breakdown = explainShlokaWordByWord(
      SAMPLE_DEVANAGARI,
      SAMPLE_IAST,
      SAMPLE_MEANING,
      SAMPLE_REF
    );
    expect(breakdown.sourceRef).toBe(SAMPLE_REF);
  });

  it("produces word entries for a known verse", () => {
    const breakdown = explainShlokaWordByWord(
      SAMPLE_DEVANAGARI,
      SAMPLE_IAST,
      SAMPLE_MEANING,
      SAMPLE_REF
    );
    expect(breakdown.words.length).toBeGreaterThan(0);
  });

  it("every word entry has required fields", () => {
    const breakdown = explainShlokaWordByWord(
      SAMPLE_DEVANAGARI,
      SAMPLE_IAST,
      SAMPLE_MEANING,
      SAMPLE_REF
    );
    for (const word of breakdown.words) {
      expect(typeof word.devanagari).toBe("string");
      expect(typeof word.iast).toBe("string");
      expect(typeof word.meaning).toBe("string");
      expect(["high", "partial", "unknown"]).toContain(word.confidence);
      expect(["noun", "verb", "adjective", "pronoun", "particle", "compound", "unknown"]).toContain(
        word.grammaticalRole
      );
    }
  });

  it("coveragePercent is between 0 and 100", () => {
    const breakdown = explainShlokaWordByWord(
      SAMPLE_DEVANAGARI,
      SAMPLE_IAST,
      SAMPLE_MEANING,
      SAMPLE_REF
    );
    expect(breakdown.coveragePercent).toBeGreaterThanOrEqual(0);
    expect(breakdown.coveragePercent).toBeLessThanOrEqual(100);
  });

  it("produces >50% coverage for a verse with known characters", () => {
    // Verse with many known vocabulary words
    const richVerse = "राम लक्ष्मण सीता धर्म कर्म भक्ति";
    const breakdown = explainShlokaWordByWord(richVerse, "rāma lakṣmaṇa sītā dharma karma bhakti", "Test", "Test ref");
    expect(breakdown.coveragePercent).toBeGreaterThan(50);
  });

  it("marks unknown words explicitly", () => {
    // Verse with obscure tokens
    const obscureVerse = "xyzunknown abcobscure";
    const breakdown = explainShlokaWordByWord(obscureVerse, "unknown", "Unknown verse", "Test ref");
    const unknownWords = breakdown.words.filter((w) => w.confidence === "unknown");
    expect(unknownWords.length).toBeGreaterThan(0);
  });
});

describe("formatShlokaBreakdown", () => {
  it("returns a non-empty string", () => {
    const breakdown = explainShlokaWordByWord(
      SAMPLE_DEVANAGARI,
      SAMPLE_IAST,
      SAMPLE_MEANING,
      SAMPLE_REF
    );
    const formatted = formatShlokaBreakdown(breakdown);
    expect(typeof formatted).toBe("string");
    expect(formatted.length).toBeGreaterThan(20);
  });

  it("includes section headers", () => {
    const breakdown = explainShlokaWordByWord(
      SAMPLE_DEVANAGARI,
      SAMPLE_IAST,
      SAMPLE_MEANING,
      SAMPLE_REF
    );
    const formatted = formatShlokaBreakdown(breakdown);
    // Should mention either "Sanskrit", "Word" or similar
    expect(formatted.toLowerCase()).toMatch(/sanskrit|word|shloka/i);
  });

  it("includes source reference", () => {
    const breakdown = explainShlokaWordByWord(
      SAMPLE_DEVANAGARI,
      SAMPLE_IAST,
      SAMPLE_MEANING,
      SAMPLE_REF
    );
    const formatted = formatShlokaBreakdown(breakdown);
    expect(formatted).toContain("Sundara Kanda");
  });
});
