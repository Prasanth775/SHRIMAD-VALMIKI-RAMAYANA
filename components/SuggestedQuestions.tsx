"use client";

import React from "react";
import { QuestionCard, QuestionItem } from "./QuestionCard";
import { useI18n } from "@/lib/i18n/I18nContext";

interface SuggestedQuestionsProps {
  questions: QuestionItem[];
  onSelectQuestion: (question: string) => void;
  isLoading?: boolean;
}

export const SuggestedQuestions: React.FC<SuggestedQuestionsProps> = ({
  questions,
  onSelectQuestion,
  isLoading,
}) => {
  const { t } = useI18n();

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Ornate Section Title */}
      <div className="flex items-center justify-center gap-3 sm:gap-4 mb-6 sm:mb-8">
        <span className="text-xl sm:text-2xl text-gold-600">🪷</span>
        <h2 className="font-cinzel text-xl sm:text-2xl font-bold text-maroon-900 tracking-wide text-center">
          {t("ask.suggested")}
        </h2>
        <span className="text-xl sm:text-2xl text-gold-600">🪷</span>
      </div>

      {/* Grid of All 10 Dataset Questions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {questions.map((item) => (
          <QuestionCard
            key={item.id}
            item={item}
            onClick={onSelectQuestion}
            isLoading={isLoading}
          />
        ))}
      </div>
    </section>
  );
};
