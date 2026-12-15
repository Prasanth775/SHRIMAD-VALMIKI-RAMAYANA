import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { SUPPORTED_LANGUAGES, getLanguageOption } from "../lib/i18n/languages";
import { resolveLocalAnswerTranslation } from "../lib/translation/answerTranslator";
import { POST as askPost } from "../app/api/ask/route";
import { NextRequest } from "next/server";

describe("30-Language Local Answer Authoring Packs, No-Leak Guarantees, and RTL Support", () => {
  it("provides separate local authoring datasets for all 30 languages covering all 102 incidents honestly", () => {
    expect(SUPPORTED_LANGUAGES.length).toBe(30);

    for (const lang of SUPPORTED_LANGUAGES) {
      const filePath = path.join(
        process.cwd(),
        "data",
        "translations",
        `${lang.code}_authoring.json`
      );
      expect(fs.existsSync(filePath), `Missing ${lang.code}_authoring.json`).toBe(true);

      const pack = JSON.parse(fs.readFileSync(filePath, "utf-8"));
      expect(pack.totalIncidents).toBe(102);
      expect(Object.keys(pack.incidents).length).toBe(102);

      const sampleInc = pack.incidents.INC_001;
      expect(sampleInc.originalSanskritShloka).toBeTruthy();

      if (lang.code === "en") {
        expect(sampleInc.completeStory.reviewStatus).toBe("verified");
        expect(sampleInc.completeStory.en.length).toBeGreaterThan(20);
      } else if (lang.code === "te") {
        expect(sampleInc.completeStory.reviewStatus).toBe("approved");
        expect(sampleInc.completeStory.te.length).toBeGreaterThan(20);
      } else if (
        lang.code === "hi" ||
        lang.code === "ta" ||
        lang.code === "kn" ||
        lang.code === "bn" ||
        lang.code === "mr" ||
        lang.code === "gu" ||
        lang.code === "ml" ||
        lang.code === "pa"
      ) {
        expect(sampleInc.completeStory.reviewStatus).toBe("approved");
        expect(sampleInc.completeStory[lang.code].length).toBeGreaterThan(20);
        expect(sampleInc.finalGuidance.mostImportantLesson.reviewStatus).toBe("approved");
        expect(sampleInc.modernLifeApplication.reviewStatus).toBe("approved");
      } else {
        // Pending languages must remain pending_review with empty target text (no fabricated translations)
        expect(sampleInc.completeStory.reviewStatus).toBe("pending_review");
        expect(sampleInc.completeStory[lang.code]).toBe("");
        expect(sampleInc.finalGuidance.mostImportantLesson.reviewStatus).toBe("pending_review");
        expect(sampleInc.modernLifeApplication.reviewStatus).toBe("pending_review");
      }
    }
  });

  it("produces an honest 30-language coverage report without falsely claiming 100% completion", () => {
    const reportPath = path.join(
      process.cwd(),
      "reports",
      "multilingual_coverage_report_30.json"
    );
    expect(fs.existsSync(reportPath)).toBe(true);
    const report = JSON.parse(fs.readFileSync(reportPath, "utf-8"));

    expect(report.strictLocalOnly).toBe(true);
    expect(report.totalLanguages).toBe(30);
    expect(report.totalIncidentsPerLanguage).toBe(102);
    expect(report.fullyTranslatedLanguagesCount).toBe(10);
    expect(report.pendingLanguagesCount).toBe(20);
    expect(report.overallProjectCompletionPercentage).toBeLessThan(100);
    expect(report.languages.length).toBe(30);

    const enRow = report.languages.find((l: { code: string }) => l.code === "en");
    const teRow = report.languages.find((l: { code: string }) => l.code === "te");
    for (const completedCode of ["hi", "ta", "kn", "bn", "mr", "gu", "ml", "pa"]) {
      const row = report.languages.find((l: { code: string }) => l.code === completedCode);
      expect(row.fullyTranslatedIncidents).toBe(102);
      expect(row.reviewStatus).toBe("approved_complete");
      expect(row.overallPercentageCompletion).toBe(100);
    }
    const orRow = report.languages.find((l: { code: string }) => l.code === "or");
    expect(orRow.fullyTranslatedIncidents).toBe(0);
    expect(orRow.reviewStatus).toBe("pending_review");
    expect(orRow.overallPercentageCompletion).toBe(0);

    for (const repName of [
      "hindi_coverage_report_102.json",
      "tamil_coverage_report_102.json",
      "kannada_coverage_report_102.json",
      "bengali_coverage_report_102.json",
      "marathi_coverage_report_102.json",
      "gujarati_coverage_report_102.json",
      "malayalam_coverage_report_102.json",
      "punjabi_coverage_report_102.json",
    ]) {
      const repPath = path.join(process.cwd(), "reports", repName);
      expect(fs.existsSync(repPath), `Missing ${repName}`).toBe(true);
      const rep = JSON.parse(fs.readFileSync(repPath, "utf-8"));
      expect(rep.totalIncidents).toBe(102);
      expect(rep.fullyTranslatedIncidents).toBe(102);
      expect(rep.summaryCounts.completeStoryApproved).toBe(102);
      expect(rep.summaryCounts.completeStoryPending).toBe(0);
    }
  });

  it("tests all 30 language selections on a real /api/ask response with zero English leakage into non-English answers", async () => {
    const req = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: "1. Fear and Anxiety" }),
    });
    const res = await askPost(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    const phase3 = data.phase3Answer;
    expect(phase3).toBeTruthy();

    const enResult = resolveLocalAnswerTranslation(phase3, "en", "1. Fear and Anxiety");
    expect(enResult.isFullyTranslatedLocally).toBe(true);
    expect(enResult.incidents[0].completeRelevantStory.length).toBeGreaterThan(20);

    const teResult = resolveLocalAnswerTranslation(phase3, "te", "1. Fear and Anxiety");
    expect(teResult.isFullyTranslatedLocally).toBe(true);
    expect(teResult.incidents[0].completeRelevantStory).not.toBe(
      enResult.incidents[0].completeRelevantStory
    );
    expect(teResult.finalGuidance?.mostImportantLesson).not.toBe(
      enResult.finalGuidance?.mostImportantLesson
    );

    const hiResult = resolveLocalAnswerTranslation(phase3, "hi", "1. Fear and Anxiety");
    expect(hiResult.isFullyTranslatedLocally).toBe(true);
    expect(hiResult.incidents.length).toBeGreaterThan(0);
    for (const inc of hiResult.incidents) {
      expect(inc.fieldAvailability.incidentTitle).toBe("reviewed");
      expect(inc.fieldAvailability.story).toBe("reviewed");
      expect(inc.fieldAvailability.shlokaMeaning).toBe("reviewed");
      expect(inc.fieldAvailability.scripturalPrinciple).toBe("reviewed");
      expect(inc.fieldAvailability.modernPracticalSteps).toBe("reviewed");
      expect(inc.fieldAvailability.limitationNote).toBe("reviewed");
      expect(inc.completeRelevantStory.trim().length).toBeGreaterThan(20);
      expect(inc.shlokaMeaning.trim().length).toBeGreaterThan(5);
    }
    expect(hiResult.incidents[0].completeRelevantStory).not.toBe(
      enResult.incidents[0].completeRelevantStory
    );
    expect(hiResult.finalGuidance?.mostImportantLesson).not.toBe(
      enResult.finalGuidance?.mostImportantLesson
    );
    expect(hiResult.finalGuidance?.availability.mostImportantLesson).toBe("reviewed");
    expect(hiResult.finalGuidance?.availability.modernPracticalSuggestions).toBe("reviewed");
    expect(hiResult.finalGuidance?.separationNotice).toContain("नोट:");

    for (const [code, noticeToken] of [
      ["ta", "குறிப்பு:"],
      ["kn", "ಸೂಚನೆ:"],
      ["bn", "দ্রষ্টব্য:"],
      ["mr", "टीप:"],
      ["gu", "નોંધ:"],
      ["ml", "കുറിപ്പ്:"],
      ["pa", "ਨੋਟ:"],
    ] as const) {
      const langRes = resolveLocalAnswerTranslation(phase3, code, "1. Fear and Anxiety");
      expect(langRes.isFullyTranslatedLocally).toBe(true);
      expect(langRes.incidents.length).toBeGreaterThan(0);
      for (const inc of langRes.incidents) {
        expect(inc.fieldAvailability.incidentTitle).toBe("reviewed");
        expect(inc.fieldAvailability.story).toBe("reviewed");
        expect(inc.fieldAvailability.shlokaMeaning).toBe("reviewed");
        expect(inc.fieldAvailability.scripturalPrinciple).toBe("reviewed");
        expect(inc.fieldAvailability.modernPracticalSteps).toBe("reviewed");
        expect(inc.fieldAvailability.limitationNote).toBe("reviewed");
        expect(inc.completeRelevantStory.trim().length).toBeGreaterThan(20);
        expect(inc.shlokaMeaning.trim().length).toBeGreaterThan(5);
      }
      expect(langRes.incidents[0].completeRelevantStory).not.toBe(
        enResult.incidents[0].completeRelevantStory
      );
      expect(langRes.finalGuidance?.mostImportantLesson).not.toBe(
        enResult.finalGuidance?.mostImportantLesson
      );
      expect(langRes.finalGuidance?.availability.mostImportantLesson).toBe("reviewed");
      expect(langRes.finalGuidance?.availability.modernPracticalSuggestions).toBe("reviewed");
      expect(langRes.finalGuidance?.separationNotice).toContain(noticeToken);
    }

    for (const lang of SUPPORTED_LANGUAGES) {
      if (
        lang.code === "en" ||
        lang.code === "te" ||
        lang.code === "hi" ||
        lang.code === "ta" ||
        lang.code === "kn" ||
        lang.code === "bn" ||
        lang.code === "mr" ||
        lang.code === "gu" ||
        lang.code === "ml" ||
        lang.code === "pa"
      )
        continue;
      const langRes = resolveLocalAnswerTranslation(
        phase3,
        lang.code,
        "1. Fear and Anxiety"
      );
      expect(langRes.isFullyTranslatedLocally).toBe(false);
      for (const inc of langRes.incidents) {
        expect(inc.completeRelevantStory).toBe("");
        expect(inc.incidentTitle).toBe("");
        expect(inc.scripturalPrinciple).toBe("");
        expect(inc.modernPracticalSteps).toEqual([]);
        expect(inc.fieldAvailability.story).toBe("unavailable");
      }
      expect(langRes.finalGuidance?.mostImportantLesson).toBe("");
      expect(langRes.finalGuidance?.availability.mostImportantLesson).toBe("unavailable");
    }
  });

  it("configures RTL directionality for Urdu and Arabic and binds dir={answerLangOption.dir} in Phase3AnswerView", () => {
    expect(getLanguageOption("ur").dir).toBe("rtl");
    expect(getLanguageOption("ar").dir).toBe("rtl");
    expect(getLanguageOption("en").dir).toBe("ltr");
    expect(getLanguageOption("te").dir).toBe("ltr");

    const viewSrc = fs.readFileSync(
      path.join(process.cwd(), "components", "Phase3AnswerView.tsx"),
      "utf-8"
    );
    expect(viewSrc).toContain("dir={answerLangOption.dir}");
    expect(viewSrc).toContain(
      "!isEnglish && !localTranslation.isFullyTranslatedLocally"
    );
  });
});
