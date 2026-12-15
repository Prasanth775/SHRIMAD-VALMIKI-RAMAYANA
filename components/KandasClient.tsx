"use client";

import React from "react";
import Link from "next/link";
import { BookOpen, ArrowRight, ChevronRight } from "lucide-react";
import type { KandaMetadata } from "@/lib/corpus/kanda-explorer";
import { useI18n } from "@/lib/i18n/I18nContext";
import { Footer } from "@/components/Footer";

interface KandasClientProps {
  kandas: KandaMetadata[];
  totalSargas: number;
  totalShlokas: number;
}

export const KandasClient: React.FC<KandasClientProps> = ({
  kandas,
  totalSargas,
  totalShlokas,
}) => {
  const { t } = useI18n();

  return (
    <div className="flex-1 flex flex-col">
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 space-y-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm font-serif text-maroon-800">
          <Link href="/" className="hover:text-[#B89550] transition-colors">
            {t("kandas.breadcrumbHome")}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-[#B89550]" />
          <span className="font-semibold text-maroon-900">{t("kandas.breadcrumbKandas")}</span>
        </nav>

        <header className="rounded-3xl bg-[#FFFDF7]/95 border border-[#B89550]/45 p-6 sm:p-8 shadow-sm space-y-2">
          <h1 className="font-cinzel text-2xl sm:text-3xl font-bold text-maroon-900">
            {t("kandas.title")}
          </h1>
          <p className="font-serif text-sm sm:text-base text-maroon-800/90 max-w-3xl">
            {t("kandas.subtitle", {
              sargas: totalSargas.toLocaleString(),
              shlokas: totalShlokas.toLocaleString(),
            })}
          </p>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {kandas.map((kanda) => (
            <Link
              key={kanda.kandaNumber}
              href={`/kandas/${kanda.slug}`}
              className="group rounded-3xl bg-[#FAF5E9]/95 hover:bg-[#FFFDF7] border border-[#B89550]/40 overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="relative h-24 bg-gradient-to-br from-[#F5EBD6] via-[#FAF5E9] to-[#FFFDF7] border-b border-[#B89550]/25 overflow-hidden">
                  <div className="relative z-10 h-full p-4 flex items-start justify-between">
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#FFFDF7]/95 border border-[#B89550]/50 font-cinzel text-xs font-bold text-maroon-900 shadow-xs">
                      {t("kandas.kandaBadge", { num: kanda.kandaNumber })}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFDF7]/90 border border-[#B89550]/35 text-[11px] font-semibold text-[#8C6A18]">
                      <BookOpen className="w-3 h-3" />
                      {t("kandas.sargasCount", { count: kanda.sargaCount })}
                    </span>
                  </div>
                </div>

                <div className="p-5 space-y-2">
                  <h2 className="font-cinzel text-xl font-bold text-maroon-900 group-hover:text-[#8C6A18] transition-colors">
                    {kanda.name}
                  </h2>
                  <p className="text-xs font-medium text-[#8C6A18]">
                    <span className="font-sanskrit">{kanda.sanskritName}</span> ·{" "}
                    <span className="font-serif">{kanda.teluguName}</span>
                  </p>
                  <p className="font-serif text-xs sm:text-sm text-maroon-900/85 leading-relaxed line-clamp-3">
                    {kanda.description}
                  </p>
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-[#B89550]/20 bg-[#FFFDF7]/60 flex items-center justify-between text-xs font-semibold text-[#8C6A18]">
                <span>{t("kandas.shlokasCount", { count: kanda.shlokaCount.toLocaleString() })}</span>
                <span className="inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  {t("kandas.browseSargas")} <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </section>
      </main>

      <Footer />
    </div>
  );
};
