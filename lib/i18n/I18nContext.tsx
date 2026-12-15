"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  AVAILABLE_UI_LANGUAGES,
  DEFAULT_LANGUAGE,
  getLanguageOption,
  isAvailableUILanguage,
  resolveAvailableUILanguage,
  translateKey,
  type LanguageOption,
  type SupportedLanguage,
  type TranslationKey,
} from "./translations";

export const LANGUAGE_STORAGE_KEY = "rgpt_pref_lang";

interface I18nContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  languageOption: LanguageOption;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue>({
  language: DEFAULT_LANGUAGE,
  setLanguage: () => {},
  languageOption: AVAILABLE_UI_LANGUAGES[0],
  t: (key, params) => translateKey(DEFAULT_LANGUAGE, key, params),
});

function applyDocumentLanguageAttrs(lang: SupportedLanguage) {
  if (typeof document === "undefined") return;
  const opt = getLanguageOption(lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = opt.dir;
}

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<SupportedLanguage>(DEFAULT_LANGUAGE);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (isAvailableUILanguage(saved)) {
        setLanguageState(saved);
        applyDocumentLanguageAttrs(saved);
      } else {
        setLanguageState(DEFAULT_LANGUAGE);
        if (saved !== null) {
          localStorage.setItem(LANGUAGE_STORAGE_KEY, DEFAULT_LANGUAGE);
        }
        applyDocumentLanguageAttrs(DEFAULT_LANGUAGE);
      }
    } catch {
      applyDocumentLanguageAttrs(DEFAULT_LANGUAGE);
    }
  }, []);

  const setLanguage = useCallback((lang: SupportedLanguage) => {
    const resolved = resolveAvailableUILanguage(lang);
    setLanguageState(resolved);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, resolved);
    } catch {
      // ignore storage errors
    }
    applyDocumentLanguageAttrs(resolved);
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translateKey(language, key, params),
    [language]
  );

  const languageOption = getLanguageOption(language);

  return (
    <I18nContext.Provider value={{ language, setLanguage, languageOption, t }}>
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
