import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { POST as translatePost } from "../app/api/shlokas/translate/route";
import { translateSingleShlokaOnDemand } from "../lib/translation/hybrid-translator";
import {
  computeSanskritSourceHash,
  getCachedShlokaTranslation,
  invalidateCachedShlokaTranslation,
  setCachedShlokaTranslation,
} from "../lib/translation/shloka-cache";
import { translateSanskritOfflineNlp } from "../lib/translation/local-sanskrit-nlp";
import { lookupVerifiedShloka } from "../lib/grounding/shloka-verification-engine";

function makeTempCachePath(name: string): string {
  const dir = path.join(process.cwd(), ".tmp-hybrid-cache");
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, `${name}.json`);
}

describe("100% Local On-Demand Sanskrit Translation System", () => {
  it("preserves original Sanskrit text across all seven Kandas with zero external network calls", async () => {
    const cachePath = makeTempCachePath("p1");
    const origFetch = globalThis.fetch;
    let networkAttempted = false;
    globalThis.fetch = (async () => {
      networkAttempted = true;
      throw new Error("External network requests are forbidden");
    }) as any;

    try {
      const coords: Array<[number, number, number]> = [
        [1, 1, 1],
        [2, 19, 22],
        [3, 37, 2],
        [4, 66, 7],
        [5, 13, 52],
        [6, 18, 3],
        [7, 49, 1],
      ];
      for (const [k, s, sh] of coords) {
        const expected = lookupVerifiedShloka(k, s, sh);
        expect(expected).not.toBeNull();
        const res = await translateSingleShlokaOnDemand({
          kanda: k,
          sarga: s,
          shloka: sh,
          targetLang: "en",
          cachePath,
        });
        expect(res.ok).toBe(true);
        expect(res.record?.originalSanskrit).toBe(expected!.originalSanskrit);
      }
      expect(networkAttempted).toBe(false);
    } finally {
      globalThis.fetch = origFetch;
      fs.rmSync(path.dirname(cachePath), { recursive: true, force: true });
    }
  });

  it("only translates selected shloka on explicit English/Telugu button click (no auto-translate)", () => {
    const uiSrc = fs.readFileSync(
      path.join(process.cwd(), "components", "ShlokaDetailClient.tsx"),
      "utf-8"
    );
    expect(uiSrc).toContain('data-testid="translate-en-btn"');
    expect(uiSrc).toContain('data-testid="translate-te-btn"');
    expect(uiSrc).toContain("handleOnDemandTranslate(active.shlokaNumber");
    expect(uiSrc).not.toContain('void loadLang("en"');
    expect(uiSrc).not.toContain('void loadLang("te"');
  });

  it("reuses existing approved translations for English and Telugu independently", async () => {
    const cachePath = makeTempCachePath("p5");
    try {
      const en = await translateSingleShlokaOnDemand({
        kanda: 1,
        sarga: 2,
        shloka: 15,
        targetLang: "en",
        cachePath,
      });
      const te = await translateSingleShlokaOnDemand({
        kanda: 1,
        sarga: 2,
        shloka: 15,
        targetLang: "te",
        cachePath,
      });
      expect(en.record?.status).toBe("approved");
      expect(te.record?.status).toBe("approved");
      expect(en.record?.provider).toBe("local_verified_corpus");
      expect(te.record?.provider).toBe("local_verified_corpus");
    } finally {
      fs.rmSync(path.dirname(cachePath), { recursive: true, force: true });
    }
  });

  it("caches EN and TE separately, prevents cross-coordinate bleed, and invalidates cleanly", () => {
    const cachePath = makeTempCachePath("p6");
    try {
      const hashA = computeSanskritSourceHash("धर्मः सत्यम्");
      const hashB = computeSanskritSourceHash("वनम् रामः");
      setCachedShlokaTranslation(
        {
          kanda: "Bala Kanda",
          kandaNumber: 1,
          sarga: 1,
          shloka: 5,
          coordinate: "1.1.5",
          originalSanskrit: "धर्मः सत्यम्",
          sourceHash: hashA,
          targetLanguage: "en",
          translationText: "Dharma and truth.",
          provider: "local_sanskrit_nlp",
          providerVersion: "local-nlp-v1",
          status: "pending_review",
          generatedAt: new Date().toISOString(),
          reviewInfo: { requiresHumanReview: true, note: "Pending review" },
        },
        cachePath
      );

      expect(
        getCachedShlokaTranslation(
          { coordinate: "1.1.5", sourceHash: hashB, targetLanguage: "en" },
          cachePath
        )
      ).toBeNull();
      expect(
        getCachedShlokaTranslation(
          { coordinate: "1.1.6", sourceHash: hashA, targetLanguage: "en" },
          cachePath
        )
      ).toBeNull();
      expect(
        getCachedShlokaTranslation(
          { coordinate: "1.1.5", sourceHash: hashA, targetLanguage: "te" },
          cachePath
        )
      ).toBeNull();
      expect(
        getCachedShlokaTranslation(
          { coordinate: "1.1.5", sourceHash: hashA, targetLanguage: "en" },
          cachePath
        )?.translationText
      ).toBe("Dharma and truth.");

      expect(invalidateCachedShlokaTranslation({ coordinate: "1.1.5" }, cachePath)).toBe(1);
    } finally {
      fs.rmSync(path.dirname(cachePath), { recursive: true, force: true });
    }
  });

  it("handles known and unknown Sanskrit words honestly without fabricating meanings", async () => {
    const partialEn = translateSanskritOfflineNlp("धर्मः सत्यम् अज्ञातपदम्", "en");
    expect(partialEn.status).toBe("partial");
    expect(partialEn.translationText).toContain("Complete English sentence translation is not yet available.");
    expect(partialEn.resolvedWords.length).toBeGreaterThan(0);
    expect(partialEn.unresolvedWords).toContain("अज्ञातपदम्");

    const partialTe = translateSanskritOfflineNlp("धर्मः सत्यम् अज्ञातपदम्", "te");
    expect(partialTe.status).toBe("partial");
    expect(partialTe.translationText).toContain("పూర్తి తెలుగు వాక్య అనువాదం ఇంకా అందుబాటులో లేదు.");
    expect(partialTe.resolvedWords.length).toBeGreaterThan(0);

    const unknownOnly = translateSanskritOfflineNlp("अज्ञातपदम् किञ्चित्", "te");
    expect(unknownOnly.status).toBe("unavailable");

    const cachePath = makeTempCachePath("p10");
    try {
      const unapprovedRes = await translateSingleShlokaOnDemand({
        kanda: 1,
        sarga: 1,
        shloka: 3,
        targetLang: "en",
        cachePath,
      });
      expect(unapprovedRes.ok).toBe(true);
      expect(["partial", "unavailable", "pending_review"]).toContain(unapprovedRes.record?.status);
      expect(unapprovedRes.record?.status).not.toBe("approved");
    } finally {
      fs.rmSync(path.dirname(cachePath), { recursive: true, force: true });
    }
  });

  it("contains zero external translation providers, API keys, or external endpoints in code", () => {
    expect(fs.existsSync(path.join(process.cwd(), "lib", "translation", "online-provider.ts"))).toBe(
      false
    );

    const filesToCheck = [
      "lib/translation/hybrid-translator.ts",
      "lib/translation/local-sanskrit-nlp.ts",
      "lib/translation/shloka-cache.ts",
      "app/api/shlokas/translate/route.ts",
      "components/ShlokaDetailClient.tsx",
    ];
    for (const rel of filesToCheck) {
      const src = fs.readFileSync(path.join(process.cwd(), rel), "utf-8");
      expect(src).not.toContain("GOOGLE_TRANSLATE_API_KEY");
      expect(src).not.toContain("translation.googleapis.com");
      expect(src).not.toContain("GoogleCloudTranslateProvider");
      expect(src).not.toContain("online-provider");
    }
  });

  it("serves POST /api/shlokas/translate locally", async () => {
    const req = new NextRequest("http://localhost:3000/api/shlokas/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kanda: 1, sarga: 2, shloka: 15, targetLang: "te" }),
    });
    const res = await translatePost(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.translation.status).toBe("approved");
    expect(json.translation.provider).toBe("local_verified_corpus");
  });
});
