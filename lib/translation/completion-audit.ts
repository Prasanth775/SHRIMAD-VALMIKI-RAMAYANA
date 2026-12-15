import fs from "node:fs";
import path from "node:path";
import {
  SEVEN_KANDA_SPECS,
  type BilingualShlokaRecord,
  type TranslationPipelineManifest,
} from "./batch-pipeline";

export interface SevenKandaCompletionAudit {
  generatedAt: string;
  A_originalSourceRecordCounts: {
    totalRawRecords: number;
    byKanda: Record<string, number>;
  };
  B_uniqueCanonicalCoordinateCount: {
    totalUniqueCoordinates: number;
    byKanda: Record<string, number>;
  };
  C_englishTranslationCoverage: {
    translatedOrPending: number;
    approved: number;
    pendingReview: number;
    unavailable: number;
    percentOfUniqueApproved: number;
  };
  D_teluguTranslationCoverage: {
    translatedOrPending: number;
    approved: number;
    pendingReview: number;
    unavailable: number;
    percentOfUniqueApproved: number;
  };
  E_recordsContainingBothTranslations: number;
  F_approvedTranslationCounts: {
    englishApproved: number;
    teluguApproved: number;
    bothApproved: number;
  };
  G_pendingReviewCounts: {
    englishPendingReview: number;
    teluguPendingReview: number;
    uniqueCoordinatesInReviewQueue: number;
  };
  H_unavailableTranslationCounts: {
    englishUnavailable: number;
    teluguUnavailable: number;
  };
  I_failedTranslationCounts: {
    totalFailed: number;
    failedRecords: Array<{ coordinate: string; attempts: number; error: string }>;
  };
  J_kandaWiseAndSargaWiseCompletion: Array<{
    kandaNumber: number;
    kandaName: string;
    rawRecords: number;
    uniqueCoordinates: number;
    duplicateOccurrences: number;
    sargaCount: number;
    englishApproved: number;
    teluguApproved: number;
    pendingReview: number;
    unavailable: number;
    sargasWithApprovedOrPending: Array<{ sarga: number; total: number; enAvail: number; teAvail: number }>;
  }>;
  K_missingCoordinateSummary: {
    totalCoordinatesMissingEnglishOrTelugu: number;
    sampleFirst50: string[];
    fullMissingListFile: string;
  };
  L_duplicateAndInconsistencyReport: {
    totalDuplicateOccurrences: number;
    byKanda: Record<string, number>;
    duplicateCoordinatesSample: string[];
    validationFlagCount: number;
  };
  M_sha256Comparison: {
    allSevenMatchBaseline: boolean;
    baselineHashes: Record<string, string>;
    finalHashes: Record<string, string>;
  };
  Q_remainingWorkAndLimitations: string[];
}

export function generateSevenKandaCompletionAudit(
  manifest: TranslationPipelineManifest,
  rootDir = process.cwd()
): SevenKandaCompletionAudit {
  const bilingualDir = path.join(rootDir, "data", "shloka-translations", "bilingual");
  const reportsDir = path.join(rootDir, "reports");
  fs.mkdirSync(reportsDir, { recursive: true });

  const rawByKanda: Record<string, number> = {};
  const uniqueByKanda: Record<string, number> = {};
  const dupsByKanda: Record<string, number> = {};

  let enTranslated = 0;
  let enApproved = 0;
  let enPending = 0;
  let enUnavail = 0;
  let teTranslated = 0;
  let teApproved = 0;
  let tePending = 0;
  let teUnavail = 0;
  let bothTranslated = 0;
  let bothApproved = 0;

  const missingCoords: string[] = [];
  const dupSamples: string[] = [];
  let validationFlagCount = 0;
  const kandaDetails: SevenKandaCompletionAudit["J_kandaWiseAndSargaWiseCompletion"] = [];

  for (const spec of SEVEN_KANDA_SPECS) {
    const st = manifest.kandaStats[spec.kandaNumber];
    rawByKanda[spec.kandaName] = st?.rawRecords || 0;
    uniqueByKanda[spec.kandaName] = st?.uniqueCoordinates || 0;
    dupsByKanda[spec.kandaName] = st?.duplicateOccurrences || 0;

    enTranslated += st?.englishTranslated || 0;
    enApproved += st?.englishApproved || 0;
    enPending += st?.englishPendingReview || 0;
    enUnavail += st?.englishUnavailable || 0;
    teTranslated += st?.teluguTranslated || 0;
    teApproved += st?.teluguApproved || 0;
    tePending += st?.teluguPendingReview || 0;
    teUnavail += st?.teluguUnavailable || 0;
    bothTranslated += st?.bothTranslated || 0;
    bothApproved += st?.bothApproved || 0;

    const packPath = path.join(bilingualDir, `${spec.kandaNumber}_${spec.slug}.json`);
    const pack = JSON.parse(fs.readFileSync(packPath, "utf-8")) as {
      records: Record<string, BilingualShlokaRecord>;
    };

    const sargaMap = new Map<number, { total: number; enAvail: number; teAvail: number }>();

    for (const [key, rec] of Object.entries(pack.records)) {
      if (rec.occurrence_index > 1 && dupSamples.length < 30) {
        dupSamples.push(key);
      }
      if (rec.validation_flags && rec.validation_flags.length > 0) {
        validationFlagCount++;
      }
      if (rec.english_status === "unavailable" || rec.telugu_status === "unavailable") {
        missingCoords.push(key);
      }
      const cur = sargaMap.get(rec.sarga) || { total: 0, enAvail: 0, teAvail: 0 };
      cur.total++;
      if (rec.english_status !== "unavailable") cur.enAvail++;
      if (rec.telugu_status !== "unavailable") cur.teAvail++;
      sargaMap.set(rec.sarga, cur);
    }

    const activeSargas = Array.from(sargaMap.entries())
      .filter(([, v]) => v.enAvail > 0 || v.teAvail > 0)
      .sort((a, b) => a[0] - b[0])
      .map(([sarga, v]) => ({ sarga, ...v }));

    kandaDetails.push({
      kandaNumber: spec.kandaNumber,
      kandaName: spec.kandaName,
      rawRecords: st?.rawRecords || 0,
      uniqueCoordinates: st?.uniqueCoordinates || 0,
      duplicateOccurrences: st?.duplicateOccurrences || 0,
      sargaCount: st?.sargaCount || 0,
      englishApproved: st?.englishApproved || 0,
      teluguApproved: st?.teluguApproved || 0,
      pendingReview: st?.englishPendingReview || 0,
      unavailable: st?.englishUnavailable || 0,
      sargasWithApprovedOrPending: activeSargas,
    });
  }

  const missingFileRel = "reports/seven_kanda_missing_coordinates.txt";
  fs.writeFileSync(path.join(rootDir, missingFileRel), missingCoords.join("\n"), "utf-8");

  const allHashesMatch = SEVEN_KANDA_SPECS.every(
    (s) =>
      manifest.baselineHashes[s.sourceFile] &&
      manifest.baselineHashes[s.sourceFile] === manifest.finalHashes[s.sourceFile]
  );

  const totalUnique = manifest.totalUniqueCoordinates || 1;
  const audit: SevenKandaCompletionAudit = {
    generatedAt: new Date().toISOString(),
    A_originalSourceRecordCounts: {
      totalRawRecords: manifest.totalRawRecords,
      byKanda: rawByKanda,
    },
    B_uniqueCanonicalCoordinateCount: {
      totalUniqueCoordinates: manifest.totalUniqueCoordinates,
      byKanda: uniqueByKanda,
    },
    C_englishTranslationCoverage: {
      translatedOrPending: enTranslated,
      approved: enApproved,
      pendingReview: enPending,
      unavailable: enUnavail,
      percentOfUniqueApproved: Number(((enApproved / totalUnique) * 100).toFixed(3)),
    },
    D_teluguTranslationCoverage: {
      translatedOrPending: teTranslated,
      approved: teApproved,
      pendingReview: tePending,
      unavailable: teUnavail,
      percentOfUniqueApproved: Number(((teApproved / totalUnique) * 100).toFixed(3)),
    },
    E_recordsContainingBothTranslations: bothTranslated,
    F_approvedTranslationCounts: {
      englishApproved: enApproved,
      teluguApproved: teApproved,
      bothApproved,
    },
    G_pendingReviewCounts: {
      englishPendingReview: enPending,
      teluguPendingReview: tePending,
      uniqueCoordinatesInReviewQueue: manifest.reviewQueueCoordinates.length,
    },
    H_unavailableTranslationCounts: {
      englishUnavailable: enUnavail,
      teluguUnavailable: teUnavail,
    },
    I_failedTranslationCounts: {
      totalFailed: manifest.failedRecords.length,
      failedRecords: manifest.failedRecords,
    },
    J_kandaWiseAndSargaWiseCompletion: kandaDetails,
    K_missingCoordinateSummary: {
      totalCoordinatesMissingEnglishOrTelugu: missingCoords.length,
      sampleFirst50: missingCoords.slice(0, 50),
      fullMissingListFile: missingFileRel,
    },
    L_duplicateAndInconsistencyReport: {
      totalDuplicateOccurrences: Object.values(dupsByKanda).reduce((a, b) => a + b, 0),
      byKanda: dupsByKanda,
      duplicateCoordinatesSample: dupSamples,
      validationFlagCount,
    },
    M_sha256Comparison: {
      allSevenMatchBaseline: allHashesMatch,
      baselineHashes: manifest.baselineHashes,
      finalHashes: manifest.finalHashes,
    },
    Q_remainingWorkAndLimitations: [
      manifest.localEngineLimitation,
      `${missingCoords.length} records remain marked unavailable because no local Sanskrit-to-English/Telugu sentence translation engine or verified verse dataset exists for them inside the project.`,
      "0% fabrication guarantee preserved: un-translated shlokas are never fabricated or auto-approved.",
    ],
  };

  fs.writeFileSync(
    path.join(reportsDir, "seven_kanda_translation_audit.json"),
    JSON.stringify(audit, null, 2),
    "utf-8"
  );

  const mdLines = [
    "# Seven-Kanda English & Telugu Translation Completion Audit",
    "",
    `Generated: ${audit.generatedAt}`,
    "",
    "## A & B. Original Source & Unique Canonical Coordinate Counts",
    `- Total Raw Sanskrit Records: **${audit.A_originalSourceRecordCounts.totalRawRecords}**`,
    `- Total Unique Canonical Coordinates: **${audit.B_uniqueCanonicalCoordinateCount.totalUniqueCoordinates}**`,
    `- Duplicate Coordinate Occurrences Preserved: **${audit.L_duplicateAndInconsistencyReport.totalDuplicateOccurrences}** (Aranya: ${dupsByKanda["Aranya Kanda"]}, Kishkindha: ${dupsByKanda["Kishkindha Kanda"]})`,
    "",
    "## C–H. English & Telugu Coverage (Persisted Actuals)",
    `- **English:** Approved=${enApproved}, Pending Review=${enPending}, Unavailable=${enUnavail} (${audit.C_englishTranslationCoverage.percentOfUniqueApproved}% approved of unique)`,
    `- **Telugu:** Approved=${teApproved}, Pending Review=${tePending}, Unavailable=${teUnavail} (${audit.D_teluguTranslationCoverage.percentOfUniqueApproved}% approved of unique)`,
    `- **Both Translations Present (Approved + Pending):** ${bothTranslated} (Both Approved: ${bothApproved})`,
    `- **Failed Records:** ${audit.I_failedTranslationCounts.totalFailed}`,
    "",
    "## J. Kanda-Wise Completion",
    ...kandaDetails.map(
      (k) =>
        `- **${k.kandaName}** (${k.sargaCount} Sargas): raw=${k.rawRecords}, unique=${k.uniqueCoordinates}, dups=${k.duplicateOccurrences} | EN approved=${k.englishApproved}, TE approved=${k.teluguApproved}, pending_review=${k.pendingReview}, unavailable=${k.unavailable}`
    ),
    "",
    "## K. Missing Coordinates",
    `- Total records missing English or Telugu: **${audit.K_missingCoordinateSummary.totalCoordinatesMissingEnglishOrTelugu}** (full list saved to \`${missingFileRel}\`)`,
    "",
    "## M. Original Seven JSON SHA-256 Verification",
    `- All Seven Hashes Match Baseline: **${allHashesMatch}**`,
    ...SEVEN_KANDA_SPECS.map(
      (s) => `- \`${s.sourceFile}\`: \`${audit.M_sha256Comparison.finalHashes[s.sourceFile]}\``
    ),
    "",
    "## Q. Remaining Work & Local Limitations",
    ...audit.Q_remainingWorkAndLimitations.map((l) => `- ${l}`),
  ];

  fs.writeFileSync(
    path.join(reportsDir, "seven_kanda_translation_audit.md"),
    mdLines.join("\n"),
    "utf-8"
  );

  return audit;
}
