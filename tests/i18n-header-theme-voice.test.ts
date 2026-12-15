import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import {
  SUPPORTED_LANGUAGES,
  TRANSLATIONS,
  auditTranslationCompleteness,
  getLanguageOption,
  translateKey,
  type SupportedLanguage,
  type TranslationKey,
} from "../lib/i18n/translations";
import { filterLanguages } from "../components/LanguageModal";
import { getGreetingForLanguage, selectCompatibleVoice } from "../lib/voice/useVoiceAssistant";
import { extractVoiceAnswerSummary } from "../components/VoiceAssistantModal";

describe("30-Language Global i18n, Modals, Theme & Interactive Voice Assistant", () => {
  it("registers exactly 30 unique languages with native names, locales, and RTL metadata", () => {
    expect(SUPPORTED_LANGUAGES).toHaveLength(30);
    const codes = new Set(SUPPORTED_LANGUAGES.map((l) => l.code));
    expect(codes.size).toBe(30);

    expect(getLanguageOption("ur").dir).toBe("rtl");
    expect(getLanguageOption("ar").dir).toBe("rtl");
    expect(getLanguageOption("en").dir).toBe("ltr");
    expect(getLanguageOption("te").locale).toBe("te-IN");
    expect(getLanguageOption("hi").locale).toBe("hi-IN");
    expect(getLanguageOption("ja").locale).toBe("ja-JP");
    expect(getLanguageOption("si").locale).toBe("si-LK");
  });

  it("passes 100% translation completeness audit across all 30 languages with real native scripts", () => {
    const audit = auditTranslationCompleteness();
    expect(audit.totalLanguages).toBe(30);
    expect(audit.totalKeys).toBeGreaterThanOrEqual(100);

    for (const entry of audit.languages) {
      expect(entry.missingKeys).toEqual([]);
      expect(entry.completionPercent).toBe(100);
      if (entry.code !== "en") {
        // Ensure non-English dictionaries are genuinely translated, not English copies
        expect(TRANSLATIONS[entry.code]["langModal.title"]).not.toBe(
          TRANSLATIONS.en["langModal.title"]
        );
      }
    }

    // Native script spot-checks
    expect(TRANSLATIONS.te["header.brand"]).toMatch(/[\u0c00-\u0c7f]/);
    expect(TRANSLATIONS.hi["header.brand"]).toMatch(/[\u0900-\u097f]/);
    expect(TRANSLATIONS.ta["header.brand"]).toMatch(/[\u0b80-\u0bff]/);
    expect(TRANSLATIONS.kn["header.brand"]).toMatch(/[\u0c80-\u0cff]/);
    expect(TRANSLATIONS.ar["header.brand"]).toMatch(/[\u0600-\u06ff]/);
    expect(TRANSLATIONS.ja["header.brand"]).toMatch(/[\u3040-\u30ff]/);
    expect(TRANSLATIONS.zh["header.brand"]).toMatch(/[\u4e00-\u9fff]/);
    expect(translateKey("en", "header.brand")).toBe("SHRIMAD VALMIKI RAMAYANA");
    expect(translateKey("en", "header.subtitle")).toBe("A Journey Through Eternal Dharma");

    // Missing-key fallback returns English / key safely
    expect(translateKey("te", "nonexistent.key" as TranslationKey)).toBe("nonexistent.key");
  });

  it("filters the 10 completed languages in LanguageModal by both native name and English name and hides incomplete ones", () => {
    expect(filterLanguages("").map((l) => l.code)).toHaveLength(10);
    expect(filterLanguages("telugu").map((l) => l.code)).toContain("te");
    expect(filterLanguages("తెలుగు").map((l) => l.code)).toContain("te");
    expect(filterLanguages("मराठी").map((l) => l.code)).toContain("mr");
    expect(filterLanguages("punjabi").map((l) => l.code)).toContain("pa");
    expect(filterLanguages("日本語")).toHaveLength(0);
    expect(filterLanguages("arabic")).toHaveLength(0);
    expect(filterLanguages("xyz-not-a-language")).toHaveLength(0);
  });

  it("provides unique native voice greetings for all 30 languages and selects voices accurately", () => {
    const greetings = new Set<string>();
    for (const meta of SUPPORTED_LANGUAGES) {
      const g = getGreetingForLanguage(meta.code as SupportedLanguage);
      expect(g.locale).toBe(meta.locale);
      expect(g.text.trim().length).toBeGreaterThan(10);
      greetings.add(g.text);
      if (meta.code !== "en") {
        expect(g.text).not.toBe(getGreetingForLanguage("en").text);
      }
    }
    expect(greetings.size).toBe(30);

    const mockVoices = [
      { lang: "en-US", name: "English US" },
      { lang: "te-IN", name: "Telugu India" },
      { lang: "hi-IN", name: "Hindi India" },
    ] as SpeechSynthesisVoice[];

    expect(selectCompatibleVoice(mockVoices, "te-IN").exactLocaleMatch).toBe(true);
    expect(selectCompatibleVoice(mockVoices, "hi-IN").exactLocaleMatch).toBe(true);
    expect(selectCompatibleVoice(mockVoices, "en-IN").anyCompatibleMatch).toBe(true);
    // Unrelated English voice must NOT match Japanese
    expect(selectCompatibleVoice(mockVoices, "ja-JP").anyCompatibleMatch).toBe(false);
  });

  it("extracts backend /api/ask response cleanly for VoiceAssistantModal without fabricating citations", () => {
    const summary = extractVoiceAnswerSummary(
      {
        success: true,
        phase3Answer: {
          responseType: "GUIDANCE",
          relevantIncidents: [
            {
              kandaName: "Ayodhya Kanda",
              sargaNumber: "22",
              exactShlokaRef: "2.22.1",
              completeRelevantStory: "Sri Rama accepted exile with calm composure.",
              practicalLifeLesson: "Equanimity under adversity.",
              originalSanskritShloka: "स हि राजा दशरथः",
              englishMeaning: "King Dasharatha spoke calmly.",
              englishMeaningStatus: "Available (Verified)",
              teluguMeaning: "Unavailable in local source",
              teluguMeaningStatus: "Unavailable in local source",
            },
          ],
        },
      },
      "How to stay calm?"
    );

    expect(summary.citations).toEqual(["Ayodhya Kanda · Sarga 22 · 2.22.1"]);
    expect(summary.sanskrit).toBe("स हि राजा दशरथः");
    expect(summary.translation).toBe("King Dasharatha spoke calmly.");
    expect(summary.spokenSummary).toContain("Sri Rama accepted exile");
  });

  it("renders one Global Header with LanguageModal & VoiceAssistantModal and excludes forbidden AI settings", () => {
    const headerSrc = fs.readFileSync(
      path.join(process.cwd(), "components", "Header.tsx"),
      "utf-8"
    );
    expect(headerSrc).toContain("<LanguageModal");
    expect(headerSrc).toContain("<VoiceAssistantModal");
    expect(headerSrc).not.toContain("<select");

    const voiceHookSrc = fs.readFileSync(
      path.join(process.cwd(), "lib", "voice", "useVoiceAssistant.ts"),
      "utf-8"
    );
    expect(voiceHookSrc).toContain("window.speechSynthesis.cancel()");
    expect(voiceHookSrc).toContain("SpeechRecognition");

    const settingsSrc = fs.readFileSync(
      path.join(process.cwd(), "app", "library", "page.tsx"),
      "utf-8"
    );
    expect(settingsSrc.toLowerCase()).not.toContain("gemini");
    expect(settingsSrc.toLowerCase()).not.toContain("api key");
    expect(settingsSrc.toLowerCase()).not.toContain("vector");
    expect(settingsSrc.toLowerCase()).not.toContain("embedding");
    expect(settingsSrc.toLowerCase()).not.toContain("llm");
  });

  it("includes all 5 ask.voice* keys across all 30 languages and integrates multilingual voice UI into /ask", () => {
    const audit = auditTranslationCompleteness();
    expect(audit.totalKeys).toBe(216);
    expect(audit.languages.every((l) => l.missingKeys.length === 0)).toBe(true);

    const newVoiceKeys: TranslationKey[] = [
      "ask.voiceClear",
      "ask.voicePermission",
      "ask.voiceReady",
      "ask.voiceLanguageSynced",
      "ask.voiceAnswerBar",
    ];
    for (const lang of SUPPORTED_LANGUAGES) {
      for (const key of newVoiceKeys) {
        const val = translateKey(lang.code, key);
        expect(val).toBeTruthy();
        if (lang.code !== "en") {
          expect(val).not.toBe(translateKey("en", key));
        }
      }
    }

    const hookSrc = fs.readFileSync(
      path.join(process.cwd(), "lib", "voice", "useVoiceAssistant.ts"),
      "utf-8"
    );
    expect(hookSrc).toContain("cancelListening");
    expect(hookSrc).toContain("isRequestingPermission");
    expect(hookSrc).toContain("languageChangedWhileListening");
    expect(hookSrc).toContain("clearLanguageNotice");

    const questionInputSrc = fs.readFileSync(
      path.join(process.cwd(), "components", "QuestionInput.tsx"),
      "utf-8"
    );
    expect(questionInputSrc).toContain("useVoiceAssistant(language)");
    expect(questionInputSrc).toContain('data-testid="ask-mic-button"');
    expect(questionInputSrc).toContain("dir={languageOption.dir}");
    expect(questionInputSrc).toContain("interimTranscript");
    expect(questionInputSrc).toContain("cancelListening");
    // Ensure speech recognition never auto-submits outside handleSubmit
    expect(questionInputSrc.match(/onAsk\(/g)?.length).toBe(1);

    const askPageSrc = fs.readFileSync(
      path.join(process.cwd(), "app", "ask", "page.tsx"),
      "utf-8"
    );
    expect(askPageSrc).toContain("INITIAL_DATASET_QUESTIONS");
    expect(askPageSrc).toContain("extractVoiceAnswerSummary");
    expect(askPageSrc).toContain('data-testid="ask-voice-answer-bar"');
    expect(askPageSrc).toContain('data-testid="ask-speak-answer-btn"');
    expect(askPageSrc).toContain('data-testid="ask-pause-answer-btn"');
    expect(askPageSrc).toContain('data-testid="ask-resume-answer-btn"');
    expect(askPageSrc).toContain('data-testid="ask-stop-answer-btn"');
    expect(askPageSrc).toContain("<SuggestedQuestions");
  });
});
