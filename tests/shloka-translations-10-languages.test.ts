import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { GET as shlokasGet } from "../app/api/shlokas/route";
import {
  getShlokaTranslation,
  getSargaShlokaTranslations,
} from "../lib/translation/shlokaTranslator";
import { COMPLETED_LANGUAGE_CODES } from "../lib/i18n/languages";

const SCRIPT_REGEX: Record<string, RegExp> = {
  en: /[A-Za-z]/,
  te: /[\u0C00-\u0C7F]/,
  hi: /[\u0900-\u097F]/,
  ta: /[\u0B80-\u0BFF]/,
  kn: /[\u0C80-\u0CFF]/,
  bn: /[\u0980-\u09FF]/,
  mr: /[\u0900-\u097F]/,
  gu: /[\u0A80-\u0AFF]/,
  ml: /[\u0D00-\u0D7F]/,
  pa: /[\u0A00-\u0A7F]/,
};

const KANDA_SLUGS = [
  "1_bala-kanda.json",
  "2_ayodhya-kanda.json",
  "3_aranya-kanda.json",
  "4_kishkindha-kanda.json",
  "5_sundara-kanda.json",
  "6_yuddha-kanda.json",
  "7_uttara-kanda.json",
];

describe("Shloka-by-Shloka Translation Architecture (7 Kandas x 10 Languages)", () => {
  it("stores per-Kanda translation packs for all 7 Kandas and all 10 completed languages", () => {
    for (const lang of COMPLETED_LANGUAGE_CODES) {
      for (const fileName of KANDA_SLUGS) {
        const p = path.join(process.cwd(), "data", "shloka-translations", lang, fileName);
        expect(fs.existsSync(p), `Missing ${lang}/${fileName}`).toBe(true);
      }
    }
  });

  it("returns exact-coordinate approved translations in native scripts across all 10 languages", () => {
    // 1.1.1 and 4.66.7 are verified direct_translation entries across all 10 languages
    for (const lang of COMPLETED_LANGUAGE_CODES) {
      const res = getShlokaTranslation(4, 66, 7, lang);
      expect(res.available).toBe(true);
      expect(res.classification).toBe("direct_translation");
      expect(res.status).toBe("approved");
      expect(res.reviewed).toBe(true);
      expect(res.language).toBe(lang);
      expect(res.source).not.toContain("undefined");
      expect(res.provenance?.sourceFile).toBe(`data/translations/${lang}_authoring.json`);
      expect(res.provenance?.sourceReference).toContain("INC_001");
      expect(res.translation.length).toBeGreaterThan(10);
      expect(res.translation).toMatch(SCRIPT_REGEX[lang]);
    }

    // 5.13.52 was reclassified in Phase 5 as explanatory_meaning (omits first half-verse)
    const exp = getShlokaTranslation(5, 13, 52, "en");
    expect(exp.available).toBe(false);
    expect(exp.classification).toBe("explanatory_meaning");
    expect(exp.status).toBe("explanatory_only");
    expect(exp.explanatoryAvailable).toBe(true);
    expect(exp.explanatoryMeaning.length).toBeGreaterThan(10);

    // 7.36.47 & 5.15.40 are explanatory meanings from FACTUAL_EVENTS_KNOWLEDGE_BASE (NOT approved direct translations)
    for (const lang of ["en", "te"] as const) {
      const r1 = getShlokaTranslation(7, 36, 47, lang);
      const r2 = getShlokaTranslation(5, 15, 40, lang);
      expect(r1.available).toBe(false);
      expect(r1.status).toBe("explanatory_only");
      expect(r1.classification).toBe("explanatory_meaning");
      expect(r1.explanatoryAvailable).toBe(true);
      expect(r1.explanatoryMeaning.length).toBeGreaterThan(10);
      expect(r1.provenance?.sourceReference).toBe("EVT_FACT_HANUMAN_EDUCATION");

      expect(r2.available).toBe(false);
      expect(r2.status).toBe("explanatory_only");
      expect(r2.classification).toBe("explanatory_meaning");
      expect(r2.explanatoryAvailable).toBe(true);
      expect(r2.explanatoryMeaning.length).toBeGreaterThan(10);
      expect(r2.provenance?.sourceReference).toBe("EVT_FACT_SITA_DISCOVERY");
    }
    expect(getShlokaTranslation(7, 36, 47, "hi").available).toBe(false);
    expect(getShlokaTranslation(7, 36, 47, "hi").explanatoryAvailable).toBe(false);

    // Mismatched verse 2.100.58 was downgraded to unverified / pending_review
    const mismatched = getShlokaTranslation(2, 100, 58, "en");
    expect(mismatched.available).toBe(false);
    expect(mismatched.classification).toBe("unverified");
    expect(mismatched.status).toBe("pending_review");
    expect(mismatched.reviewed).toBe(false);
  });

  it("preserves all 61 duplicate coordinates (26 Aranya distinct, 35 Kishkindha identical) without discarding", () => {
    const aranyaPack = JSON.parse(
      fs.readFileSync(
        path.join(process.cwd(), "data", "shloka-translations", "en", "3_aranya-kanda.json"),
        "utf-8"
      )
    );
    const kishPack = JSON.parse(
      fs.readFileSync(
        path.join(process.cwd(), "data", "shloka-translations", "en", "4_kishkindha-kanda.json"),
        "utf-8"
      )
    );
    expect(aranyaPack.totalSourceRows).toBe(2447);
    expect(aranyaPack.totalUniqueCoordinates).toBe(2421);
    expect(aranyaPack.duplicateOccurrencesCount).toBe(26);
    expect(aranyaPack.duplicateOccurrences["3.34.1#2"].identicalToPrimary).toBe(false);
    expect(aranyaPack.duplicateOccurrences["3.34.1#2"].originalSanskrit).not.toBe(
      aranyaPack.records["3.34.1"].originalSanskrit
    );

    expect(kishPack.totalSourceRows).toBe(2369);
    expect(kishPack.totalUniqueCoordinates).toBe(2334);
    expect(kishPack.duplicateOccurrencesCount).toBe(35);

    const dupLookup = getShlokaTranslation(3, 34, 1, "en", 2);
    expect(dupLookup.available).toBe(false);
    expect(dupLookup.status).toBe("translation_unavailable");
  });

  it("handles missing translations honestly without English fallback leakage", () => {
    // 1.1.2 has no verified local translation in any language
    const enRes = getShlokaTranslation(1, 1, 2, "en");
    expect(enRes.available).toBe(false);
    expect(enRes.status).toBe("translation_unavailable");
    expect(enRes.translation).toBe("");

    for (const lang of COMPLETED_LANGUAGE_CODES) {
      if (lang === "en") continue;
      const res = getShlokaTranslation(1, 1, 2, lang);
      expect(res.available).toBe(false);
      expect(res.status).toBe("translation_unavailable");
      expect(res.reviewed).toBe(false);
      expect(res.translation).toBe("");
    }
  });

  it("preserves original Sanskrit verbatim from data/ValmikiRamayana/ with zero missing coordinates", () => {
    const balaRaw = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "data", "ValmikiRamayana", "1_balakanda.json"), "utf-8")
    ) as Array<{ sarg: string | number; shloka: string | number; text: string }>;
    const balaPack = JSON.parse(
      fs.readFileSync(
        path.join(process.cwd(), "data", "shloka-translations", "te", "1_bala-kanda.json"),
        "utf-8"
      )
    );

    expect(Object.keys(balaPack.records).length).toBe(2173);
    for (const row of balaRaw.slice(0, 50)) {
      const coord = `1.${row.sarg}.${row.shloka}`;
      expect(balaPack.records[coord]).toBeDefined();
      expect(balaPack.records[coord].originalSanskrit).toBe(row.text);
    }
  });

  it("serves exact-coordinate translations via GET /api/shlokas?lang=... and loads Sargas fast", async () => {
    const t0 = Date.now();
    const sargaMap = getSargaShlokaTranslations(5, 13, "ta");
    const elapsed = Date.now() - t0;
    expect(Object.keys(sargaMap).length).toBeGreaterThan(50);
    expect(sargaMap["5.13.58"]?.available).toBe(true);
    expect(sargaMap["5.13.58"]?.classification).toBe("direct_translation");
    expect(elapsed).toBeLessThan(1000);

    const req = new NextRequest(
      "http://localhost:3000/api/shlokas?kanda=5&sarga=13&shloka=58&lang=gu"
    );
    const res = await shlokasGet(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.language).toBe("gu");
    expect(data.localizedTranslation.available).toBe(true);
    expect(data.localizedTranslation.classification).toBe("direct_translation");
    expect(data.localizedTranslation.translation).toMatch(SCRIPT_REGEX.gu);
  });

  it("generates honest coverage reports for all 10 languages without inflating counts", () => {
    const auditPath = path.join(
      process.cwd(),
      "reports",
      "full_shloka_translation_source_audit.json"
    );
    const fullPath = path.join(
      process.cwd(),
      "reports",
      "full_shloka_translation_coverage_10_languages.json"
    );
    expect(fs.existsSync(auditPath)).toBe(true);
    expect(fs.existsSync(fullPath)).toBe(true);

    const full = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    expect(full.totalLanguages).toBe(10);
    expect(full.totalSourceShlokas).toBe(22742);
    expect(full.totalUniqueCoordinates).toBe(22681);

    for (const lang of COMPLETED_LANGUAGE_CODES) {
      const rPath = path.join(
        process.cwd(),
        "reports",
        `shloka_translation_coverage_${lang}.json`
      );
      expect(fs.existsSync(rPath), `Missing coverage report for ${lang}`).toBe(true);
      const r = JSON.parse(fs.readFileSync(rPath, "utf-8"));
      expect(r.totalSourceShlokas).toBe(22742);
      expect(r.totalUniqueCoordinates).toBe(22681);
      expect(r.missingCoordinates).toBe(0);
      expect(r.approvedTranslations).toBe(56);
      const expectedExplanatory = lang === "en" || lang === "te" ? 16 : 14;
      expect(r.explanatoryMeaningsCount + r.summariesCount).toBe(expectedExplanatory);
      expect(r.unverifiedPendingReview).toBe(7);
      expect(r.unavailableTranslations).toBe(22681 - 56 - expectedExplanatory - 7);
      expect(r.missingProvenanceCount).toBe(0);
      expect(r.perKandaCoverage).toHaveLength(7);
    }
  });
});
