import { describe, it, expect } from "vitest";
import {
  lookupVerifiedShloka,
  listSargaShlokas,
  verifyShlokaAndTranslation,
} from "../lib/grounding/shloka-verification-engine";

describe("Phase 7 — Shloka and Translation Verification Engine", () => {
  it("looks up verified Shlokas and Sarga lists directly from the 7 Kandas", () => {
    const shloka = lookupVerifiedShloka(1, 22, 12, {
      englishTranslation: "Viswamitra imparts Bala and Atibala to Rama.",
    });
    expect(shloka).not.toBeNull();
    expect(shloka!.kandaName).toBe("Bala Kanda");
    expect(shloka!.devanagari.length).toBeGreaterThan(10);
    expect(shloka!.iast.length).toBeGreaterThan(10);
    expect(shloka!.teluguMeaning).toBe("Unavailable in local source");

    const sargaList = listSargaShlokas(5, 13);
    expect(sargaList.length).toBeGreaterThan(20);
  });

  it("separates citation existence from story relevance and rejects combined or fabricated verses", () => {
    const real = lookupVerifiedShloka(5, 13, 52)!;

    // Exists in corpus, but storyRelevancePassed = false -> overallExistenceVerified = true, overallFullyVerified = false
    const existOnly = verifyShlokaAndTranslation({
      citationRef: "5.13.52",
      claimedSanskrit: real.devanagari,
      englishTranslation: "Hanuman resolves to overcome despair and continue searching.",
      storyRelevancePassed: false,
    });
    expect(existOnly.overallExistenceVerified).toBe(true);
    expect(existOnly.overallFullyVerified).toBe(false);

    // Rejects fabricated Sanskrit text
    const fakeSanskrit = verifyShlokaAndTranslation({
      citationRef: "5.13.52",
      claimedSanskrit: "असत्यं कल्पितं वाक्यं न कदापि विद्यते",
      englishTranslation: "Fabricated verse translation.",
      storyRelevancePassed: true,
    });
    expect(fakeSanskrit.originalSanskritIntegrity).toBe(false);
    expect(fakeSanskrit.overallFullyVerified).toBe(false);

    // Rejects silently combined multiple Shlokas
    const combined = verifyShlokaAndTranslation({
      citationRef: "5.13.52, 5.13.53",
      claimedSanskrit: real.devanagari,
      englishTranslation: "Combined shloka translation.",
      storyRelevancePassed: true,
    });
    expect(combined.citationIntegrity).toBe(false);
    expect(combined.overallFullyVerified).toBe(false);
  });
});
