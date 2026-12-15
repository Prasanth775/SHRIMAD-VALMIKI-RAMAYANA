"use client";

import React from "react";
import Link from "next/link";
import { BookOpen, Sparkles, ArrowRight, Scroll, Sun } from "lucide-react";
import type { CorpusCoverageStats } from "@/lib/corpus/kanda-explorer";
import { useI18n } from "@/lib/i18n/I18nContext";
import { Footer } from "@/components/Footer";

export const HomeClient: React.FC<{ stats: CorpusCoverageStats }> = ({ stats }) => {
  const { t } = useI18n();

  return (
    <div className="flex-1 flex flex-col">
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-10">
        {/* Hero / Welcome Banner */}
        <section className="rounded-3xl bg-[#FFFDF7]/95 border border-[#B89550]/45 shadow-sm overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 p-6 sm:p-10 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FAF5E9] border border-[#B89550]/40 text-xs font-semibold text-maroon-900">
                <span className="text-[#B89550]">ॐ</span>
                <span>{t("home.badge")}</span>
              </div>

              <div>
                <h1 className="font-cinzel text-3xl sm:text-4xl lg:text-5xl font-bold tracking-wide text-maroon-900 leading-tight">
                  {t("home.title")}
                </h1>
                <p className="mt-2 font-serif italic text-xl sm:text-2xl text-[#8C6A18]">
                  {t("home.subtitle")}
                </p>
              </div>

              <p className="font-serif text-base sm:text-lg text-maroon-950/85 leading-relaxed">
                {t("home.description", {
                  sargas: stats.totalSargas.toLocaleString(),
                  shlokas: stats.totalShlokas.toLocaleString(),
                })}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  href="/kandas"
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#B89550] hover:bg-[#9F7E3D] text-[#FFFDF7] font-cinzel text-sm font-bold tracking-wider shadow-sm transition-all"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>{t("home.exploreCta")}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  href="/ask"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#FAF5E9] hover:bg-[#F3E9D2] text-maroon-900 border border-[#B89550]/50 font-cinzel text-sm font-semibold tracking-wide transition-all"
                >
                  <Sparkles className="w-4 h-4 text-[#B89550]" />
                  <span>{t("home.askCta")}</span>
                </Link>
              </div>
            </div>

            {/* Devotional Artwork Frame */}
            <div className="lg:col-span-5 h-64 sm:h-80 lg:h-full min-h-[280px] relative bg-[#FAF5E9] border-t lg:border-t-0 lg:border-l border-[#B89550]/30">
              <div
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: "url('/images/ramayana-bg.jpg')" }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#FAF5E9]/85 via-transparent to-[#FFFDF7]/25" />
              <div className="absolute bottom-4 left-4 right-4 rounded-2xl bg-[#FFFDF7]/92 backdrop-blur-xs border border-[#B89550]/40 px-4 py-3 text-center shadow-sm">
                <p className="font-sanskrit text-sm font-semibold text-maroon-900">
                  रामो विग्रहवान् धर्मः
                </p>
                <p className="font-serif text-xs text-[#8C6A18] mt-0.5">
                  {t("home.artworkCaption")}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Daily Inspiration Quick Banner */}
        <section>
          <Link
            href="/daily"
            className="group rounded-2xl bg-[#FAF5E9]/90 hover:bg-[#FFFDF7] border border-[#B89550]/45 px-6 py-4 shadow-xs hover:shadow-sm transition-all flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FFFDF7] border border-[#B89550]/50 flex items-center justify-center text-[#B89550]">
                <Sun className="w-5 h-5" />
              </div>
              <span className="font-cinzel text-sm sm:text-base font-bold text-maroon-900">
                {t("home.dailyBannerTitle")}
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-cinzel font-bold text-[#8C6A18] group-hover:translate-x-1 transition-transform">
              <span>{t("home.dailyBannerAction")}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>
        </section>

        {/* Primary Navigation Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link
            href="/kandas"
            className="group rounded-3xl bg-[#FAF5E9]/90 hover:bg-[#FFFDF7] border border-[#B89550]/40 p-6 sm:p-8 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-5"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#FFFDF7] border border-[#B89550]/50 flex items-center justify-center text-[#B89550] shadow-xs">
                <Scroll className="w-6 h-6" />
              </div>
              <h2 className="font-cinzel text-xl sm:text-2xl font-bold text-maroon-900 group-hover:text-[#8C6A18] transition-colors">
                {t("home.card1Title")}
              </h2>
              <p className="font-serif text-sm sm:text-base text-maroon-900/85 leading-relaxed">
                {t("home.card1Desc")}
              </p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[#B89550]/20 text-xs font-semibold text-[#8C6A18]">
              <span>
                {stats.kandas.length} Kandas · {stats.totalSargas} Sargas ·{" "}
                {stats.totalShlokas.toLocaleString()} Shlokas
              </span>
              <span className="inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                {t("home.card1Action")} <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>

          <Link
            href="/ask"
            className="group rounded-3xl bg-[#FAF5E9]/90 hover:bg-[#FFFDF7] border border-[#B89550]/40 p-6 sm:p-8 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-5"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#FFFDF7] border border-[#B89550]/50 flex items-center justify-center text-[#B89550] shadow-xs">
                <Sparkles className="w-6 h-6" />
              </div>
              <h2 className="font-cinzel text-xl sm:text-2xl font-bold text-maroon-900 group-hover:text-[#8C6A18] transition-colors">
                {t("home.card2Title")}
              </h2>
              <p className="font-serif text-sm sm:text-base text-maroon-900/85 leading-relaxed">
                {t("home.card2Desc")}
              </p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[#B89550]/20 text-xs font-semibold text-[#8C6A18]">
              <span>{t("nav.sourceTitle")}</span>
              <span className="inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                {t("home.card2Action")} <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  );
};
