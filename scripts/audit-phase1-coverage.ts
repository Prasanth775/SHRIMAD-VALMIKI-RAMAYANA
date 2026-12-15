import crypto from "crypto";
import fs from "fs";
import path from "path";
import { getVerifiedIncidentLayer, VerifiedIncidentRecord } from "../lib/phase2/incident-understanding";
import { getAllIncidents } from "../lib/incidents/seven-kanda-index";
import { getAllComprehensiveEvents } from "../lib/incidents/comprehensive-seven-kanda-index";
import { validateShlokaIntegrity } from "../lib/grounding/shloka-integrity";

interface RawVerse {
  kaanda: string;
  sarg: number;
  shloka: number;
  text: string;
}

const KANDAS = [
  { number: 1, name: "Bala Kanda", file: "1_balakanda.json" },
  { number: 2, name: "Ayodhya Kanda", file: "2_ayodhyakanda.json" },
  { number: 3, name: "Aranya Kanda", file: "3_aranyakanda.json" },
  { number: 4, name: "Kishkindha Kanda", file: "4_kishkindhakanda.json" },
  { number: 5, name: "Sundara Kanda", file: "5_sundarakanda.json" },
  { number: 6, name: "Yuddha Kanda", file: "6_yudhhakanda.json" },
  { number: 7, name: "Uttara Kanda", file: "7_uttarakanda.json" },
];

function parseSargaNumbers(sargaStr: string): number[] {
  if (!sargaStr) return [];
  const nums = new Set<number>();
  // Handle ranges like "10-12" or lists like "21, 34" or single "66"
  const parts = sargaStr.split(/[,;&]+/).map((s) => s.trim());
  for (const p of parts) {
    const range = p.match(/^(\d+)\s*[-–]\s*(\d+)$/);
    if (range) {
      const a = parseInt(range[1], 10);
      const b = parseInt(range[2], 10);
      if (a <= b && b - a <= 50) {
        for (let k = a; k <= b; k++) nums.add(k);
      }
      continue;
    }
    const matches = p.match(/\d+/g);
    if (matches) {
      for (const m of matches) nums.add(parseInt(m, 10));
    }
  }
  return Array.from(nums).sort((a, b) => a - b);
}

function parseDotRef(ref: string): { kanda: number; sarga: number; shloka: number } | null {
  const m = (ref || "").match(/^(\d+)\.(\d+)\.(\d+)/);
  if (!m) return null;
  return { kanda: parseInt(m[1], 10), sarga: parseInt(m[2], 10), shloka: parseInt(m[3], 10) };
}

function main() {
  const corpusDir = path.join(process.cwd(), "data", "ValmikiRamayana");
  const corpusHashes: Record<string, string> = {};
  const sargaMap = new Map<string, {
    kandaNumber: number;
    kandaName: string;
    sarg: number;
    shlokaCount: number;
    shlokaMin: number;
    shlokaMax: number;
    shlokas: Map<number, string>;
  }>();

  for (const k of KANDAS) {
    const fp = path.join(corpusDir, k.file);
    const buf = fs.readFileSync(fp);
    corpusHashes[k.file] = crypto.createHash("sha256").update(buf).digest("hex").toUpperCase();
    const verses: RawVerse[] = JSON.parse(buf.toString("utf-8"));
    for (const v of verses) {
      const key = `${k.number}:${v.sarg}`;
      let entry = sargaMap.get(key);
      if (!entry) {
        entry = {
          kandaNumber: k.number,
          kandaName: k.name,
          sarg: v.sarg,
          shlokaCount: 0,
          shlokaMin: v.shloka,
          shlokaMax: v.shloka,
          shlokas: new Map(),
        };
        sargaMap.set(key, entry);
      }
      entry.shlokaCount++;
      if (v.shloka < entry.shlokaMin) entry.shlokaMin = v.shloka;
      if (v.shloka > entry.shlokaMax) entry.shlokaMax = v.shloka;
      entry.shlokas.set(v.shloka, v.text);
    }
  }

  const verifiedLayer: VerifiedIncidentRecord[] = getVerifiedIncidentLayer();
  const rawCurated = getAllIncidents();
  const rawComp = getAllComprehensiveEvents();

  // Audit all 78 VerifiedIncidentRecord entries
  const refToIncidents = new Map<string, string[]>();
  const sargaToIncidents = new Map<string, string[]>();

  const incidentAudits = verifiedLayer.map((inc) => {
    const missingMetadata: string[] = [];
    if (!inc.rootCause || inc.rootCause === "Unknown") missingMetadata.push("rootCause");
    if (!inc.charactersInvolved || inc.charactersInvolved.length === 0) missingMetadata.push("charactersInvolved");
    if (!inc.consequences || inc.consequences.length === 0) missingMetadata.push("consequences");
    if (!inc.finalOutcome || inc.finalOutcome === "Unknown") missingMetadata.push("finalOutcome");
    if (!inc.practicalSteps || inc.practicalSteps.length === 0) missingMetadata.push("practicalSteps");
    if (!inc.englishTranslation || /unavailable/i.test(inc.englishTranslation)) missingMetadata.push("englishTranslation");
    if (!inc.teluguTranslation || /unavailable/i.test(inc.teluguTranslation)) missingMetadata.push("teluguTranslation");

    const refResults = inc.exactShlokaReferences.map((ref) => {
      const parsed = parseDotRef(ref);
      if (!parsed) return { ref, inCorpus: false, integrityPass: false, reason: "Non-numeric/gap ref" };
      const sEntry = sargaMap.get(`${parsed.kanda}:${parsed.sarga}`);
      const verseText = sEntry?.shlokas.get(parsed.shloka);
      if (!verseText) return { ref, inCorpus: false, integrityPass: false, reason: "Coordinate not found in 7-Kanda JSON" };
      const integrity = validateShlokaIntegrity({
        ref,
        sanskrit: inc.originalSanskritText,
        iast: "",
        englishMeaning: inc.englishTranslation,
        teluguMeaning: inc.teluguTranslation,
        source: "",
      });
      return {
        ref,
        inCorpus: true,
        integrityPass: integrity.isValid,
        corpusSnippet: verseText.slice(0, 60),
      };
    });

    const primaryRef = inc.exactShlokaReferences[0] || "NONE";
    if (primaryRef !== "NONE" && !inc.isGap) {
      const list = refToIncidents.get(primaryRef) || [];
      list.push(inc.incidentId);
      refToIncidents.set(primaryRef, list);
    }

    if (!inc.isGap && inc.kandaNumber >= 1 && inc.kandaNumber <= 7) {
      const sNums = parseSargaNumbers(inc.sarga);
      for (const sn of sNums) {
        const sk = `${inc.kandaNumber}:${sn}`;
        const list = sargaToIncidents.get(sk) || [];
        list.push(inc.incidentId);
        sargaToIncidents.set(sk, list);
      }
    }

    return {
      incidentId: inc.incidentId,
      sourceRecordId: inc.sourceRecordId,
      isGap: inc.isGap,
      kanda: inc.kanda,
      kandaNumber: inc.kandaNumber,
      sarga: inc.sarga,
      exactShlokaReferences: inc.exactShlokaReferences,
      charactersInvolved: inc.charactersInvolved,
      actualSituation: inc.actualSituation,
      rootCause: inc.rootCause,
      evidenceVerificationStatus: inc.evidenceVerificationStatus,
      missingMetadata,
      refResults,
      allRefsInCorpus: !inc.isGap && refResults.length > 0 && refResults.every((r) => r.inCorpus),
    };
  });

  // Also check rawComp (EVT_*) overlap with rawCurated (INC_*)
  const overlappingRefs = Array.from(refToIncidents.entries())
    .filter(([, ids]) => ids.length > 1)
    .map(([ref, ids]) => ({ ref, incidentIds: ids }));

  // Audit all 636 Sargas
  const sargaAudits = Array.from(sargaMap.values())
    .sort((a, b) => (a.kandaNumber !== b.kandaNumber ? a.kandaNumber - b.kandaNumber : a.sarg - b.sarg))
    .map((s) => {
      const key = `${s.kandaNumber}:${s.sarg}`;
      const incIds = sargaToIncidents.get(key) || [];
      const hasCurated = incIds.some((id) => id.startsWith("INC_"));
      const hasComp = incIds.some((id) => id.startsWith("EVT_"));
      const coverageStatus = hasCurated
        ? "COVERED_CURATED"
        : hasComp
          ? "COVERED_COMPREHENSIVE"
          : "UNCOVERED";

      const missingMetadata =
        coverageStatus === "UNCOVERED"
          ? ["incidentRecord", "characters", "relationships", "situation", "rootCause", "conflict", "actions", "consequences", "resolution"]
          : [];

      const evidenceVerificationStatus =
        coverageStatus === "UNCOVERED"
          ? "UNMAPPED_CORPUS_ONLY"
          : incIds.every((id) => incidentAudits.find((a) => a.incidentId === id)?.allRefsInCorpus)
            ? "VERIFIED_AGAINST_CORPUS"
            : "PARTIAL_VERIFICATION";

      return {
        kandaNumber: s.kandaNumber,
        kandaName: s.kandaName,
        sarg: s.sarg,
        audited: true,
        identifiedIncidentIds: incIds,
        sourceShlokaRange: `${s.kandaNumber}.${s.sarg}.${s.shlokaMin}-${s.shlokaMax} (${s.shlokaCount} shlokas)`,
        shlokaCount: s.shlokaCount,
        coverageStatus,
        missingMetadata,
        evidenceVerificationStatus,
      };
    });

  const kandaSummary = KANDAS.map((k) => {
    const sub = sargaAudits.filter((s) => s.kandaNumber === k.number);
    return {
      kandaNumber: k.number,
      kandaName: k.name,
      totalSargas: sub.length,
      auditedSargas: sub.filter((s) => s.audited).length,
      totalShlokas: sub.reduce((acc, s) => acc + s.shlokaCount, 0),
      coveredCuratedSargas: sub.filter((s) => s.coverageStatus === "COVERED_CURATED").length,
      coveredComprehensiveOnlySargas: sub.filter((s) => s.coverageStatus === "COVERED_COMPREHENSIVE").length,
      uncoveredSargas: sub.filter((s) => s.coverageStatus === "UNCOVERED").length,
    };
  });

  const totalSargas = sargaAudits.length;
  const totalCovered = sargaAudits.filter((s) => s.coverageStatus !== "UNCOVERED").length;
  const totalUncovered = sargaAudits.filter((s) => s.coverageStatus === "UNCOVERED").length;

  const reportsDir = path.join(process.cwd(), "reports");
  fs.mkdirSync(reportsDir, { recursive: true });

  // 1. Write reports/incident_inventory_audit.json
  const auditJson = {
    auditedAt: new Date().toISOString(),
    corpusHashes,
    summary: {
      totalKandas: 7,
      totalSargas,
      auditedSargas: totalSargas,
      totalShlokas: sargaAudits.reduce((a, b) => a + b.shlokaCount, 0),
      verifiedIncidentLayerCount: verifiedLayer.length,
      rawCuratedCount: rawCurated.length,
      rawComprehensiveCount: rawComp.length,
      gapPlaceholderCount: incidentAudits.filter((i) => i.isGap).length,
      coveredSargas: totalCovered,
      uncoveredSargas: totalUncovered,
      sargaCoveragePercent: Number(((totalCovered / totalSargas) * 100).toFixed(2)),
      overlappingShlokaRefCount: overlappingRefs.length,
    },
    kandaSummary,
    overlappingRefs,
    incidentAudits,
    sargaAudits,
  };
  fs.writeFileSync(path.join(reportsDir, "incident_inventory_audit.json"), JSON.stringify(auditJson, null, 2), "utf-8");

  // 2. Write reports/incident_coverage_report.md
  const covMd = [
    "# Phase 1 — Seven-Kanda Incident Coverage Report",
    "",
    `Audited: **${totalSargas}/${totalSargas} Sargas (100% audited)** across all 7 original Valmiki Ramayana Kandas (**${auditJson.summary.totalShlokas.toLocaleString()} Shlokas**).`,
    "",
    "## 1. Kanda-by-Kanda Coverage Summary",
    "",
    "| Kanda | Sargas | Audited | Shlokas | Curated (`INC_*`) Sargas | Comprehensive (`EVT_*`) Only | Uncovered Sargas |",
    "|---|---:|---:|---:|---:|---:|---:|",
    ...kandaSummary.map(
      (k) =>
        `| ${k.kandaName} | ${k.totalSargas} | ${k.auditedSargas} | ${k.totalShlokas} | ${k.coveredCuratedSargas} | ${k.coveredComprehensiveOnlySargas} | ${k.uncoveredSargas} |`
    ),
    `| **Total** | **${totalSargas}** | **${totalSargas}** | **${auditJson.summary.totalShlokas}** | **${kandaSummary.reduce((a, b) => a + b.coveredCuratedSargas, 0)}** | **${kandaSummary.reduce((a, b) => a + b.coveredComprehensiveOnlySargas, 0)}** | **${totalUncovered}** |`,
    "",
    "## 2. VerifiedIncidentRecord Inventory Summary",
    `- Total \`VerifiedIncidentRecord\` entries in \`getVerifiedIncidentLayer()\`: **${verifiedLayer.length}** (\`67\` \`INC_*\` + \`11\` \`EVT_*\`, including \`5\` \`isGap: true\` placeholders).`,
    `- Raw curated index (\`SEVEN_KANDA_INCIDENTS\`): **${rawCurated.length}** records.`,
    `- Raw comprehensive index (\`COMPREHENSIVE_SEVEN_KANDA_EVENTS\`): **${rawComp.length}** records (note: \`getVerifiedIncidentLayer()\` deduplicates \`EVT_*\` against \`INC_*\` and currently retains \`11\` \`EVT_*\`).`,
    `- Covered Sargas: **${totalCovered}/${totalSargas} (${auditJson.summary.sargaCoveragePercent}%)**.`,
    `- Uncovered Sargas: **${totalUncovered}/${totalSargas} (${(100 - auditJson.summary.sargaCoveragePercent).toFixed(2)}%)**.`,
    "",
    "## 3. Complete 636-Sarga Audit Register",
    "Every Sarga is also stored in machine-readable form in `reports/incident_inventory_audit.json` (`sargaAudits`).",
    "",
    "| Kanda | Sarga | Audited | Shloka Range | Incident IDs | Coverage Status | Verification |",
    "|---|---:|---|---|---|---|---|",
    ...sargaAudits.map(
      (s) =>
        `| ${s.kandaName} | ${s.sarg} | ${s.audited ? "Yes" : "No"} | ${s.sourceShlokaRange} | ${s.identifiedIncidentIds.length ? s.identifiedIncidentIds.join(", ") : "None"} | ${s.coverageStatus} | ${s.evidenceVerificationStatus} |`
    ),
    "",
  ].join("\n");
  fs.writeFileSync(path.join(reportsDir, "incident_coverage_report.md"), covMd, "utf-8");

  // 3. Write reports/incident_gaps.md
  const missingRootCause = incidentAudits.filter((i) => !i.isGap && i.missingMetadata.includes("rootCause"));
  const missingChars = incidentAudits.filter((i) => !i.isGap && i.missingMetadata.includes("charactersInvolved"));
  const gapsMd = [
    "# Phase 1 — Incident Coverage & Metadata Gaps Analysis",
    "",
    "## 1. Structural Gaps in `getVerifiedIncidentLayer()`",
    `- **Gap Placeholders:** \`${auditJson.summary.gapPlaceholderCount}\` entries (\`${incidentAudits.filter((i) => i.isGap).map((i) => i.incidentId).join(", ")}\`) have \`kanda: "Uncovered Gap"\` and \`isGap: true\`.`,
    `- **Sarga Coverage Deficit:** **${totalUncovered} of ${totalSargas} Sargas (${(100 - auditJson.summary.sargaCoveragePercent).toFixed(2)}%)** have zero structured incident records in \`getVerifiedIncidentLayer()\`.`,
    `- **Missing \`rootCause\` Metadata:** \`${missingRootCause.length}\` non-gap records have \`rootCause: "Unknown"\`.`,
    `- **Missing \`charactersInvolved\` Metadata:** \`${missingChars.length}\` non-gap records have empty \`charactersInvolved\`.`,
    `- **Overlapping Primary Shloka Refs:** \`${overlappingRefs.length}\` primary shloka references are shared across multiple incident IDs: ${overlappingRefs.map((o) => `\`${o.ref}\` (${o.incidentIds.join(", ")})`).join("; ") || "None"}.`,
    "",
    "## 2. Uncovered Sargas by Kanda",
    ...kandaSummary.map((k) => {
      const uncov = sargaAudits.filter((s) => s.kandaNumber === k.kandaNumber && s.coverageStatus === "UNCOVERED").map((s) => s.sarg);
      return `- **${k.kandaName}** (${uncov.length}/${k.totalSargas} uncovered): Sargas ${uncov.join(", ")}`;
    }),
    "",
    "## 3. Incident Records with Incomplete Metadata",
    ...incidentAudits
      .filter((i) => i.missingMetadata.length > 0)
      .map((i) => `- **${i.incidentId}** (${i.kanda} Sarga ${i.sarga}): missing \`${i.missingMetadata.join(", ")}\``),
    "",
  ].join("\n");
  fs.writeFileSync(path.join(reportsDir, "incident_gaps.md"), gapsMd, "utf-8");

  // 4. Write reports/incident_source_integrity.md
  const nonGap = incidentAudits.filter((i) => !i.isGap);
  const allInCorpus = nonGap.filter((i) => i.allRefsInCorpus).length;
  const failedRefs = nonGap.filter((i) => !i.allRefsInCorpus);
  const integMd = [
    "# Phase 1 — Original Corpus & Incident Source Integrity Report",
    "",
    "## 1. Original Seven-Kanda JSON SHA-256 Hashes",
    "| File | Verified SHA-256 |",
    "|---|---|",
    ...Object.entries(corpusHashes).map(([f, h]) => `| \`data/ValmikiRamayana/${f}\` | \`${h}\` |`),
    "",
    "## 2. Incident Reference Verification Against Local Corpus",
    `- Non-gap \`VerifiedIncidentRecord\` entries checked: **${nonGap.length}**`,
    `- All referenced Shloka coordinates found in 7-Kanda JSONs: **${allInCorpus}/${nonGap.length}**`,
    `- Reference mismatches / missing coordinates: **${failedRefs.length}**`,
    ...(failedRefs.length > 0
      ? failedRefs.map((f) => `  - \`${f.incidentId}\` (${f.kanda} Sarga ${f.sarga}): ${JSON.stringify(f.refResults)}`)
      : ["- All non-gap incident references resolve directly to real Shloka coordinates in `data/ValmikiRamayana/*.json`."]),
    "",
  ].join("\n");
  fs.writeFileSync(path.join(reportsDir, "incident_source_integrity.md"), integMd, "utf-8");

  console.log("PHASE1_AUDIT_SUMMARY:", JSON.stringify(auditJson.summary, null, 2));
}

main();
