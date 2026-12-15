"use client";

import React from "react";
import { useI18n } from "@/lib/i18n/I18nContext";

export const Footer: React.FC = () => {
  const { t } = useI18n();

  return (
    <footer className="w-full mt-16 sm:mt-24">
      {/* Inspirational Parchment Scroll */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 mb-12">
        <div className="relative rounded-2xl bg-gradient-to-r from-cream-100 via-cream-50 to-cream-100 dark:from-[#1E1613] dark:via-[#261B17] dark:to-[#1E1613] border-2 border-gold-500/50 shadow-divine px-6 py-7 sm:px-10 sm:py-9 text-center">
          <div className="absolute left-2 top-2 bottom-2 w-1.5 rounded-full bg-gold-500/40" />
          <div className="absolute right-2 top-2 bottom-2 w-1.5 rounded-full bg-gold-500/40" />

          <p className="font-serif italic text-xl sm:text-2xl text-maroon-900 dark:text-[#F5EFE4] font-semibold tracking-wide">
            &ldquo;{t("footer.quote")}&rdquo;
          </p>
          <div className="mt-3 flex items-center justify-center gap-2">
            <span className="h-[1px] w-8 bg-gold-500" />
            <span className="font-cinzel text-xs uppercase tracking-widest text-maroon-700 dark:text-[#E5C55D] font-bold">
              {t("footer.attribution")}
            </span>
            <span className="h-[1px] w-8 bg-gold-500" />
          </div>
        </div>
      </div>

      {/* Regal Maroon & Gold Bottom Bar */}
      <div className="bg-gradient-to-r from-maroon-950 via-maroon-900 to-maroon-950 text-cream-50 py-6 border-t-2 border-gold-500 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex items-center gap-3">
            <span className="text-xl text-gold-400">🪷</span>
            <div>
              <span className="font-cinzel font-bold text-base text-cream-50 tracking-wider">
                {t("header.brand")}
              </span>
              <span className="hidden md:inline text-gold-300/40 mx-2">|</span>
              <span className="hidden md:inline text-xs text-cream-200/80 font-serif">
                {t("footer.motto")}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs sm:text-sm font-serif text-gold-300">
            <span>{t("footer.salutation")}</span>
            <span className="text-base text-gold-400">🪷</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
