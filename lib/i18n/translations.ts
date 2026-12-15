import {
  AVAILABLE_UI_LANGUAGES,
  COMPLETED_LANGUAGE_CODES,
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  getLanguageOption,
  isAvailableUILanguage,
  isSupportedLanguage,
  resolveAvailableUILanguage,
  type LanguageOption,
  type SupportedLanguage,
} from "./languages";
import { en, type Dictionary, type TranslationKey } from "./dictionaries/en";
import { te, hi, ta, kn, mr, gu, ml } from "./dictionaries/indic-south-west";
import { bn, pa, or, as, sa, ur, ne } from "./dictionaries/indic-east-north";
import { fr, es, de, it, pt, ru, nl, tr } from "./dictionaries/european";
import { ar, zh, ja, ko, id, th, si } from "./dictionaries/asian-global";

export {
  AVAILABLE_UI_LANGUAGES,
  COMPLETED_LANGUAGE_CODES,
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  getLanguageOption,
  isAvailableUILanguage,
  isSupportedLanguage,
  resolveAvailableUILanguage,
  type LanguageOption,
  type SupportedLanguage,
  type TranslationKey,
  type Dictionary,
};

export const TRANSLATIONS: Record<SupportedLanguage, Dictionary> = {
  en,
  te,
  hi,
  ta,
  kn,
  bn,
  mr,
  gu,
  ml,
  pa,
  or,
  as,
  sa,
  ur,
  ne,
  fr,
  es,
  de,
  it,
  pt,
  ru,
  ar,
  zh,
  ja,
  ko,
  id,
  th,
  tr,
  nl,
  si,
};

export function translateKey(
  lang: SupportedLanguage,
  key: TranslationKey,
  params?: Record<string, string | number>
): string {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
  let template = dict[key] ?? TRANSLATIONS.en[key] ?? String(key);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      template = template.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
    }
  }
  return template;
}

export interface LanguageAuditEntry {
  code: SupportedLanguage;
  englishName: string;
  nativeName: string;
  locale: string;
  dir: "ltr" | "rtl";
  translatedKeys: number;
  missingKeys: TranslationKey[];
  completionPercent: number;
}

export interface TranslationCompletenessReport {
  totalKeys: number;
  totalLanguages: number;
  languages: LanguageAuditEntry[];
}

/**
 * Audits every registered language dictionary against the canonical English key set.
 * Missing or empty keys are explicitly reported rather than silently counted as complete.
 */
export function auditTranslationCompleteness(): TranslationCompletenessReport {
  const allKeys = Object.keys(TRANSLATIONS.en) as TranslationKey[];
  const totalKeys = allKeys.length;

  const languages: LanguageAuditEntry[] = SUPPORTED_LANGUAGES.map((meta) => {
    const dict = TRANSLATIONS[meta.code];
    const missingKeys: TranslationKey[] = [];
    let translatedKeys = 0;

    for (const key of allKeys) {
      const val = dict?.[key];
      if (typeof val === "string" && val.trim().length > 0) {
        translatedKeys++;
      } else {
        missingKeys.push(key);
      }
    }

    const completionPercent =
      totalKeys > 0 ? Math.round((translatedKeys / totalKeys) * 10000) / 100 : 100;

    return {
      code: meta.code,
      englishName: meta.englishName,
      nativeName: meta.nativeName,
      locale: meta.locale,
      dir: meta.dir,
      translatedKeys,
      missingKeys,
      completionPercent,
    };
  });

  return {
    totalKeys,
    totalLanguages: languages.length,
    languages,
  };
}
