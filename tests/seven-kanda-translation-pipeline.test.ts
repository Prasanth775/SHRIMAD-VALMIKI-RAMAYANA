import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  SEVEN_KANDA_SPECS,
  computeBaselineSevenKandaHashes,
  validateBilingualShlokaRecord,
  runSevenKandaBatchPipeline,
  type BilingualShlokaRecord,
} from "../lib/translation/batch-pipeline";
import { generateSevenKandaCompletionAudit } from "../lib/translation/completion-audit";

describe("Seven-Kanda English & Telugu Translation Batch Pipeline & Completion Audit", () => {
  it("processes all 7 Kandas in batches, preserves original SHA-256 hashes, and generates completion audit", () => {
    const baseline = computeBaselineSevenKandaHashes();
    expect(Object.keys(baseline)).toHaveLength(7);

    const manifest = runSevenKandaBatchPipeline({
      batchSize: 500,
      resume: false,
    });

    expect(manifest.totalRawRecords).toBe(22742);
    expect(manifest.totalUniqueCoordinates).toBe(22681);
    expect(manifest.totalProcessedRecords).toBe(22742);
    expect(manifest.failedRecords).toHaveLength(0);

    for (const spec of SEVEN_KANDA_SPECS) {
      expect(manifest.kandaStats[spec.kandaNumber]).toBeDefined();
      expect(manifest.finalHashes[spec.sourceFile]).toBe(baseline[spec.sourceFile]);
    }

    const audit = generateSevenKandaCompletionAudit(manifest);
    expect(audit.A_originalSourceRecordCounts.totalRawRecords).toBe(22742);
    expect(audit.B_uniqueCanonicalCoordinateCount.totalUniqueCoordinates).toBe(22681);
    expect(audit.M_sha256Comparison.allSevenMatchBaseline).toBe(true);
    expect(audit.F_approvedTranslationCounts.englishApproved).toBe(56);
    expect(audit.F_approvedTranslationCounts.teluguApproved).toBe(56);
    expect(audit.H_unavailableTranslationCounts.englishUnavailable).toBeGreaterThan(22000);
    expect(fs.existsSync(path.join(process.cwd(), "reports", "seven_kanda_translation_audit.json"))).toBe(true);
    expect(fs.existsSync(path.join(process.cwd(), "reports", "seven_kanda_translation_audit.md"))).toBe(true);
  }, 60000);

  it("validates English/Telugu script rules, placeholder rejection, and Sanskrit preservation", () => {
    const validRec: BilingualShlokaRecord = {
      kanda: "Bala Kanda",
      kanda_number: 1,
      sarga: 1,
      shloka: 1,
      coordinate: "1.1.1",
      occurrence_index: 1,
      original_sanskrit: "तपः स्वाध्याय निरतम्",
      english_translation: "Engaged in austerity and Vedic study, Valmiki asked Narada.",
      telugu_translation: "తపస్సు మరియు వేదాధ్యయనంలో నిమగ్నమైన వాల్మీకి నారదుని అడిగారు.",
      english_status: "approved",
      telugu_status: "approved",
      translation_method: "local_verified_shloka_pack",
      review_status: "approved",
      source_hash: "abc",
      created_at: new Date().toISOString(),
      validation_flags: [],
    };
    expect(validateBilingualShlokaRecord(validRec, "तपः स्वाध्याय निरतम्").valid).toBe(true);

    // Reject English copied into Telugu
    const engInTe: BilingualShlokaRecord = {
      ...validRec,
      telugu_translation: "Engaged in austerity and Vedic study.",
    };
    const res1 = validateBilingualShlokaRecord(engInTe, "तपः स्वाध्याय निरतम्");
    expect(res1.valid).toBe(false);
    expect(res1.flags).toContain("NON_TELUGU_SCRIPT_IN_TELUGU");

    // Reject modified Sanskrit
    const modSk = validateBilingualShlokaRecord(validRec, "different");
    expect(modSk.valid).toBe(false);
    expect(modSk.flags).toContain("SANSKRIT_MODIFIED");

    // Reject placeholder marked as translated
    const placeholderRec: BilingualShlokaRecord = {
      ...validRec,
      english_translation: "Translation Unavailable",
    };
    expect(validateBilingualShlokaRecord(placeholderRec, "तपः स्वाध्याय निरतम्").flags).toContain(
      "EMPTY_OR_PLACEHOLDER_ENGLISH"
    );
  });

  it("supports batch interruption, resume without duplicates, and transient failure retry", () => {
    const tmpRoot = path.join(process.cwd(), ".tmp-pipeline-test");
    try {
      fs.mkdirSync(path.join(tmpRoot, "data", "ValmikiRamayana"), { recursive: true });
      fs.mkdirSync(path.join(tmpRoot, "data", "shloka-translations", "en"), { recursive: true });
      fs.mkdirSync(path.join(tmpRoot, "data", "shloka-translations", "te"), { recursive: true });

      // Copy the 7 original files read-only into tmpRoot
      for (const spec of SEVEN_KANDA_SPECS) {
        fs.copyFileSync(
          path.join(process.cwd(), "data", "ValmikiRamayana", spec.sourceFile),
          path.join(tmpRoot, "data", "ValmikiRamayana", spec.sourceFile)
        );
      }

      // 1. Run interrupted after 5 records with a simulated transient failure at 1.1.3
      const partial = runSevenKandaBatchPipeline({
        rootDir: tmpRoot,
        batchSize: 2,
        resume: false,
        maxRecords: 5,
        maxRetries: 2,
        simulateTransientFailureAtCoord: "1.1.3",
      });
      expect(partial.lastCompletedCoordinate).toBe("1.1.5");
      expect(partial.failedRecords).toHaveLength(0); // Recovered via retry!

      // 2. Resume from 1.1.5 -> 1.1.10 without duplicating 1.1.1..1.1.5
      const resumed = runSevenKandaBatchPipeline({
        rootDir: tmpRoot,
        batchSize: 2,
        resume: true,
        maxRecords: 5,
      });
      expect(resumed.lastCompletedCoordinate).toBe("1.1.10");
      const pack = JSON.parse(
        fs.readFileSync(
          path.join(tmpRoot, "data", "shloka-translations", "bilingual", "1_bala-kanda.json"),
          "utf-8"
        )
      );
      expect(Object.keys(pack.records)).toHaveLength(10);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  }, 30000);

  it("integrates bilingual English & Telugu translation panels and status badges in ShlokaDetailClient", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "components", "ShlokaDetailClient.tsx"),
      "utf-8"
    );
    expect(src).toContain("shloka-bilingual-panels");
    expect(src).toContain("shloka-${bLang}-panel");
    expect(src).toContain("translate-en-btn");
    expect(src).toContain("translate-te-btn");
    expect(src).toContain("onDemandResults");
    expect(src).toContain('t("daily.translationUnavailable")');
  });
});
