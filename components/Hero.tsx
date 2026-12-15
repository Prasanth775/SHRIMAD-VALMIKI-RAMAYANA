"use client";

import React from "react";
import { useI18n } from "@/lib/i18n/I18nContext";

export const Hero: React.FC = () => {
  const { t } = useI18n();

  return (
    <section className="relative pt-8 pb-4 sm:pt-14 sm:pb-6 text-center">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Heading */}
        <h1 className="font-cinzel text-3xl sm:text-4xl lg:text-5xl font-black text-maroon-900 tracking-tight leading-tight drop-shadow-xs">
          {t("ask.askTitle")}
        </h1>

        {/* Traditional Om & Filigree Divider */}
        <div className="my-3 sm:my-4 flex items-center justify-center gap-3">
          <span className="h-[1.5px] w-12 sm:w-16 bg-gradient-to-r from-transparent to-gold-500" />
          <span className="text-gold-600 text-2xl font-serif">ॐ</span>
          <span className="h-[1.5px] w-12 sm:w-16 bg-gradient-to-l from-transparent to-gold-500" />
        </div>

        {/* Subtitle */}
        <p className="mt-3 sm:mt-4 text-base sm:text-lg text-maroon-950/85 leading-relaxed font-sans max-w-2xl mx-auto">
          {t("ask.subtitle")}
        </p>

        {/* Canonical Dataset Badge */}
        <div className="mt-5 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cream-100/90 border border-gold-500/40 text-xs font-semibold text-maroon-900 shadow-xs">
          <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
          <span>{t("nav.sourceDesc")}</span>
        </div>
      </div>
    </section>
  );
};
