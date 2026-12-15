"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, Globe, Search, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nContext";
import {
  AVAILABLE_UI_LANGUAGES,
  resolveAvailableUILanguage,
  type LanguageOption,
  type SupportedLanguage,
} from "@/lib/i18n/languages";

interface LanguageModalProps {
  open: boolean;
  onClose: () => void;
}

export function filterLanguages(query: string, list: LanguageOption[] = AVAILABLE_UI_LANGUAGES): LanguageOption[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter(
    (l) =>
      l.englishName.toLowerCase().includes(q) ||
      l.nativeName.toLowerCase().includes(q) ||
      l.code.toLowerCase().includes(q)
  );
}

export const LanguageModal: React.FC<LanguageModalProps> = ({ open, onClose }) => {
  const { language, setLanguage, t } = useI18n();
  const [search, setSearch] = useState("");
  const [pendingLang, setPendingLang] = useState<SupportedLanguage>(() =>
    resolveAvailableUILanguage(language)
  );

  useEffect(() => {
    if (open) {
      setPendingLang(resolveAvailableUILanguage(language));
      setSearch("");
    }
  }, [open, language]);

  const filtered = useMemo(() => filterLanguages(search), [search]);

  if (!open) return null;

  function handleApply() {
    setLanguage(pendingLang);
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("langModal.title")}
      className="fixed inset-0 z-50 bg-maroon-950/45 backdrop-blur-xs flex items-center justify-center p-4 transition-opacity"
    >
      <div className="max-w-2xl w-full rounded-3xl bg-[#FFFDF7] dark:bg-[#1E1613] border-2 border-[#B89550]/70 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-6 py-5 bg-[#FAF5E9] dark:bg-[#261B17] border-b border-[#B89550]/35 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-[#FFFDF7] dark:bg-[#1E1613] border border-[#B89550]/60 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5 text-[#B89550]" />
            </div>
            <div>
              <h2 className="font-cinzel text-lg sm:text-xl font-bold text-maroon-900 dark:text-[#F5EFE4]">
                {t("langModal.title")}
              </h2>
              <p className="font-serif text-xs sm:text-sm text-maroon-800/80 dark:text-[#D7CBB8] mt-0.5">
                {t("langModal.subtitle")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("daily.close")}
            className="p-1.5 rounded-xl text-maroon-800 dark:text-[#D7CBB8] hover:bg-[#FFFDF7] dark:hover:bg-[#1E1613] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search */}
        <div className="px-6 pt-4 pb-3 border-b border-[#B89550]/20">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8C6A18] dark:text-[#E5C55D] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("langModal.searchPlaceholder")}
              aria-label={t("langModal.searchPlaceholder")}
              autoFocus
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF5E9]/70 dark:bg-[#140F0D] border border-[#B89550]/40 text-sm font-serif text-maroon-950 dark:text-[#F5EFE4] focus:outline-none focus:border-[#B89550]"
            />
          </div>
        </div>

        {/* Scrollable 2-column Language Grid */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {filtered.length === 0 ? (
            <p className="text-center py-8 font-serif text-sm text-maroon-800/80 dark:text-[#D7CBB8]">
              {t("langModal.noResults")}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {filtered.map((opt) => {
                const isSelected = pendingLang === opt.code;
                const isCurrent = language === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setPendingLang(opt.code)}
                    className={`flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-left transition-all ${
                      isSelected
                        ? "bg-[#FAF5E9] dark:bg-[#2E211C] border-[#B89550] shadow-xs"
                        : "bg-[#FFFDF7] dark:bg-[#1A1310] border-[#B89550]/25 hover:border-[#B89550]/60"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-serif text-sm sm:text-base font-semibold text-maroon-950 dark:text-[#F5EFE4] truncate">
                          {opt.nativeName}
                        </span>
                        {isCurrent && (
                          <span className="px-2 py-0.5 rounded-full bg-[#B89550]/20 text-[10px] font-cinzel font-bold text-[#8C6A18] dark:text-[#E5C55D]">
                            {t("langModal.current")}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-serif text-maroon-800/75 dark:text-[#D7CBB8]">
                        {opt.englishName} · {opt.locale}
                      </p>
                    </div>

                    <div
                      className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${
                        isSelected
                          ? "bg-[#B89550] border-[#B89550] text-[#FFFDF7]"
                          : "border-[#B89550]/40"
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-[#FAF5E9] dark:bg-[#261B17] border-t border-[#B89550]/30 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full bg-[#FFFDF7] dark:bg-[#1E1613] border border-[#B89550]/45 text-xs font-cinzel font-bold text-maroon-900 dark:text-[#F5EFE4] hover:bg-[#F3E9D2] transition-colors"
          >
            {t("langModal.cancel")}
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="px-5 py-2 rounded-full bg-[#B89550] hover:bg-[#9F7E3D] text-[#FFFDF7] text-xs font-cinzel font-bold shadow-xs transition-colors"
          >
            {t("langModal.apply")}
          </button>
        </div>
      </div>
    </div>
  );
};
