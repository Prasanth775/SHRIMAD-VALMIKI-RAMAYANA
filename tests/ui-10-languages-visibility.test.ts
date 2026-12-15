import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";
import {
  AVAILABLE_UI_LANGUAGES,
  COMPLETED_LANGUAGE_CODES,
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  getLanguageOption,
  isAvailableUILanguage,
  resolveAvailableUILanguage,
} from "../lib/i18n/languages";
import { translateKey } from "../lib/i18n/translations";
import { filterLanguages } from "../components/LanguageModal";
import { resolveLocalAnswerTranslation } from "../lib/translation/answerTranslator";

const EXPECTED_10 = ["en", "te", "hi", "ta", "kn", "bn", "mr", "gu", "ml", "pa"] as const;
const HIDDEN_20 = [
  "or", "as", "sa", "ur", "ne",
  "fr", "es", "de", "it", "pt",
  "ru", "ar", "zh", "ja", "ko",
  "id", "th", "tr", "nl", "si",
] as const;

describe("UI 10-Language Visibility & Unsupported Fallback", () => {
  it("exposes exactly the 10 completed languages in AVAILABLE_UI_LANGUAGES and LanguageModal filter", () => {
    expect(COMPLETED_LANGUAGE_CODES).toEqual(EXPECTED_10);
    expect(AVAILABLE_UI_LANGUAGES).toHaveLength(10);
    expect(AVAILABLE_UI_LANGUAGES.map((l) => l.code)).toEqual(EXPECTED_10);

    const modalList = filterLanguages("");
    expect(modalList).toHaveLength(10);
    expect(modalList.map((l) => l.code)).toEqual(EXPECTED_10);

    for (const code of EXPECTED_10) {
      expect(isAvailableUILanguage(code)).toBe(true);
      expect(resolveAvailableUILanguage(code)).toBe(code);
    }
  });

  it("hides all 20 incomplete languages from UI selectors and wires all UI selectors to AVAILABLE_UI_LANGUAGES", () => {
    const visibleCodes = new Set(AVAILABLE_UI_LANGUAGES.map((l) => l.code));
    for (const hiddenCode of HIDDEN_20) {
      expect(visibleCodes.has(hiddenCode)).toBe(false);
      expect(isAvailableUILanguage(hiddenCode)).toBe(false);
      expect(filterLanguages(hiddenCode).some((l) => l.code === hiddenCode)).toBe(false);
    }

    const languageModalSrc = fs.readFileSync(
      path.join(process.cwd(), "components", "LanguageModal.tsx"),
      "utf-8"
    );
    const settingsPageSrc = fs.readFileSync(
      path.join(process.cwd(), "app", "library", "page.tsx"),
      "utf-8"
    );
    const answerViewSrc = fs.readFileSync(
      path.join(process.cwd(), "components", "Phase3AnswerView.tsx"),
      "utf-8"
    );
    const askPageSrc = fs.readFileSync(
      path.join(process.cwd(), "app", "ask", "page.tsx"),
      "utf-8"
    );

    expect(languageModalSrc).toContain("AVAILABLE_UI_LANGUAGES");
    expect(languageModalSrc).not.toContain("SUPPORTED_LANGUAGES");

    expect(settingsPageSrc).toContain("AVAILABLE_UI_LANGUAGES.map");
    expect(settingsPageSrc).not.toContain("SUPPORTED_LANGUAGES");

    expect(answerViewSrc).toContain("AVAILABLE_UI_LANGUAGES.map");
    expect(answerViewSrc).not.toContain("SUPPORTED_LANGUAGES");

    expect(askPageSrc).toContain("resolveAvailableUILanguage");
  });

  it("safely falls back to English for any unavailable or invalid language code", () => {
    expect(DEFAULT_LANGUAGE).toBe("en");
    for (const hiddenCode of HIDDEN_20) {
      expect(resolveAvailableUILanguage(hiddenCode)).toBe("en");
    }
    expect(resolveAvailableUILanguage(null)).toBe("en");
    expect(resolveAvailableUILanguage(undefined)).toBe("en");
    expect(resolveAvailableUILanguage("xx-invalid")).toBe("en");

    const i18nCtxSrc = fs.readFileSync(
      path.join(process.cwd(), "lib", "i18n", "I18nContext.tsx"),
      "utf-8"
    );
    expect(i18nCtxSrc).toContain("isAvailableUILanguage(saved)");
    expect(i18nCtxSrc).toContain("resolveAvailableUILanguage(lang)");
  });

  it("keeps all 10 translations working across UI dictionaries and /api/ask answers", async () => {
    for (const code of EXPECTED_10) {
      expect(translateKey(code, "header.brand").trim().length).toBeGreaterThan(0);
    }

    const req = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: "1. Fear and Anxiety" }),
    });
    const res = await askPost(req);
    expect(res.status).toBe(200);
    const data = await res.json();

    for (const code of EXPECTED_10) {
      const resolved = resolveLocalAnswerTranslation(
        data.phase3Answer,
        code,
        "1. Fear and Anxiety"
      );
      expect(resolved.isFullyTranslatedLocally).toBe(true);
      expect(resolved.incidents.length).toBeGreaterThan(0);
      expect(resolved.incidents[0].completeRelevantStory.trim().length).toBeGreaterThan(20);
    }
  });

  it("preserves all 30 language definitions, RTL metadata, and authoring files without deletion", () => {
    expect(SUPPORTED_LANGUAGES).toHaveLength(30);
    expect(getLanguageOption("ur").dir).toBe("rtl");
    expect(getLanguageOption("ar").dir).toBe("rtl");

    for (const lang of SUPPORTED_LANGUAGES) {
      const packPath = path.join(
        process.cwd(),
        "data",
        "translations",
        `${lang.code}_authoring.json`
      );
      expect(fs.existsSync(packPath), `Missing ${lang.code}_authoring.json`).toBe(true);
    }
  });
});
