"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, ChevronLeft, ChevronRight, ArrowRight, ArrowLeft, BookOpen } from "lucide-react";
import type { KandaMetadata, SargaSummary } from "@/lib/corpus/kanda-explorer";
import { useI18n } from "@/lib/i18n/I18nContext";

interface SargaExplorerClientProps {
  kanda: KandaMetadata;
  sargas: SargaSummary[];
}

const PAGE_SIZE = 30;

export const SargaExplorerClient: React.FC<SargaExplorerClientProps> = ({ kanda, sargas }) => {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(true);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sargas;
    return sargas.filter((s) => {
      const numMatch = String(s.sargaNumber).includes(q) || `sarga ${s.sargaNumber}`.includes(q);
      const titleMatch = s.title ? s.title.toLowerCase().includes(q) : false;
      return numMatch || titleMatch;
    });
  }, [sargas, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = showAll
    ? filtered
    : filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-serif text-maroon-800">
        <Link href="/" className="hover:text-[#B89550] transition-colors">
          {t("kandas.breadcrumbHome")}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#B89550]" />
        <Link href="/kandas" className="hover:text-[#B89550] transition-colors">
          {t("kandas.breadcrumbKandas")}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#B89550]" />
        <span className="font-semibold text-maroon-900">{kanda.name}</span>
      </nav>

      {/* Kanda Header */}
      <header className="rounded-3xl bg-[#FFFDF7]/95 border border-[#B89550]/45 p-6 sm:p-8 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-cinzel uppercase tracking-widest text-[#8C6A18] font-bold">
              {t("kandas.sargaExplorerLabel", { num: kanda.kandaNumber })}
            </p>
            <h1 className="font-cinzel text-2xl sm:text-3xl font-bold text-maroon-900 mt-1">
              {kanda.name}
            </h1>
            <p className="text-sm text-maroon-800/85 mt-0.5">
              <span className="font-sanskrit font-medium">{kanda.sanskritName}</span> ·{" "}
              <span className="font-serif">{kanda.teluguName}</span>
            </p>
          </div>
          <Link
            href="/kandas"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FAF5E9] border border-[#B89550]/45 text-xs font-cinzel font-semibold text-maroon-900 hover:bg-[#F3E9D2]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> {t("kandas.allSeven")}
          </Link>
        </div>
        <p className="font-serif text-sm sm:text-base text-maroon-950/85 leading-relaxed">
          {kanda.description}
        </p>
        <div className="flex flex-wrap gap-3 text-xs font-semibold text-[#8C6A18] pt-1">
          <span className="px-3 py-1 rounded-full bg-[#FAF5E9] border border-[#B89550]/30">
            {t("kandas.sargasCount", { count: kanda.sargaCount })}
          </span>
          <span className="px-3 py-1 rounded-full bg-[#FAF5E9] border border-[#B89550]/30">
            {t("kandas.shlokasCount", { count: kanda.shlokaCount.toLocaleString() })}
          </span>
        </div>
      </header>

      {/* Search & Display Controls */}
      <div className="rounded-2xl bg-[#FAF5E9]/90 border border-[#B89550]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#8C6A18] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={t("kandas.searchPlaceholder")}
            aria-label={t("kandas.searchPlaceholder")}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#FFFDF7] border border-[#B89550]/40 text-sm font-serif text-maroon-950 focus:outline-none focus:border-[#B89550]"
          />
        </div>

        <div className="flex items-center gap-2 text-xs font-serif">
          <span className="text-maroon-800">
            {t("kandas.showingCount", { visible: visible.length, total: filtered.length })}
          </span>
          <button
            type="button"
            onClick={() => {
              setShowAll((prev) => !prev);
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-lg bg-[#FFFDF7] border border-[#B89550]/45 text-maroon-900 font-semibold hover:bg-[#F3E9D2] transition-colors"
          >
            {showAll ? t("kandas.paginate") : t("kandas.showAll", { count: filtered.length })}
          </button>
        </div>
      </div>

      {/* Empty State */}
      {visible.length === 0 ? (
        <div className="rounded-2xl bg-[#FFFDF7] border border-[#B89550]/35 p-8 text-center font-serif text-maroon-800">
          {t("kandas.noMatch", { query: search, kanda: kanda.name })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visible.map((s) => (
            <Link
              key={s.sargaNumber}
              href={`/kandas/${kanda.slug}/${s.sargaNumber}`}
              className="group rounded-2xl bg-[#FFFDF7]/95 hover:bg-[#FAF5E9] border border-[#B89550]/35 p-4 shadow-xs hover:shadow transition-all flex items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#FAF5E9] border border-[#B89550]/45 font-cinzel text-xs font-bold text-maroon-900">
                    {s.sargaNumber}
                  </span>
                  <h3 className="font-cinzel text-sm font-bold text-maroon-900 group-hover:text-[#8C6A18] transition-colors">
                    {t("kandas.sargaTitle", { num: s.sargaNumber })}
                  </h3>
                </div>
                {s.title && (
                  <p className="font-serif text-xs text-maroon-800 truncate pl-10">{s.title}</p>
                )}
                <p className="font-serif text-xs text-maroon-800/80 pl-10 flex items-center gap-1">
                  <BookOpen className="w-3 h-3 text-[#B89550]" />
                  <span>{t("kandas.shlokasCount", { count: s.shlokaCount })}</span>
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#B89550] shrink-0 group-hover:translate-x-1 transition-transform" />
            </Link>
          ))}
        </div>
      )}

      {/* Pagination Controls when Paginated */}
      {!showAll && totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#FFFDF7] border border-[#B89550]/40 text-xs font-semibold text-maroon-900 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" /> {t("kandas.prev")}
          </button>
          <span className="text-xs font-serif text-maroon-900">
            {t("kandas.pageOf", { page: safePage, total: totalPages })}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#FFFDF7] border border-[#B89550]/40 text-xs font-semibold text-maroon-900 disabled:opacity-40"
          >
            {t("kandas.next")} <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
