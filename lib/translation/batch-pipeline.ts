import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export type AllowedTranslationStatus =
  | "pending"
  | "translated"
  | "pending_review"
  | "approved"
  | "needs_correction"
  | "unavailable";

export interface KandaSourceSpec {
  kandaNumber: number;
  kandaName: string;
  slug: string;
  sourceFile: string;
}

export const SEVEN_KANDA_SPECS: KandaSourceSpec[] = [
  { kandaNumber: 1, kandaName: "Bala Kanda", slug: "bala-kanda", sourceFile: "1_balakanda.json" },
  { kandaNumber: 2, kandaName: "Ayodhya Kanda", slug: "ayodhya-kanda", sourceFile: "2_ayodhyakanda.json" },
  { kandaNumber: 3, kandaName: "Aranya Kanda", slug: "aranya-kanda", sourceFile: "3_aranyakanda.json" },
  { kandaNumber: 4, kandaName: "Kishkindha Kanda", slug: "kishkindha-kanda", sourceFile: "4_kishkindhakanda.json" },
  { kandaNumber: 5, kandaName: "Sundara Kanda", slug: "sundara-kanda", sourceFile: "5_sundarakanda.json" },
  { kandaNumber: 6, kandaName: "Yuddha Kanda", slug: "yuddha-kanda", sourceFile: "6_yudhhakanda.json" },
  { kandaNumber: 7, kandaName: "Uttara Kanda", slug: "uttara-kanda", sourceFile: "7_uttarakanda.json" },
];

export interface BilingualShlokaRecord {
  kanda: string;
  kanda_number: number;
  sarga: number;
  shloka: number;
  coordinate: string;
  occurrence_index: number;
  original_sanskrit: string;
  english_translation: string;
  telugu_translation: string;
  english_status: AllowedTranslationStatus;
  telugu_status: AllowedTranslationStatus;
  translation_method: string;
  review_status: string;
  source_hash: string;
  created_at: string;
  validation_flags: string[];
}

export interface KandaProgressStats {
  kandaNumber: number;
  kandaName: string;
  rawRecords: number;
  uniqueCoordinates: number;
  duplicateOccurrences: number;
  sargaCount: number;
  englishTranslated: number;
  englishApproved: number;
  englishPendingReview: number;
  englishUnavailable: number;
  teluguTranslated: number;
  teluguApproved: number;
  teluguPendingReview: number;
  teluguUnavailable: number;
  bothTranslated: number;
  bothApproved: number;
  failedCount: number;
}

export interface TranslationPipelineManifest {
  schemaVersion: number;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
  batchSize: number;
  lastCompletedCoordinate: string | null;
  totalProcessedRecords: number;
  totalRawRecords: number;
  totalUniqueCoordinates: number;
  baselineHashes: Record<string, string>;
  finalHashes: Record<string, string>;
  kandaStats: Record<number, KandaProgressStats>;
  reviewQueueCoordinates: string[];
  failedRecords: Array<{ coordinate: string; attempts: number; error: string }>;
  localEngineLimitation: string;
}

const TELUGU_SCRIPT_RE = /[\u0C00-\u0C7F]/;
const LATIN_LETTER_RE = /[A-Za-z]/;
const PLACEHOLDER_RE =
  /^(translation unavailable|unavailable|pending|todo|tbd|n\/a|placeholder|not available|అందుబాటులో లేదు)$/i;

export function sha256Buffer(buf: Buffer): string {
  return crypto.createHash("sha256").update(buf).digest("hex").toUpperCase();
}

export function sha256Text(text: string): string {
  return crypto.createHash("sha256").update(text, "utf-8").digest("hex").toUpperCase();
}

export function computeBaselineSevenKandaHashes(
  rootDir = process.cwd()
): Record<string, string> {
  const hashes: Record<string, string> = {};
  for (const spec of SEVEN_KANDA_SPECS) {
    const filePath = path.join(rootDir, "data", "ValmikiRamayana", spec.sourceFile);
    const buf = fs.readFileSync(filePath);
    hashes[spec.sourceFile] = sha256Buffer(buf);
  }
  return hashes;
}

export function validateBilingualShlokaRecord(
  rec: BilingualShlokaRecord,
  expectedOriginalSanskrit: string
): { valid: boolean; flags: string[] } {
  const flags: string[] = [];

  if (!rec.original_sanskrit || !rec.original_sanskrit.trim()) {
    flags.push("EMPTY_SANSKRIT");
  }
  if (rec.original_sanskrit !== expectedOriginalSanskrit) {
    flags.push("SANSKRIT_MODIFIED");
  }
  if (!Number.isInteger(rec.kanda_number) || rec.kanda_number < 1 || rec.kanda_number > 7) {
    flags.push("INVALID_KANDA");
  }
  if (!Number.isInteger(rec.sarga) || rec.sarga < 1) {
    flags.push("INVALID_SARGA");
  }
  if (!Number.isInteger(rec.shloka) || rec.shloka < 1) {
    flags.push("INVALID_SHLOKA");
  }

  const enText = (rec.english_translation || "").trim();
  const teText = (rec.telugu_translation || "").trim();

  if (rec.english_status !== "unavailable") {
    if (!enText || PLACEHOLDER_RE.test(enText)) {
      flags.push("EMPTY_OR_PLACEHOLDER_ENGLISH");
    } else {
      if (TELUGU_SCRIPT_RE.test(enText) && !LATIN_LETTER_RE.test(enText)) {
        flags.push("TELUGU_COPIED_INTO_ENGLISH");
      }
      if (!LATIN_LETTER_RE.test(enText)) {
        flags.push("NON_ENGLISH_CHARACTERS");
      }
      if (enText.length < 12) {
        flags.push("TRUNCATED_ENGLISH");
      }
    }
  }

  if (rec.telugu_status !== "unavailable") {
    if (!teText || PLACEHOLDER_RE.test(teText)) {
      flags.push("EMPTY_OR_PLACEHOLDER_TELUGU");
    } else {
      if (!TELUGU_SCRIPT_RE.test(teText)) {
        flags.push("NON_TELUGU_SCRIPT_IN_TELUGU");
      }
      if (LATIN_LETTER_RE.test(teText) && !TELUGU_SCRIPT_RE.test(teText)) {
        flags.push("ENGLISH_COPIED_INTO_TELUGU");
      }
      if (teText.length < 8) {
        flags.push("TRUNCATED_TELUGU");
      }
    }
  }

  return { valid: flags.length === 0, flags };
}

function mapPackStatusToAllowed(
  packStatus: string | undefined,
  text: string
): AllowedTranslationStatus {
  const clean = (text || "").trim();
  if (!clean || PLACEHOLDER_RE.test(clean)) return "unavailable";
  if (packStatus === "approved") return "approved";
  if (packStatus === "explanatory_only" || packStatus === "pending_review") {
    return "pending_review";
  }
  return "unavailable";
}

export interface BatchPipelineOptions {
  rootDir?: string;
  batchSize?: number;
  resume?: boolean;
  maxRecords?: number;
  maxRetries?: number;
  simulateTransientFailureAtCoord?: string;
}

export function runSevenKandaBatchPipeline(
  options: BatchPipelineOptions = {}
): TranslationPipelineManifest {
  const rootDir = options.rootDir || process.cwd();
  const batchSize = Math.max(1, options.batchSize ?? 250);
  const resume = options.resume !== false;
  const maxRetries = options.maxRetries ?? 2;

  const bilingualDir = path.join(rootDir, "data", "shloka-translations", "bilingual");
  const reportsDir = path.join(rootDir, "reports");
  fs.mkdirSync(bilingualDir, { recursive: true });
  fs.mkdirSync(reportsDir, { recursive: true });

  const manifestPath = path.join(reportsDir, "translation_pipeline_manifest.json");
  const baselineHashes = computeBaselineSevenKandaHashes(rootDir);

  let existingManifest: TranslationPipelineManifest | null = null;
  if (resume && fs.existsSync(manifestPath)) {
    try {
      existingManifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
    } catch {
      existingManifest = null;
    }
  }

  const manifest: TranslationPipelineManifest = {
    schemaVersion: 1,
    startedAt: existingManifest?.startedAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    completedAt: null,
    batchSize,
    lastCompletedCoordinate: existingManifest?.lastCompletedCoordinate || null,
    totalProcessedRecords: 0,
    totalRawRecords: 0,
    totalUniqueCoordinates: 0,
    baselineHashes,
    finalHashes: {},
    kandaStats: {},
    reviewQueueCoordinates: [],
    failedRecords: [],
    localEngineLimitation:
      "No local Sanskrit-to-English or Sanskrit-to-Telugu sentence translation model/engine exists in the project; existing verified local packs (56 approved, 16 explanatory_only, 7 pending_review) are preserved without fabrication, and remaining un-translated shlokas are explicitly marked unavailable.",
  };

  let simulatedOnce = false;
  let processedInThisRun = 0;

  for (const spec of SEVEN_KANDA_SPECS) {
    const srcPath = path.join(rootDir, "data", "ValmikiRamayana", spec.sourceFile);
    const rawRows = JSON.parse(fs.readFileSync(srcPath, "utf-8")) as Array<{
      kaanda: string;
      sarg: number;
      shloka: number;
      text: string;
    }>;

    const enPackPath = path.join(
      rootDir,
      "data",
      "shloka-translations",
      "en",
      `${spec.kandaNumber}_${spec.slug}.json`
    );
    const tePackPath = path.join(
      rootDir,
      "data",
      "shloka-translations",
      "te",
      `${spec.kandaNumber}_${spec.slug}.json`
    );
    const enPack = fs.existsSync(enPackPath)
      ? JSON.parse(fs.readFileSync(enPackPath, "utf-8"))
      : { records: {}, duplicateOccurrences: {} };
    const tePack = fs.existsSync(tePackPath)
      ? JSON.parse(fs.readFileSync(tePackPath, "utf-8"))
      : { records: {}, duplicateOccurrences: {} };

    const outPath = path.join(bilingualDir, `${spec.kandaNumber}_${spec.slug}.json`);
    const existingOut: Record<string, BilingualShlokaRecord> =
      resume && fs.existsSync(outPath)
        ? JSON.parse(fs.readFileSync(outPath, "utf-8")).records || {}
        : {};

    const seenCoords = new Map<string, number>();
    const sargaSet = new Set<number>();
    let duplicateCount = 0;

    const stats: KandaProgressStats = {
      kandaNumber: spec.kandaNumber,
      kandaName: spec.kandaName,
      rawRecords: rawRows.length,
      uniqueCoordinates: 0,
      duplicateOccurrences: 0,
      sargaCount: 0,
      englishTranslated: 0,
      englishApproved: 0,
      englishPendingReview: 0,
      englishUnavailable: 0,
      teluguTranslated: 0,
      teluguApproved: 0,
      teluguPendingReview: 0,
      teluguUnavailable: 0,
      bothTranslated: 0,
      bothApproved: 0,
      failedCount: 0,
    };

    const batchRecords: Record<string, BilingualShlokaRecord> = { ...existingOut };

    for (let i = 0; i < rawRows.length; i++) {
      const row = rawRows[i];
      const sarga = Number(row.sarg);
      const shloka = Number(row.shloka);
      sargaSet.add(sarga);

      const baseCoord = `${spec.kandaNumber}.${sarga}.${shloka}`;
      const occ = (seenCoords.get(baseCoord) || 0) + 1;
      seenCoords.set(baseCoord, occ);
      if (occ > 1) duplicateCount++;

      const storageKey = occ > 1 ? `${baseCoord}#${occ}` : baseCoord;

      // Resume: preserve existing approved or already-processed record for this storageKey
      if (resume && batchRecords[storageKey] && batchRecords[storageKey].source_hash === sha256Text(`${baseCoord}|${row.text}`)) {
        const rec = batchRecords[storageKey];
        if (rec.english_status === "approved") stats.englishApproved++;
        if (rec.english_status === "pending_review") stats.englishPendingReview++;
        if (rec.english_status === "unavailable") stats.englishUnavailable++;
        if (rec.english_status !== "unavailable") stats.englishTranslated++;
        if (rec.telugu_status === "approved") stats.teluguApproved++;
        if (rec.telugu_status === "pending_review") stats.teluguPendingReview++;
        if (rec.telugu_status === "unavailable") stats.teluguUnavailable++;
        if (rec.telugu_status !== "unavailable") stats.teluguTranslated++;
        if (rec.english_status !== "unavailable" && rec.telugu_status !== "unavailable") {
          stats.bothTranslated++;
        }
        if (rec.english_status === "approved" && rec.telugu_status === "approved") {
          stats.bothApproved++;
        }
        if (rec.english_status === "pending_review" || rec.telugu_status === "pending_review") {
          manifest.reviewQueueCoordinates.push(storageKey);
        }
        continue;
      }

      if (options.maxRecords && processedInThisRun >= options.maxRecords) {
        break;
      }

      let attempts = 0;
      let built: BilingualShlokaRecord | null = null;
      let lastErr = "";

      while (attempts <= maxRetries && !built) {
        attempts++;
        try {
          if (
            options.simulateTransientFailureAtCoord === storageKey &&
            !simulatedOnce
          ) {
            simulatedOnce = true;
            throw new Error("Simulated transient batch error");
          }

          const enRec =
            occ > 1
              ? enPack.duplicateOccurrences?.[storageKey] || enPack.records?.[baseCoord]
              : enPack.records?.[baseCoord];
          const teRec =
            occ > 1
              ? tePack.duplicateOccurrences?.[storageKey] || tePack.records?.[baseCoord]
              : tePack.records?.[baseCoord];

          const enText =
            enRec?.status === "approved"
              ? enRec.translation || ""
              : enRec?.explanatoryMeaning || enRec?.translation || "";
          const teText =
            teRec?.status === "approved"
              ? teRec.translation || ""
              : teRec?.explanatoryMeaning || teRec?.translation || "";

          let enStatus = mapPackStatusToAllowed(enRec?.status, enText);
          let teStatus = mapPackStatusToAllowed(teRec?.status, teText);

          const candidate: BilingualShlokaRecord = {
            kanda: spec.kandaName,
            kanda_number: spec.kandaNumber,
            sarga,
            shloka,
            coordinate: baseCoord,
            occurrence_index: occ,
            original_sanskrit: row.text,
            english_translation: enStatus === "unavailable" ? "" : enText.trim(),
            telugu_translation: teStatus === "unavailable" ? "" : teText.trim(),
            english_status: enStatus,
            telugu_status: teStatus,
            translation_method:
              enStatus !== "unavailable" || teStatus !== "unavailable"
                ? "local_verified_shloka_pack"
                : "local_engine_unavailable",
            review_status:
              enStatus === "approved" && teStatus === "approved"
                ? "approved"
                : enStatus === "pending_review" || teStatus === "pending_review"
                  ? "pending_review"
                  : "unavailable",
            source_hash: sha256Text(`${baseCoord}|${row.text}`),
            created_at: new Date().toISOString(),
            validation_flags: [],
          };

          const validation = validateBilingualShlokaRecord(candidate, row.text);
          if (!validation.valid) {
            candidate.validation_flags = validation.flags;
            if (candidate.english_status === "approved" && validation.flags.some((f) => f.includes("ENGLISH"))) {
              candidate.english_status = "needs_correction";
            }
            if (candidate.telugu_status === "approved" && validation.flags.some((f) => f.includes("TELUGU"))) {
              candidate.telugu_status = "needs_correction";
            }
          }

          built = candidate;
        } catch (err) {
          lastErr = err instanceof Error ? err.message : String(err);
        }
      }

      if (!built) {
        stats.failedCount++;
        manifest.failedRecords.push({
          coordinate: storageKey,
          attempts,
          error: lastErr || "Unknown error",
        });
        continue;
      }

      batchRecords[storageKey] = built;
      processedInThisRun++;
      manifest.lastCompletedCoordinate = storageKey;

      if (built.english_status === "approved") stats.englishApproved++;
      if (built.english_status === "pending_review") stats.englishPendingReview++;
      if (built.english_status === "unavailable") stats.englishUnavailable++;
      if (built.english_status !== "unavailable") stats.englishTranslated++;
      if (built.telugu_status === "approved") stats.teluguApproved++;
      if (built.telugu_status === "pending_review") stats.teluguPendingReview++;
      if (built.telugu_status === "unavailable") stats.teluguUnavailable++;
      if (built.telugu_status !== "unavailable") stats.teluguTranslated++;
      if (built.english_status !== "unavailable" && built.telugu_status !== "unavailable") {
        stats.bothTranslated++;
      }
      if (built.english_status === "approved" && built.telugu_status === "approved") {
        stats.bothApproved++;
      }
      if (built.english_status === "pending_review" || built.telugu_status === "pending_review") {
        manifest.reviewQueueCoordinates.push(storageKey);
      }

      // Persist batch incrementally
      if (processedInThisRun % batchSize === 0) {
        fs.writeFileSync(
          outPath,
          JSON.stringify(
            {
              schemaVersion: 1,
              kandaNumber: spec.kandaNumber,
              kandaName: spec.kandaName,
              records: batchRecords,
            },
            null,
            2
          ),
          "utf-8"
        );
        manifest.updatedAt = new Date().toISOString();
        fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf-8");
      }
    }

    stats.uniqueCoordinates = seenCoords.size;
    stats.duplicateOccurrences = duplicateCount;
    stats.sargaCount = sargaSet.size;
    manifest.kandaStats[spec.kandaNumber] = stats;
    manifest.totalRawRecords += rawRows.length;
    manifest.totalUniqueCoordinates += seenCoords.size;
    manifest.totalProcessedRecords += Object.keys(batchRecords).length;

    fs.writeFileSync(
      outPath,
      JSON.stringify(
        {
          schemaVersion: 1,
          kandaNumber: spec.kandaNumber,
          kandaName: spec.kandaName,
          records: batchRecords,
        },
        null,
        2
      ),
      "utf-8"
    );

    if (options.maxRecords && processedInThisRun >= options.maxRecords) {
      manifest.updatedAt = new Date().toISOString();
      fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf-8");
      return manifest;
    }
  }

  manifest.finalHashes = computeBaselineSevenKandaHashes(rootDir);
  manifest.updatedAt = new Date().toISOString();
  manifest.completedAt = manifest.updatedAt;
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf-8");
  return manifest;
}
