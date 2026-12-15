"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, ArrowLeft, BookOpen, Languages } from "lucide-react";
import type { ExplorerShlokaItem, KandaMetadata } from "@/lib/corpus/kanda-explorer";
import { useI18n } from "@/lib/i18n/I18nContext";
import {
  AVAILABLE_UI_LANGUAGES,
  getLanguageOption,
  resolveAvailableUILanguage,
  type SupportedLanguage,
} from "@/lib/i18n/languages";
import type { ShlokaTranslationLookupResult } from "@/lib/translation/shlokaTranslator";
import type { HybridTranslationRecord } from "@/lib/translation/shloka-cache";

type ReaderLangMode = "sanskrit" | SupportedLanguage;

/**
 * Resolves the active 0-based Shloka index from URL parameters.
 * Prefers unique 1-based `pos` (supporting duplicate shlokaNumber entries in a Sarga),
 * while preserving backward compatibility with `?shloka=N` deep links.
 */
export function resolveShlokaIndexFromParams(
  shlokas: ExplorerShlokaItem[],
  posParam: string | null,
  shlokaParam: string | null
): number {
  if (posParam) {
    const pos = Number(posParam);
    if (Number.isInteger(pos) && pos >= 1 && pos <= shlokas.length) {
      return pos - 1;
    }
  }
  if (shlokaParam) {
    const targetNum = Number(shlokaParam);
    const foundIdx = shlokas.findIndex((s) => s.shlokaNumber === targetNum);
    if (foundIdx >= 0) {
      return foundIdx;
    }
  }
  return 0;
}

interface ShlokaDetailClientProps {
  kanda: KandaMetadata;
  sargaNumber: number;
  shlokas: ExplorerShlokaItem[];
  prevSarga: number | null;
  nextSarga: number | null;
}

export const ShlokaDetailClient: React.FC<ShlokaDetailClientProps> = ({
  kanda,
  sargaNumber,
  shlokas,
  prevSarga,
  nextSarga,
}) => {
  const { language, t } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const readerRef = useRef<HTMLElement | null>(null);
  const [selectedLang, setSelectedLang] = useState<ReaderLangMode>(() =>
    resolveAvailableUILanguage(language)
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [sargaTranslations, setSargaTranslations] = useState<
    Record<string, ShlokaTranslationLookupResult>
  >({});
  const [loadingTranslations, setLoadingTranslations] = useState(false);
  const [onDemandResults, setOnDemandResults] = useState<
    Record<string, HybridTranslationRecord>
  >({});
  const [onDemandLoading, setOnDemandLoading] = useState<Record<string, boolean>>({});
  const [onDemandErrors, setOnDemandErrors] = useState<Record<string, string>>({});
  const inFlightKeysRef = useRef<Set<string>>(new Set());
  const translationCacheRef = useRef<
    Map<string, Record<string, ShlokaTranslationLookupResult>>
  >(new Map());

  // Sync reader translation language with global UI language changes
  useEffect(() => {
    setSelectedLang(resolveAvailableUILanguage(language));
  }, [language]);

  const handleOnDemandTranslate = async (
    shlokaNumber: number,
    targetLang: "en" | "te",
    bypassCache = false
  ) => {
    const reqKey = `${kanda.kandaNumber}.${sargaNumber}.${shlokaNumber}::${targetLang}`;
    if (inFlightKeysRef.current.has(reqKey)) return;

    inFlightKeysRef.current.add(reqKey);
    setOnDemandLoading((prev) => ({ ...prev, [reqKey]: true }));
    setOnDemandErrors((prev) => {
      const next = { ...prev };
      delete next[reqKey];
      return next;
    });

    try {
      const res = await fetch("/api/shlokas/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kanda: kanda.kandaNumber,
          sarga: sargaNumber,
          shloka: shlokaNumber,
          targetLang,
          bypassCache,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.translation) {
        setOnDemandErrors((prev) => ({
          ...prev,
          [reqKey]: data?.error || "Unable to translate this shloka right now.",
        }));
        return;
      }
      setOnDemandResults((prev) => ({
        ...prev,
        [reqKey]: data.translation as HybridTranslationRecord,
      }));
    } catch {
      setOnDemandErrors((prev) => ({
        ...prev,
        [reqKey]: "Network or server error while translating this shloka.",
      }));
    } finally {
      inFlightKeysRef.current.delete(reqKey);
      setOnDemandLoading((prev) => ({ ...prev, [reqKey]: false }));
    }
  };

  // Fetch exact-coordinate translations for the active Kanda/Sarga and language (cached locally)
  useEffect(() => {
    if (selectedLang === "sanskrit") return;
    const cacheKey = `${kanda.kandaNumber}.${sargaNumber}.${selectedLang}`;
    const cached = translationCacheRef.current.get(cacheKey);
    if (cached) {
      setSargaTranslations(cached);
      return;
    }

    let cancelled = false;
    setLoadingTranslations(true);
    fetch(
      `/api/shlokas?kanda=${kanda.kandaNumber}&sarga=${sargaNumber}&lang=${encodeURIComponent(
        selectedLang
      )}`
    )
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const map =
          (data?.translations as Record<string, ShlokaTranslationLookupResult>) || {};
        translationCacheRef.current.set(cacheKey, map);
        setSargaTranslations(map);
      })
      .catch(() => {
        if (!cancelled) setSargaTranslations({});
      })
      .finally(() => {
        if (!cancelled) setLoadingTranslations(false);
      });

    return () => {
      cancelled = true;
    };
  }, [kanda.kandaNumber, sargaNumber, selectedLang]);

  // Sync active Shloka from ?pos= (unique) or ?shloka= (deep link) for browser back/forward navigation
  useEffect(() => {
    const posParam = searchParams?.get("pos") ?? null;
    const shlokaParam = searchParams?.get("shloka") ?? null;
    setActiveIndex(resolveShlokaIndexFromParams(shlokas, posParam, shlokaParam));
  }, [searchParams, shlokas]);

  const active = shlokas[activeIndex] || shlokas[0];

  const selectShlokaByIndex = (idx: number, shouldScrollToReader = false) => {
    if (idx < 0 || idx >= shlokas.length) return;
    setActiveIndex(idx);
    const targetShloka = shlokas[idx].shlokaNumber;
    router.push(`/kandas/${kanda.slug}/${sargaNumber}?pos=${idx + 1}&shloka=${targetShloka}`, {
      scroll: false,
    });
    if (shouldScrollToReader) {
      readerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  if (!active) {
    return (
      <div className="rounded-3xl bg-[#FFFDF7] border border-[#B89550]/40 p-8 text-center font-serif text-maroon-800">
        No Shlokas found for {kanda.name} Sarga {sargaNumber} in the local source.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <header className="rounded-3xl bg-[#FFFDF7]/95 border border-[#B89550]/45 p-6 shadow-sm">
        <p className="text-xs font-cinzel uppercase tracking-widest text-[#8C6A18] font-bold">
          {kanda.name} · {kanda.sanskritName}
        </p>
        <h1 className="font-cinzel text-2xl sm:text-3xl font-bold text-maroon-900 mt-1">
          {t("kandas.sargaTitle", { num: sargaNumber })}
        </h1>
        <p className="font-serif text-sm text-maroon-800/85 mt-1">
          {t("kandas.shlokasCount", { count: shlokas.length })}
        </p>
      </header>

      {/* Dynamic Breadcrumb including active Shloka */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-serif text-maroon-800">
        <Link href="/" className="hover:text-[#B89550] transition-colors">
          {t("kandas.breadcrumbHome")}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#B89550]" />
        <Link href="/kandas" className="hover:text-[#B89550] transition-colors">
          {t("kandas.breadcrumbKandas")}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#B89550]" />
        <Link href={`/kandas/${kanda.slug}`} className="hover:text-[#B89550] transition-colors">
          {kanda.name}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#B89550]" />
        <Link href={`/kandas/${kanda.slug}/${sargaNumber}`} className="hover:text-[#B89550] transition-colors">
          {t("kandas.sargaTitle", { num: sargaNumber })}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#B89550]" />
        <span className="font-semibold text-maroon-900">
          Shloka {active.shlokaNumber}
        </span>
      </nav>

      {/* Top Sarga & Shloka Navigation Bar */}
      <div className="rounded-2xl bg-[#FAF5E9]/95 border border-[#B89550]/40 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/kandas/${kanda.slug}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFDF7] border border-[#B89550]/45 text-xs font-cinzel font-semibold text-maroon-900 hover:bg-[#F3E9D2]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> {t("kandas.browseSargas")}
          </Link>

          {prevSarga !== null && (
            <Link
              href={`/kandas/${kanda.slug}/${prevSarga}`}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#FFFDF7] border border-[#B89550]/35 text-xs font-serif font-semibold text-maroon-900 hover:bg-[#F3E9D2]"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> {t("shloka.prevSarga")} ({prevSarga})
            </Link>
          )}
          {nextSarga !== null && (
            <Link
              href={`/kandas/${kanda.slug}/${nextSarga}`}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#FFFDF7] border border-[#B89550]/35 text-xs font-serif font-semibold text-maroon-900 hover:bg-[#F3E9D2]"
            >
              {t("shloka.nextSarga")} ({nextSarga}) <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {/* Jump to Shloka Selector */}
        <div className="flex items-center gap-2 text-xs font-serif text-maroon-900">
          <label htmlFor="shloka-jump" className="font-semibold">
            Shloka:
          </label>
          <select
            id="shloka-jump"
            value={activeIndex}
            onChange={(e) => selectShlokaByIndex(Number(e.target.value))}
            className="rounded-lg bg-[#FFFDF7] border border-[#B89550]/45 px-2.5 py-1.5 text-xs font-serif text-maroon-950 focus:outline-none focus:border-[#B89550]"
          >
            {shlokas.map((s, idx) => (
              <option key={`${s.recordId}-${idx}`} value={idx}>
                Shloka {s.shlokaNumber}
              </option>
            ))}
          </select>
          <span className="text-maroon-700">({activeIndex + 1} / {shlokas.length})</span>
        </div>
      </div>

      {/* Focused Shloka Reader Card */}
      {(() => {
        let activeOccurrenceIndex = 0;
        for (let i = 0; i <= activeIndex; i++) {
          if (shlokas[i]?.recordId === active.recordId) {
            activeOccurrenceIndex++;
          }
        }
        const occurrenceLabel =
          activeOccurrenceIndex > 1
            ? `${active.recordId} (#${activeOccurrenceIndex})`
            : active.recordId;
        const lookupKey =
          activeOccurrenceIndex > 1
            ? `${active.recordId}#${activeOccurrenceIndex}`
            : active.recordId;

        return (
      <article ref={readerRef} className="rounded-3xl bg-[#FFFDF7]/95 border border-[#B89550]/50 shadow-sm overflow-hidden scroll-mt-6">
        <div className="bg-[#FAF5E9] px-6 py-4 border-b border-[#B89550]/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-[#B89550]" />
            <h2 className="font-cinzel text-base sm:text-lg font-bold text-maroon-900">
              {kanda.name} · Sarga {sargaNumber} · Shloka {active.shlokaNumber}
            </h2>
            <span className="text-xs font-serif text-[#8C6A18] bg-[#FFFDF7] px-2.5 py-0.5 rounded-full border border-[#B89550]/35">
              {occurrenceLabel}
            </span>
          </div>

          {/* Language Selector: Sanskrit Only + All 10 Available UI Languages */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#FFFDF7] border border-[#B89550]/40">
            <Languages className="w-3.5 h-3.5 text-[#8C6A18]" />
            <label htmlFor="shloka-reader-lang" className="sr-only">
              {t("header.languageLabel")}
            </label>
            <select
              id="shloka-reader-lang"
              data-testid="shloka-reader-language-select"
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value as ReaderLangMode)}
              className="bg-transparent text-xs font-cinzel font-semibold text-maroon-900 focus:outline-none"
            >
              <option value="sanskrit">Sanskrit Only</option>
              {AVAILABLE_UI_LANGUAGES.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeName} ({opt.englishName})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Original Sanskrit (always accessible as original source) */}
          <div className="rounded-2xl bg-[#FAF5E9]/70 border border-[#B89550]/30 p-5 space-y-2">
            <p className="text-[11px] font-cinzel uppercase tracking-wider text-[#8C6A18] font-bold">
              {t("shloka.originalSanskrit")}
            </p>
            <p className="font-sanskrit text-lg sm:text-xl text-maroon-950 leading-loose whitespace-pre-line">
              {active.originalSanskrit}
            </p>
            {active.iast && (
              <p className="font-serif italic text-xs sm:text-sm text-maroon-800/80 pt-1">
                {active.iast}
              </p>
            )}
          </div>

          {/* Selected Exact-Coordinate Translation View */}
          {selectedLang !== "sanskrit" && (() => {
            const langOpt = getLanguageOption(selectedLang);
            const lookup = sargaTranslations[lookupKey];
            const isDirectAvailable = Boolean(lookup?.available && lookup.translation);
            const isExplanatoryAvailable = Boolean(
              lookup?.explanatoryAvailable && lookup.explanatoryMeaning
            );

            return (
              <div className="space-y-4">
                <div
                  data-testid="shloka-translation-panel"
                  className="rounded-2xl bg-[#FFFDF7] border border-[#B89550]/35 p-5 space-y-1.5"
                >
                  <p className="text-[11px] font-cinzel uppercase tracking-wider text-[#8C6A18] font-bold">
                    {langOpt.nativeName} ({langOpt.englishName}) — {occurrenceLabel}
                  </p>
                  {loadingTranslations && !lookup ? (
                    <p className="font-serif text-sm text-maroon-800/75 italic">
                      ...
                    </p>
                  ) : (
                    <p
                      className={`font-serif text-sm sm:text-base leading-relaxed ${
                        isDirectAvailable ? "text-maroon-950" : "text-maroon-800/75 italic"
                      }`}
                    >
                      {isDirectAvailable
                        ? lookup.translation
                        : t("daily.translationUnavailable")}
                    </p>
                  )}
                </div>

                {isExplanatoryAvailable && (
                  <div
                    data-testid="shloka-explanatory-panel"
                    className="rounded-2xl bg-[#FAF5E9]/70 border border-[#B89550]/30 p-5 space-y-1.5"
                  >
                    <p className="text-[11px] font-cinzel uppercase tracking-wider text-[#8C6A18] font-bold">
                      {t("daily.meaningHeading")} — {langOpt.nativeName} ({occurrenceLabel})
                    </p>
                    <p className="font-serif text-sm sm:text-base leading-relaxed text-maroon-950">
                      {lookup.explanatoryMeaning}
                    </p>
                  </div>
                )}
              </div>
            );
          })()}

          {/* On-Demand Single-Shloka Translation Controls (English & Telugu Independent) */}
          <div className="space-y-4" data-testid="shloka-bilingual-panels">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-testid="translate-en-btn"
                disabled={Boolean(onDemandLoading[`${kanda.kandaNumber}.${sargaNumber}.${active.shlokaNumber}::en`])}
                onClick={() => void handleOnDemandTranslate(active.shlokaNumber, "en")}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#B89550] hover:bg-[#9F7E3D] text-[#FFFDF7] font-cinzel text-xs font-bold shadow-2xs transition-colors disabled:opacity-50"
              >
                <Languages className="w-3.5 h-3.5" />
                <span>
                  {onDemandLoading[`${kanda.kandaNumber}.${sargaNumber}.${active.shlokaNumber}::en`]
                    ? "Translating English..."
                    : "English Translate"}
                </span>
              </button>

              <button
                type="button"
                data-testid="translate-te-btn"
                disabled={Boolean(onDemandLoading[`${kanda.kandaNumber}.${sargaNumber}.${active.shlokaNumber}::te`])}
                onClick={() => void handleOnDemandTranslate(active.shlokaNumber, "te")}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FAF5E9] hover:bg-[#F3E9D2] border border-[#B89550]/60 text-maroon-900 font-cinzel text-xs font-bold shadow-2xs transition-colors disabled:opacity-50"
              >
                <Languages className="w-3.5 h-3.5 text-[#8C6A18]" />
                <span>
                  {onDemandLoading[`${kanda.kandaNumber}.${sargaNumber}.${active.shlokaNumber}::te`]
                    ? "తెలుగు అనువాదం..."
                    : "Telugu Translate (తెలుగు)"}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(["en", "te"] as const).map((bLang) => {
                const reqKey = `${kanda.kandaNumber}.${sargaNumber}.${active.shlokaNumber}::${bLang}`;
                const bRec = onDemandResults[reqKey];
                const bErr = onDemandErrors[reqKey];
                const bLoading = Boolean(onDemandLoading[reqKey]);
                if (!bRec && !bErr && !bLoading) return null;

                const bTitle = bLang === "en" ? t("shloka.englishTranslation") : t("shloka.teluguTranslation");
                return (
                  <div
                    key={reqKey}
                    data-testid={`shloka-${bLang}-panel`}
                    className="rounded-2xl bg-[#FFFDF7] border border-[#B89550]/40 p-4 space-y-2 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] font-cinzel uppercase tracking-wider text-[#8C6A18] font-bold">
                        {bTitle} · {kanda.kandaNumber}.{sargaNumber}.{active.shlokaNumber}
                      </p>
                      {bRec && (
                        <span
                          data-testid={`shloka-${bLang}-status`}
                          className="text-[10px] font-cinzel uppercase px-2 py-0.5 rounded-full bg-[#FAF5E9] border border-[#B89550]/45 text-maroon-900"
                        >
                          {bRec.status.toUpperCase()}
                        </span>
                      )}
                    </div>

                    {bLoading && (
                      <p className="font-serif text-sm text-maroon-800/80 italic">
                        Translating shloka {kanda.kandaNumber}.{sargaNumber}.{active.shlokaNumber}...
                      </p>
                    )}

                    {bErr && (
                      <div className="space-y-2">
                        <p className="font-serif text-xs text-red-800">{bErr}</p>
                        <button
                          type="button"
                          onClick={() => void handleOnDemandTranslate(active.shlokaNumber, bLang, true)}
                          className="px-3 py-1 rounded-full bg-[#FAF5E9] border border-[#B89550]/50 font-cinzel text-[11px] font-bold text-maroon-900"
                        >
                          Retry
                        </button>
                      </div>
                    )}

                    {bRec && !bLoading && (
                      <>
                        <p
                          className={`font-serif text-sm leading-relaxed ${
                            bRec.status === "unavailable" || bRec.status === "partial"
                              ? "text-maroon-800/80 italic"
                              : "text-maroon-950"
                          }`}
                        >
                          {bRec.translationText}
                        </p>
                        <p className="font-serif text-[11px] text-maroon-800/75">
                          Source: <span className="font-semibold">{bRec.provider}</span> · {bRec.reviewInfo.note}
                        </p>
                        {bRec.nlpDetails && bRec.nlpDetails.resolvedWords.length > 0 && (
                          <div
                            data-testid={`shloka-${bLang}-word-meanings`}
                            className="mt-2 pt-2 border-t border-[#B89550]/25 space-y-1.5"
                          >
                            <p className="text-[11px] font-cinzel uppercase tracking-wider text-[#8C6A18] font-bold">
                              Available Word Meanings ({bRec.nlpDetails.coveragePercent}% lexicon coverage)
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {bRec.nlpDetails.resolvedWords
                                .map((w) => {
                                  const m = bLang === "te" ? w.teluguMeaning : w.englishMeaning;
                                  if (!m) return null;
                                  return (
                                    <span
                                      key={`${w.devanagari}-${w.iast}`}
                                      className="inline-block px-2 py-0.5 rounded-md bg-[#FAF5E9] border border-[#B89550]/30 font-serif text-[11px] text-maroon-900"
                                    >
                                      <span className="font-sanskrit font-semibold">{w.devanagari}</span>: {m}
                                    </span>
                                  );
                                })
                                .filter(Boolean)}
                            </div>
                          </div>
                        )}
                        {bRec.nlpDetails && bRec.nlpDetails.unresolvedWords.length > 0 && (
                          <div
                            data-testid={`shloka-${bLang}-unresolved-words`}
                            className="mt-2 pt-2 border-t border-[#B89550]/20 space-y-1"
                          >
                            <p className="text-[11px] font-cinzel uppercase tracking-wider text-[#8C6A18] font-bold">
                              Unresolved Sanskrit Words ({bRec.nlpDetails.unresolvedWords.length})
                            </p>
                            <p className="font-sanskrit text-xs text-maroon-900">
                              {bRec.nlpDetails.unresolvedWords.join(", ")}
                            </p>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Previous / Next Shloka Controls */}
          <div className="flex items-center justify-between pt-2 border-t border-[#B89550]/20">
            <button
              type="button"
              disabled={activeIndex <= 0}
              onClick={() => selectShlokaByIndex(activeIndex - 1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FAF5E9] hover:bg-[#F3E9D2] border border-[#B89550]/45 text-xs font-cinzel font-semibold text-maroon-900 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" /> {t("shloka.prevShloka")}
            </button>
            <button
              type="button"
              disabled={activeIndex >= shlokas.length - 1}
              onClick={() => selectShlokaByIndex(activeIndex + 1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FAF5E9] hover:bg-[#F3E9D2] border border-[#B89550]/45 text-xs font-cinzel font-semibold text-maroon-900 disabled:opacity-40"
            >
              {t("shloka.nextShloka")} <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </article>
        );
      })()}

      {/* Complete Sarga Shloka List in Exact Source Order */}
      <section className="rounded-3xl bg-[#FFFDF7]/95 border border-[#B89550]/40 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-cinzel text-base sm:text-lg font-bold text-maroon-900">
            {t("shloka.allInSarga", { num: sargaNumber })} ({shlokas.length})
          </h3>
          <span className="text-xs font-serif text-[#8C6A18]">Exact source order</span>
        </div>

        <div className="space-y-3">
          {shlokas.map((item, idx) => {
            const isCurrent = idx === activeIndex;
            return (
              <div
                key={`${item.recordId}-${idx}`}
                className={`rounded-2xl border p-4 transition-all cursor-pointer ${
                  isCurrent
                    ? "bg-[#FAF5E9] border-[#B89550] shadow-xs"
                    : "bg-[#FFFDF7] border-[#B89550]/25 hover:border-[#B89550]/60"
                }`}
                onClick={() => selectShlokaByIndex(idx, true)}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-cinzel text-xs font-bold text-[#8C6A18]">
                    Shloka {item.shlokaNumber} ({item.recordId})
                  </span>
                  <div className="flex items-center gap-1.5 text-[11px] font-serif">
                    {item.englishAvailable && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FAF5E9] border border-[#B89550]/35 text-maroon-900">
                        EN
                      </span>
                    )}
                    {item.teluguAvailable && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FAF5E9] border border-[#B89550]/35 text-maroon-900">
                        TE
                      </span>
                    )}
                  </div>
                </div>
                <p className="font-sanskrit text-sm sm:text-base text-maroon-950 leading-relaxed whitespace-pre-line">
                  {item.originalSanskrit}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
