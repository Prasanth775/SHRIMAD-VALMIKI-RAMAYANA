import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { generatePhase3Answer } from "../lib/phase3/answer-generator";
import { getCorpusData } from "../lib/grounding/source-verifier";

interface Phase3TestCase {
  id: string;
  category: string;
  language: "english" | "telugu_translit" | "telugu_script" | "mixed";
  question: string;
}

const UNSEEN_QUESTIONS: Phase3TestCase[] = [
  // Job problems
  { id: "P3_01", category: "job_problems", language: "english", question: "I am terrified of losing my job during this restructuring and cannot focus." },
  { id: "P3_02", category: "job_problems", language: "english", question: "My manager takes credit for my work while ignoring my late nights." },
  // Education and examination fear
  { id: "P3_03", category: "education_exam", language: "english", question: "My final medical board exam is in three days and panic freezes my mind." },
  { id: "P3_04", category: "education_exam", language: "telugu_translit", question: "Competitive exams lo malli fail avutaano ani chala bhayam ga undi." },
  // Family responsibilities
  { id: "P3_05", category: "family_responsibility", language: "english", question: "Balancing my aging parents' care with my demanding career feels overwhelming." },
  { id: "P3_06", category: "family_responsibility", language: "telugu_script", question: "కుటుంబ బాధ్యతలను నెరవేరుస్తూ నా కెరీర్‌ను ఎలా ముందుకు తీసుకెళ్ళాలి?" },
  // Friendship and betrayal
  { id: "P3_07", category: "friendship_betrayal", language: "english", question: "A close friend betrayed my trust by leaking confidential details at work." },
  { id: "P3_08", category: "friendship_betrayal", language: "telugu_translit", question: "Nenu nammukunna snehithudu nannu mosam chesadu, chala badha ga undi." },
  // Anger and disrespect
  { id: "P3_09", category: "anger_disrespect", language: "english", question: "A senior colleague publicly mocked my proposal and I want to shout back." },
  { id: "P3_10", category: "anger_disrespect", language: "telugu_script", question: "అందరి ముందు నన్ను అవమానించారు, కోపాన్ని ఎలా అదుపులో ఉంచుకోవాలి?" },
  // Fear and anxiety
  { id: "P3_11", category: "fear_anxiety", language: "english", question: "Overthinking about an uncertain future keeps me awake every single night." },
  { id: "P3_12", category: "fear_anxiety", language: "mixed", question: "Future gurinchi anxiety tho ratri nidra pattatledu, calm avvadam ela?" },
  // Ethical dilemmas
  { id: "P3_13", category: "ethical_dilemma", language: "english", question: "My director is pressuring me to falsify audit numbers to pass compliance." },
  { id: "P3_14", category: "ethical_dilemma", language: "mixed", question: "Manager fake report sign cheyamani pressure chesthunnadu, dharma prakaram em cheyali?" },
  // Failure and perseverance
  { id: "P3_15", category: "failure_perseverance", language: "english", question: "I failed three job interviews in a row and feel like giving up completely." },
  { id: "P3_16", category: "failure_perseverance", language: "telugu_translit", question: "Moodu sarlu try chesina exam pass kaledhu, dhairyam ela techukovali?" },
  // Money-related concerns
  { id: "P3_17", category: "money_concerns", language: "english", question: "Heavy medical debts and monthly EMIs are crushing my peace of mind." },
  { id: "P3_18", category: "money_concerns", language: "telugu_script", question: "అప్పుల భారం ఎక్కువై చాలా ఆందోళనగా ఉంది, మనసు ప్రశాంతంగా లేదు." },
  // Telugu & mixed
  { id: "P3_19", category: "telugu_mixed", language: "telugu_script", question: "పరీక్షల్లో మళ్లీ మళ్లీ ఓడిపోతున్నాను, ధైర్యం ఎలా తెచ్చుకోవాలి?" },
  { id: "P3_20", category: "telugu_mixed", language: "mixed", question: "Promotion vachindi kani నేను deserve chesthana ani doubt vasthondi." },
];

function normalizeRef(ref: string): string {
  return ref.replace(/[^\d.]/g, "").trim();
}

describe("Phase 3 — Complete Dynamic Answer Generation, IAST, Validation & Follow-Ups", () => {
  it("generates validated 6-section answers with IAST, 7-Kanda verification, and separation of interpretation", () => {
    const kandaFiles: Array<[number, string]> = [
      [1, "1_balakanda.json"],
      [2, "2_ayodhyakanda.json"],
      [3, "3_aranyakanda.json"],
      [4, "4_kishkindhakanda.json"],
      [5, "5_sundarakanda.json"],
      [6, "6_yudhhakanda.json"],
      [7, "7_uttarakanda.json"],
    ];
    const corpusMap = new Map<string, string>();
    for (const [kNum, file] of kandaFiles) {
      for (const v of getCorpusData(file)) {
        corpusMap.set(`${kNum}.${v.sarg}.${v.shloka}`, v.text || "");
      }
    }

    const qualityRows: any[] = [];
    const alignmentRows: any[] = [];
    const failures: any[] = [];

    for (const tc of UNSEEN_QUESTIONS) {
      const ans = generatePhase3Answer(tc.question);
      const top = ans.relevantIncidents[0];
      const inCorpus = top ? corpusMap.has(normalizeRef(top.exactShlokaRef)) : false;
      const hasIAST = top ? Boolean(top.iastTransliteration && top.iastTransliteration.length > 5) : false;
      const hasSeparation = Boolean(ans.finalGuidance?.separationNotice);
      const passed =
        ans.responseType === "GUIDANCE" &&
        Boolean(ans.validationReport?.passed) &&
        inCorpus &&
        hasIAST &&
        hasSeparation;

      const qRow = {
        id: tc.id,
        category: tc.category,
        language: tc.language,
        detectedLanguage: ans.detectedLanguage,
        responseType: ans.responseType,
        validationPassed: ans.validationReport?.passed ?? false,
        hasIAST,
        hasSeparationNotice: hasSeparation,
        incidentCount: ans.relevantIncidents.length,
        passed,
      };
      qualityRows.push(qRow);

      if (top) {
        alignmentRows.push({
          id: tc.id,
          incidentId: top.incidentId,
          kanda: top.kandaName,
          sarga: top.sargaNumber,
          shlokaRef: top.exactShlokaRef,
          inCorpus,
          verificationStatus: top.verificationStatus,
          relevanceTier: top.relevanceClassification,
          iastSample: top.iastTransliteration?.slice(0, 60),
        });
      }

      if (!passed) {
        failures.push({ ...qRow, question: tc.question, issues: ans.validationReport?.issues || [] });
      }
    }

    // Follow-up conversation validation
    const base = generatePhase3Answer("My manager is pressuring me to falsify audit numbers.");
    expect(base.responseType).toBe("GUIDANCE");

    const followUps = [
      { label: "Explain this story more.", q: "Explain this story more.", expectedType: "FOLLOW_UP", expectedIntent: "incident_details" },
      { label: "What does this Shloka mean?", q: "What does this Shloka mean?", expectedType: "FOLLOW_UP", expectedIntent: "show_original_shloka" },
      { label: "How can I apply this in my job?", q: "How can I apply this in my job?", expectedType: "FOLLOW_UP", expectedIntent: "practical_lesson" },
      { label: "Is there another example?", q: "Is there another example?", expectedType: "FOLLOW_UP", expectedIntent: "another_incident" },
      { label: "Explain in Telugu.", q: "Explain in Telugu.", expectedType: "FOLLOW_UP", expectedIntent: "explain_in_telugu" },
      { label: "Topic change resets context", q: "My close friend betrayed my trust and leaked my secrets.", expectedType: "GUIDANCE", expectedIntent: null },
    ];

    const followUpResults: any[] = [];
    for (const fu of followUps) {
      const res = generatePhase3Answer(fu.q, { previousAnswer: base });
      const ok =
        res.responseType === fu.expectedType &&
        (fu.expectedIntent === null || res.followUpAnswer?.followUpIntent === fu.expectedIntent);
      followUpResults.push({
        label: fu.label,
        query: fu.q,
        expectedType: fu.expectedType,
        actualType: res.responseType,
        expectedIntent: fu.expectedIntent,
        actualIntent: res.followUpAnswer?.followUpIntent ?? null,
        passed: ok,
      });
      expect(ok).toBe(true);
    }

    const reportsDir = path.join(process.cwd(), "reports");
    fs.writeFileSync(path.join(reportsDir, "phase3_response_quality.json"), JSON.stringify({
      total: qualityRows.length,
      passed: qualityRows.filter((r) => r.passed).length,
      passRatePercent: Number(((qualityRows.filter((r) => r.passed).length / qualityRows.length) * 100).toFixed(1)),
      results: qualityRows,
    }, null, 2));
    fs.writeFileSync(path.join(reportsDir, "phase3_source_alignment.json"), JSON.stringify(alignmentRows, null, 2));
    fs.writeFileSync(path.join(reportsDir, "phase3_followup_validation.json"), JSON.stringify(followUpResults, null, 2));
    fs.writeFileSync(path.join(reportsDir, "phase3_failure_analysis.json"), JSON.stringify(failures, null, 2));

    for (const r of qualityRows) {
      if (r.responseType === "GUIDANCE") {
        expect(r.incidentCount).toBeGreaterThanOrEqual(1);
      }
    }
    expect(qualityRows.filter((r) => r.passed).length).toBeGreaterThanOrEqual(18);
  });
});
