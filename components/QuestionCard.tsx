"use client";

import React from "react";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nContext";
import type { TranslationKey } from "@/lib/i18n/translations";

export interface QuestionItem {
  id: string;
  problemNumber: number;
  exactQuestion: string;
}

interface QuestionCardProps {
  item: QuestionItem;
  onClick: (question: string) => void;
  isLoading?: boolean;
}

const SUGGESTED_QUESTION_KEYS: Record<number, TranslationKey> = {
  1: "suggested.q1",
  2: "suggested.q2",
  3: "suggested.q3",
  4: "suggested.q4",
  5: "suggested.q5",
  6: "suggested.q6",
  7: "suggested.q7",
  8: "suggested.q8",
  9: "suggested.q9",
  10: "suggested.q10",
};

export const QuestionCard: React.FC<QuestionCardProps> = ({ item, onClick, isLoading }) => {
  const { t, languageOption } = useI18n();
  const key = SUGGESTED_QUESTION_KEYS[item.problemNumber];
  const localizedTitle = key
    ? `${item.problemNumber}. ${t(key)}`
    : item.exactQuestion;

  return (
    <button
      dir={languageOption.dir}
      onClick={() => onClick(item.exactQuestion)}
      disabled={isLoading}
      data-testid={`suggested-question-${item.id}`}
      aria-label={localizedTitle}
      className="group text-start w-full flex items-center justify-between p-4 sm:p-5 rounded-2xl bg-cream-50/90 hover:bg-cream-100/95 border border-gold-500/35 hover:border-gold-500 shadow-sm hover:shadow-card hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
    >
      <div className="flex items-center gap-3.5 sm:gap-4 pr-3 min-w-0">
        {/* Subtle Number Badge */}
        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-cream-200 to-gold-400/20 border border-gold-500/30 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform shadow-xs">
          <span className="font-cinzel text-xs sm:text-sm font-bold text-maroon-900">
            {item.problemNumber}
          </span>
        </div>

        {/* Localized Suggested Question Title (submits original item.exactQuestion on click) */}
        <span className="font-serif text-base sm:text-lg font-bold text-maroon-950 group-hover:text-maroon-800 leading-snug break-words">
          {localizedTitle}
        </span>
      </div>

      {/* Trailing Arrow Indicator */}
      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-cream-200/60 group-hover:bg-maroon-800 text-maroon-800 group-hover:text-cream-50 flex items-center justify-center flex-shrink-0 transition-colors duration-200">
        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
      </div>
    </button>
  );
};
