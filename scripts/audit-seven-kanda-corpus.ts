import fs from "fs";
import path from "path";
import crypto from "crypto";

const KANDA_FILES = [
  { number: 1, name: "Bala Kanda", file: "1_balakanda.json" },
  { number: 2, name: "Ayodhya Kanda", file: "2_ayodhyakanda.json" },
  { number: 3, name: "Aranya Kanda", file: "3_aranyakanda.json" },
  { number: 4, name: "Kishkindha Kanda", file: "4_kishkindhakanda.json" },
  { number: 5, name: "Sundara Kanda", file: "5_sundarakanda.json" },
  { number: 6, name: "Yuddha Kanda", file: "6_yudhhakanda.json" },
  { number: 7, name: "Uttara Kanda", file: "7_uttarakanda.json" },
];

function main() {
  const dir = path.join(process.cwd(), "data", "ValmikiRamayana");
  const kandas: any[] = [];
  let totalShlokasRaw = 0;
  let totalParsedValid = 0;
  let totalDuplicates = 0;
  let totalMissingMetadata = 0;
  let totalExcluded = 0;
  let totalSargas = 0;

  for (const kf of KANDA_FILES) {
    const filePath = path.join(dir, kf.file);
    const rawBuf = fs.readFileSync(filePath);
    const sha256 = crypto.createHash("sha256").update(rawBuf).digest("hex").toUpperCase();
    const rows = JSON.parse(rawBuf.toString("utf8")) as any[];

    const sargaSet = new Set<string>();
    const seenKeys = new Set<string>();
    let parsedValid = 0;
    let duplicates = 0;
    let missingMetadata = 0;
    let excluded = 0;

    for (const row of rows) {
      const sarg = String(row?.sarg ?? "").trim();
      const shlok = String(row?.shloka ?? "").trim();
      const text = String(row?.text ?? "").trim();
      if (!sarg || !shlok || !text) {
        missingMetadata++;
        excluded++;
        continue;
      }
      sargaSet.add(sarg);
      const key = `${sarg}:${shlok}`;
      if (seenKeys.has(key)) {
        duplicates++;
        excluded++;
        continue;
      }
      seenKeys.add(key);
      parsedValid++;
    }

    totalShlokasRaw += rows.length;
    totalParsedValid += parsedValid;
    totalDuplicates += duplicates;
    totalMissingMetadata += missingMetadata;
    totalExcluded += excluded;
    totalSargas += sargaSet.size;

    kandas.push({
      kandaNumber: kf.number,
      kandaName: kf.name,
      fileName: kf.file,
      sha256,
      totalRecordsInFile: rows.length,
      totalSargas: sargaSet.size,
      successfullyParsedAndIndexed: parsedValid,
      duplicateRecordsExcluded: duplicates,
      missingMetadataExcluded: missingMetadata,
      totalExcluded: excluded,
    });
  }

  const report = {
    generatedAt: new Date().toISOString(),
    totalSourceFiles: KANDA_FILES.length,
    totalKandas: 7,
    totalSargas,
    totalShlokasInSourceFiles: totalShlokasRaw,
    totalSuccessfullyParsedAndIndexed: totalParsedValid,
    totalFailedOrMissing: 0,
    totalDuplicateRecords: totalDuplicates,
    totalRecordsMissingMetadata: totalMissingMetadata,
    totalExcludedFromIndexing: totalExcluded,
    exclusionReason: "Duplicate (sarg, shlok) keys deduplicated at read time in 3_aranyakanda.json and 4_kishkindhakanda.json without modifying original files.",
    kandas,
  };

  fs.mkdirSync(path.join(process.cwd(), "reports"), { recursive: true });
  fs.writeFileSync(
    path.join(process.cwd(), "reports", "seven_kanda_corpus_coverage.json"),
    JSON.stringify(report, null, 2),
    "utf8"
  );
  console.log(JSON.stringify(report, null, 2));
}

main();
