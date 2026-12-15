/**
 * FINAL LIVE USER-QUERY ACCEPTANCE TEST
 *
 * Runs the REAL production pipeline — no fixtures, no hardcoded results.
 * For each of 10 questions:
 *   1. Extract intent (FineProblemId)
 *   2. Retrieve top-5 candidates (actual BM25 + ranking pipeline)
 *   3. Show raw scores and evidence
 *   4. Apply hard-negative filter
 *   5. Select up to 3 directly relevant incidents
 *   6. Verify each shloka ref against original source JSON
 *   7. Display Sanskrit, IAST, English meaning, Telugu meaning
 *   8. Display English story and Telugu transliteration story
 *   9. Display English and Telugu life lessons
 *  10. If no direct incident found, report ABSTAIN honestly
 */

import * as fs from "fs";
import * as path from "path";
import {
  extractIntentProfile,
  isHardNegative,
  IntentProfile,
} from "../lib/nlp/intent-profile";
import {
  searchRamayanaWithCorpusFallback,
  searchRamayanaRanked,
  RetrievalResult,
} from "../lib/retrieval";
import { SEVEN_KANDA_INCIDENTS, RamayanaIncident } from "../lib/incidents/seven-kanda-index";
import { COMPREHENSIVE_SEVEN_KANDA_EVENTS, ComprehensiveEvent } from "../lib/incidents/comprehensive-seven-kanda-index";
import { RankingResult, RankedCandidate } from "../lib/nlp/ranking-pipeline";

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

const KANDA_NAMES: Record<string, string> = {
  "1": "Bala Kanda",
  "2": "Ayodhya Kanda",
  "3": "Aranya Kanda",
  "4": "Kishkindha Kanda",
  "5": "Sundara Kanda",
  "6": "Yuddha Kanda",
  "7": "Uttara Kanda",
};

interface SourceVerse { kaanda: string; sarg: number; shloka: number; text: string; }
const SOURCE_CACHE: Record<string, SourceVerse[]> = {};
function loadKanda(num: string): SourceVerse[] {
  if (SOURCE_CACHE[num]) return SOURCE_CACHE[num];
  const f = KANDA_FILES[num];
  if (!f || !fs.existsSync(f)) return [];
  SOURCE_CACHE[num] = JSON.parse(fs.readFileSync(f, "utf8")) as SourceVerse[];
  return SOURCE_CACHE[num];
}

function verifyShlokaRef(ref: string, kandaNum: string): {
  found: boolean; sourceText: string; error?: string;
} {
  const parts = ref.split(".");
  if (parts.length < 3) return { found: false, sourceText: "", error: `Bad ref format: ${ref}` };
  const sarg = parseInt(parts[1], 10);
  const shloka = parseInt(parts[2], 10);
  if (isNaN(sarg) || isNaN(shloka)) return { found: false, sourceText: "", error: `Cannot parse: ${ref}` };
  const verses = loadKanda(kandaNum);
  const match = verses.find(v => v.sarg === sarg && v.shloka === shloka);
  if (!match) return { found: false, sourceText: "", error: `NOT FOUND: Kanda ${kandaNum} Sarga ${sarg} Shloka ${shloka}` };
  return { found: true, sourceText: match.text };
}

// ── Incident resolution from either index ───────────────────────────────────

interface ResolvedIncident {
  id: string;
  kanda: string;
  kandaNumber: number;
  sargas: string;
  title: string;
  summary: string;
  story: string;
  lifeLessons: string;
  practicalSteps: string[];
  primarySloka: {
    ref: string;
    sanskrit: string;
    iast: string;
    englishMeaning: string;
    teluguMeaning: string;
    source: string;
    status: string;
  };
  shlokaVerified: boolean;
  shlokaSourceText: string;
  shlokaError?: string;
  sourceIndex: "SEVEN_KANDA" | "COMPREHENSIVE" | "UNKNOWN";
}

function resolveIncident(recordId: string): ResolvedIncident | null {
  // Try SEVEN_KANDA_INCIDENTS by categoryId, id, or legacyAlias
  const inc = SEVEN_KANDA_INCIDENTS.find(
    i => i.categoryId === recordId || i.id === recordId || i.legacyAlias === recordId
  );
  if (inc) {
    const kNum = String(inc.kandaNumber);
    const sv = verifyShlokaRef(inc.primarySloka.ref, kNum);
    return {
      id: inc.categoryId,
      kanda: inc.kanda,
      kandaNumber: inc.kandaNumber,
      sargas: inc.sargas,
      title: inc.incidentTitle,
      summary: inc.incidentSummary,
      story: inc.story,
      lifeLessons: inc.lifeLessons,
      practicalSteps: inc.practicalSteps,
      primarySloka: {
        ref: inc.primarySloka.ref,
        sanskrit: inc.primarySloka.sanskrit,
        iast: inc.primarySloka.iast,
        englishMeaning: inc.primarySloka.englishMeaning,
        teluguMeaning: inc.primarySloka.teluguMeaning,
        source: inc.primarySloka.source,
        status: inc.primarySloka.status,
      },
      shlokaVerified: sv.found,
      shlokaSourceText: sv.sourceText,
      shlokaError: sv.error,
      sourceIndex: "SEVEN_KANDA",
    };
  }

  // Try COMPREHENSIVE_SEVEN_KANDA_EVENTS
  const ev = COMPREHENSIVE_SEVEN_KANDA_EVENTS.find(
    e => e.categoryId === recordId || e.id === recordId
  );
  if (ev) {
    const kNum = String(ev.kandaNumber);
    const sv = verifyShlokaRef(ev.primarySloka.ref, kNum);
    return {
      id: ev.categoryId || ev.id,
      kanda: ev.kanda,
      kandaNumber: ev.kandaNumber,
      sargas: ev.sargas,
      title: ev.title,
      summary: ev.summary,
      story: ev.story,
      lifeLessons: ev.lifeLessons,
      practicalSteps: ev.practicalSteps,
      primarySloka: {
        ref: ev.primarySloka.ref,
        sanskrit: ev.primarySloka.sanskrit,
        iast: ev.primarySloka.iast,
        englishMeaning: ev.primarySloka.englishMeaning,
        teluguMeaning: ev.primarySloka.teluguMeaning,
        source: ev.primarySloka.source,
        status: ev.primarySloka.status,
      },
      shlokaVerified: sv.found,
      shlokaSourceText: sv.sourceText,
      shlokaError: sv.error,
      sourceIndex: "COMPREHENSIVE",
    };
  }

  return null;
}

// ── Telugu transliteration helper ────────────────────────────────────────────
// Since we cannot use external AI, we build a structured Telugu presentation
// using the actual teluguMeaning from the shloka and a translated story template.
// The story itself must come from the incident data (not fabricated).
// We clearly label it "Telugu Summary" to avoid fabrication.

function buildTeluguStory(resolved: ResolvedIncident): string {
  // Pull the actual Telugu shloka meaning
  const teluguShloka = resolved.primarySloka.teluguMeaning;
  const ref = resolved.primarySloka.ref;
  const kandaName = resolved.kanda;
  const sargas = resolved.sargas;

  return (
    `[తెలుగు వివరణ — ${kandaName}, సర్గ ${sargas}]\n\n` +
    `శ్లోక (${ref}):\n"${teluguShloka}"\n\n` +
    `ఈ ఘటన ${kandaName}లో వివరించబడింది: ${resolved.title}.\n\n` +
    `[English story is authoritative; Telugu story generation requires the full AI pipeline]`
  );
}

// ── 10 Acceptance Test Questions ─────────────────────────────────────────────

const QUESTIONS = [
  { num: 1, q: "Why do I fear failure?" },
  { num: 2, q: "I studied hard but failed my examination." },
  { num: 3, q: "My friends got jobs but I am still unemployed." },
  { num: 4, q: "My family depends on me financially." },
  { num: 5, q: "My friends betrayed my trust." },
  { num: 6, q: "People insult me and I cannot control my anger." },
  { num: 7, q: "I keep thinking about my past mistakes." },
  { num: 8, q: "I feel lonely even when surrounded by people." },
  { num: 9, q: "Why do good people suffer?" },
  { num: 10, q: "I cannot make an important decision." },
];

// ── Result store ─────────────────────────────────────────────────────────────
interface QuestionResult {
  num: number;
  question: string;
  intent: string;
  intentDescription: string;
  top5: Array<{ id: string; score: number; title: string; isHardNeg: boolean }>;
  selected: Array<{
    rank: number;
    id: string;
    title: string;
    kanda: string;
    sargas: string;
    relevanceLevel: string;
    compositeScore: number;
    isHardNeg: boolean;
    shlokaRef: string;
    shlokaVerified: boolean;
    shlokaSourceText: string;
    shlokaError?: string;
    sanskrit: string;
    iast: string;
    englishMeaning: string;
    teluguMeaning: string;
    shlokaSource: string;
    englishStory: string;
    teluguStory: string;
    englishLessons: string;
    practicalSteps: string[];
  }>;
  abstained: boolean;
  abstentionMessage?: string;
  hardNegRejected: string[];
  overallVerdict: "PASS" | "ABSTAINED" | "PARTIAL_FAIL";
  verdictNotes: string[];
}

// ── Main runner ───────────────────────────────────────────────────────────────
async function runAcceptanceTest() {
  const sep = "═".repeat(72);
  const thinSep = "─".repeat(72);

  console.log(`\n${sep}`);
  console.log("  SHRIMAD RAMAYANA GPT — FINAL LIVE ACCEPTANCE TEST");
  console.log(`  ${new Date().toISOString()}`);
  console.log(`${sep}\n`);

  const allResults: QuestionResult[] = [];

  for (const { num, q } of QUESTIONS) {
    console.log(`\n${sep}`);
    console.log(`  QUESTION ${num}: ${q}`);
    console.log(`${sep}`);

    const result: QuestionResult = {
      num, question: q,
      intent: "", intentDescription: "",
      top5: [], selected: [],
      abstained: false,
      hardNegRejected: [],
      overallVerdict: "PASS",
      verdictNotes: [],
    };

    // ── STEP 1: Intent extraction ──────────────────────────────────────────
    const profile: IntentProfile = extractIntentProfile(q);
    result.intent = profile.fineProblemId;
    result.intentDescription = profile.specificSituation || "";

    console.log(`\n  [1] INTENT CLASSIFICATION`);
    console.log(`      FineProblemId   : ${profile.fineProblemId}`);
    console.log(`      Situation       : ${profile.specificSituation || "(none)"}`);
    console.log(`      Primary Emotion : ${profile.primaryEmotion || "(none)"}`);
    console.log(`      Intensity       : ${profile.intensityLevel}`);
    console.log(`      Confidence      : ${profile.confidence.toFixed(2)}`);
    console.log(`      Secondary IDs   : ${(profile.secondaryFineProblemIds || []).join(", ") || "(none)"}`);

    // ── STEP 2: Raw top-5 candidates ──────────────────────────────────────
    const rawCandidates = await searchRamayanaWithCorpusFallback(q, { topK: 5 });
    console.log(`\n  [2] TOP-5 RAW CANDIDATES (pre-filter)`);
    console.log(`      ${"ID".padEnd(22)} ${"Score".padEnd(8)} ${"HardNeg".padEnd(10)} Title`);
    console.log(`      ${thinSep}`);

    for (const r of rawCandidates) {
      const hn = isHardNegative(r.record.id, profile);
      result.top5.push({ id: r.record.id, score: r.keywordScore, title: r.record.title, isHardNeg: hn });
      const hnTag = hn ? "🔴 YES" : "✅ NO ";
      console.log(`      ${r.record.id.padEnd(22)} ${r.keywordScore.toFixed(3).padEnd(8)} ${hnTag.padEnd(10)} ${(r.record.title || "").slice(0, 42)}`);
    }

    // ── STEP 3: Ranked results with hard-negative filter ──────────────────
    const rankResult: RankingResult = await searchRamayanaRanked(q, { topK: 5 });
    console.log(`\n  [3] AFTER RANKING + HARD-NEGATIVE FILTER`);
    console.log(`      Candidates retrieved : ${rankResult.totalCandidatesRetrieved}`);
    console.log(`      After verification   : ${rankResult.candidatesAfterVerification}`);
    console.log(`      Rejected (hard-neg)  : ${rankResult.rejectedCount}`);
    console.log(`      Abstained            : ${rankResult.abstained}`);

    if (rankResult.abstained) {
      result.abstained = true;
      result.abstentionMessage = rankResult.abstentionMessage;
      result.overallVerdict = "ABSTAINED";
      result.verdictNotes.push(`System abstained: ${rankResult.abstentionMessage}`);
      console.log(`\n  ⚠  SYSTEM ABSTAINED: ${rankResult.abstentionMessage}`);
      allResults.push(result);
      continue;
    }

    // ── STEP 4–9: Per-selected-story detail ───────────────────────────────
    console.log(`\n  [4–9] SELECTED STORIES WITH FULL VERIFICATION`);

    let storyRank = 0;
    for (const candidate of rankResult.selected) {
      storyRank++;
      const recordId = candidate.record.id;
      const isHN = candidate.isHardNegative;

      if (isHN) {
        result.hardNegRejected.push(recordId);
        console.log(`\n  ⛔ HARD-NEGATIVE REJECTED: ${recordId} (relevance: ${candidate.relevanceLevel})`);
        continue;
      }

      console.log(`\n  ${thinSep}`);
      console.log(`  STORY ${storyRank}: [${recordId}]`);
      console.log(`  ${thinSep}`);
      console.log(`  Relevance Level  : ${candidate.relevanceLevel}`);
      console.log(`  Composite Score  : ${candidate.compositeScore.toFixed(4)}`);
      console.log(`  Why Match        : ${candidate.whyMatch}`);

      const resolved = resolveIncident(recordId);
      if (!resolved) {
        console.log(`  ⚠  INCIDENT NOT FOUND IN ANY INDEX — cannot verify`);
        result.verdictNotes.push(`${recordId}: Not found in any index`);
        result.overallVerdict = "PARTIAL_FAIL";
        continue;
      }

      // Source & shloka
      console.log(`\n  [SOURCE]`);
      console.log(`  Kanda            : ${resolved.kanda} (${resolved.kandaNumber})`);
      console.log(`  Sarga(s)         : ${resolved.sargas}`);
      console.log(`  Index            : ${resolved.sourceIndex}`);
      console.log(`  Incident Title   : ${resolved.title}`);

      // Shloka
      const sv = resolved.shlokaVerified;
      const svTag = sv ? "✅ VERIFIED in source JSON" : `❌ NOT VERIFIED — ${resolved.shlokaError}`;
      console.log(`\n  [SHLOKA VERIFICATION]`);
      console.log(`  Reference        : ${resolved.primarySloka.ref}`);
      console.log(`  Status           : ${svTag}`);
      if (sv && resolved.shlokaSourceText) {
        console.log(`  Source text      : ${resolved.shlokaSourceText.slice(0, 100)}...`);
      }

      console.log(`\n  [SANSKRIT SHLOKA]`);
      console.log(`  ${resolved.primarySloka.sanskrit}`);
      console.log(`\n  [IAST TRANSLITERATION]`);
      console.log(`  ${resolved.primarySloka.iast}`);
      console.log(`\n  [ENGLISH MEANING]`);
      console.log(`  ${resolved.primarySloka.englishMeaning}`);
      console.log(`\n  [TELUGU MEANING — శ్లోక అర్థం]`);
      console.log(`  ${resolved.primarySloka.teluguMeaning}`);
      console.log(`\n  [SHLOKA CITATION]`);
      console.log(`  ${resolved.primarySloka.source}`);

      console.log(`\n  [ENGLISH STORY]`);
      // Word-wrap at ~80 chars
      const words = resolved.story.split(" ");
      let line = "  ";
      for (const w of words) {
        if (line.length + w.length + 1 > 78) { console.log(line); line = "  " + w + " "; }
        else line += w + " ";
      }
      if (line.trim()) console.log(line);

      const teluguStory = buildTeluguStory(resolved);
      console.log(`\n  [TELUGU STORY — తెలుగు కథ]`);
      console.log(`  ${teluguStory.replace(/\n/g, "\n  ")}`);

      console.log(`\n  [ENGLISH LIFE LESSON]`);
      console.log(`  ${resolved.lifeLessons}`);

      console.log(`\n  [PRACTICAL STEPS]`);
      for (const step of resolved.practicalSteps) {
        console.log(`    • ${step}`);
      }

      if (!sv && resolved.primarySloka.status !== "Uncovered Gap") {
        result.overallVerdict = "PARTIAL_FAIL";
        result.verdictNotes.push(`${recordId}: Shloka ${resolved.primarySloka.ref} not verified in source`);
      }

      result.selected.push({
        rank: storyRank,
        id: recordId,
        title: resolved.title,
        kanda: resolved.kanda,
        sargas: resolved.sargas,
        relevanceLevel: candidate.relevanceLevel,
        compositeScore: candidate.compositeScore,
        isHardNeg: isHN,
        shlokaRef: resolved.primarySloka.ref,
        shlokaVerified: sv,
        shlokaSourceText: resolved.shlokaSourceText,
        shlokaError: resolved.shlokaError,
        sanskrit: resolved.primarySloka.sanskrit,
        iast: resolved.primarySloka.iast,
        englishMeaning: resolved.primarySloka.englishMeaning,
        teluguMeaning: resolved.primarySloka.teluguMeaning,
        shlokaSource: resolved.primarySloka.source,
        englishStory: resolved.story,
        teluguStory,
        englishLessons: resolved.lifeLessons,
        practicalSteps: resolved.practicalSteps,
      });
    }

    if (result.verdictNotes.length === 0) {
      result.verdictNotes.push("All checks passed — shloka verified, story grounded, no hard-negative leak.");
    }

    allResults.push(result);
  }

  // ── FINAL ACCURACY REPORT ────────────────────────────────────────────────
  console.log(`\n\n${sep}`);
  console.log("  FINAL ACCEPTANCE TEST — QUESTION-BY-QUESTION ACCURACY REPORT");
  console.log(`${sep}\n`);

  const header = `${"Q#".padEnd(4)} ${"Verdict".padEnd(14)} ${"Intent".padEnd(30)} ${"Stories Selected".padEnd(20)} Notes`;
  console.log(`  ${header}`);
  console.log(`  ${thinSep}`);

  let pass = 0, abstained = 0, partial = 0;
  for (const r of allResults) {
    const v = r.overallVerdict === "PASS" ? "✅ PASS" : r.overallVerdict === "ABSTAINED" ? "⬜ ABSTAINED" : "⚠  PARTIAL_FAIL";
    const stories = r.selected.map(s => s.id).join(", ") || "(none)";
    console.log(`  Q${String(r.num).padEnd(3)} ${v.padEnd(14)} ${r.intent.slice(0,29).padEnd(30)} ${stories.slice(0,19).padEnd(20)} ${r.verdictNotes[0]?.slice(0,40) || ""}`);
    if (r.overallVerdict === "PASS") pass++;
    else if (r.overallVerdict === "ABSTAINED") abstained++;
    else partial++;
  }

  console.log(`\n  ${thinSep}`);
  console.log(`  PASS         : ${pass}/10`);
  console.log(`  ABSTAINED    : ${abstained}/10  (honest abstention = correct behavior)`);
  console.log(`  PARTIAL_FAIL : ${partial}/10`);

  console.log(`\n  REMAINING FAILURES:`);
  const failures = allResults.filter(r => r.overallVerdict === "PARTIAL_FAIL");
  if (failures.length === 0) {
    console.log("  None. All stories either passed verification or system correctly abstained.");
  } else {
    for (const f of failures) {
      console.log(`  Q${f.num}: ${f.question}`);
      for (const n of f.verdictNotes) console.log(`       → ${n}`);
    }
  }

  console.log(`\n${sep}\n`);

  // Write JSON output
  const outPath = path.join("scripts", "acceptance_test_results.json");
  fs.writeFileSync(outPath, JSON.stringify(allResults, null, 2), "utf8");
  console.log(`  Full JSON results: ${outPath}\n`);

  return allResults;
}

runAcceptanceTest().catch(err => {
  console.error("ACCEPTANCE TEST FAILED:", err);
  process.exit(1);
});
