"use client";

import React, { useState, useEffect, useRef, forwardRef } from "react";
import { Sparkles, ArrowRight, Loader2, Mic, MicOff, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nContext";
import { useVoiceAssistant } from "@/lib/voice/useVoiceAssistant";
import { VoiceAutoSubmitController } from "@/lib/voice/voiceAutoSubmit";

export interface AskSubmitOptions {
  source?: "voice" | "text";
}

interface QuestionInputProps {
  onAsk: (question: string, options?: AskSubmitOptions) => void;
  isLoading?: boolean;
}

export const QuestionInput = forwardRef<HTMLInputElement, QuestionInputProps>(
  ({ onAsk, isLoading }, ref) => {
    const [question, setQuestion] = useState("");
    const [hasVoiceInput, setHasVoiceInput] = useState(false);
    const [countdownSeconds, setCountdownSeconds] = useState<number | null>(null);
    const [isAutoSubmittingVoice, setIsAutoSubmittingVoice] = useState(false);

    const lastSyncedFinalRef = useRef("");
    const lastHandledSeqRef = useRef(0);
    const isLoadingRef = useRef(Boolean(isLoading));
    const onAskRef = useRef(onAsk);

    const { language, languageOption, t } = useI18n();

    const {
      stopSpeaking,
      recognitionSupported,
      isListening,
      isRequestingPermission,
      languageChangedWhileListening,
      clearLanguageNotice,
      interimTranscript,
      finalTranscript,
      finalResultSeq,
      recognitionError,
      startListening,
      stopListening,
      cancelListening,
      clearTranscripts,
    } = useVoiceAssistant(language);

    const stopListeningRef = useRef(stopListening);
    const stopSpeakingRef = useRef(stopSpeaking);
    const clearTranscriptsRef = useRef(clearTranscripts);
    const clearLanguageNoticeRef = useRef(clearLanguageNotice);

    useEffect(() => {
      stopListeningRef.current = stopListening;
      stopSpeakingRef.current = stopSpeaking;
      clearTranscriptsRef.current = clearTranscripts;
      clearLanguageNoticeRef.current = clearLanguageNotice;
    }, [stopListening, stopSpeaking, clearTranscripts, clearLanguageNotice]);

    const controllerRef = useRef<VoiceAutoSubmitController | null>(null);
    if (!controllerRef.current) {
      controllerRef.current = new VoiceAutoSubmitController({
        onCountdownChange: (sec) => setCountdownSeconds(sec),
        onAutoSubmit: (finalQuestion) => {
          if (isLoadingRef.current) return;
          setIsAutoSubmittingVoice(true);
          stopListeningRef.current();
          stopSpeakingRef.current();
          clearTranscriptsRef.current();
          clearLanguageNoticeRef.current();
          setHasVoiceInput(false);
          onAskRef.current(finalQuestion, { source: "voice" });
        },
      });
    }

    useEffect(() => {
      isLoadingRef.current = Boolean(isLoading);
      if (!isLoading) {
        setIsAutoSubmittingVoice(false);
      }
    }, [isLoading]);

    useEffect(() => {
      onAskRef.current = onAsk;
    }, [onAsk]);

    // Cleanup timers on unmount or language switch
    useEffect(() => {
      controllerRef.current?.clearTimer();
      return () => {
        controllerRef.current?.clearTimer();
      };
    }, [language]);

    // Pause pending countdown if user begins speaking again (interim speech arrives)
    useEffect(() => {
      if (isListening && interimTranscript) {
        controllerRef.current?.handleInterimSpeech();
      }
    }, [isListening, interimTranscript]);

    // Sync newly finalized speech recognition chunks and (re)start the 4-second inactivity timer
    useEffect(() => {
      if (!finalTranscript) {
        lastSyncedFinalRef.current = "";
        return;
      }
      if (finalResultSeq !== lastHandledSeqRef.current) {
        lastHandledSeqRef.current = finalResultSeq;
        const previous = lastSyncedFinalRef.current;
        const delta =
          previous && finalTranscript.startsWith(previous)
            ? finalTranscript.slice(previous.length).trim()
            : finalTranscript.trim();
        lastSyncedFinalRef.current = finalTranscript;

        if (delta && controllerRef.current) {
          const nextValue = controllerRef.current.handleFinalSegment(delta);
          setQuestion(nextValue);
          setHasVoiceInput(true);
        }
      }
    }, [finalTranscript, finalResultSeq]);

    const displayValue =
      isListening && interimTranscript
        ? question.trim()
          ? `${question.trim()} ${interimTranscript}`
          : interimTranscript
        : question;

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      const textToSubmit = displayValue.trim();
      if (!textToSubmit || isLoading) return;
      controllerRef.current?.clearTimer();
      if (isListening) {
        stopListening();
      }
      stopSpeaking();
      clearTranscripts();
      clearLanguageNotice();
      setHasVoiceInput(false);
      onAsk(textToSubmit, { source: "text" });
    };

    const handleMicClick = () => {
      if (isLoading) return;
      clearLanguageNotice();
      if (isListening || isRequestingPermission) {
        controllerRef.current?.clearTimer();
        stopListening();
        return;
      }
      controllerRef.current?.resetSession();
      clearTranscripts();
      lastSyncedFinalRef.current = "";
      setQuestion("");
      setHasVoiceInput(false);

      startListening({
        continuous: true,
        unsupported: t("ask.voiceUnavailable"),
        permission: t("voiceModal.permissionDenied"),
        noSpeech: t("voiceModal.noSpeechDetected"),
        failed: t("voiceModal.recognitionFailed"),
      });
    };

    const handleCancelVoice = () => {
      controllerRef.current?.cancel();
      cancelListening();
      clearLanguageNotice();
      lastSyncedFinalRef.current = "";
      setQuestion("");
      setHasVoiceInput(false);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const nextVal = e.target.value;
      // Manual editing cancels pending voice auto-submit so the user can edit & submit manually
      controllerRef.current?.handleManualEdit(nextVal);
      setQuestion(nextVal);
      if (!nextVal) {
        setHasVoiceInput(false);
      }
    };

    const showStatusStrip =
      isRequestingPermission ||
      isListening ||
      countdownSeconds !== null ||
      isAutoSubmittingVoice ||
      languageChangedWhileListening ||
      Boolean(recognitionError) ||
      (hasVoiceInput && Boolean(question.trim()) && !isListening);

    return (
      <div
        dir={languageOption.dir}
        className="w-full max-w-4xl mx-auto px-4 sm:px-6 my-6 sm:my-8"
      >
        <form
          onSubmit={handleSubmit}
          className="relative flex items-center gap-1.5 sm:gap-2 bg-cream-50/95 rounded-full border-2 border-gold-500/50 shadow-divine hover:border-gold-500 focus-within:border-gold-600 focus-within:ring-4 focus-within:ring-gold-400/20 transition-all duration-300 p-2 sm:p-2.5"
        >
          {/* Sparkle Icon */}
          <div className="pl-2.5 sm:pl-3.5 pr-1 text-maroon-700 flex-shrink-0">
            <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-maroon-700 fill-maroon-700/20" />
          </div>

          {/* Editable Question Input (live interim + final speech transcription) */}
          <input
            ref={ref}
            type="text"
            dir={languageOption.dir}
            value={displayValue}
            onChange={handleInputChange}
            placeholder={t("ask.placeholder")}
            disabled={isLoading}
            maxLength={500}
            aria-label={t("ask.placeholder")}
            className="w-full min-w-0 bg-transparent px-2 sm:px-3 py-2 text-base sm:text-lg text-maroon-950 placeholder-maroon-900/40 focus:outline-none disabled:opacity-50 font-serif"
          />

          {/* Multilingual Microphone Button (directly starts listening, no greeting) */}
          <button
            type="button"
            onClick={handleMicClick}
            disabled={isLoading}
            data-testid="ask-mic-button"
            aria-pressed={isListening}
            aria-label={
              isListening
                ? t("voiceModal.stopListening")
                : t("voiceModal.startListening")
            }
            title={`${
              isListening
                ? t("voiceModal.stopListening")
                : t("voiceModal.startListening")
            } (${languageOption.nativeName})`}
            className={`flex-shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-full border flex items-center justify-center transition-all duration-200 disabled:opacity-40 ${
              isListening
                ? "bg-red-600 border-red-700 text-white shadow-md animate-pulse"
                : isRequestingPermission
                ? "bg-amber-500 border-amber-600 text-white"
                : recognitionSupported
                ? "bg-gold-100/80 border-gold-500/60 text-maroon-800 hover:bg-gold-200/80 hover:scale-105 active:scale-95"
                : "bg-cream-100 border-gold-400/40 text-maroon-700/70 hover:bg-gold-100/50"
            }`}
          >
            {isListening ? (
              <MicOff className="w-4 h-4 sm:w-5 sm:h-5" />
            ) : (
              <Mic className="w-4 h-4 sm:w-5 sm:h-5" />
            )}
          </button>

          {/* Typed-Question Submit Arrow Button */}
          <button
            type="submit"
            disabled={!displayValue.trim() || isLoading}
            data-testid="ask-submit-button"
            aria-label={t("ask.submit")}
            className="flex-shrink-0 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-maroon-700 to-maroon-900 hover:from-maroon-600 hover:to-maroon-800 text-cream-50 flex items-center justify-center shadow-md disabled:opacity-40 disabled:hover:from-maroon-700 disabled:cursor-not-allowed hover:scale-105 active:scale-95 transition-all duration-200"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin text-gold-300" />
            ) : (
              <ArrowRight className="w-5 h-5 text-gold-200" />
            )}
          </button>
        </form>

        {/* Live Voice Status, 4-Second Countdown Progress & Error Strip */}
        {showStatusStrip && (
          <div
            role="status"
            aria-live="polite"
            className="mt-2.5 px-3 flex flex-col gap-2 text-xs sm:text-sm font-serif"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {isRequestingPermission && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100/90 border border-amber-400/60 text-amber-900">
                    {t("ask.voicePermission")}
                  </span>
                )}

                {isListening && !interimTranscript && countdownSeconds === null && (
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 border border-red-300 text-red-800 font-medium">
                    <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" />
                    <span>{t("voiceModal.listeningStatus")}</span>
                    <span className="text-xs opacity-75">
                      ({languageOption.nativeName} · {languageOption.locale})
                    </span>
                  </span>
                )}

                {isListening && interimTranscript && (
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-300 text-amber-900 font-medium">
                    <span className="w-2 h-2 rounded-full bg-amber-600 animate-pulse" />
                    <span>{t("ask.voiceDetected")}</span>
                  </span>
                )}

                {countdownSeconds !== null && countdownSeconds > 0 && (
                  <span
                    data-testid="ask-voice-countdown"
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-400 text-amber-900 font-medium"
                  >
                    <span>
                      {t("ask.voiceWaitingFinish", { seconds: countdownSeconds })}
                    </span>
                  </span>
                )}

                {isAutoSubmittingVoice && (
                  <span
                    data-testid="ask-voice-sending"
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-maroon-50 border border-maroon-300 text-maroon-900 font-medium"
                  >
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{t("ask.voiceSending")}</span>
                  </span>
                )}

                {!isListening &&
                  countdownSeconds === null &&
                  !isAutoSubmittingVoice &&
                  hasVoiceInput &&
                  question.trim() &&
                  !recognitionError && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-300/70 text-emerald-900">
                      {t("ask.voiceReady")}
                    </span>
                  )}

                {languageChangedWhileListening && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-300 text-amber-900">
                    {t("ask.voiceLanguageSynced", { lang: languageOption.nativeName })}
                  </span>
                )}

                {recognitionError && (
                  <span
                    role="alert"
                    data-testid="ask-voice-error"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 border border-red-300 text-red-800"
                  >
                    {recognitionError}
                  </span>
                )}
              </div>

              {(isListening ||
                countdownSeconds !== null ||
                (hasVoiceInput && question.trim())) && (
                <button
                  type="button"
                  onClick={handleCancelVoice}
                  data-testid="ask-voice-cancel-btn"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-gold-400/50 bg-cream-50/80 text-maroon-800 hover:bg-gold-100/70 text-xs transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{t("ask.voiceClear")}</span>
                </button>
              )}
            </div>

            {countdownSeconds !== null && countdownSeconds > 0 && (
              <div className="w-full h-1.5 rounded-full bg-gold-200/60 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-maroon-700 transition-all duration-500"
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(100, ((4 - countdownSeconds) / 4) * 100 + 25)
                    )}%`,
                  }}
                />
              </div>
            )}
          </div>
        )}
      </div>
    );
  }
);

QuestionInput.displayName = "QuestionInput";
