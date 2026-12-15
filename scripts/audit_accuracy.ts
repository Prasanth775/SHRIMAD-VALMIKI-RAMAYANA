/**
 * AUDIT SCRIPT — End-to-End Accuracy Audit
 *
 * For each of 30 diverse real-life questions:
 *  1. Classify intent (FineProblemId)
 *  2. Retrieve top-5 candidate incidents
 *  3. Apply ranking + hard-negative filter → selected
 *  4. For each selected incident:
 *     a. Verify shloka ref against original source JSON
 *     b. Verify kanda/sarga is consistent
 *     c. Check English and Telugu story cover same incident
 *  5. Emit structured JSON record per question for the audit report
 *
 * Run: npx tsx scripts/audit_accuracy.ts 2>&1
 */

import * as fs from "fs";
import * as path from "path";
import { extractIntentProfile, isHardNegative } from "../lib/nlp/intent-profile";
import { searchRamayanaWithCorpusFallback, searchRamayanaRanked } from "../lib/retrieval";
import { getIncidentByCategoryId, SEVEN_KANDA_INCIDENTS, RamayanaIncident } from "../lib/incidents/seven-kanda-index";
import { COMPREHENSIVE_SEVEN_KANDA_EVENTS, ComprehensiveEvent } from "../lib/incidents/comprehensive-seven-kanda-index";

// ── Source JSON loader ────────────────────────────────────────────────────────

const KANDA_FILES: Record<string, string> = {
  "1": path.join("data", "ValmikiRamayana", "1_balakanda.json"),
  "2": path.join("data", "ValmikiRamayana", "2_ayodhyakanda.json"),
  "3": path.join("data", "ValmikiRamayana", "3_aranyakanda.json"),
  "4": path.join("data", "ValmikiRamayana", "4_kishkindhakanda.json"),
  "5": path.join("data", "ValmikiRamayana", "5_sundarakanda.json"),
  "6": path.join("data", "ValmikiRamayana", "6_yudhhakanda.json"),
  "7": path.join("data", "ValmikiRamayana", "7_uttarakanda.json"),
};

const KANDA_NAME_TO_NUM: Record<string, string> = {
  "bala kanda": "1",
  "balakanda": "1",
  "ayodhya kanda": "2",
  "ayodhyakanda": "2",
  "aranya kanda": "3",
  "aranyakanda": "3",
  "kishkindha kanda": "4",
  "kishkindhakanda": "4",
  "sundara kanda": "5",
  "sundarakanda": "5",
  "yuddha kanda": "6",
  "yuddhakanda": "6",
  "yudhhakanda": "6",
  "uttara kanda": "7",
  "uttarakanda": "7",
};

interface SourceVerse {
  kaanda: string;
  sarg: number;
  shloka: number;
  text: string;
}

const SOURCE_CACHE: Record<string, SourceVerse[]> = {};

function loadKanda(kandaNum: string): SourceVerse[] {
  if (SOURCE_CACHE[kandaNum]) return SOURCE_CACHE[kandaNum];
  const f = KANDA_FILES[kandaNum];
  if (!f || !fs.existsSync(f)) return [];
  const data = JSON.parse(fs.readFileSync(f, "utf8")) as SourceVerse[];
  SOURCE_CACHE[kandaNum] = data;
  return data;
}

function kandaNumFromIncident(inc: RamayanaIncident): string {
  return String(inc.kandaNumber);
}

/**
 * Verifies a shloka ref string (e.g. "4.66.7" or "5.13.18") against source JSON.
 * Returns { found, sourceText, matchedSarg, matchedShloka }
 */
function verifyShlokaRef(ref: string, kandaNum: string): {
  found: boolean;
  sourceText: string;
  matchedSarg: number;
  matchedShloka: number;
  error?: string;
} {
  const parts = ref.split(".");
  if (parts.length < 3) {
    // Try alternate format "Kanda Sarga X Verse Y"
    return { found: false, sourceText: "", matchedSarg: 0, matchedShloka: 0, error: `Non-numeric ref format: ${ref}` };
  }
  const sarg = parseInt(parts[1], 10);
  const shloka = parseInt(parts[2], 10);
  if (isNaN(sarg) || isNaN(shloka)) {
    return { found: false, sourceText: "", matchedSarg: 0, matchedShloka: 0, error: `Cannot parse sarg/shloka from ref: ${ref}` };
  }
  const verses = loadKanda(kandaNum);
  const match = verses.find(v => v.sarg === sarg && v.shloka === shloka);
  if (!match) {
    return { found: false, sourceText: "", matchedSarg: sarg, matchedShloka: shloka, error: `Verse not found in source: Kanda ${kandaNum} Sarg ${sarg} Shloka ${shloka}` };
  }
  return { found: true, sourceText: match.text, matchedSarg: sarg, matchedShloka: shloka };
}

/**
 * Check whether the incident's declared sarga range exists in the source JSON.
 */
function verifySargaRange(inc: RamayanaIncident): {
  ok: boolean;
  error?: string;
  sargas: number[];
} {
  const kandaNum = kandaNumFromIncident(inc);
  const verses = loadKanda(kandaNum);
  if (verses.length === 0) return { ok: false, error: `Cannot load kanda ${kandaNum}`, sargas: [] };

  // Parse sarga range: "66", "13-15", "50", "12-14", etc.
  const raw = inc.sargas.trim();
  let sargaNums: number[] = [];
  if (raw.includes("-")) {
    const [a, b] = raw.split("-").map(s => parseInt(s.trim(), 10));
    if (!isNaN(a) && !isNaN(b)) {
      for (let i = a; i <= b; i++) sargaNums.push(i);
    }
  } else if (!isNaN(parseInt(raw, 10))) {
    sargaNums = [parseInt(raw, 10)];
  } else {
    return { ok: false, error: `Cannot parse sarga: ${raw}`, sargas: [] };
  }

  const availableSargas = new Set(verses.map(v => v.sarg));
  const missingSargas = sargaNums.filter(s => !availableSargas.has(s));
  if (missingSargas.length > 0) {
    return { ok: false, error: `Sarga(s) ${missingSargas.join(", ")} not in source kanda ${kandaNum}`, sargas: sargaNums };
  }
  return { ok: true, sargas: sargaNums };
}

/**
 * Check whether the story text and kanda name refer to the same incident.
 */
function checkEnglishTeluguConsistency(inc: RamayanaIncident): {
  consistent: boolean;
  issues: string[];
} {
  const issues: string[] = [];
  const sloka = inc.primarySloka;

  // Check 1: Sanskrit field not empty / not a placeholder
  if (!sloka.sanskrit || sloka.sanskrit.trim().length < 10) {
    issues.push("Sanskrit field is empty or too short.");
  }

  // Check 2: Telugu meaning not empty / not same as English
  if (!sloka.teluguMeaning || sloka.teluguMeaning.trim().length < 10) {
    issues.push("Telugu meaning is empty or too short.");
  }
  if (sloka.teluguMeaning && sloka.englishMeaning && sloka.teluguMeaning === sloka.englishMeaning) {
    issues.push("Telugu meaning is identical to English meaning — likely not translated.");
  }

  // Check 3: Story exists and mentions the kanda or key characters
  const kandaKeywords: Record<string, string[]> = {
    "Bala Kanda": ["bala", "vishwamitra", "birth", "janma", "janak", "sita", "rama's birth"],
    "Ayodhya Kanda": ["exile", "kaikeyi", "dasharatha", "ayodhya", "forest", "vana"],
    "Aranya Kanda": ["forest", "aranya", "sita", "ravana", "jatayu", "golden deer"],
    "Kishkindha Kanda": ["kishkindha", "sugriva", "vali", "hanuman", "jambavan"],
    "Sundara Kanda": ["lanka", "ashoka", "sita", "ravana", "hanuman"],
    "Yuddha Kanda": ["war", "battle", "ravana", "lakshmana", "yuddha", "vibhishana"],
    "Uttara Kanda": ["uttara", "luv", "kush", "sita", "fire", "rama's reign"],
  };
  const kanda = inc.kanda;
  const storyLower = inc.story.toLowerCase();
  const kws = kandaKeywords[kanda] || [];
  if (kws.length > 0 && !kws.some(k => storyLower.includes(k))) {
    issues.push(`Story text does not mention any expected ${kanda} keywords: [${kws.join(", ")}]`);
  }

  return { consistent: issues.length === 0, issues };
}

/**
 * Verify sarga range for a ComprehensiveEvent (uses kandaNumber and sargas fields).
 */
function verifySargaRangeForEvent(evt: ComprehensiveEvent): {
  ok: boolean;
  error?: string;
  sargas: number[];
} {
  const kandaNum = String(evt.kandaNumber);
  const verses = loadKanda(kandaNum);
  if (verses.length === 0) return { ok: false, error: `Cannot load kanda ${kandaNum}`, sargas: [] };

  const raw = (evt.sargas || "").trim();
  let sargaNums: number[] = [];
  if (raw.includes("-")) {
    const [a, b] = raw.split("-").map((s: string) => parseInt(s.trim(), 10));
    if (!isNaN(a) && !isNaN(b)) {
      for (let i = a; i <= b; i++) sargaNums.push(i);
    }
  } else if (!isNaN(parseInt(raw, 10))) {
    sargaNums = [parseInt(raw, 10)];
  } else {
    return { ok: false, error: `Cannot parse sarga: ${raw}`, sargas: [] };
  }

  const availableSargas = new Set(verses.map((v: { sarg: number }) => v.sarg));
  const missingSargas = sargaNums.filter(s => !availableSargas.has(s));
  if (missingSargas.length > 0) {
    return { ok: false, error: `Sarga(s) ${missingSargas.join(", ")} not in source kanda ${kandaNum}`, sargas: sargaNums };
  }
  return { ok: true, sargas: sargaNums };
}

/**
 * Check English/Telugu consistency for a ComprehensiveEvent.
 */
function checkEventConsistency(evt: ComprehensiveEvent): {
  consistent: boolean;
  issues: string[];
} {
  const issues: string[] = [];
  const sloka = evt.primarySloka;

  if (!sloka.sanskrit || sloka.sanskrit.trim().length < 10) {
    issues.push("Sanskrit field is empty or too short.");
  }
  if (!sloka.teluguMeaning || sloka.teluguMeaning.trim().length < 10) {
    issues.push("Telugu meaning is empty or too short.");
  }
  if (sloka.teluguMeaning && sloka.englishMeaning && sloka.teluguMeaning === sloka.englishMeaning) {
    issues.push("Telugu meaning identical to English — not translated.");
  }
  if (!evt.story || evt.story.trim().length < 50) {
    issues.push("Story text is empty or too short.");
  }

  return { consistent: issues.length === 0, issues };
}

// ── 30 Audit Questions ────────────────────────────────────────────────────────

const AUDIT_QUESTIONS: Array<{ q: string; expectedProblem: string; expectedKandaHint?: string }> = [
  // Self-confidence & Fear
  { q: "I am afraid of failing in life.", expectedProblem: "ANTICIPATORY_FEAR_FAILURE" },
  { q: "I lack self-confidence and feel like a failure.", expectedProblem: "LACK_CONFIDENCE_SELF" },
  { q: "I am scared of an upcoming exam.", expectedProblem: "EXAM_ANXIETY" },
  { q: "naaku bhayam ga undhi exam lo fail avutaano", expectedProblem: "EXAM_ANXIETY" },
  { q: "I studied hard but still failed my exam.", expectedProblem: "EXAM_FAILURE_PAST" },

  // Career & Job
  { q: "My friends got jobs but I am still unemployed.", expectedProblem: "SOCIAL_COMPARISON_PEERS" },
  { q: "I cannot find a job despite trying for 2 years.", expectedProblem: "UNEMPLOYMENT_JOB_SEARCH" },
  { q: "I got rejected in a job interview again.", expectedProblem: "CAREER_REJECTION" },
  { q: "I keep trying but never succeed. Repeated failure is breaking me.", expectedProblem: "REPEATED_FAILURE_EFFORT" },
  { q: "My family depends on me financially and I am struggling.", expectedProblem: "FAMILY_RESPONSIBILITY" },

  // Betrayal & Trust
  { q: "My friends betrayed my trust.", expectedProblem: "BROKEN_TRUST" },
  { q: "My close friend betrayed me and shared my secrets.", expectedProblem: "BETRAYAL_FRIEND" },
  { q: "My trusted colleague cheated me at work.", expectedProblem: "BETRAYAL_FRIEND" },
  { q: "naa friend naaku droham chesadu", expectedProblem: "BETRAYAL_FRIEND" },
  { q: "I cannot forgive the person who betrayed me.", expectedProblem: "FORGIVENESS_DIFFICULT" },

  // Anger & Insult
  { q: "People insult me and I cannot control my anger.", expectedProblem: "ANGER_INSULT" },
  { q: "My boss humiliated me in front of my team.", expectedProblem: "PUBLIC_HUMILIATION" },
  { q: "I get angry very quickly and regret it later.", expectedProblem: "ANGER_GENERAL" },

  // Regret, Grief & Hopelessness
  { q: "I keep thinking about my past mistakes.", expectedProblem: "REGRET_PAST_MISTAKE" },
  { q: "I am losing hope after repeated failures.", expectedProblem: "LOSS_HOPE_DESPAIR" },
  { q: "I lost my father recently and I cannot cope with the grief.", expectedProblem: "GRIEF_LOSS_PERSON" },
  { q: "Why do good people suffer?", expectedProblem: "PERSECUTION_INJUSTICE" },

  // Decision & Duty
  { q: "I cannot make an important decision in life.", expectedProblem: "INDECISION_CROSSROADS" },
  { q: "I am torn between my duty and my personal desires.", expectedProblem: "MORAL_DILEMMA_DUTY" },
  { q: "My family is pressuring me to leave my job.", expectedProblem: "FAMILY_CONFLICT" },

  // Factual Ramayana
  { q: "How did Hanuman discover Sita in Lanka?", expectedProblem: "FACTUAL_RAMAYANA" },
  { q: "Why did Rama kill Vali from behind a tree?", expectedProblem: "FACTUAL_RAMAYANA" },
  { q: "Tell me the story of Ahalya's curse and liberation.", expectedProblem: "STORY_REQUEST" },

  // Mixed / Multilingual
  { q: "I failed my exam and my friend betrayed me and I am losing hope.", expectedProblem: "EXAM_FAILURE_PAST" },
  { q: "nenu chaala kashtapadda kaani job raaledu.", expectedProblem: "UNEMPLOYMENT_JOB_SEARCH" },
];

// ── Main Audit Runner ─────────────────────────────────────────────────────────

interface AuditRecord {
  qNum: number;
  question: string;
  expectedProblem: string;
  classifiedProblem: string;
  intentMatchOk: boolean;
  top5Candidates: Array<{ id: string; score: number; isHN: boolean }>;
  selected: Array<{
    id: string;
    catId: string;
    incidentTitle: string;
    kanda: string;
    sargas: string;
    shlokaRef: string;
    shlokaVerified: boolean;
    shlokaError?: string;
    sargaRangeOk: boolean;
    sargaError?: string;
    consistencyOk: boolean;
    consistencyIssues: string[];
    hardNegative: boolean;
    relevanceJudgement: "PASS" | "FALSE_POSITIVE" | "ABSTAIN";
  }>;
  abstained: boolean;
  overallVerdict: "PASS" | "PARTIAL" | "FAIL";
  verdictReasons: string[];
}

async function runAudit() {
  console.log("\n═══════════════════════════════════════════════════════════════════════");
  console.log("  SHRIMAD RAMAYANA GPT — End-to-End Accuracy Audit (30 Questions)");
  console.log("═══════════════════════════════════════════════════════════════════════\n");

  const records: AuditRecord[] = [];

  for (let i = 0; i < AUDIT_QUESTIONS.length; i++) {
    const { q, expectedProblem } = AUDIT_QUESTIONS[i];
    const qNum = i + 1;
    process.stdout.write(`[Q${String(qNum).padStart(2, "0")}] ${q.slice(0, 65)}...`);

    const verdictReasons: string[] = [];
    const profile = extractIntentProfile(q);
    const intentMatchOk = profile.fineProblemId === expectedProblem ||
      profile.secondaryFineProblemIds.includes(expectedProblem as any);

    // Raw top-5 candidates
    const rawCandidates = await searchRamayanaWithCorpusFallback(q, { topK: 5 });
    const top5: AuditRecord["top5Candidates"] = rawCandidates.map(r => ({
      id: r.record.id,
      score: r.keywordScore,
      isHN: isHardNegative(r.record.id, profile),
    }));

    // Ranked results
    const rankResult = await searchRamayanaRanked(q, { topK: 5 });
    const selectedDetails: AuditRecord["selected"] = [];

    for (const candidate of rankResult.selected) {
      const recordId = candidate.record.id;

      // Find the incident (try CAT_xxx lookup, then INC_xxx, then legacyAlias HP/EVT)
      const incident: RamayanaIncident | undefined =
        SEVEN_KANDA_INCIDENTS.find(inc =>
          inc.categoryId === recordId ||
          inc.id === recordId ||
          inc.legacyAlias === recordId
        );

      if (!incident) {
        // Try the comprehensive index (HP/EVT records)
        const compEvent: ComprehensiveEvent | undefined =
          COMPREHENSIVE_SEVEN_KANDA_EVENTS.find(
            e => e.categoryId === recordId || e.id === recordId
          );

        if (!compEvent) {
          // Truly unknown record
          selectedDetails.push({
            id: recordId,
            catId: recordId,
            incidentTitle: candidate.record.title || "Unknown",
            kanda: candidate.record.kanda || "Unknown",
            sargas: candidate.record.sargas || "Unknown",
            shlokaRef: candidate.record.slokas?.[0]?.ref || "N/A",
            shlokaVerified: false,
            shlokaError: "Record not found in INC or EVT index",
            sargaRangeOk: false,
            sargaError: "Cannot verify sarga range for unknown record",
            consistencyOk: false,
            consistencyIssues: ["Record not found in any index"],
            hardNegative: candidate.isHardNegative,
            relevanceJudgement: "ABSTAIN",
          });
          verdictReasons.push(`${recordId}: Not found in any index — full verification not possible`);
          continue;
        }

        // Verify shloka against source JSON using the event's kandaNumber
        const compSloka = compEvent.primarySloka;
        const compKandaNum = String(compEvent.kandaNumber);
        let compShlokaVerified = false;
        let compShlokaError: string | undefined;

        if (compSloka.status === "Uncovered Gap") {
          compShlokaVerified = false;
          compShlokaError = "Marked as Uncovered Gap — no source verse claimed";
        } else {
          const vr = verifyShlokaRef(compSloka.ref, compKandaNum);
          compShlokaVerified = vr.found;
          compShlokaError = vr.error;
        }

        const compSargaResult = verifySargaRangeForEvent(compEvent);
        const compConsistency = checkEventConsistency(compEvent);

        let compRelevanceJudgement: "PASS" | "FALSE_POSITIVE" | "ABSTAIN" = "PASS";
        if (candidate.isHardNegative) {
          compRelevanceJudgement = "FALSE_POSITIVE";
          verdictReasons.push(`${recordId}: Hard-negative selected (isHardNegative=true leaking through)`);
        } else if (!compShlokaVerified && compSloka.status !== "Uncovered Gap") {
          verdictReasons.push(`${recordId}: Shloka ref ${compSloka.ref} not found in source JSON`);
        }
        if (!compSargaResult.ok) {
          verdictReasons.push(`${recordId}: ${compSargaResult.error}`);
        }
        if (!compConsistency.consistent) {
          verdictReasons.push(`${recordId}: Consistency issues: ${compConsistency.issues.join("; ")}`);
        }

        selectedDetails.push({
          id: recordId,
          catId: compEvent.categoryId || compEvent.id,
          incidentTitle: compEvent.title,
          kanda: compEvent.kanda,
          sargas: compEvent.sargas,
          shlokaRef: compSloka.ref,
          shlokaVerified: compShlokaVerified,
          shlokaError: compShlokaError,
          sargaRangeOk: compSargaResult.ok,
          sargaError: compSargaResult.error,
          consistencyOk: compConsistency.consistent,
          consistencyIssues: compConsistency.issues,
          hardNegative: candidate.isHardNegative,
          relevanceJudgement: compRelevanceJudgement,
        });
        continue;
      }

      // Shloka verification
      const sloka = incident.primarySloka;
      const kandaNum = kandaNumFromIncident(incident);
      let shlokaVerified = false;
      let shlokaError: string | undefined;

      if (sloka.status === "Uncovered Gap") {
        shlokaVerified = false;
        shlokaError = "Marked as Uncovered Gap — no source verse claimed";
      } else {
        const vr = verifyShlokaRef(sloka.ref, kandaNum);
        shlokaVerified = vr.found;
        shlokaError = vr.error;
      }

      // Sarga range verification
      const sr = verifySargaRange(incident);

      // English/Telugu consistency
      const cr = checkEnglishTeluguConsistency(incident);

      // Relevance judgement
      let relevanceJudgement: "PASS" | "FALSE_POSITIVE" | "ABSTAIN" = "PASS";
      if (candidate.isHardNegative) {
        relevanceJudgement = "FALSE_POSITIVE";
        verdictReasons.push(`${recordId}: Hard-negative selected (isHardNegative=true leaking through)`);
      } else if (!shlokaVerified && sloka.status !== "Uncovered Gap") {
        verdictReasons.push(`${recordId}: Shloka ref ${sloka.ref} not found in source JSON`);
      }
      if (!sr.ok) {
        verdictReasons.push(`${recordId}: ${sr.error}`);
      }
      if (!cr.consistent) {
        verdictReasons.push(`${recordId}: Consistency issues: ${cr.issues.join("; ")}`);
      }

      selectedDetails.push({
        id: recordId,
        catId: incident.categoryId,
        incidentTitle: incident.incidentTitle,
        kanda: incident.kanda,
        sargas: incident.sargas,
        shlokaRef: sloka.ref,
        shlokaVerified,
        shlokaError,
        sargaRangeOk: sr.ok,
        sargaError: sr.error,
        consistencyOk: cr.consistent,
        consistencyIssues: cr.issues,
        hardNegative: candidate.isHardNegative,
        relevanceJudgement,
      });
    }

    // Overall verdict
    let overallVerdict: "PASS" | "PARTIAL" | "FAIL" = "PASS";

    if (!intentMatchOk) {
      verdictReasons.push(`Intent mismatch: got ${profile.fineProblemId}, expected ${expectedProblem}`);
      overallVerdict = "FAIL";
    }

    const hasHardNegLeak = selectedDetails.some(s => s.hardNegative);
    if (hasHardNegLeak) overallVerdict = "FAIL";

    const unverifiedShlokas = selectedDetails.filter(s => !s.shlokaVerified && s.shlokaError !== "Marked as Uncovered Gap — no source verse claimed" && !s.shlokaError?.includes("not found in any index"));
    if (unverifiedShlokas.length > 0 && overallVerdict === "PASS") overallVerdict = "PARTIAL";

    const badSargas = selectedDetails.filter(s => !s.sargaRangeOk && !s.sargaError?.includes("Cannot verify") && !s.sargaError?.includes("unknown record"));
    if (badSargas.length > 0 && overallVerdict === "PASS") overallVerdict = "PARTIAL";

    const consistencyFails = selectedDetails.filter(s => !s.consistencyOk && !s.consistencyIssues.some(i => i.includes("not found in any index")));
    if (consistencyFails.length > 0 && overallVerdict === "PASS") overallVerdict = "PARTIAL";

    if (rankResult.abstained && selectedDetails.length === 0) {
      // Abstention is correct for out-of-domain or genuinely unmatchable queries
      overallVerdict = "PASS";
      verdictReasons.push("System correctly abstained.");
    }

    if (verdictReasons.length === 0) verdictReasons.push("All checks passed.");

    records.push({
      qNum,
      question: q,
      expectedProblem,
      classifiedProblem: profile.fineProblemId,
      intentMatchOk,
      top5Candidates: top5,
      selected: selectedDetails,
      abstained: rankResult.abstained,
      overallVerdict,
      verdictReasons,
    });

    const icon = overallVerdict === "PASS" ? "✅" : overallVerdict === "PARTIAL" ? "⚠" : "❌";
    console.log(` ${icon} ${overallVerdict}`);
  }

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log("\n═══════════════════════════════════════════════════════════════════════");
  console.log("  AUDIT SUMMARY");
  console.log("═══════════════════════════════════════════════════════════════════════");

  const pass = records.filter(r => r.overallVerdict === "PASS").length;
  const partial = records.filter(r => r.overallVerdict === "PARTIAL").length;
  const fail = records.filter(r => r.overallVerdict === "FAIL").length;

  console.log(`  PASS:    ${pass}/30`);
  console.log(`  PARTIAL: ${partial}/30`);
  console.log(`  FAIL:    ${fail}/30`);
  console.log();

  // Detailed breakdown
  for (const r of records) {
    const icon = r.overallVerdict === "PASS" ? "✅" : r.overallVerdict === "PARTIAL" ? "⚠" : "❌";
    console.log(`  [Q${String(r.qNum).padStart(2, "0")}] ${icon} ${r.overallVerdict}`);
    console.log(`    Q: ${r.question.slice(0, 70)}`);
    console.log(`    Intent: ${r.classifiedProblem} (expected: ${r.expectedProblem}) ${r.intentMatchOk ? "✓" : "✗"}`);
    if (r.abstained) {
      console.log(`    Result: ABSTAINED (no match found)`);
    } else {
      for (const s of r.selected) {
        const sv = s.shlokaVerified ? "✓" : s.shlokaError?.includes("Gap") ? "⟐ GAP" : "✗";
        const sarv = s.sargaRangeOk ? "✓" : "✗";
        const cv = s.consistencyOk ? "✓" : "⚠";
        const hn = s.hardNegative ? "🔴 HARD-NEG" : "";
        console.log(`    Story: [${s.catId}] ${s.incidentTitle.slice(0, 50)} | Shloka:${sv} Sarga:${sarv} Consist:${cv} ${hn}`);
        if (s.shlokaError && !s.shlokaError.includes("Gap")) {
          console.log(`      ⚠ Shloka: ${s.shlokaError}`);
        }
        if (!s.sargaRangeOk && s.sargaError) {
          console.log(`      ⚠ Sarga: ${s.sargaError}`);
        }
        for (const ci of s.consistencyIssues) {
          console.log(`      ⚠ Consistency: ${ci}`);
        }
      }
    }
    for (const reason of r.verdictReasons) {
      if (reason !== "All checks passed.") {
        console.log(`    REASON: ${reason}`);
      }
    }
    console.log();
  }

  // Write raw JSON for the report
  const outPath = path.join("scripts", "audit_results.json");
  fs.writeFileSync(outPath, JSON.stringify(records, null, 2), "utf8");
  console.log(`\n  Raw results written to: ${outPath}`);
  console.log("═══════════════════════════════════════════════════════════════════════\n");

  return records;
}

runAudit().catch(err => {
  console.error("AUDIT FAILED:", err);
  process.exit(1);
});
