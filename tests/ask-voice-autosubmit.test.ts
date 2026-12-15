import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "fs";
import path from "path";
import {
  VoiceAutoSubmitController,
  VOICE_AUTO_SUBMIT_DELAY_MS,
} from "../lib/voice/voiceAutoSubmit";
import {
  SUPPORTED_LANGUAGES,
  auditTranslationCompleteness,
  getLanguageOption,
  translateKey,
  type TranslationKey,
} from "../lib/i18n/translations";
import { selectCompatibleVoice } from "../lib/voice/useVoiceAssistant";
import { extractVoiceAnswerSummary } from "../components/VoiceAssistantModal";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";
import {
  resolveLocalAnswerTranslation,
} from "../lib/translation/answerTranslator";
import type { Phase3Answer } from "../lib/phase3/types";

describe("Ask Page Instant Voice Question -> 4s Auto-Submit -> Auto-Speak (Simulated/Mocked)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("removes all welcome greeting calls and greeting replay controls from Ask page voice input", () => {
    const questionInputSrc = fs.readFileSync(
      path.join(process.cwd(), "components", "QuestionInput.tsx"),
      "utf-8"
    );
    const askPageSrc = fs.readFileSync(
      path.join(process.cwd(), "app", "ask", "page.tsx"),
      "utf-8"
    );

    expect(questionInputSrc).not.toContain("speakWelcome");
    expect(questionInputSrc).not.toContain("replayGreeting");
    expect(askPageSrc).not.toContain("speakWelcome");
    expect(askPageSrc).toContain("shouldAutoSpeakRef");
    expect(questionInputSrc).toContain("VoiceAutoSubmitController");
    expect(questionInputSrc).toContain('data-testid="ask-submit-button"');
  });

  it("uses 4000ms delay, ignores interim-only speech, and auto-submits once after 4s of inactivity", () => {
    expect(VOICE_AUTO_SUBMIT_DELAY_MS).toBe(4000);
    const onAutoSubmit = vi.fn();
    const countdowns: Array<number | null> = [];

    const controller = new VoiceAutoSubmitController({
      onCountdownChange: (sec) => countdowns.push(sec),
      onAutoSubmit,
    });

    // Interim results must never start timer or submit
    controller.handleInterimSpeech();
    expect(controller.hasPendingTimer()).toBe(false);
    vi.advanceTimersByTime(5000);
    expect(onAutoSubmit).not.toHaveBeenCalled();

    // Final segment starts 4-second countdown
    controller.handleFinalSegment("Why did Rama accept exile?");
    expect(controller.hasPendingTimer()).toBe(true);
    expect(countdowns).toContain(4);

    vi.advanceTimersByTime(3999);
    expect(onAutoSubmit).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onAutoSubmit).toHaveBeenCalledTimes(1);
    expect(onAutoSubmit).toHaveBeenCalledWith("Why did Rama accept exile?");

    // Duplicate trigger or late events cannot submit twice
    vi.advanceTimersByTime(5000);
    expect(onAutoSubmit).toHaveBeenCalledTimes(1);
  });

  it("resets the 4-second timer when additional speech arrives and combines all final segments", () => {
    const onAutoSubmit = vi.fn();
    const controller = new VoiceAutoSubmitController({ onAutoSubmit });

    controller.handleFinalSegment("How should I overcome fear");
    vi.advanceTimersByTime(3000);
    expect(onAutoSubmit).not.toHaveBeenCalled();

    // User resumes speaking (interim pauses countdown, then new final arrives)
    controller.handleInterimSpeech();
    expect(controller.hasPendingTimer()).toBe(false);
    vi.advanceTimersByTime(2000);
    expect(onAutoSubmit).not.toHaveBeenCalled();

    controller.handleFinalSegment("during difficult exams?");
    vi.advanceTimersByTime(3999);
    expect(onAutoSubmit).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onAutoSubmit).toHaveBeenCalledTimes(1);
    expect(onAutoSubmit).toHaveBeenCalledWith(
      "How should I overcome fear during difficult exams?"
    );
  });

  it("never submits empty or whitespace-only transcription", () => {
    const onAutoSubmit = vi.fn();
    const controller = new VoiceAutoSubmitController({ onAutoSubmit });

    controller.handleFinalSegment("   ");
    expect(controller.hasPendingTimer()).toBe(false);
    vi.advanceTimersByTime(6000);
    expect(onAutoSubmit).not.toHaveBeenCalled();
  });

  it("cancels pending auto-submission on user cancel or manual editing (typed questions require Ask button)", () => {
    const onAutoSubmit = vi.fn();
    const controller = new VoiceAutoSubmitController({ onAutoSubmit });

    // Cancel clears timer
    controller.handleFinalSegment("Initial voice question");
    expect(controller.hasPendingTimer()).toBe(true);
    controller.cancel();
    expect(controller.hasPendingTimer()).toBe(false);
    vi.advanceTimersByTime(5000);
    expect(onAutoSubmit).not.toHaveBeenCalled();

    // Manual editing cancels pending voice auto-submit
    controller.resetSession();
    controller.handleFinalSegment("Original voice text");
    vi.advanceTimersByTime(2500);
    controller.handleManualEdit("Original voice text edited manually");
    expect(controller.hasPendingTimer()).toBe(false);
    vi.advanceTimersByTime(5000);
    expect(onAutoSubmit).not.toHaveBeenCalled();

    // Pure typed input never starts timer
    controller.resetSession();
    controller.handleManualEdit("Typed question waiting for Ask button");
    expect(controller.hasPendingTimer()).toBe(false);
    vi.advanceTimersByTime(10000);
    expect(onAutoSubmit).not.toHaveBeenCalled();
  });

  it("supports all 30 language locales, new status keys, and strict language-matched TTS voice selection", () => {
    const audit = auditTranslationCompleteness();
    expect(audit.totalLanguages).toBe(30);
    expect(audit.totalKeys).toBe(216);
    expect(audit.languages.every((l) => l.missingKeys.length === 0)).toBe(true);

    // Verify all 300 Suggested Questions combinations (10 questions x 30 languages)
    const suggestedKeys: TranslationKey[] = [
      "suggested.q1",
      "suggested.q2",
      "suggested.q3",
      "suggested.q4",
      "suggested.q5",
      "suggested.q6",
      "suggested.q7",
      "suggested.q8",
      "suggested.q9",
      "suggested.q10",
    ];
    let combinations = 0;
    for (const lang of SUPPORTED_LANGUAGES) {
      for (const sKey of suggestedKeys) {
        const localized = translateKey(lang.code, sKey);
        expect(localized).toBeTruthy();
        if (lang.code !== "en") {
          expect(localized).not.toBe(translateKey("en", sKey));
        }
        combinations++;
      }
    }
    expect(combinations).toBe(300);

    // Verify QuestionCard displays localized title while submitting original item.exactQuestion
    const questionCardSrc = fs.readFileSync(
      path.join(process.cwd(), "components", "QuestionCard.tsx"),
      "utf-8"
    );
    expect(questionCardSrc).toContain("SUGGESTED_QUESTION_KEYS");
    expect(questionCardSrc).toContain("onClick(item.exactQuestion)");

    // Verify Ask page uses answerVoiceLang for Voice Answer Bar & replaces hardcoded recent label
    const askPageSrc = fs.readFileSync(
      path.join(process.cwd(), "app", "ask", "page.tsx"),
      "utf-8"
    );
    expect(askPageSrc).toContain("useVoiceAssistant(answerVoiceLang)");
    expect(askPageSrc).toContain('t("ask.recentQuestions")');
    expect(askPageSrc).not.toContain("Recent session questions:");
    expect(askPageSrc).toContain('translateKey(answerVoiceLang, "voiceModal.noVoiceInstalled"');

    const statusKeys: TranslationKey[] = [
      "ask.voiceDetected",
      "ask.voiceWaitingFinish",
      "ask.voiceSending",
      "ask.voicePreparing",
      "ask.voiceAnswerReceived",
      "ask.voiceUnavailable",
    ];
    for (const lang of SUPPORTED_LANGUAGES) {
      const opt = getLanguageOption(lang.code);
      expect(opt.locale).toMatch(/^[a-z]{2,3}-[A-Z]{2}$/);
      for (const k of statusKeys) {
        expect(translateKey(lang.code, k, { seconds: 4 })).toBeTruthy();
      }
    }

    // Mocked SpeechSynthesisVoice list with only English and Telugu voices
    const mockVoices = [
      { lang: "en-US", name: "Microsoft David", localService: true } as SpeechSynthesisVoice,
      { lang: "te-IN", name: "Google Telugu", localService: false } as SpeechSynthesisVoice,
    ];
    const teMatch = selectCompatibleVoice(mockVoices, "te-IN");
    expect(teMatch.anyCompatibleMatch).toBe(true);
    expect(teMatch.voice?.lang).toBe("te-IN");

    // Must NOT fall back to English voice when Hindi voice is missing
    const hiMatch = selectCompatibleVoice(mockVoices, "hi-IN");
    expect(hiMatch.anyCompatibleMatch).toBe(false);
    expect(hiMatch.voice).toBeNull();
  });

  it("executes real POST /api/ask backend for auto-submitted voice query and preserves citations & Sanskrit", async () => {
    vi.useRealTimers();
    const req = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: "Why did Rama accept fourteen years of exile?",
      }),
    });

    const res = await askPost(req as any);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);

    const summary = extractVoiceAnswerSummary(data, "Why did Rama accept fourteen years of exile?");
    expect(summary).not.toBeNull();
    expect(summary?.citations.length).toBeGreaterThan(0);
    expect(summary?.sanskrit).toBeTruthy();
    expect(summary?.spokenSummary.length).toBeGreaterThan(20);
  });

  it("renders redesigned user-focused Answer UI without internal matching jargon and keeps SuggestedQuestions above answer", () => {
    const viewSrc = fs.readFileSync(
      path.join(process.cwd(), "components", "Phase3AnswerView.tsx"),
      "utf-8"
    );
    const askPageSrc = fs.readFileSync(
      path.join(process.cwd(), "app", "ask", "page.tsx"),
      "utf-8"
    );

    // Removed sections and internal jargon must not exist in Phase3AnswerView
    const forbiddenLabels = [
      "What the System Understood",
      "Best Match",
      "Expand Full Explanation",
      "Connection to Your Problem",
      "Strongest Match",
      "Valmiki Ramayana Source Basis",
      "Ask a Follow-Up Question",
      "SEMANTIC MATCH",
      "THEMATIC MATCH",
      "PARTIAL MATCH",
      "EXACT MATCH",
      "New Question",
    ];
    for (const label of forbiddenLabels) {
      expect(viewSrc).not.toContain(label);
    }

    // Required i18n keys must be used in Phase3AnswerView and present in all 30 languages
    const answerKeys: TranslationKey[] = [
      "answer.yourQuestion",
      "answer.incidentsHeading",
      "answer.completeStory",
      "answer.originalSanskrit",
      "answer.translation",
      "answer.practicalGuidance",
      "answer.scripturalPrinciple",
      "answer.modernSteps",
      "answer.translateEntire",
      "answer.finalGuidanceHeading",
      "answer.localTranslationUnavailable",
    ];
    for (const key of answerKeys) {
      expect(viewSrc).toContain(key);
      for (const lang of SUPPORTED_LANGUAGES) {
        expect(translateKey(lang.code, key, { lang: "Telugu" })).toBeTruthy();
      }
    }

    // Ensure zero external translation APIs or legacy AI/embedding files exist
    expect(
      fs.existsSync(path.join(process.cwd(), "app", "api", "translate-answer", "route.ts"))
    ).toBe(false);
    expect(fs.existsSync(path.join(process.cwd(), "lib", "openai.ts"))).toBe(false);
    expect(fs.existsSync(path.join(process.cwd(), "lib", "local-answer-generator.ts"))).toBe(true);
    expect(fs.existsSync(path.join(process.cwd(), "data", "embeddings"))).toBe(false);

    const globalsCss = fs.readFileSync(path.join(process.cwd(), "app", "globals.css"), "utf-8");
    expect(globalsCss).not.toContain("fonts.googleapis.com");
    const dailyShareSrc = fs.readFileSync(
      path.join(process.cwd(), "lib", "daily", "daily-share.ts"),
      "utf-8"
    );
    expect(dailyShareSrc).not.toContain("wa.me");
    expect(viewSrc).toContain('t("daily.translationUnavailable")');
    const translatorSrc = fs.readFileSync(
      path.join(process.cwd(), "lib", "translation", "answerTranslator.ts"),
      "utf-8"
    );
    expect(translatorSrc).not.toContain("fetch(");
    expect(translatorSrc).not.toContain("translate.googleapis");
    expect(translatorSrc).not.toContain("libretranslate");

    // Verified badge must be completely removed from incident UI
    expect(viewSrc).not.toContain("VerificationBadge");
    expect(viewSrc).not.toContain("answer.verified");

    // Incident order: Story -> Original Sanskrit Shloka -> Translation directly below -> Practical Guidance
    const storyIdx = viewSrc.indexOf('data-testid="incident-story"');
    const shlokaBlockIdx = viewSrc.indexOf('data-testid="incident-shloka-block"');
    const sanskritIdx = viewSrc.indexOf('data-testid="incident-sanskrit-verse"');
    const shlokaTransIdx = viewSrc.indexOf('data-testid="incident-shloka-translation"');
    const guidanceIdx = viewSrc.indexOf('data-testid="incident-practical-guidance"');
    expect(storyIdx).toBeGreaterThan(-1);
    expect(shlokaBlockIdx).toBeGreaterThan(storyIdx);
    expect(sanskritIdx).toBeGreaterThan(shlokaBlockIdx);
    expect(shlokaTransIdx).toBeGreaterThan(sanskritIdx);
    expect(guidanceIdx).toBeGreaterThan(shlokaTransIdx);

    // Entire-answer translation control must exist
    expect(viewSrc).toContain('data-testid="entire-answer-language-select"');

    // SuggestedQuestions must appear once, above Phase3AnswerView
    const suggestedMatches = askPageSrc.match(/<SuggestedQuestions/g) || [];
    expect(suggestedMatches.length).toBe(1);
    expect(askPageSrc.indexOf("<SuggestedQuestions")).toBeLessThan(
      askPageSrc.indexOf("<Phase3AnswerView")
    );
  });

  it("resolves only local verified English and Telugu content without external calls and honestly flags unavailable languages", () => {
    const samplePhase3: Phase3Answer = {
      responseType: "GUIDANCE",
      detectedLanguage: "english",
      yourQuestion: "I have fear on exams. What can I do?",
      whatSystemUnderstood: {
        mainProblem: "Exam fear",
        actualSituation: "Exam anxiety",
        rootCause: "Fear",
        emotionalContext: ["fear"],
        peopleInvolved: [],
        userActions: [],
        expectedOutcome: "Calm focus",
        guidanceSeeking: "Courage",
        missingInformation: [],
      },
      relevantIncidents: [
        {
          rank: 1,
          incidentId: "INC_1",
          incidentTitle: "First Incident",
          kandaName: "Ayodhya Kanda",
          sargaNumber: "22",
          exactShlokaRef: "2.22.3",
          relevanceClassification: "DIRECT_MATCH",
          contextualScore: 0.9,
          verificationStatus: "Verified",
          whatActuallyHappened: "",
          completeRelevantStory: "Story one text.",
          charactersInvolved: ["Rama"],
          backgroundContext: "",
          importantActionsAndDecisions: [],
          consequencesAndOutcome: "",
          originalSanskritShloka: "स हि राजा दशरथः",
          englishMeaning: "English meaning one.",
          englishMeaningStatus: "Available (Verified)",
          teluguMeaning: "తెలుగు అర్థం ఒకటి.",
          teluguMeaningStatus: "Available (Verified)",
          connectionToUserSituation: "",
          limitationsOfComparison: [],
          practicalLifeLesson: "",
          practicalSolutionGuidance: {
            scripturalPrinciple: "Principle one.",
            modernPracticalSteps: ["Step 1A"],
            limitationNote: "Limit one.",
          },
        },
        {
          rank: 2,
          incidentId: "INC_2",
          incidentTitle: "Second Incident",
          kandaName: "Bala Kanda",
          sargaNumber: "76",
          exactShlokaRef: "1.76.6",
          relevanceClassification: "STRONG_THEMATIC_MATCH",
          contextualScore: 0.85,
          verificationStatus: "Verified",
          whatActuallyHappened: "",
          completeRelevantStory: "Story two text.",
          charactersInvolved: ["Rama"],
          backgroundContext: "",
          importantActionsAndDecisions: [],
          consequencesAndOutcome: "",
          originalSanskritShloka: "न हि धर्मात्परं किंचित्",
          englishMeaning: "English meaning two.",
          englishMeaningStatus: "Available (Verified)",
          teluguMeaning: "Unavailable in local source",
          teluguMeaningStatus: "Unavailable in local source",
          connectionToUserSituation: "",
          limitationsOfComparison: [],
          practicalLifeLesson: "",
          practicalSolutionGuidance: {
            scripturalPrinciple: "Principle two.",
            modernPracticalSteps: ["Step 2A"],
            limitationNote: "Limit two.",
          },
        },
      ],
      explainTheConnection: [],
      bestMatch: null,
      finalGuidance: {
        scripturalBasis: "Valmiki Ramayana",
        modernPracticalSuggestions: ["Final step 1"],
        separationNotice: "Notice",
        mostImportantLesson: "Final lesson",
        strongestMatchAndWhy: "",
        combinedLimitations: ["Final limit"],
        teluguSummary: "తెలుగు సారాంశం",
      },
    };

    const enRes = resolveLocalAnswerTranslation(samplePhase3, "en", samplePhase3.yourQuestion);
    expect(enRes.isFullyTranslatedLocally).toBe(true);
    expect(enRes.incidents[0].shlokaMeaning).toBe("English meaning one.");
    expect(enRes.incidents[0].shlokaMeaningAvailableInTarget).toBe(true);

    const teRes = resolveLocalAnswerTranslation(samplePhase3, "te", samplePhase3.yourQuestion);
    expect(teRes.isFullyTranslatedLocally).toBe(false);
    expect(teRes.hasVerifiedTeluguMeanings).toBe(true);
    expect(teRes.incidents[0].shlokaMeaning).toBe("తెలుగు అర్థం ఒకటి.");
    expect(teRes.incidents[0].shlokaMeaningAvailableInTarget).toBe(true);
    expect(teRes.incidents[0].fieldAvailability.shlokaMeaning).toBe("verified");
    expect(teRes.incidents[0].fieldAvailability.story).toBe("unavailable");
    expect(teRes.incidents[0].completeRelevantStory).toBe("");
    expect(teRes.incidents[1].shlokaMeaningAvailableInTarget).toBe(false);
    expect(teRes.finalGuidance?.teluguSummary).toBe("తెలుగు సారాంశం");

    // Verify 102-record Telugu coverage report & authoring pack structure (all 102/102 approved/verified)
    const teReport = JSON.parse(
      fs.readFileSync(
        path.join(process.cwd(), "reports", "telugu_coverage_report_102.json"),
        "utf-8"
      )
    );
    expect(teReport.totalIncidents).toBe(102);
    expect(teReport.summaryCounts.shlokaMeaningVerified).toBe(102);
    expect(teReport.summaryCounts.incidentTitleApproved).toBe(102);
    expect(teReport.summaryCounts.completeStoryApproved).toBe(102);
    expect(teReport.summaryCounts.scripturalPrincipleApproved).toBe(102);
    expect(teReport.summaryCounts.characterActionsApproved).toBe(102);
    expect(teReport.summaryCounts.decisionsApproved).toBe(102);
    expect(teReport.summaryCounts.practicalSolutionsAndModernStepsApproved).toBe(102);
    expect(teReport.summaryCounts.limitationNoteApproved).toBe(102);
    expect(teReport.summaryCounts.completeStoryMissing).toBe(0);

    const teAuthoring = JSON.parse(
      fs.readFileSync(
        path.join(process.cwd(), "data", "translations", "te_authoring.json"),
        "utf-8"
      )
    );
    expect(teAuthoring.totalIncidents).toBe(102);
    for (const [incId, entry] of Object.entries<any>(teAuthoring.incidents)) {
      expect(entry.shlokaMeaning.reviewStatus, `${incId} shlokaMeaning`).toBe("verified");
      expect(entry.incidentTitle.reviewStatus, `${incId} incidentTitle`).toBe("approved");
      expect(entry.incidentTitle.te.trim().length, `${incId} incidentTitle.te`).toBeGreaterThan(0);
      expect(entry.completeStory.reviewStatus, `${incId} completeStory`).toBe("approved");
      expect(entry.completeStory.te.trim().length, `${incId} completeStory.te`).toBeGreaterThan(0);
      expect(entry.scripturalPrinciple.reviewStatus, `${incId} scripturalPrinciple`).toBe("approved");
      expect(entry.scripturalPrinciple.te.trim().length, `${incId} scripturalPrinciple.te`).toBeGreaterThan(0);
      expect(entry.characterActions.reviewStatus, `${incId} characterActions`).toBe("approved");
      expect(entry.characterActions.te.length, `${incId} characterActions.te`).toBeGreaterThan(0);
      expect(entry.decisions.reviewStatus, `${incId} decisions`).toBe("approved");
      expect(entry.decisions.te.length, `${incId} decisions.te`).toBeGreaterThan(0);
      expect(entry.modernPracticalSteps.reviewStatus, `${incId} modernPracticalSteps`).toBe("approved");
      expect(entry.modernPracticalSteps.te.length, `${incId} modernPracticalSteps.te`).toBeGreaterThan(0);
      expect(entry.limitationNote.reviewStatus, `${incId} limitationNote`).toBe("approved");
      expect(entry.limitationNote.te.trim().length, `${incId} limitationNote.te`).toBeGreaterThan(0);
    }

    // All other 28 languages report fieldAvailability as unavailable and never silently leak English
    for (const lang of SUPPORTED_LANGUAGES) {
      if (lang.code === "en" || lang.code === "te") continue;
      const res = resolveLocalAnswerTranslation(samplePhase3, lang.code, samplePhase3.yourQuestion);
      expect(res.isFullyTranslatedLocally).toBe(false);
      expect(res.incidents[0].shlokaMeaningAvailableInTarget).toBe(false);
      expect(res.incidents[0].completeRelevantStory).toBe("");
      expect(res.incidents[0].fieldAvailability.story).toBe("unavailable");
    }
  });

  it("resolves complete Telugu story, principle, steps, shloka meaning, and finalGuidance for real /api/ask response", async () => {
    const req = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: "1. Fear and Anxiety" }),
    });
    const res = await askPost(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.phase3Answer).toBeTruthy();

    const teTranslated = resolveLocalAnswerTranslation(
      data.phase3Answer,
      "te",
      "1. Fear and Anxiety"
    );
    expect(teTranslated.isFullyTranslatedLocally).toBe(true);
    expect(teTranslated.hasVerifiedTeluguMeanings).toBe(true);
    expect(teTranslated.incidents.length).toBeGreaterThan(0);

    for (const inc of teTranslated.incidents) {
      expect(inc.fieldAvailability.incidentTitle).toBe("reviewed");
      expect(inc.fieldAvailability.story).toBe("reviewed");
      expect(inc.fieldAvailability.scripturalPrinciple).toBe("reviewed");
      expect(inc.fieldAvailability.modernPracticalSteps).toBe("reviewed");
      expect(inc.fieldAvailability.limitationNote).toBe("reviewed");
      expect(inc.fieldAvailability.shlokaMeaning).not.toBe("unavailable");
      expect(inc.completeRelevantStory.trim().length).toBeGreaterThan(0);
      expect(inc.scripturalPrinciple.trim().length).toBeGreaterThan(0);
      expect(inc.modernPracticalSteps.length).toBeGreaterThan(0);
    }

    expect(teTranslated.finalGuidance).not.toBeNull();
    expect(teTranslated.finalGuidance?.availability.mostImportantLesson).toBe("reviewed");
    expect(teTranslated.finalGuidance?.availability.modernPracticalSuggestions).toBe("reviewed");
    expect(teTranslated.finalGuidance?.availability.combinedLimitations).toBe("reviewed");
    expect(teTranslated.finalGuidance?.mostImportantLesson.trim().length).toBeGreaterThan(0);
    expect(teTranslated.finalGuidance?.modernPracticalSuggestions.length).toBeGreaterThan(0);
    expect(teTranslated.finalGuidance?.separationNotice).toContain("గమనిక:");
  });
});
