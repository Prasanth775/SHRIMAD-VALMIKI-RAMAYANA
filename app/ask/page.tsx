"use client";

import React, { useState, useEffect, useRef } from "react";
import { Volume2, Pause, Play, Square } from "lucide-react";
import { Hero } from "@/components/Hero";
import { QuestionInput, type AskSubmitOptions } from "@/components/QuestionInput";
import { SuggestedQuestions } from "@/components/SuggestedQuestions";
import { AnswerSection } from "@/components/AnswerSection";
import { Phase3AnswerView } from "@/components/Phase3AnswerView";
import { Footer } from "@/components/Footer";
import { extractVoiceAnswerSummary } from "@/components/VoiceAssistantModal";
import { useI18n } from "@/lib/i18n/I18nContext";
import {
  getLanguageOption,
  resolveAvailableUILanguage,
  translateKey,
  type SupportedLanguage,
} from "@/lib/i18n/translations";
import { useVoiceAssistant } from "@/lib/voice/useVoiceAssistant";
import { RamayanaAnswer } from "@/lib/validation";
import { Phase3Answer } from "@/lib/phase3/types";
import { QuestionItem } from "@/components/QuestionCard";

const INITIAL_DATASET_QUESTIONS: QuestionItem[] = [
  { id: "HP001", problemNumber: 1, exactQuestion: "1. Fear and Anxiety" },
  { id: "HP002", problemNumber: 2, exactQuestion: "2. Anger Management" },
  { id: "HP003", problemNumber: 3, exactQuestion: "3. Lack of Self-Confidence" },
  { id: "HP004", problemNumber: 4, exactQuestion: "4. Betrayal and Broken Trust" },
  { id: "HP005", problemNumber: 5, exactQuestion: "5. Family Conflicts and Relationships" },
  { id: "HP006", problemNumber: 6, exactQuestion: "6. Leadership and Responsibility" },
  { id: "HP007", problemNumber: 7, exactQuestion: "7. Ego and Arrogance" },
  { id: "HP008", problemNumber: 8, exactQuestion: "8. Moral Confusion and Difficult Decisions" },
  { id: "HP009", problemNumber: 9, exactQuestion: "9. Grief and Emotional Suffering" },
  { id: "HP010", problemNumber: 10, exactQuestion: "10. Patience, Discipline, and Self-Control" },
];

export default function AskRamayanaPage() {
  const [questions, setQuestions] = useState<QuestionItem[]>(INITIAL_DATASET_QUESTIONS);
  const [answer, setAnswer] = useState<RamayanaAnswer | null>(null);
  const [phase3Answer, setPhase3Answer] = useState<Phase3Answer | null>(null);
  const [activeQuestion, setActiveQuestion] = useState<string>("");
  const [answerReceived, setAnswerReceived] = useState(false);
  const [conversationHistory, setConversationHistory] = useState<Array<{ question: string; responseType: string }>>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const shouldAutoSpeakRef = useRef(false);

  const { language, languageOption, t } = useI18n();
  const [answerVoiceLang, setAnswerVoiceLang] = useState<SupportedLanguage>(() =>
    resolveAvailableUILanguage(language)
  );

  useEffect(() => {
    setAnswerVoiceLang(resolveAvailableUILanguage(language));
  }, [language]);

  const answerVoiceLangOption = getLanguageOption(resolveAvailableUILanguage(answerVoiceLang));
  const {
    isSupported: ttsSupported,
    isSpeaking,
    isPaused,
    statusMessage: ttsStatusMessage,
    clearStatus: clearTtsStatus,
    speakText,
    pauseSpeaking,
    resumeSpeaking,
    stopSpeaking,
  } = useVoiceAssistant(answerVoiceLang);

  const inputRef = useRef<HTMLInputElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/ask")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.questions) && data.questions.length === 10) {
          setQuestions(
            data.questions.map((q: any) => ({
              id: q.id,
              problemNumber: q.problemNumber,
              exactQuestion: q.exactQuestion,
            }))
          );
        }
      })
      .catch((err) => {
        console.warn("Could not load dynamic questions from API, using dataset fallback:", err);
      });
  }, []);

  const handleAskQuestion = async (
    queryText: string,
    optionsOrFollowUp?: boolean | AskSubmitOptions
  ) => {
    const isFollowUp = optionsOrFollowUp === true;
    const isVoiceSource =
      typeof optionsOrFollowUp === "object" && optionsOrFollowUp?.source === "voice";
    shouldAutoSpeakRef.current = isVoiceSource;

    stopSpeaking();
    clearTtsStatus();
    setAnswerReceived(false);
    setActiveQuestion(queryText);
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: queryText,
          previousPhase3Answer: isFollowUp ? phase3Answer : null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to retrieve an answer from Ramayana GPT.");
      }

      setAnswer(data.answer);
      setAnswerReceived(true);
      if (data.phase3Answer) {
        setPhase3Answer(data.phase3Answer);
        setConversationHistory((prev) => [
          ...prev.slice(-4),
          { question: queryText, responseType: data.phase3Answer.responseType },
        ]);
      } else {
        setPhase3Answer(null);
      }

      if (shouldAutoSpeakRef.current) {
        shouldAutoSpeakRef.current = false;
        const summary = extractVoiceAnswerSummary(
          { answer: data.answer, phase3Answer: data.phase3Answer },
          queryText
        );
        if (summary?.spokenSummary) {
          speakText(
            summary.spokenSummary,
            translateKey(answerVoiceLang, "voiceModal.noVoiceInstalled", {
              lang: answerVoiceLangOption.nativeName,
            })
          );
        }
      }

      setTimeout(() => {
        answerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (err) {
      shouldAutoSpeakRef.current = false;
      setErrorMessage((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFollowUp = (followUpQuery: string) => {
    handleAskQuestion(followUpQuery, true);
  };

  const handleFocusInput = () => {
    inputRef.current?.focus();
    inputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleAskAnother = () => {
    shouldAutoSpeakRef.current = false;
    stopSpeaking();
    clearTtsStatus();
    setAnswerReceived(false);
    setActiveQuestion("");
    setAnswer(null);
    setPhase3Answer(null);
    setErrorMessage(null);
    setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  };

  const handleSpeakAnswer = () => {
    const summary = extractVoiceAnswerSummary({ answer, phase3Answer }, activeQuestion);
    if (!summary?.spokenSummary) return;
    speakText(
      summary.spokenSummary,
      translateKey(answerVoiceLang, "voiceModal.noVoiceInstalled", {
        lang: answerVoiceLangOption.nativeName,
      })
    );
  };

  const renderVoiceAnswerBar = () => {
    if (!phase3Answer && !answer) return null;
    return (
      <div
        dir={answerVoiceLangOption.dir}
        data-testid="ask-voice-answer-bar"
        className="max-w-4xl mx-auto px-4 sm:px-6 mt-6"
      >
        <div className="rounded-2xl border border-gold-500/40 bg-cream-50/90 px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-serif text-maroon-900">
            <Volume2 className="w-4 h-4 text-maroon-700 flex-shrink-0" />
            <span className="font-semibold">
              {t("ask.voiceAnswerBar", { lang: answerVoiceLangOption.nativeName })}
            </span>
            <span className="text-xs text-maroon-800/75">
              ({answerVoiceLangOption.nativeName} · {answerVoiceLangOption.locale})
            </span>
            {answerReceived && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-300/70 text-emerald-800">
                {t("ask.voiceAnswerReceived")}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {ttsSupported ? (
              <>
                {!isSpeaking ? (
                  <button
                    type="button"
                    onClick={handleSpeakAnswer}
                    data-testid="ask-speak-answer-btn"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-maroon-800 text-cream-50 hover:bg-maroon-700 text-xs sm:text-sm font-serif font-medium shadow-sm transition-colors"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{t("voiceModal.speakAnswer")}</span>
                  </button>
                ) : (
                  <>
                    {!isPaused ? (
                      <button
                        type="button"
                        onClick={pauseSpeaking}
                        data-testid="ask-pause-answer-btn"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-600 text-white hover:bg-amber-700 text-xs sm:text-sm font-serif font-medium shadow-sm transition-colors"
                      >
                        <Pause className="w-3.5 h-3.5" />
                        <span>{t("voiceModal.pauseSpeech")}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={resumeSpeaking}
                        data-testid="ask-resume-answer-btn"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-700 text-white hover:bg-emerald-800 text-xs sm:text-sm font-serif font-medium shadow-sm transition-colors"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>{t("voiceModal.resumeSpeech")}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={stopSpeaking}
                      data-testid="ask-stop-answer-btn"
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-maroon-700/40 bg-white text-maroon-900 hover:bg-cream-100 text-xs sm:text-sm font-serif font-medium transition-colors"
                    >
                      <Square className="w-3 h-3 fill-current" />
                      <span>{t("voiceModal.stopSpeaking")}</span>
                    </button>
                  </>
                )}
              </>
            ) : (
              <span className="text-xs font-serif text-maroon-800/80">
                {t("voiceModal.unsupportedBrowser")}
              </span>
            )}
          </div>

          {ttsStatusMessage && (
            <div
              role="status"
              className="w-full text-xs font-serif text-amber-900 bg-amber-50 border border-amber-300 rounded-xl px-3 py-2"
            >
              {ttsStatusMessage}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col">
      <main className="flex-1">
        <Hero />

        <div ref={inputRef as any}>
          <QuestionInput
            ref={inputRef}
            onAsk={handleAskQuestion}
            isLoading={isLoading}
          />
        </div>

        <SuggestedQuestions
          questions={questions}
          onSelectQuestion={handleAskQuestion}
          isLoading={isLoading}
        />

        {isLoading && (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 my-3">
            <div
              role="status"
              data-testid="ask-preparing-status"
              className="px-4 py-2.5 rounded-full bg-cream-100 border border-gold-400/50 text-maroon-900 text-sm font-serif text-center shadow-sm"
            >
              {t("ask.voicePreparing")}
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 my-4">
            <div className="p-4 rounded-2xl bg-red-50 border border-red-300 text-red-900 text-sm font-serif flex flex-wrap items-center justify-between gap-3">
              <span>{errorMessage}</span>
              <div className="flex items-center gap-2">
                {activeQuestion && (
                  <button
                    type="button"
                    onClick={() => handleAskQuestion(activeQuestion)}
                    data-testid="ask-retry-button"
                    className="px-3 py-1 rounded-full bg-maroon-800 text-cream-50 hover:bg-maroon-700 text-xs font-medium"
                  >
                    {t("ask.submit")}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setErrorMessage(null)}
                  className="text-red-700 hover:text-red-900 font-bold ml-1"
                >
                  ✕
                </button>
              </div>
            </div>
          </div>
        )}

        {conversationHistory.length > 0 && (
          <div
            dir={languageOption.dir}
            className="max-w-4xl mx-auto px-4 sm:px-6 mt-4 flex flex-wrap items-center gap-2 text-xs font-serif text-maroon-800"
          >
            <span className="font-bold">{t("ask.recentQuestions")}</span>
            {conversationHistory.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleAskQuestion(item.question)}
                className="px-2.5 py-1 rounded-full bg-cream-100 border border-gold-500/30 hover:bg-gold-500/20 truncate max-w-[240px]"
              >
                {item.question}
              </button>
            ))}
          </div>
        )}

        {phase3Answer ? (
          <div ref={answerRef}>
            {renderVoiceAnswerBar()}
            <Phase3AnswerView
              phase3={phase3Answer}
              submittedQuestion={activeQuestion}
              answerLanguage={answerVoiceLang}
              onAnswerLanguageChange={(nextLang) => {
                stopSpeaking();
                clearTtsStatus();
                setAnswerVoiceLang(nextLang);
              }}
              onFollowUp={handleFollowUp}
              onAskAnother={handleAskAnother}
              isLoading={isLoading}
            />
          </div>
        ) : (
          answer && (
            <div ref={answerRef}>
              {renderVoiceAnswerBar()}
              <AnswerSection answer={answer} onAskAnother={handleAskAnother} />
            </div>
          )
        )}
      </main>

      <Footer />
    </div>
  );
}
