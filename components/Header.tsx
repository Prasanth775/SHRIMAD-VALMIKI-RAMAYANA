"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Globe,
  Sun,
  Moon,
  Volume2,
  Settings,
  Menu,
  X,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nContext";
import { useTheme } from "@/lib/theme/ThemeContext";
import { LanguageModal } from "./LanguageModal";
import { VoiceAssistantModal } from "./VoiceAssistantModal";

interface HeaderProps {
  onMenuToggle?: () => void;
  mobileOpen?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ onMenuToggle, mobileOpen = false }) => {
  const { languageOption, t } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const [langModalOpen, setLangModalOpen] = useState(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 backdrop-blur-md bg-[#FFFDF7]/95 dark:bg-[#1A1310]/95 border-b border-[#B89550]/35 shadow-sm transition-colors">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3">
          <div className="flex flex-col md:grid md:grid-cols-[1fr_auto_1fr] items-center gap-2.5 md:gap-4">
            {/* Left slot: Mobile menu button + desktop lotus emblem */}
            <div className="w-full md:w-auto flex items-center justify-between md:justify-start">
              <div className="flex items-center gap-2">
                {onMenuToggle && (
                  <button
                    type="button"
                    onClick={onMenuToggle}
                    aria-label={t("header.menuToggle")}
                    title={t("header.menuToggle")}
                    className="lg:hidden inline-flex items-center justify-center p-2 rounded-xl border border-[#B89550]/45 bg-[#FAF5E9] dark:bg-[#261B17] text-maroon-900 dark:text-[#F5EFE4] hover:bg-[#F3E9D2] transition-colors"
                  >
                    {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                  </button>
                )}
                <Link
                  href="/"
                  className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#FAF5E9] dark:bg-[#261B17] border border-[#B89550]/50 shadow-2xs hover:scale-105 transition-transform"
                  aria-label={t("nav.home")}
                  title={t("nav.home")}
                >
                  <span className="text-base text-[#B89550]">🪷</span>
                </Link>
              </div>

              {/* Mobile-only compact controls */}
              <div className="flex md:hidden items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setLangModalOpen(true)}
                  aria-label={t("header.languageLabel")}
                  title={t("header.languageLabel")}
                  className="h-9 px-2.5 inline-flex items-center gap-1.5 rounded-xl bg-[#FAF5E9] dark:bg-[#261B17] border border-[#B89550]/45 text-xs font-serif font-semibold text-maroon-900 dark:text-[#F5EFE4]"
                >
                  <Globe className="w-3.5 h-3.5 text-[#8C6A18] dark:text-[#E5C55D]" />
                  <span className="max-w-[70px] truncate">{languageOption.nativeName}</span>
                </button>

                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={theme === "light" ? t("header.themeDark") : t("header.themeLight")}
                  title={theme === "light" ? t("header.themeDark") : t("header.themeLight")}
                  className="h-9 w-9 inline-flex items-center justify-center rounded-xl bg-[#FAF5E9] dark:bg-[#261B17] border border-[#B89550]/45 text-maroon-900 dark:text-[#E5C55D]"
                >
                  {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => setVoiceModalOpen(true)}
                  aria-label={t("header.voiceSpeak")}
                  title={t("header.voiceSpeak")}
                  className="h-9 w-9 inline-flex items-center justify-center rounded-xl bg-[#FAF5E9] dark:bg-[#261B17] border border-[#B89550]/45 text-maroon-900 dark:text-[#E5C55D]"
                >
                  <Volume2 className="w-4 h-4" />
                </button>

                <Link
                  href="/library"
                  aria-label={t("header.settings")}
                  title={t("header.settings")}
                  className="h-9 w-9 inline-flex items-center justify-center rounded-xl bg-[#FAF5E9] dark:bg-[#261B17] border border-[#B89550]/45 text-maroon-900 dark:text-[#F5EFE4]"
                >
                  <Settings className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Center Prominent Branding */}
            <Link href="/" className="text-center group px-2">
              <span className="block font-cinzel text-lg sm:text-xl lg:text-[24px] font-bold tracking-wider text-maroon-900 dark:text-[#F5EFE4] group-hover:text-[#8C6A18] dark:group-hover:text-[#E5C55D] transition-colors leading-tight">
                {t("header.brand")}
              </span>
              <span className="mt-0.5 flex items-center justify-center gap-2">
                <span className="hidden sm:inline-block h-[1px] w-6 bg-[#B89550]/70" />
                <span className="font-serif italic text-[11px] sm:text-xs font-medium tracking-wide text-[#8C6A18] dark:text-[#E5C55D]">
                  {t("header.subtitle")}
                </span>
                <span className="hidden sm:inline-block h-[1px] w-6 bg-[#B89550]/70" />
              </span>
            </Link>

            {/* Right slot: Desktop & Tablet Controls */}
            <div className="hidden md:flex items-center justify-end gap-2">
              {/* 1. Language Modal Trigger Button */}
              <button
                type="button"
                onClick={() => setLangModalOpen(true)}
                aria-label={t("header.languageLabel")}
                title={t("header.languageLabel")}
                className="h-9 px-3 inline-flex items-center gap-1.5 rounded-xl bg-[#FAF5E9] dark:bg-[#261B17] border border-[#B89550]/45 text-xs font-serif font-semibold text-maroon-900 dark:text-[#F5EFE4] hover:border-[#B89550] hover:bg-[#F3E9D2] dark:hover:bg-[#33241F] transition-colors"
              >
                <Globe className="w-3.5 h-3.5 text-[#8C6A18] dark:text-[#E5C55D]" />
                <span>{languageOption.nativeName}</span>
              </button>

              {/* 2. Light / Dark Mode Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "light" ? t("header.themeDark") : t("header.themeLight")}
                title={theme === "light" ? t("header.themeDark") : t("header.themeLight")}
                className="h-9 w-9 inline-flex items-center justify-center rounded-xl bg-[#FAF5E9] dark:bg-[#261B17] border border-[#B89550]/45 text-maroon-900 dark:text-[#E5C55D] hover:bg-[#F3E9D2] dark:hover:bg-[#33241F] transition-colors"
              >
                {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </button>

              {/* 3. Interactive Voice Assistant Modal Trigger */}
              <button
                type="button"
                onClick={() => setVoiceModalOpen(true)}
                aria-label={t("header.voiceSpeak")}
                title={t("header.voiceSpeak")}
                className="h-9 w-9 inline-flex items-center justify-center rounded-xl bg-[#FAF5E9] dark:bg-[#261B17] border border-[#B89550]/45 text-maroon-900 dark:text-[#E5C55D] hover:bg-[#F3E9D2] dark:hover:bg-[#33241F] transition-colors"
              >
                <Volume2 className="w-4 h-4" />
              </button>

              {/* 4. Settings Button */}
              <Link
                href="/library"
                aria-label={t("header.settings")}
                title={t("header.settings")}
                className="h-9 w-9 inline-flex items-center justify-center rounded-xl bg-[#FAF5E9] dark:bg-[#261B17] border border-[#B89550]/45 text-maroon-900 dark:text-[#F5EFE4] hover:bg-[#F3E9D2] dark:hover:bg-[#33241F] transition-colors"
              >
                <Settings className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </header>

      <LanguageModal open={langModalOpen} onClose={() => setLangModalOpen(false)} />
      <VoiceAssistantModal open={voiceModalOpen} onClose={() => setVoiceModalOpen(false)} />
    </>
  );
};
