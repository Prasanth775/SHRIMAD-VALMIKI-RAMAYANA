"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Globe,
  Sun,
  Moon,
  Volume2,
  Square,
  Eye,
  Info,
  Trash2,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { useI18n } from "@/lib/i18n/I18nContext";
import { AVAILABLE_UI_LANGUAGES, type SupportedLanguage } from "@/lib/i18n/translations";
import { useTheme } from "@/lib/theme/ThemeContext";
import { useVoiceAssistant } from "@/lib/voice/useVoiceAssistant";

const LARGE_SANSKRIT_KEY = "rgpt_large_sanskrit";

export default function SettingsAndLibraryPage() {
  const { language, setLanguage, t } = useI18n();
  const { theme, setTheme } = useTheme();
  const { isSpeaking, rate, setRate, statusMessage, speakWelcome, stopSpeaking } =
    useVoiceAssistant(language);

  const [bookmarks, setBookmarks] = useState<Array<{ id: string; title?: string; ref?: string }>>([]);
  const [showIast, setShowIast] = useState(true);
  const [largeSanskrit, setLargeSanskrit] = useState(false);

  useEffect(() => {
    try {
      const bm = localStorage.getItem("rgpt_bookmarks");
      if (bm) {
        const parsed = JSON.parse(bm);
        if (Array.isArray(parsed)) setBookmarks(parsed);
      }
      const iast = localStorage.getItem("rgpt_show_iast");
      if (iast !== null) setShowIast(iast === "true");
      const large = localStorage.getItem(LARGE_SANSKRIT_KEY);
      if (large !== null) setLargeSanskrit(large === "true");
    } catch {
      // ignore storage errors
    }
  }, []);

  function toggleIast(next: boolean) {
    setShowIast(next);
    try {
      localStorage.setItem("rgpt_show_iast", String(next));
    } catch {
      // ignore
    }
  }

  function toggleLargeSanskrit(next: boolean) {
    setLargeSanskrit(next);
    try {
      localStorage.setItem(LARGE_SANSKRIT_KEY, String(next));
    } catch {
      // ignore
    }
  }

  function removeBookmark(id: string) {
    const next = bookmarks.filter((b) => b.id !== id);
    setBookmarks(next);
    try {
      localStorage.setItem("rgpt_bookmarks", JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  return (
    <div className="flex-1 flex flex-col">
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-8 py-8 space-y-6">
        {/* Page Header */}
        <header className="rounded-3xl bg-[#FFFDF7] border border-[#B89550]/45 p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-cinzel text-2xl sm:text-3xl font-bold text-maroon-900">
              {t("settings.title")}
            </h1>
            <p className="font-serif text-sm text-maroon-800/85 mt-1">
              {t("settings.subtitle")}
            </p>
          </div>
          <Link
            href="/"
            className="px-4 py-2 rounded-full bg-[#B89550] hover:bg-[#9F7E3D] text-[#FFFDF7] font-cinzel text-xs font-bold self-start sm:self-auto transition-colors"
          >
            {t("settings.returnHome")}
          </Link>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 1. Language Preferences */}
          <section className="rounded-3xl bg-[#FFFDF7] border border-[#B89550]/35 p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 text-[#8C6A18]">
              <Globe className="w-5 h-5" />
              <h2 className="font-cinzel text-lg font-bold text-maroon-900">
                {t("settings.langTitle")}
              </h2>
            </div>
            <p className="font-serif text-xs sm:text-sm text-maroon-800/80">
              {t("settings.langDesc")}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {AVAILABLE_UI_LANGUAGES.map((opt) => {
                const active = language === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLanguage(opt.code as SupportedLanguage)}
                    className={`px-3 py-2.5 rounded-xl border text-left transition-all ${
                      active
                        ? "bg-[#FAF5E9] border-[#B89550] text-maroon-900 font-semibold shadow-2xs"
                        : "bg-[#FFFDF7] border-[#B89550]/30 text-maroon-800 hover:bg-[#FAF5E9]"
                    }`}
                  >
                    <span className="block font-serif text-sm">{opt.nativeName}</span>
                    <span className="block text-[11px] text-[#8C6A18]">{opt.englishName}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Appearance Preferences */}
          <section className="rounded-3xl bg-[#FFFDF7] border border-[#B89550]/35 p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 text-[#8C6A18]">
              {theme === "light" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              <h2 className="font-cinzel text-lg font-bold text-maroon-900">
                {t("settings.themeTitle")}
              </h2>
            </div>
            <p className="font-serif text-xs sm:text-sm text-maroon-800/80">
              {t("settings.themeDesc")}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-xs sm:text-sm font-serif transition-all ${
                  theme === "light"
                    ? "bg-[#FAF5E9] border-[#B89550] text-maroon-900 font-semibold"
                    : "bg-[#FFFDF7] border-[#B89550]/30 text-maroon-800 hover:bg-[#FAF5E9]"
                }`}
              >
                <Sun className="w-4 h-4 text-[#B89550]" />
                <span>{t("settings.lightMode")}</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-xs sm:text-sm font-serif transition-all ${
                  theme === "dark"
                    ? "bg-[#FAF5E9] border-[#B89550] text-maroon-900 font-semibold"
                    : "bg-[#FFFDF7] border-[#B89550]/30 text-maroon-800 hover:bg-[#FAF5E9]"
                }`}
              >
                <Moon className="w-4 h-4 text-[#B89550]" />
                <span>{t("settings.darkMode")}</span>
              </button>
            </div>
          </section>

          {/* 3. Voice Assistant Preferences */}
          <section className="rounded-3xl bg-[#FFFDF7] border border-[#B89550]/35 p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 text-[#8C6A18]">
              <Volume2 className="w-5 h-5" />
              <h2 className="font-cinzel text-lg font-bold text-maroon-900">
                {t("settings.voiceTitle")}
              </h2>
            </div>
            <p className="font-serif text-xs sm:text-sm text-maroon-800/80">
              {t("settings.voiceDesc")}
            </p>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-serif text-maroon-900">
                <label htmlFor="voice-rate-range">{t("settings.voiceRate")}</label>
                <span className="font-semibold text-[#8C6A18]">{rate.toFixed(2)}x</span>
              </div>
              <input
                id="voice-rate-range"
                type="range"
                min={0.7}
                max={1.3}
                step={0.05}
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
                className="w-full accent-[#B89550]"
              />
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => speakWelcome(t("header.voiceUnavailable"))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#B89550] hover:bg-[#9F7E3D] text-[#FFFDF7] text-xs font-cinzel font-bold"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{t("settings.voiceTest")}</span>
                </button>
                {isSpeaking && (
                  <button
                    type="button"
                    onClick={stopSpeaking}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FAF5E9] border border-[#B89550]/50 text-maroon-900 text-xs font-cinzel font-bold"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>{t("settings.voiceStop")}</span>
                  </button>
                )}
              </div>
              {statusMessage && (
                <p className="text-xs font-serif text-[#8C6A18]">{statusMessage}</p>
              )}
              <p className="text-[11px] font-serif text-maroon-800/75">
                {t("settings.voiceSupportNote")}
              </p>
            </div>
          </section>

          {/* 4. Accessibility Preferences */}
          <section className="rounded-3xl bg-[#FFFDF7] border border-[#B89550]/35 p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 text-[#8C6A18]">
              <Eye className="w-5 h-5" />
              <h2 className="font-cinzel text-lg font-bold text-maroon-900">
                {t("settings.accessTitle")}
              </h2>
            </div>
            <div className="space-y-3">
              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FAF5E9]/70 border border-[#B89550]/25 cursor-pointer">
                <span className="font-serif text-sm text-maroon-900">
                  {t("settings.showIast")}
                </span>
                <input
                  type="checkbox"
                  checked={showIast}
                  onChange={(e) => toggleIast(e.target.checked)}
                  className="w-4 h-4 accent-[#B89550]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FAF5E9]/70 border border-[#B89550]/25 cursor-pointer">
                <span className="font-serif text-sm text-maroon-900">
                  {t("settings.largeSanskrit")}
                </span>
                <input
                  type="checkbox"
                  checked={largeSanskrit}
                  onChange={(e) => toggleLargeSanskrit(e.target.checked)}
                  className="w-4 h-4 accent-[#B89550]"
                />
              </label>
            </div>
          </section>
        </div>

        {/* 5. Saved Inspirations & Bookmarks */}
        <section className="rounded-3xl bg-[#FFFDF7] border border-[#B89550]/35 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 text-[#8C6A18]">
            <Bookmark className="w-5 h-5" />
            <h2 className="font-cinzel text-lg font-bold text-maroon-900">
              {t("settings.bookmarksTitle")} ({bookmarks.length})
            </h2>
          </div>
          {bookmarks.length === 0 ? (
            <p className="font-serif text-sm text-maroon-800/75">{t("settings.noBookmarks")}</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {bookmarks.map((bm) => (
                <div
                  key={bm.id}
                  className="rounded-2xl bg-[#FAF5E9]/70 border border-[#B89550]/30 p-4 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-cinzel text-xs font-bold text-[#8C6A18]">{bm.ref || bm.id}</p>
                    <p className="font-serif text-sm text-maroon-900 truncate">{bm.title || bm.id}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeBookmark(bm.id)}
                    aria-label={t("settings.remove")}
                    className="p-1.5 rounded-lg text-maroon-800/70 hover:text-maroon-950"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 6. About Shrimad Valmiki Ramayana */}
        <section className="rounded-3xl bg-[#FAF5E9]/85 border border-[#B89550]/35 p-6 shadow-xs space-y-2">
          <div className="flex items-center gap-2.5 text-[#8C6A18]">
            <Info className="w-5 h-5" />
            <h2 className="font-cinzel text-lg font-bold text-maroon-900">
              {t("settings.aboutTitle")}
            </h2>
          </div>
          <p className="font-serif text-sm text-maroon-900/85 leading-relaxed">
            {t("settings.aboutDesc")}
          </p>
        </section>
      </main>

      <Footer />
    </div>
  );
}
