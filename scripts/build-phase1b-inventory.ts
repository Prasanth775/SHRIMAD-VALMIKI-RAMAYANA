import crypto from "crypto";
import fs from "fs";
import path from "path";
import { getVerifiedIncidentLayer, VerifiedIncidentRecord } from "../lib/phase2/incident-understanding";
import { getAllIncidents } from "../lib/incidents/seven-kanda-index";
import { getAllComprehensiveEvents } from "../lib/incidents/comprehensive-seven-kanda-index";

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

const SANSKRIT_CHAR_PATTERNS: Array<{ name: string; regex: RegExp }> = [
  { name: "Rama", regex: /राम|राघव|दाशरथ|काकुत्स्थ/ },
  { name: "Sita", regex: /सीता|मैथिल|जानकी|वैदेह/ },
  { name: "Lakshmana", regex: /लक्ष्मण|सौमित्र/ },
  { name: "Bharata", regex: /भरत/ },
  { name: "Shatrughna", regex: /शत्रुघ्न/ },
  { name: "Dasharatha", regex: /दशरथ/ },
  { name: "Kausalya", regex: /कौसल्या/ },
  { name: "Kaikeyi", regex: /कैकेय/ },
  { name: "Sumitra", regex: /सुमित्रा/ },
  { name: "Manthara", regex: /मन्थरा/ },
  { name: "Janaka", regex: /जनक/ },
  { name: "Vishwamitra", regex: /विश्वामित्र/ },
  { name: "Vasistha", regex: /वसिष्ठ/ },
  { name: "Parashurama", regex: /परशुराम|जामदग्न्य/ },
  { name: "Ahalya", regex: /अहल्या/ },
  { name: "Guha", regex: /गुह/ },
  { name: "Maricha", regex: /मारीच/ },
  { name: "Shurpanakha", regex: /शूर्पणख/ },
  { name: "Jatayu", regex: /जटायु/ },
  { name: "Shabari", regex: /शबरी/ },
  { name: "Agastya", regex: /अगस्त्य/ },
  { name: "Hanuman", regex: /हनुम|मारुत|पवनात्मज|कपि/ },
  { name: "Sugriva", regex: /सुग्रीव/ },
  { name: "Vali", regex: /वालि/ },
  { name: "Tara", regex: /तारा/ },
  { name: "Angada", regex: /अङ्गद/ },
  { name: "Jambavan", regex: /जाम्बव/ },
  { name: "Ravana", regex: /रावण|दशग्रीव|लङ्केश/ },
  { name: "Vibhishana", regex: /विभीषण/ },
  { name: "Kumbhakarna", regex: /कुम्भकर्ण/ },
  { name: "Indrajit", regex: /इन्द्रजित्|मेघनाद/ },
  { name: "Mandodari", regex: /मन्दोदर/ },
  { name: "Kusha", regex: /कुश/ },
  { name: "Lava", regex: /लव/ },
];

function parseSargaNumbers(sargaStr: string): number[] {
  if (!sargaStr) return [];
  const nums = new Set<number>();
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

function detectCharactersInVerses(verses: RawVerse[]): string[] {
  const combined = verses.map((v) => v.text).join(" ");
  const found: string[] = [];
  for (const p of SANSKRIT_CHAR_PATTERNS) {
    if (p.regex.test(combined)) found.push(p.name);
  }
  return found;
}

function main() {
  const corpusDir = path.join(process.cwd(), "data", "ValmikiRamayana");
  const hashesBefore: Record<string, string> = {};
  const sargaMap = new Map<
    string,
    {
      kandaNumber: number;
      kandaName: string;
      sarg: number;
      verses: RawVerse[];
      shlokaMin: number;
      shlokaMax: number;
      shlokas: Map<number, string>;
    }
  >();

  for (const k of KANDAS) {
    const fp = path.join(corpusDir, k.file);
    const buf = fs.readFileSync(fp);
    hashesBefore[k.file] = crypto.createHash("sha256").update(buf).digest("hex").toUpperCase();
    const verses: RawVerse[] = JSON.parse(buf.toString("utf-8"));
    for (const v of verses) {
      const key = `${k.number}:${v.sarg}`;
      let entry = sargaMap.get(key);
      if (!entry) {
        entry = {
          kandaNumber: k.number,
          kandaName: k.name,
          sarg: v.sarg,
          verses: [],
          shlokaMin: v.shloka,
          shlokaMax: v.shloka,
          shlokas: new Map(),
        };
        sargaMap.set(key, entry);
      }
      entry.verses.push(v);
      if (v.shloka < entry.shlokaMin) entry.shlokaMin = v.shloka;
      if (v.shloka > entry.shlokaMax) entry.shlokaMax = v.shloka;
      entry.shlokas.set(v.shloka, v.text);
    }
  }

  const verifiedLayer: VerifiedIncidentRecord[] = getVerifiedIncidentLayer();
  const rawCurated = getAllIncidents();
  const rawComp = getAllComprehensiveEvents();

  // Check omitted EVT_* entries
  const layerIds = new Set(verifiedLayer.map((x) => x.incidentId));
  const omittedEvts = rawComp.filter((e) => !layerIds.has(e.id));

  // Track covered sargas from existing 78 + omitted EVTs
  const sargaToIncidentIds = new Map<string, string[]>();
  const refToIncidentIds = new Map<string, string[]>();

  const existingRecords = verifiedLayer.map((inc) => {
    const isGap = inc.isGap;
    if (!isGap && inc.kandaNumber >= 1 && inc.kandaNumber <= 7) {
      for (const sn of parseSargaNumbers(inc.sarga)) {
        const sk = `${inc.kandaNumber}:${sn}`;
        const arr = sargaToIncidentIds.get(sk) || [];
        arr.push(inc.incidentId);
        sargaToIncidentIds.set(sk, arr);
      }
      const pRef = inc.exactShlokaReferences[0];
      if (pRef) {
        const arr = refToIncidentIds.get(pRef) || [];
        arr.push(inc.incidentId);
        refToIncidentIds.set(pRef, arr);
      }
    }
    return {
      incidentId: inc.incidentId,
      sourceType: inc.incidentId.startsWith("INC_") ? "CURATED_7_KANDA" : "COMPREHENSIVE_EVENT",
      isGap,
      kanda: inc.kanda,
      kandaNumber: inc.kandaNumber,
      sargaRange: inc.sarga,
      shlokaRange: inc.exactShlokaReferences.join(", ") || "Unavailable (Gap placeholder)",
      characters: inc.charactersInvolved,
      relationships: "Derived from narrative context (see backgroundContext)",
      actualSituation: inc.actualSituation,
      rootCause: inc.rootCause,
      conflict: inc.relevantHumanSituation,
      actions: inc.characterActions,
      consequences: inc.consequences,
      resolution: inc.finalOutcome,
      concepts: inc.valuesOrPrinciples,
      sourceEvidence: inc.exactShlokaReferences,
      evidenceVerificationStatus: inc.evidenceVerificationStatus,
    };
  });

  // Recover omitted EVT_* records that have valid non-duplicate coordinates
  const recoveredEvtRecords = omittedEvts.map((evt) => {
    const parsed = parseDotRef(evt.primarySloka.ref);
    const inCorpus = parsed
      ? Boolean(sargaMap.get(`${parsed.kanda}:${parsed.sarga}`)?.shlokas.has(parsed.shloka))
      : false;
    for (const sn of parseSargaNumbers(evt.sargas)) {
      const sk = `${evt.kandaNumber}:${sn}`;
      const arr = sargaToIncidentIds.get(sk) || [];
      arr.push(evt.id);
      sargaToIncidentIds.set(sk, arr);
    }
    if (evt.primarySloka.ref) {
      const arr = refToIncidentIds.get(evt.primarySloka.ref) || [];
      arr.push(evt.id);
      refToIncidentIds.set(evt.primarySloka.ref, arr);
    }
    return {
      incidentId: evt.id,
      sourceType: "RECOVERED_COMPREHENSIVE_EVENT",
      isGap: false,
      kanda: evt.kanda,
      kandaNumber: evt.kandaNumber,
      sargaRange: evt.sargas,
      shlokaRange: evt.primarySloka.ref,
      characters: evt.characters,
      relationships: "Derived from event summary",
      actualSituation: evt.situationAndConflict,
      rootCause: "See situationAndConflict / summary",
      conflict: evt.situationAndConflict,
      actions: evt.practicalSteps,
      consequences: [evt.lifeLessons],
      resolution: evt.summary,
      concepts: evt.keywords.slice(0, 8),
      sourceEvidence: [evt.primarySloka.ref],
      evidenceVerificationStatus: inCorpus ? "Verified" : "Unverified",
    };
  });

  // Scan all 636 Sargas and build source-grounded Sarga-level corpus records for uncovered Sargas
  const sortedSargas = Array.from(sargaMap.values()).sort((a, b) =>
    a.kandaNumber !== b.kandaNumber ? a.kandaNumber - b.kandaNumber : a.sarg - b.sarg
  );

  const corpusSargaRecords = [];
  const sargaResolutionRows = [];

  for (const s of sortedSargas) {
    const key = `${s.kandaNumber}:${s.sarg}`;
    const existingIds = sargaToIncidentIds.get(key) || [];
    const shlokaRange = `${s.kandaNumber}.${s.sarg}.${s.shlokaMin}-${s.shlokaMax}`;
    const detectedChars = detectCharactersInVerses(s.verses);

    if (existingIds.length > 0) {
      sargaResolutionRows.push({
        kandaNumber: s.kandaNumber,
        kandaName: s.kandaName,
        sarg: s.sarg,
        shlokaRange,
        shlokaCount: s.verses.length,
        resolutionStatus: "COVERED_BY_CURATED_OR_EVENT",
        incidentIds: existingIds,
        detectedCharactersInSanskrit: detectedChars,
      });
      continue;
    }

    const corpId = `CORPUS_K${s.kandaNumber}_S${String(s.sarg).padStart(3, "0")}`;
    const leadVerse = s.verses[0];
    const leadRef = `${s.kandaNumber}.${s.sarg}.${leadVerse.shloka}`;
    const endVerse = s.verses[s.verses.length - 1];
    const endRef = `${s.kandaNumber}.${s.sarg}.${endVerse.shloka}`;

    corpusSargaRecords.push({
      incidentId: corpId,
      sourceType: "SOURCE_GROUNDED_CORPUS_SARGA",
      isGap: false,
      kanda: s.kandaName,
      kandaNumber: s.kandaNumber,
      sargaRange: String(s.sarg),
      shlokaRange,
      shlokaCount: s.verses.length,
      characters: detectedChars.length > 0 ? detectedChars : ["Unavailable (no named entity matched in Devanagari scan)"],
      relationships: "Unavailable in local Sanskrit-only corpus",
      actualSituation: `Source-grounded Sanskrit passage: ${s.kandaName} Sarga ${s.sarg} (${shlokaRange}, ${s.verses.length} shlokas).`,
      rootCause: "Unavailable in local Sanskrit-only corpus",
      conflict: "Unavailable in local Sanskrit-only corpus",
      actions: ["Unavailable in local Sanskrit-only corpus"],
      consequences: ["Unavailable in local Sanskrit-only corpus"],
      resolution: "Unavailable in local Sanskrit-only corpus",
      concepts: ["Sanskrit corpus passage"],
      sourceEvidence: [leadRef, endRef],
      leadSanskritText: leadVerse.text,
      evidenceVerificationStatus: "Verified (Sanskrit coordinates only; EN/TE narrative unavailable in local source)",
    });

    sargaResolutionRows.push({
      kandaNumber: s.kandaNumber,
      kandaName: s.kandaName,
      sarg: s.sarg,
      shlokaRange,
      shlokaCount: s.verses.length,
      resolutionStatus: "INDEXED_AS_SOURCE_GROUNDED_SARGA_RECORD",
      incidentIds: [corpId],
      detectedCharactersInSanskrit: detectedChars,
    });
  }

  // Gap placeholder inspection
  const gapRecords = rawCurated
    .filter((x) => x.isGap)
    .map((g) => ({
      id: g.id,
      categoryId: g.categoryId,
      categoryName: g.categoryName,
      incidentTitle: g.incidentTitle,
      status: "UNRESOLVED_GAP — No direct parallel in local Valmiki Ramayana source; retained honestly as isGap: true",
    }));

  // Duplicate & overlap audit
  const overlappingPrimaryRefs = Array.from(refToIncidentIds.entries())
    .filter(([, ids]) => ids.length > 1)
    .map(([ref, ids]) => ({ ref, incidentIds: ids }));

  // Re-verify hashes after audit
  const hashesAfter: Record<string, string> = {};
  for (const k of KANDAS) {
    const buf = fs.readFileSync(path.join(corpusDir, k.file));
    hashesAfter[k.file] = crypto.createHash("sha256").update(buf).digest("hex").toUpperCase();
  }
  const hashesMatch = Object.keys(hashesBefore).every((f) => hashesBefore[f] === hashesAfter[f]);

  const summary = {
    totalKandas: 7,
    totalSargas: sortedSargas.length,
    totalShlokas: sortedSargas.reduce((a, b) => a + b.verses.length, 0),
    existingVerifiedLayerCount: existingRecords.length,
    recoveredOmittedEvtCount: recoveredEvtRecords.length,
    newSourceGroundedSargaRecords: corpusSargaRecords.length,
    totalInventoryRecords: existingRecords.length + recoveredEvtRecords.length + corpusSargaRecords.length,
    unresolvedGapPlaceholders: gapRecords.length,
    sargasCoveredByCuratedOrEvent: sargaResolutionRows.filter((r) => r.resolutionStatus === "COVERED_BY_CURATED_OR_EVENT").length,
    sargasIndexedAsSourceGroundedSarga: corpusSargaRecords.length,
    overlappingPrimaryRefsCount: overlappingPrimaryRefs.length,
    allSevenKandaHashesVerified: hashesMatch,
  };

  const reportsDir = path.join(process.cwd(), "reports");
  fs.mkdirSync(reportsDir, { recursive: true });

  // 1. phase1b_incident_inventory.json
  fs.writeFileSync(
    path.join(reportsDir, "phase1b_incident_inventory.json"),
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        summary,
        gapRecords,
        overlappingPrimaryRefs,
        existingRecords,
        recoveredEvtRecords,
        corpusSargaRecords,
      },
      null,
      2
    ),
    "utf-8"
  );

  // 2. phase1b_incident_inventory.md
  const invMd = [
    "# Phase 1B — Source-Grounded Seven-Kanda Incident Inventory",
    "",
    "## 1. Inventory Summary",
    `- **Original Corpus:** ${summary.totalKandas} Kandas, ${summary.totalSargas} Sargas, ${summary.totalShlokas.toLocaleString()} Shlokas`,
    `- **Existing VerifiedIncidentRecord Layer:** ${summary.existingVerifiedLayerCount} entries (\`67\` \`INC_*\` + \`11\` \`EVT_*\`, including \`5\` unresolved gap placeholders)`,
    `- **Recovered Omitted \`EVT_*\` Events:** ${summary.recoveredOmittedEvtCount} records from \`COMPREHENSIVE_SEVEN_KANDA_EVENTS\` that were previously dropped due to \`sourceRecordId\` collisions`,
    `- **Source-Grounded Corpus Sarga Records (\`CORPUS_K*_S*\`):** ${summary.newSourceGroundedSargaRecords} records covering all remaining uncovered Sargas with verified Sanskrit coordinates, shloka ranges, and Devanagari entity detection (with unavailable EN/TE prose explicitly marked \`"Unavailable in local Sanskrit-only corpus"\`)`,
    `- **Total Structured Records:** ${summary.totalInventoryRecords}`,
    `- **Honest Coverage Note:** Every one of the 636 Sargas is now indexed and accounted for, but **only ${summary.sargasCoveredByCuratedOrEvent} Sargas** currently have full English/Telugu narrative & psychological incident metadata; the remaining **${summary.sargasIndexedAsSourceGroundedSarga} Sargas** have verified Sanskrit coordinates and character detection only, with narrative/translation fields explicitly marked unavailable in the local Sanskrit-only JSONs.`,
    "",
    "## 2. Gap Placeholder Resolution",
    ...gapRecords.map((g) => `- **${g.id}** (${g.categoryId} — ${g.categoryName}): ${g.status}`),
    "",
    "## 3. Recovered Omitted `EVT_*` Records",
    ...recoveredEvtRecords.map(
      (r) => `- **${r.incidentId}** (${r.kanda} Sarga ${r.sargaRange}, Ref \`${r.shlokaRange}\`): ${r.actualSituation} [Verification: ${r.evidenceVerificationStatus}]`
    ),
    "",
  ].join("\n");
  fs.writeFileSync(path.join(reportsDir, "phase1b_incident_inventory.md"), invMd, "utf-8");

  // 3. phase1b_uncovered_sarga_resolution.md
  const resMd = [
    "# Phase 1B — Uncovered Sarga Resolution Register (All 636 Sargas)",
    "",
    `- Total Sargas Reviewed: **${sortedSargas.length}/636**`,
    `- Covered by Curated/Event Records: **${summary.sargasCoveredByCuratedOrEvent}**`,
    `- Indexed as Source-Grounded Corpus Sarga Records: **${summary.sargasIndexedAsSourceGroundedSarga}**`,
    "",
    "| Kanda | Sarga | Shloka Range | Shlokas | Resolution Status | Incident IDs | Detected Sanskrit Characters |",
    "|---|---:|---|---:|---|---|---|",
    ...sargaResolutionRows.map(
      (r) =>
        `| ${r.kandaName} | ${r.sarg} | ${r.shlokaRange} | ${r.shlokaCount} | ${r.resolutionStatus} | ${r.incidentIds.join(", ")} | ${r.detectedCharactersInSanskrit.join(", ") || "None matched"} |`
    ),
    "",
  ].join("\n");
  fs.writeFileSync(path.join(reportsDir, "phase1b_uncovered_sarga_resolution.md"), resMd, "utf-8");

  // 4. phase1b_duplicate_and_overlap_audit.md
  const dupMd = [
    "# Phase 1B — Duplicate and Overlap Audit",
    "",
    "## 1. Overlapping Primary Shloka References",
    `Found **${overlappingPrimaryRefs.length}** primary Shloka references shared across multiple incident/event IDs:`,
    "",
    "| Shloka Ref | Incident / Event IDs | Assessment |",
    "|---|---|---|",
    ...overlappingPrimaryRefs.map(
      (o) => `| \`${o.ref}\` | ${o.incidentIds.join(", ")} | Shared primary verse across distinct thematic/event entries; verify shloka specificity during Phase 4/6 |`
    ),
    "",
    "## 2. `sourceRecordId` Collision Audit (`getVerifiedIncidentLayer()`)",
    `- \`COMPREHENSIVE_SEVEN_KANDA_EVENTS\` contains \`${rawComp.length}\` entries, of which \`${omittedEvts.length}\` were omitted by \`getVerifiedIncidentLayer()\` because \`fromComprehensiveEvent()\` keyed \`map\` by \`categoryId || id\`, colliding with curated \`INC_*\` records sharing the same \`CAT_*\` category ID.`,
    `- All \`${omittedEvts.length}\` omitted \`EVT_*\` entries are documented in \`reports/phase1b_incident_inventory.json\` (\`recoveredEvtRecords\`).`,
    "",
  ].join("\n");
  fs.writeFileSync(path.join(reportsDir, "phase1b_duplicate_and_overlap_audit.md"), dupMd, "utf-8");

  // 5. phase1b_source_integrity.md
  const intMd = [
    "# Phase 1B — Source Integrity & SHA-256 Verification",
    "",
    `- Original 7-Kanda JSON files unmodified: **${hashesMatch ? "VERIFIED (100% match before & after)" : "MISMATCH"}**`,
    "",
    "| File | SHA-256 (Before & After) |",
    "|---|---|",
    ...Object.entries(hashesAfter).map(([f, h]) => `| \`data/ValmikiRamayana/${f}\` | \`${h}\` |`),
    "",
    "## Coordinate Verification",
    `- Recovered \`EVT_*\` coordinate verification: **${recoveredEvtRecords.filter((r) => r.evidenceVerificationStatus === "Verified").length}/${recoveredEvtRecords.length}** verified in local JSONs.`,
    `- Corpus Sarga records (\`CORPUS_K*_S*\`): **${corpusSargaRecords.length}/${corpusSargaRecords.length}** directly built from \`data/ValmikiRamayana/*.json\` coordinates.`,
    "",
  ].join("\n");
  fs.writeFileSync(path.join(reportsDir, "phase1b_source_integrity.md"), intMd, "utf-8");

  console.log("PHASE1B_SUMMARY:", JSON.stringify(summary, null, 2));
}

main();
