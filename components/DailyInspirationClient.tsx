"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Sun,
  Bookmark,
  BookmarkCheck,
  Share2,
  BookOpen,
  Sparkles,
  HelpCircle,
  Compass,
  Calendar,
  ArrowRight,
  Copy,
  Check,
  Download,
  X,
  MessageCircle,
  Trash2,
} from "lucide-react";
import {
  toLocalDateKey,
  type DailyInspirationEntry,
  type PreviousInspirationItem,
} from "@/lib/daily/daily-date";
import {
  buildShareText,
  renderInspirationCardToPng,
  resolveExportCardContent,
} from "@/lib/daily/daily-share";
import { useI18n } from "@/lib/i18n/I18nContext";
import type { HybridTranslationRecord } from "@/lib/translation/shloka-cache";

const SAVED_INSPIRATIONS_KEY = "rgpt_saved_inspirations";
const BOOKMARKS_KEY = "rgpt_bookmarks";

interface SavedInspirationRecord {
  id: string;
  dateKey: string;
  displayDate: string;
  referenceLabel: string;
  kandaName: string;
  sargaNumber: number;
  shlokaNumber: number;
  originalSanskrit: string;
  shortPreview: string;
  savedAt: string;
}

export const DailyInspirationClient: React.FC = () => {
  const { language, t } = useI18n();
  const [todayKey, setTodayKey] = useState<string>("");
  const [activeEntry, setActiveEntry] = useState<DailyInspirationEntry | null>(null);
  const [previousItems, setPreviousItems] = useState<PreviousInspirationItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  // Synced English / Telugu translation toggle & shared single-shloka state
  const [cardLang, setCardLang] = useState<"en" | "te">(() =>
    language === "te" ? "te" : "en"
  );
  const [syncedTranslations, setSyncedTranslations] = useState<
    Record<string, HybridTranslationRecord>
  >({});
  const [syncedLoading, setSyncedLoading] = useState<Record<string, boolean>>({});
  const [syncedErrors, setSyncedErrors] = useState<Record<string, string>>({});
  const inFlightSyncedRef = React.useRef<Set<string>>(new Set());

  // Save state
  const [savedList, setSavedList] = useState<SavedInspirationRecord[]>([]);
  const [showSavedPanel, setShowSavedPanel] = useState<boolean>(false);
  const [saveNotice, setSaveNotice] = useState<string>("");

  // Share modal state
  const [shareOpen, setShareOpen] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [shareNotice, setShareNotice] = useState<string>("");

  useEffect(() => {
    const localKey = toLocalDateKey(new Date());
    setTodayKey(localKey);
    loadSavedList();
    fetchDailyData(localKey, localKey);
  }, []);

  const activeSyncKey = activeEntry
    ? `${activeEntry.kandaNumber}.${activeEntry.sargaNumber}.${activeEntry.shlokaNumber}::${cardLang}`
    : "";

  async function ensureSyncedTranslation(
    entry: DailyInspirationEntry,
    targetLang: "en" | "te",
    forceRetry = false
  ) {
    const syncKey = `${entry.kandaNumber}.${entry.sargaNumber}.${entry.shlokaNumber}::${targetLang}`;

    // Reuse existing verified corpus translation on the entry if available
    if (
      !forceRetry &&
      ((targetLang === "te" && entry.teluguAvailable && entry.teluguTranslation) ||
        (targetLang === "en" && entry.englishAvailable && entry.englishTranslation))
    ) {
      setSyncedTranslations((prev) => {
        if (prev[syncKey]) return prev;
        return {
          ...prev,
          [syncKey]: {
            kanda: entry.kandaName,
            kandaNumber: entry.kandaNumber,
            sarga: entry.sargaNumber,
            shloka: entry.shlokaNumber,
            coordinate: `${entry.kandaNumber}.${entry.sargaNumber}.${entry.shlokaNumber}`,
            originalSanskrit: entry.originalSanskrit,
            sourceHash: "",
            targetLanguage: targetLang,
            translationText:
              targetLang === "te" ? entry.teluguTranslation : entry.englishTranslation,
            provider: "local_verified_corpus",
            providerVersion: "approved-corpus-v1",
            status: "approved",
            generatedAt: new Date().toISOString(),
            reviewInfo: {
              requiresHumanReview: false,
              note: entry.provenance.translationNote,
            },
          },
        };
      });
      return;
    }

    if (!forceRetry && syncedTranslations[syncKey]) return;
    if (inFlightSyncedRef.current.has(syncKey)) return;

    inFlightSyncedRef.current.add(syncKey);
    setSyncedLoading((prev) => ({ ...prev, [syncKey]: true }));
    setSyncedErrors((prev) => {
      const next = { ...prev };
      delete next[syncKey];
      return next;
    });

    try {
      const res = await fetch("/api/shlokas/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kanda: entry.kandaNumber,
          sarga: entry.sargaNumber,
          shloka: entry.shlokaNumber,
          targetLang,
          bypassCache: forceRetry,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.translation) {
        setSyncedErrors((prev) => ({
          ...prev,
          [syncKey]: data?.error || "Unable to load local shloka translation.",
        }));
        return;
      }
      setSyncedTranslations((prev) => ({
        ...prev,
        [syncKey]: data.translation as HybridTranslationRecord,
      }));
    } catch {
      setSyncedErrors((prev) => ({
        ...prev,
        [syncKey]: "Error loading local shloka translation.",
      }));
    } finally {
      inFlightSyncedRef.current.delete(syncKey);
      setSyncedLoading((prev) => ({ ...prev, [syncKey]: false }));
    }
  }

  useEffect(() => {
    if (!activeEntry) return;
    void ensureSyncedTranslation(activeEntry, cardLang);
  }, [activeEntry?.kandaNumber, activeEntry?.sargaNumber, activeEntry?.shlokaNumber, cardLang]);

  function loadSavedList() {
    try {
      const raw = localStorage.getItem(SAVED_INSPIRATIONS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedList(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }

  async function fetchDailyData(targetDateKey: string, baseTodayKey: string) {
    setLoading(true);
    setError("");
    try {
      const [activeRes, prevRes] = await Promise.all([
        fetch(`/api/daily-inspiration?date=${encodeURIComponent(targetDateKey)}&limit=4`),
        targetDateKey === baseTodayKey
          ? Promise.resolve(null)
          : fetch(`/api/daily-inspiration?date=${encodeURIComponent(baseTodayKey)}&limit=4`),
      ]);
      const activeJson = await activeRes.json();
      if (!activeRes.ok || !activeJson.success) {
        setError(activeJson.error || "Unable to load Daily Inspiration.");
        return;
      }
      setActiveEntry(activeJson.entry);
      if (prevRes) {
        const prevJson = await prevRes.json();
        if (prevRes.ok && prevJson.success) {
          setPreviousItems(prevJson.previous || []);
        }
      } else {
        setPreviousItems(activeJson.previous || []);
      }
    } catch {
      setError("Network error while loading Ramayana Nitya Prerana.");
    } finally {
      setLoading(false);
    }
  }

  function handleSelectHistoricalDate(item: PreviousInspirationItem) {
    setActiveEntry(item.entry);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleOpenSavedRecord(rec: SavedInspirationRecord) {
    if (todayKey) {
      fetchDailyData(rec.dateKey, todayKey);
      setShowSavedPanel(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const isCurrentSaved = Boolean(
    activeEntry && savedList.some((item) => item.id === activeEntry.id)
  );

  function handleToggleSave() {
    if (!activeEntry) return;
    try {
      const alreadySaved = savedList.some((item) => item.id === activeEntry.id);
      if (alreadySaved) {
        setSaveNotice(t("daily.alreadySaved"));
        setTimeout(() => setSaveNotice(""), 2500);
        return;
      }

      const newRecord: SavedInspirationRecord = {
        id: activeEntry.id,
        dateKey: activeEntry.dateKey,
        displayDate: activeEntry.displayDate,
        referenceLabel: activeEntry.referenceLabel,
        kandaName: activeEntry.kandaName,
        sargaNumber: activeEntry.sargaNumber,
        shlokaNumber: activeEntry.shlokaNumber,
        originalSanskrit: activeEntry.originalSanskrit,
        shortPreview: activeEntry.shortPreview,
        savedAt: new Date().toISOString(),
      };

      const nextSaved = [newRecord, ...savedList].slice(0, 100);
      setSavedList(nextSaved);
      localStorage.setItem(SAVED_INSPIRATIONS_KEY, JSON.stringify(nextSaved));

      // Also sync with existing rgpt_bookmarks used by /library
      const rawBm = localStorage.getItem(BOOKMARKS_KEY);
      const bmList = rawBm ? JSON.parse(rawBm) : [];
      if (Array.isArray(bmList) && !bmList.some((b: { id?: string }) => b.id === activeEntry.id)) {
        bmList.unshift({
          id: activeEntry.id,
          title: `Daily Inspiration (${activeEntry.displayDate})`,
          ref: activeEntry.referenceLabel,
          sanskrit: activeEntry.originalSanskrit,
          savedAt: newRecord.savedAt,
        });
        localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bmList.slice(0, 100)));
      }

      setSaveNotice(t("daily.savedNotice"));
      setTimeout(() => setSaveNotice(""), 2500);
    } catch {
      setSaveNotice("Could not save to browser storage.");
    }
  }

  function handleRemoveSaved(id: string) {
    const next = savedList.filter((item) => item.id !== id);
    setSavedList(next);
    try {
      localStorage.setItem(SAVED_INSPIRATIONS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  async function handleCopyShareText() {
    if (!activeEntry) return;
    try {
      const synced = syncedTranslations[activeSyncKey];
      await navigator.clipboard.writeText(
        buildShareText(activeEntry, {
          language: cardLang,
          syncedTranslationText: synced?.translationText,
          syncedTranslation: synced,
        })
      );
      setCopied(true);
      setShareNotice("Copied complete Daily Inspiration to clipboard.");
      setTimeout(() => {
        setCopied(false);
        setShareNotice("");
      }, 2500);
    } catch {
      setShareNotice("Clipboard permission unavailable.");
    }
  }

  async function handleNativeShare() {
    if (!activeEntry) return;
    const synced = syncedTranslations[activeSyncKey];
    const text = buildShareText(activeEntry, {
      language: cardLang,
      syncedTranslationText: synced?.translationText,
      syncedTranslation: synced,
    });
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `Ramayana Nitya Prerana — ${activeEntry.referenceLabel}`,
          text,
        });
        return;
      } catch {
        // user cancelled or unsupported; fallback to copy
      }
    }
    await handleCopyShareText();
  }

  function handleDownloadPng() {
    if (!activeEntry) return;
    try {
      const synced = syncedTranslations[activeSyncKey];
      const dataUrl = renderInspirationCardToPng(activeEntry, {
        language: cardLang,
        syncedTranslation: synced,
        syncedTranslationText: synced?.translationText,
      });
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `ramayana-nitya-prerana-${activeEntry.dateKey}-${cardLang}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setShareNotice(
        cardLang === "te"
          ? "తెలుగు PNG కార్డు డౌన్‌లోడ్ చేయబడింది."
          : "Downloaded standalone PNG card."
      );
      setTimeout(() => setShareNotice(""), 2500);
    } catch {
      setShareNotice("Unable to generate PNG card in this browser.");
    }
  }

  if (loading && !activeEntry) {
    return (
      <div className="rounded-3xl bg-[#FFFDF7] border border-[#B89550]/40 p-8 sm:p-10 shadow-sm space-y-4 animate-pulse">
        <div className="h-5 w-48 bg-[#FAF5E9] rounded-full" />
        <div className="h-8 w-80 bg-[#FAF5E9] rounded-xl" />
        <div className="h-32 w-full bg-[#FAF5E9] rounded-2xl" />
      </div>
    );
  }

  if (error || !activeEntry) {
    return (
      <div className="rounded-3xl bg-[#FFFDF7] border border-[#B89550]/45 p-8 text-center space-y-3">
        <p className="font-cinzel text-lg font-bold text-maroon-900">
          Unable to Load Ramayana Nitya Prerana
        </p>
        <p className="font-serif text-sm text-maroon-800">{error || "No entry available."}</p>
      </div>
    );
  }

  const isViewingToday = activeEntry.dateKey === todayKey;

  return (
    <div className="space-y-10">
      {/* Main Daily Inspiration Card */}
      <article className="rounded-3xl bg-[#FFFDF7] border border-[#B89550]/50 shadow-sm overflow-hidden">
        {/* 1. HEADER */}
        <header className="bg-gradient-to-r from-[#FAF5E9] via-[#FFFDF7] to-[#FAF5E9] border-b border-[#B89550]/30 px-6 sm:px-10 py-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FFFDF7] border border-[#B89550]/45 text-xs font-cinzel font-bold tracking-wider uppercase text-[#8C6A18]">
              <Sun className="w-3.5 h-3.5 text-[#B89550]" />
              <span>
                {isViewingToday
                  ? t("daily.todayBadge")
                  : t("daily.historicalBadge", { date: activeEntry.displayDate })}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {!isViewingToday && todayKey && (
                <button
                  type="button"
                  onClick={() => fetchDailyData(todayKey, todayKey)}
                  className="px-3.5 py-1.5 rounded-full bg-[#B89550] hover:bg-[#9F7E3D] text-[#FFFDF7] font-cinzel text-xs font-bold transition-colors"
                >
                  {t("daily.backToToday")}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowSavedPanel((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFFDF7] border border-[#B89550]/45 text-xs font-serif font-semibold text-maroon-900 hover:bg-[#F5EBD6] transition-colors"
              >
                <Bookmark className="w-3.5 h-3.5 text-[#8C6A18]" />
                <span>{t("daily.savedCount", { count: savedList.length })}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-2 pt-1">
            <h1 className="font-cinzel text-2xl sm:text-3xl font-bold text-maroon-900 tracking-wide">
              {t("daily.title")}
            </h1>
            <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-serif font-medium text-[#8C6A18]">
              <Calendar className="w-4 h-4" />
              <span>{activeEntry.displayDate}</span>
            </p>
          </div>

          <p className="font-serif text-sm sm:text-base text-maroon-900/80 leading-relaxed max-w-3xl">
            {t("daily.description")}
          </p>
        </header>

        {/* Optional Saved Inspirations Drawer */}
        {showSavedPanel && (
          <section className="bg-[#FAF5E9]/85 border-b border-[#B89550]/30 px-6 sm:px-10 py-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-cinzel text-sm font-bold uppercase tracking-wider text-maroon-900">
                Saved Inspirations ({savedList.length})
              </h2>
              <button
                type="button"
                onClick={() => setShowSavedPanel(false)}
                className="text-xs font-serif text-maroon-800 hover:text-maroon-950"
              >
                Close
              </button>
            </div>
            {savedList.length === 0 ? (
              <p className="font-serif text-xs sm:text-sm text-maroon-800/80">
                No saved inspirations yet. Click &ldquo;Save&rdquo; on any daily shloka to keep it here.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {savedList.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-[#FFFDF7] border border-[#B89550]/35 p-3.5 flex items-start justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenSavedRecord(item)}
                      className="text-left flex-1 min-w-0 space-y-1 group"
                    >
                      <p className="font-cinzel text-xs font-bold text-[#8C6A18]">
                        {item.referenceLabel} · {item.displayDate}
                      </p>
                      <p className="font-serif text-xs text-maroon-900 line-clamp-2 group-hover:underline">
                        {item.shortPreview}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveSaved(item.id)}
                      aria-label={`Remove ${item.referenceLabel}`}
                      className="p-1.5 rounded-lg text-maroon-700/70 hover:text-maroon-950 hover:bg-[#FAF5E9]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        <div className="px-6 sm:px-10 py-8 space-y-8">
          {/* 2. VERSE HEADER */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#B89550]/25">
            <div className="space-y-1">
              <p className="font-cinzel text-xs sm:text-sm font-bold tracking-widest uppercase text-[#8C6A18]">
                {activeEntry.referenceLabel}
              </p>
              <p className="font-serif text-xs text-maroon-800/75">
                Verified Coordinate: {activeEntry.kandaName} · Sarga {activeEntry.sargaNumber} · Shloka{" "}
                {activeEntry.shlokaNumber}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* English / Telugu Toggle Inside Daily Inspiration Card */}
              <div
                role="group"
                aria-label="Daily Inspiration translation language"
                className="inline-flex items-center rounded-full bg-[#FAF5E9] border border-[#B89550]/55 p-0.5"
              >
                <button
                  type="button"
                  data-testid="daily-lang-en-btn"
                  onClick={() => setCardLang("en")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-cinzel font-bold transition-colors ${
                    cardLang === "en"
                      ? "bg-[#B89550] text-[#FFFDF7]"
                      : "text-maroon-900 hover:bg-[#F3E9D2]"
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  data-testid="daily-lang-te-btn"
                  onClick={() => setCardLang("te")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-cinzel font-bold transition-colors ${
                    cardLang === "te"
                      ? "bg-[#B89550] text-[#FFFDF7]"
                      : "text-maroon-900 hover:bg-[#F3E9D2]"
                  }`}
                >
                  తెలుగు
                </button>
              </div>

              <button
                type="button"
                onClick={handleToggleSave}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-xs font-cinzel font-bold transition-colors ${
                  isCurrentSaved
                    ? "bg-[#F3E9D2] border-[#B89550] text-maroon-900"
                    : "bg-[#FAF5E9] hover:bg-[#F3E9D2] border-[#B89550]/50 text-maroon-900"
                }`}
              >
                {isCurrentSaved ? (
                  <>
                    <BookmarkCheck className="w-3.5 h-3.5 text-[#8C6A18]" />
                    <span>{t("daily.saved")}</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-3.5 h-3.5 text-[#8C6A18]" />
                    <span>{t("daily.save")}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FAF5E9] hover:bg-[#F3E9D2] border border-[#B89550]/50 text-xs font-cinzel font-bold text-maroon-900 transition-colors"
              >
                <Share2 className="w-3.5 h-3.5 text-[#8C6A18]" />
                <span>{t("daily.share")}</span>
              </button>

              <Link
                href={activeEntry.exploreUrl}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#B89550] hover:bg-[#9F7E3D] text-[#FFFDF7] text-xs font-cinzel font-bold shadow-xs transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{t("daily.exploreShloka")}</span>
              </Link>
            </div>
          </div>

          {saveNotice && (
            <p className="text-xs font-serif font-semibold text-[#8C6A18] bg-[#FAF5E9] border border-[#B89550]/35 rounded-xl px-4 py-2">
              {saveNotice}
            </p>
          )}

          {/* 3. ORIGINAL SANSKRIT SHLOKA + SYNCED CARD TRANSLATION */}
          <section className="rounded-2xl bg-[#FAF5E9]/75 border border-[#B89550]/35 p-6 sm:p-8 text-center space-y-4">
            <h2 className="font-cinzel text-xs font-bold uppercase tracking-widest text-[#8C6A18]">
              {t("shloka.originalSanskrit")}
            </h2>
            <p className="font-sanskrit text-xl sm:text-2xl leading-loose font-semibold text-maroon-950 whitespace-pre-line">
              {activeEntry.originalSanskrit}
            </p>

            {/* Synced Selected-Language Translation Inside the Card */}
            {(() => {
              const synced = syncedTranslations[activeSyncKey];
              const isLoadingSync = Boolean(syncedLoading[activeSyncKey]);
              const syncErr = syncedErrors[activeSyncKey];
              return (
                <div
                  data-testid="daily-card-synced-translation"
                  className="pt-4 border-t border-[#B89550]/25 text-left space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-cinzel text-[11px] font-bold uppercase tracking-wider text-[#8C6A18]">
                      {cardLang === "te" ? "తెలుగు అనువాదం" : "English Translation"}
                    </span>
                    {synced && (
                      <span className="font-cinzel text-[10px] uppercase px-2 py-0.5 rounded-full bg-[#FFFDF7] border border-[#B89550]/40 text-maroon-900">
                        {synced.status.toUpperCase()}
                      </span>
                    )}
                  </div>
                  {isLoadingSync ? (
                    <p className="font-serif text-sm text-maroon-800/75 italic">
                      {cardLang === "te" ? "తెలుగు అనువాదం లోడ్ అవుతోంది..." : "Loading English translation..."}
                    </p>
                  ) : syncErr ? (
                    <div className="flex items-center gap-3">
                      <p className="font-serif text-xs text-red-800">{syncErr}</p>
                      <button
                        type="button"
                        onClick={() => void ensureSyncedTranslation(activeEntry, cardLang, true)}
                        className="px-3 py-1 rounded-full bg-[#FFFDF7] border border-[#B89550]/50 font-cinzel text-[11px] font-bold text-maroon-900"
                      >
                        Retry
                      </button>
                    </div>
                  ) : (
                    <>
                      <p
                        className={`font-serif text-sm sm:text-base leading-relaxed ${
                          synced?.status === "unavailable" || synced?.status === "partial"
                            ? "text-maroon-800/75 italic"
                            : "text-maroon-950"
                        }`}
                      >
                        {synced?.translationText ||
                          (cardLang === "te"
                            ? "తెలుగు అనువాదం అందుబాటులో లేదు."
                            : t("daily.translationUnavailable"))}
                      </p>
                      {synced?.nlpDetails && synced.nlpDetails.resolvedWords.length > 0 && (
                        <div
                          data-testid="daily-card-available-word-meanings"
                          className="mt-2 pt-2 border-t border-[#B89550]/20 space-y-1.5"
                        >
                          <p className="font-cinzel text-[10px] font-bold uppercase tracking-wider text-[#8C6A18]">
                            Available Word Meanings ({synced.nlpDetails.coveragePercent}%)
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {synced.nlpDetails.resolvedWords
                              .map((w) => {
                                const m = cardLang === "te" ? w.teluguMeaning : w.englishMeaning;
                                if (!m) return null;
                                return (
                                  <span
                                    key={`${w.devanagari}-${w.iast}`}
                                    className="inline-block px-2 py-0.5 rounded-md bg-[#FFFDF7] border border-[#B89550]/30 font-serif text-[11px] text-maroon-900"
                                  >
                                    <span className="font-sanskrit font-semibold">{w.devanagari}</span>: {m}
                                  </span>
                                );
                              })
                              .filter(Boolean)}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })()}
          </section>

          {/* 4. TRANSLITERATION */}
          <section className="space-y-2">
            <h2 className="font-cinzel text-xs font-bold uppercase tracking-widest text-[#8C6A18]">
              {t("shloka.transliteration")}
            </h2>
            <p className="font-serif italic text-base sm:text-lg text-maroon-900/90 leading-relaxed bg-[#FFFDF7] border border-[#B89550]/25 rounded-2xl px-5 py-4 whitespace-pre-line">
              {activeEntry.transliteration}
            </p>
          </section>

          {/* 5. WORD-BY-WORD SANSKRIT BREAKDOWN */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-cinzel text-xs font-bold uppercase tracking-widest text-[#8C6A18]">
                {t("daily.wordBreakdown")}
              </h2>
              <span className="font-serif text-[11px] text-maroon-800/70">
                {t("daily.lexiconNote")}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {activeEntry.wordBreakdown.map((word, idx) => (
                <div
                  key={`${word.devanagari}-${idx}`}
                  className="rounded-2xl bg-[#FAF5E9]/80 border border-[#B89550]/30 p-3.5 space-y-1 shadow-2xs"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-sanskrit text-base font-bold text-maroon-950">
                      {word.devanagari}
                    </span>
                    <span className="font-serif italic text-xs text-[#8C6A18]">{word.iast}</span>
                  </div>
                  <p
                    className={`font-serif text-xs leading-snug ${
                      word.englishAvailable ? "text-maroon-900/90" : "text-maroon-800/60 italic"
                    }`}
                  >
                    {word.englishMeaning}
                  </p>
                  {word.teluguMeaning && (
                    <p className="font-serif text-xs text-maroon-800/85">{word.teluguMeaning}</p>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* 6. TRANSLATION (Synced with Card Toggle & Single Translation State) */}
          <section className="space-y-3" data-testid="daily-section-synced-translation">
            <h2 className="font-cinzel text-xs font-bold uppercase tracking-widest text-[#8C6A18]">
              {cardLang === "te" ? "తెలుగు అనువాదం (శ్లోకం)" : t("daily.translation")}
            </h2>
            {(() => {
              const synced = syncedTranslations[activeSyncKey];
              const isLoadingSync = Boolean(syncedLoading[activeSyncKey]);
              const syncErr = syncedErrors[activeSyncKey];
              return (
                <div className="rounded-2xl bg-[#FAF5E9]/65 border border-[#B89550]/30 p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-cinzel text-[11px] font-bold uppercase tracking-wider text-[#8C6A18]">
                      {cardLang === "te" ? t("shloka.teluguTranslation") : t("shloka.englishTranslation")}
                    </p>
                    {synced && (
                      <span className="font-cinzel text-[10px] uppercase px-2 py-0.5 rounded-full bg-[#FFFDF7] border border-[#B89550]/40 text-maroon-900">
                        {synced.status} · {synced.provider}
                      </span>
                    )}
                  </div>
                  {isLoadingSync ? (
                    <p className="font-serif text-sm text-maroon-800/75 italic">
                      {cardLang === "te" ? "తెలుగు అనువాదం లోడ్ అవుతోంది..." : "Loading English translation..."}
                    </p>
                  ) : syncErr ? (
                    <div className="flex items-center gap-3">
                      <p className="font-serif text-xs text-red-800">{syncErr}</p>
                      <button
                        type="button"
                        onClick={() => void ensureSyncedTranslation(activeEntry, cardLang, true)}
                        className="px-3 py-1 rounded-full bg-[#FFFDF7] border border-[#B89550]/50 font-cinzel text-[11px] font-bold text-maroon-900"
                      >
                        Retry
                      </button>
                    </div>
                  ) : (
                    <>
                      <p
                        className={`font-serif text-sm sm:text-base leading-relaxed ${
                          synced?.status === "unavailable" || synced?.status === "partial"
                            ? "text-maroon-800/75 italic"
                            : "text-maroon-950"
                        }`}
                      >
                        {synced?.translationText ||
                          (cardLang === "te"
                            ? "తెలుగు అనువాదం అందుబాటులో లేదు."
                            : t("daily.translationUnavailable"))}
                      </p>
                      {synced?.nlpDetails && synced.nlpDetails.resolvedWords.length > 0 && (
                        <div
                          data-testid="daily-card-available-word-meanings"
                          className="mt-2 pt-2 border-t border-[#B89550]/20 space-y-1.5"
                        >
                          <p className="font-cinzel text-[10px] font-bold uppercase tracking-wider text-[#8C6A18]">
                            Available Word Meanings ({synced.nlpDetails.coveragePercent}%)
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {synced.nlpDetails.resolvedWords
                              .map((w) => {
                                const m = cardLang === "te" ? w.teluguMeaning : w.englishMeaning;
                                if (!m) return null;
                                return (
                                  <span
                                    key={`${w.devanagari}-${w.iast}`}
                                    className="inline-block px-2 py-0.5 rounded-md bg-[#FFFDF7] border border-[#B89550]/30 font-serif text-[11px] text-maroon-900"
                                  >
                                    <span className="font-sanskrit font-semibold">{w.devanagari}</span>: {m}
                                  </span>
                                );
                              })
                              .filter(Boolean)}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })()}
          </section>

          {/* 7. DAILY WISDOM, CONTEMPLATION QUESTION & PRACTICAL APPLICATION */}
          <div className="space-y-5">
            {activeEntry.dailyWisdom && (
              <section className="rounded-2xl bg-[#FAF5E9] border border-[#B89550]/45 p-6 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[#8C6A18]">
                    <Sparkles className="w-4 h-4" />
                    <h2 className="font-cinzel text-xs font-bold uppercase tracking-widest">
                      {cardLang === "te" ? "దైనందిన జ్ఞానం (Daily Wisdom)" : "Daily Wisdom"}
                    </h2>
                  </div>
                  {activeEntry.topicCategory && cardLang === "en" && (
                    <span className="font-cinzel text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#B89550]/15 text-[#8C6A18] border border-[#B89550]/30">
                      {activeEntry.topicCategory}
                    </span>
                  )}
                </div>
                <p
                  data-testid="daily-wisdom-text"
                  className={`font-serif text-sm sm:text-base font-medium leading-relaxed ${
                    cardLang === "te" && !activeEntry.teluguGuidance?.dailyWisdom
                      ? "text-maroon-800/75 italic"
                      : "text-maroon-950"
                  }`}
                >
                  {cardLang === "te"
                    ? activeEntry.teluguGuidance?.dailyWisdom ||
                      "ఈ విభాగానికి తెలుగు అనువాదం స్థానికంగా అందుబాటులో లేదు."
                    : activeEntry.dailyWisdom}
                </p>
              </section>
            )}

            <section className="rounded-2xl bg-[#FAF5E9] border border-[#B89550]/45 p-6 space-y-2.5">
              <div className="flex items-center gap-2 text-[#8C6A18]">
                <HelpCircle className="w-4 h-4" />
                <h2 className="font-cinzel text-xs font-bold uppercase tracking-widest">
                  {cardLang === "te" ? "ఆత్మపరిశీలన ప్రశ్న" : t("daily.contemplation")}
                </h2>
              </div>
              <p
                data-testid="daily-contemplation-text"
                className={`font-serif text-sm sm:text-base font-medium leading-relaxed ${
                  cardLang === "te" && !activeEntry.teluguGuidance?.contemplationQuestion
                    ? "text-maroon-800/75 italic"
                    : "text-maroon-950"
                }`}
              >
                {cardLang === "te"
                  ? activeEntry.teluguGuidance?.contemplationQuestion ||
                    "ఈ విభాగానికి తెలుగు అనువాదం స్థానికంగా అందుబాటులో లేదు."
                  : activeEntry.contemplationQuestion}
              </p>
            </section>

            <section className="rounded-2xl bg-[#FAF5E9] border border-[#B89550]/45 p-6 space-y-3">
              <div className="flex items-center gap-2 text-[#8C6A18]">
                <Compass className="w-4 h-4" />
                <h2 className="font-cinzel text-xs font-bold uppercase tracking-widest">
                  {cardLang === "te" ? "నేటి జీవిత పాఠం" : "TODAY'S LIFE LESSON"}
                </h2>
              </div>
              <div
                data-testid="daily-practical-text"
                className="space-y-2.5 font-serif text-sm sm:text-base text-maroon-950 leading-relaxed"
              >
                {cardLang === "te" ? (
                  <p
                    className={
                      activeEntry.teluguGuidance?.practicalApplication
                        ? "text-maroon-950"
                        : "text-maroon-800/75 italic"
                    }
                  >
                    {activeEntry.teluguGuidance?.practicalApplication ||
                      "ఈ రోజు జీవిత పాఠానికి తెలుగు అనువాదం స్థానికంగా అందుబాటులో లేదు."}
                  </p>
                ) : (
                  activeEntry.practicalApplication
                    .split(/\r?\n\r?\n/)
                    .filter(Boolean)
                    .map((para, idx) => {
                      const colonIdx = para.indexOf(":");
                      if (colonIdx > 0 && colonIdx < 35) {
                        const label = para.slice(0, colonIdx + 1);
                        const body = para.slice(colonIdx + 1).trim();
                        return (
                          <p key={idx}>
                            <strong className="font-cinzel text-xs sm:text-sm text-[#8C6A18] uppercase tracking-wide mr-1.5">
                              {label}
                            </strong>
                            <span>{body}</span>
                          </p>
                        );
                      }
                      return <p key={idx}>{para}</p>;
                    })
                )}
              </div>
            </section>
          </div>
        </div>
      </article>

      {/* PREVIOUS INSPIRATIONS SECTION */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-cinzel text-xl sm:text-2xl font-bold text-maroon-900">
              {t("daily.previousTitle")}
            </h2>
            <p className="font-serif text-xs sm:text-sm text-maroon-800/80">
              {t("daily.previousDesc")}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {previousItems.map((item) => {
            const isSelected = activeEntry.dateKey === item.dateKey;
            return (
              <div
                key={item.dateKey}
                className={`rounded-2xl border p-5 flex flex-col justify-between space-y-4 transition-all ${
                  isSelected
                    ? "bg-[#FAF5E9] border-[#B89550] shadow-sm"
                    : "bg-[#FFFDF7] border-[#B89550]/35 hover:border-[#B89550]/70 shadow-2xs"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FAF5E9] border border-[#B89550]/40 font-cinzel text-[11px] font-bold text-[#8C6A18]">
                      {item.dayLabel} · {item.relativeLabel}
                    </span>
                  </div>
                  <p className="font-serif text-xs text-maroon-800/75">{item.displayDate}</p>
                  <p className="font-cinzel text-xs font-bold text-maroon-900">
                    {item.entry.kandaName} · Sarga {item.entry.sargaNumber}, Shloka {item.entry.shlokaNumber}
                  </p>
                  <p className="font-serif text-xs text-maroon-900/85 line-clamp-3 leading-relaxed">
                    {item.entry.shortPreview}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectHistoricalDate(item)}
                  className="inline-flex items-center gap-1.5 text-xs font-cinzel font-bold text-[#8C6A18] hover:text-maroon-900 pt-2 border-t border-[#B89550]/20"
                >
                  <span>{isSelected ? t("daily.viewingInspiration") : t("daily.exploreInspiration")}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* SHARE MODAL — Standalone Ivory & Antique-Gold Card */}
      {shareOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Share Ramayana Daily Inspiration"
          className="fixed inset-0 z-50 bg-maroon-950/35 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="max-w-xl w-full rounded-3xl bg-[#FFFDF7] border-2 border-[#B89550] shadow-xl overflow-hidden my-8">
            {/* Modal Controls Bar (not part of exported PNG) */}
            <div className="px-5 py-3.5 bg-[#FAF5E9] border-b border-[#B89550]/30 flex items-center justify-between">
              <span className="font-cinzel text-xs font-bold uppercase tracking-wider text-maroon-900 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[#B89550]" />
                Share Ramayana Daily Inspiration
              </span>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                aria-label="Close share dialog"
                className="p-1 rounded-lg text-maroon-800 hover:bg-[#FFFDF7]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Standalone Card Preview */}
            {(() => {
              const synced = syncedTranslations[activeSyncKey];
              const exportPreview = resolveExportCardContent(activeEntry, {
                language: cardLang,
                syncedTranslation: synced,
                syncedTranslationText: synced?.translationText,
              });
              return (
                <div className="p-6 sm:p-8 space-y-5">
                  <div
                    data-testid="share-card-preview"
                    className="rounded-2xl bg-gradient-to-b from-[#FFFDF7] to-[#FAF5E9] border-2 border-[#B89550] p-6 space-y-4 text-center"
                  >
                    <p className="font-cinzel text-[11px] font-bold tracking-widest uppercase text-[#8C6A18]">
                      {cardLang === "te"
                        ? `ॐ రామాయణ నిత్య ప్రేరణ · ${activeEntry.displayDate}`
                        : `ॐ Ramayana Nitya Prerana · ${activeEntry.displayDate}`}
                    </p>
                    <p className="inline-block px-3 py-1 rounded-full bg-[#FFFDF7] border border-[#B89550]/45 font-cinzel text-xs font-bold text-maroon-900">
                      {activeEntry.referenceLabel}
                    </p>
                    <p className="font-sanskrit text-lg sm:text-xl font-semibold text-maroon-950 whitespace-pre-line leading-relaxed">
                      {activeEntry.originalSanskrit}
                    </p>
                    <p className="font-serif italic text-xs sm:text-sm text-[#8C6A18] whitespace-pre-line">
                      {activeEntry.transliteration}
                    </p>
                    <div className="border-t border-[#B89550]/25 pt-3 space-y-1.5">
                      <p className="font-cinzel text-[11px] font-bold uppercase tracking-wider text-[#8C6A18]">
                        {exportPreview.translationHeading}
                      </p>
                      <p
                        data-testid="share-preview-translation"
                        className={`font-serif text-xs sm:text-sm leading-relaxed ${
                          exportPreview.translationAvailable
                            ? "text-maroon-950/90"
                            : "text-maroon-800/75 italic"
                        }`}
                      >
                        {exportPreview.translationText}
                      </p>
                    </div>
                    <div className="text-left space-y-2 border-t border-[#B89550]/25 pt-3">
                      <p className="font-cinzel text-[11px] font-bold uppercase tracking-wider text-[#8C6A18]">
                        {exportPreview.practicalHeading}
                      </p>
                      <div
                        data-testid="share-preview-practical"
                        className={`space-y-1.5 font-serif text-xs leading-relaxed ${
                          exportPreview.practicalAvailable
                            ? "text-maroon-900"
                            : "text-maroon-800/75 italic"
                        }`}
                      >
                        {exportPreview.practicalApplication
                          .split(/\r?\n\r?\n/)
                          .filter(Boolean)
                          .map((para, idx) => (
                            <p key={idx}>{para}</p>
                          ))}
                      </div>
                    </div>
                    <p className="font-cinzel text-[10px] font-bold tracking-widest uppercase text-[#8C6A18] pt-1">
                      {exportPreview.footerText}
                    </p>
                  </div>

              {/* Share Action Buttons (100% local actions, no external URLs) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyShareText}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#FAF5E9] hover:bg-[#F3E9D2] border border-[#B89550]/45 text-xs font-cinzel font-bold text-maroon-900"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-[#8C6A18]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#8C6A18]" />
                  )}
                  <span>{copied ? "Copied" : "Copy Text"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#FAF5E9] hover:bg-[#F3E9D2] border border-[#B89550]/45 text-xs font-cinzel font-bold text-maroon-900"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#8C6A18]" />
                  <span>Share</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPng}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#B89550] hover:bg-[#9F7E3D] text-xs font-cinzel font-bold text-[#FFFDF7]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PNG Card</span>
                </button>
              </div>

              {shareNotice && (
                <p className="text-center font-serif text-xs font-semibold text-[#8C6A18]">
                  {shareNotice}
                </p>
              )}
            </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
