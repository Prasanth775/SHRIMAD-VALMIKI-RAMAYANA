"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  Volume2,
  Square,
  Pause,
  Play,
  Send,
  RotateCcw,
  X,
  Loader2,
  BookOpen,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nContext";
import { useVoiceAssistant } from "@/lib/voice/useVoiceAssistant";
import {
  extractVoiceAnswerSummary,
  resolveHeaderVoiceQuestion,
  type VoiceBackendResult,
} from "@/lib/voice/header-voice-qa";

export { extractVoiceAnswerSummary };

interface VoiceAssistantModalProps {
  open: boolean;
  onClose: () => void;
}

export const VOICE_SILENCE_AUTO_SUBMIT_MS = 4000;

const FILLER_ONLY_RE = /^(uh+|um+|ah+|er+|hm+|hmm+|oh+|ok+|okay|hello|hi|hey|ఆ+|ఉమ్+|అంటే|ఏమో|హలో)$/i;

/**
 * Returns true if the recognized speech transcript is too short, noisy,
 * or unclear to represent a meaningful Ramayana question.
 */
export function isUnclearVoiceTranscript(raw: string): boolean {
  const cleaned = (raw || "").replace(/[.,!?;:'"(){}\[\]\-–—]/g, " ").trim();
  if (!cleaned) return true;
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  if (words.length === 1) {
    const w = words[0];
    if (w.length < 3 || FILLER_ONLY_RE.test(w)) return true;
  }
  return cleaned.length < 3;
}

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  open,
  onClose,
}) => {
  const { language, languageOption, t } = useI18n();
  const {
    isSpeaking,
    isPaused,
    isLoadingLocalVoice,
    rate,
    setRate,
    statusMessage,
    clearStatus,
    speakWelcome,
    speakText,
    pauseSpeaking,
    resumeSpeaking,
    stopSpeaking,
    recognitionSupported,
    isListening,
    interimTranscript,
    finalTranscript,
    finalResultSeq,
    setFinalTranscript,
    recognitionError,
    startListening,
    stopListening,
    clearTranscripts,
  } = useVoiceAssistant(language);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");
  const [result, setResult] = useState<VoiceBackendResult | null>(null);
  const [history, setHistory] = useState<Array<{ question: string; responseType: string }>>([]);
  const greetedLangRef = useRef<string | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const manualStopRef = useRef(false);
  const hasSpeechInSessionRef = useRef(false);
  const submittedSessionRef = useRef(false);
  const isSubmittingRef = useRef(false);
  const lastSeqRef = useRef(finalResultSeq);

  function clearSilenceTimer() {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }

  // Speak welcome greeting once when modal opens or when language changes during an active session
  useEffect(() => {
    if (!open) {
      greetedLangRef.current = null;
      clearSilenceTimer();
      manualStopRef.current = true;
      stopSpeaking();
      stopListening();
      return;
    }
    if (greetedLangRef.current !== language) {
      greetedLangRef.current = language;
      speakWelcome(t("voiceModal.noVoiceInstalled"));
    }
  }, [open, language, speakWelcome, stopSpeaking, stopListening, t]);

  // Cleanup silence timer on unmount
  useEffect(() => {
    return () => clearSilenceTimer();
  }, []);

  async function submitQuestionText(rawQuestion: string) {
    const q = rawQuestion.trim();
    if (!q || isSubmittingRef.current) return;

    clearSilenceTimer();
    submittedSessionRef.current = true;
    hasSpeechInSessionRef.current = false;
    isSubmittingRef.current = true;

    if (isListening) stopListening();
    stopSpeaking();

    setIsSubmitting(true);
    setApiError("");

    try {
      const resolved = await resolveHeaderVoiceQuestion(
        q,
        language,
        result,
        history
      );
      if (!resolved.ok || !resolved.result) {
        setApiError(resolved.error || t("ask.errorNetwork"));
        return;
      }

      const extracted = resolved.result;
      setResult(extracted);
      setHistory((prev) => [
        ...prev,
        {
          question: q,
          responseType: extracted.phase3Answer?.responseType || "ANSWER",
        },
      ]);

      // Speak the answer aloud in the selected language if voice is available
      if (extracted.spokenSummary) {
        speakText(extracted.spokenSummary, t("voiceModal.noVoiceInstalled"));
      }
    } catch {
      setApiError(t("ask.errorNetwork"));
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  // 4-second silence auto-submit: resets whenever new speech (final or interim) arrives
  useEffect(() => {
    if (!open || !hasSpeechInSessionRef.current || manualStopRef.current || submittedSessionRef.current || isSubmittingRef.current) {
      return;
    }

    const combined = `${finalTranscript} ${interimTranscript}`.trim();
    if (!combined) return;

    if (finalResultSeq !== lastSeqRef.current) {
      lastSeqRef.current = finalResultSeq;
    }

    clearSilenceTimer();
    silenceTimerRef.current = setTimeout(() => {
      silenceTimerRef.current = null;
      if (manualStopRef.current || submittedSessionRef.current || isSubmittingRef.current) {
        return;
      }
      const readyText = (finalTranscript || interimTranscript).trim();
      if (!readyText) return;

      if (isUnclearVoiceTranscript(readyText)) {
        submittedSessionRef.current = true;
        hasSpeechInSessionRef.current = false;
        stopListening();
        setApiError(
          language === "te"
            ? "మీ ప్రశ్న స్పష్టంగా వినిపించలేదు. దయచేసి మళ్లీ అడగండి."
            : "Could not clearly understand your question. Please click Start Listening and repeat your question."
        );
        return;
      }

      void submitQuestionText(readyText);
    }, VOICE_SILENCE_AUTO_SUBMIT_MS);

    return () => clearSilenceTimer();
  }, [open, isListening, finalTranscript, interimTranscript, finalResultSeq]);

  if (!open) return null;

  function handleClose() {
    clearSilenceTimer();
    manualStopRef.current = true;
    hasSpeechInSessionRef.current = false;
    stopSpeaking();
    stopListening();
    onClose();
  }

  function handleMicToggle() {
    if (isListening) {
      manualStopRef.current = true;
      hasSpeechInSessionRef.current = false;
      clearSilenceTimer();
      stopListening();
    } else {
      setApiError("");
      clearSilenceTimer();
      clearTranscripts();
      manualStopRef.current = false;
      submittedSessionRef.current = false;
      hasSpeechInSessionRef.current = true;
      startListening({
        unsupported: t("voiceModal.unsupportedBrowser"),
        permission: t("voiceModal.permissionDenied"),
        noSpeech: t("voiceModal.noSpeechDetected"),
        failed: t("voiceModal.recognitionFailed"),
        continuous: true,
      });
    }
  }

  async function handleSubmitQuestion(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const q = (finalTranscript || interimTranscript).trim();
    if (!q || isSubmittingRef.current) return;
    if (isUnclearVoiceTranscript(q)) {
      setApiError("Could not clearly understand your question. Please repeat or type a clearer Ramayana question.");
      return;
    }
    await submitQuestionText(q);
  }

  function handleAskAnother() {
    clearSilenceTimer();
    manualStopRef.current = true;
    hasSpeechInSessionRef.current = false;
    submittedSessionRef.current = false;
    stopSpeaking();
    stopListening();
    clearTranscripts();
    setResult(null);
    setApiError("");
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("voiceModal.title")}
      className="fixed inset-0 z-50 bg-maroon-950/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="max-w-2xl w-full rounded-3xl bg-[#FFFDF7] dark:bg-[#1E1613] border-2 border-[#B89550]/75 shadow-2xl overflow-hidden my-6 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-[#FAF5E9] dark:bg-[#261B17] border-b border-[#B89550]/35 flex items-center justify-between gap-3">
          <div>
            <p className="font-cinzel text-[11px] font-bold uppercase tracking-widest text-[#8C6A18] dark:text-[#E5C55D]">
              {t("header.brand")}
            </p>
            <h2 className="font-cinzel text-lg sm:text-xl font-bold text-maroon-900 dark:text-[#F5EFE4]">
              {t("voiceModal.title")}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-[#FFFDF7] dark:bg-[#1E1613] border border-[#B89550]/45 text-xs font-serif font-semibold text-maroon-900 dark:text-[#F5EFE4]">
              {languageOption.nativeName} ({languageOption.locale})
            </span>
            <button
              type="button"
              onClick={handleClose}
              aria-label={t("daily.close")}
              className="p-1.5 rounded-xl text-maroon-800 dark:text-[#D7CBB8] hover:bg-[#FFFDF7] dark:hover:bg-[#1E1613]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Conversation Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Welcome Greeting Card */}
          <div className="rounded-2xl bg-[#FAF5E9]/80 dark:bg-[#261B17] border border-[#B89550]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="font-serif text-sm sm:text-base text-maroon-950 dark:text-[#F5EFE4] leading-relaxed">
              {languageOption.voiceGreeting}
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="inline-flex items-center gap-1 rounded-full bg-[#FFFDF7] dark:bg-[#1E1613] border border-[#B89550]/35 px-2 py-1 text-[11px] font-cinzel">
                {[0.8, 0.95, 1.15].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setRate(spd)}
                    aria-label={`Voice speed ${spd}x`}
                    className={`px-2 py-0.5 rounded-full font-bold transition-colors ${
                      Math.abs(rate - spd) < 0.05
                        ? "bg-[#B89550] text-[#FFFDF7]"
                        : "text-maroon-900/75 dark:text-[#F5EFE4]/75 hover:text-maroon-950"
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => speakWelcome(t("voiceModal.noVoiceInstalled"))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFFDF7] dark:bg-[#1E1613] border border-[#B89550]/45 text-xs font-cinzel font-bold text-maroon-900 dark:text-[#F5EFE4]"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#8C6A18] dark:text-[#E5C55D]" />
                <span>{t("voiceModal.replayGreeting")}</span>
              </button>
              {isLoadingLocalVoice && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF5E9] border border-[#B89550]/45 text-xs font-serif text-[#8C6A18]">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>{language === "te" ? "వాయిస్ లోడ్ అవుతోంది..." : "Loading voice..."}</span>
                </span>
              )}
              {isSpeaking && (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  aria-label={t("voiceModal.stopSpeaking")}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#B89550] text-[#FFFDF7] text-xs font-cinzel font-bold"
                >
                  <Square className="w-3 h-3" />
                  <span>{t("voiceModal.stopSpeaking")}</span>
                </button>
              )}
            </div>
          </div>

          {statusMessage && (
            <div
              role="status"
              className="rounded-xl bg-[#FAF5E9] dark:bg-[#261B17] border border-[#B89550]/40 px-4 py-2.5 flex items-center justify-between gap-2 text-xs font-serif text-maroon-900 dark:text-[#F5EFE4]"
            >
              <span>{statusMessage}</span>
              <button type="button" onClick={clearStatus} className="text-[#8C6A18] font-bold">
                {t("daily.close")}
              </button>
            </div>
          )}

          {/* Microphone & Text Input Form */}
          <form onSubmit={handleSubmitQuestion} className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleMicToggle}
                disabled={isSubmitting}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-cinzel text-xs font-bold shadow-xs transition-all ${
                  isListening
                    ? "bg-red-700 hover:bg-red-800 text-white"
                    : "bg-[#B89550] hover:bg-[#9F7E3D] text-[#FFFDF7]"
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="w-4 h-4" />
                    <span>{t("voiceModal.stopListening")}</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" />
                    <span>{t("voiceModal.startListening")}</span>
                  </>
                )}
              </button>

              {isListening && (
                <span className="text-xs font-serif text-[#8C6A18] dark:text-[#E5C55D] animate-pulse">
                  {t("voiceModal.listeningStatus")}
                </span>
              )}
            </div>

            {!recognitionSupported && (
              <p className="text-xs font-serif text-maroon-800/80 dark:text-[#D7CBB8]">
                {t("voiceModal.unsupportedBrowser")}
              </p>
            )}

            {recognitionError && (
              <p className="text-xs font-serif text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl px-3 py-2">
                {recognitionError}
              </p>
            )}

            {interimTranscript && (
              <div className="rounded-xl bg-[#FAF5E9]/70 dark:bg-[#261B17] border border-[#B89550]/30 px-4 py-2 text-xs font-serif text-maroon-800 dark:text-[#D7CBB8]">
                <strong className="uppercase tracking-wider text-[10px] block text-[#8C6A18] dark:text-[#E5C55D]">
                  {t("voiceModal.liveTranscript")}
                </strong>
                <span>{interimTranscript}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={finalTranscript}
                onChange={(e) => {
                  clearSilenceTimer();
                  hasSpeechInSessionRef.current = false;
                  setFinalTranscript(e.target.value);
                }}
                placeholder={t("voiceModal.textFallbackPlaceholder")}
                aria-label={t("voiceModal.recognizedQuestion")}
                disabled={isSubmitting}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#FFFDF7] dark:bg-[#140F0D] border border-[#B89550]/45 text-sm font-serif text-maroon-950 dark:text-[#F5EFE4] focus:outline-none focus:border-[#B89550]"
              />
              <button
                type="submit"
                disabled={isSubmitting || !(finalTranscript || interimTranscript).trim()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-maroon-800 hover:bg-maroon-900 text-[#FFFDF7] font-cinzel text-xs font-bold disabled:opacity-45 transition-colors"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t("voiceModal.processing")}</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>{t("voiceModal.submitQuestion")}</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {apiError && (
            <div className="rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-300 dark:border-red-800 px-4 py-3 text-xs font-serif text-red-800 dark:text-red-300">
              {apiError}
            </div>
          )}

          {/* Backend Answer Display */}
          {result && (
            <section className="rounded-2xl bg-[#FAF5E9]/70 dark:bg-[#261B17] border border-[#B89550]/45 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#B89550]/25 pb-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#B89550]" />
                  <span className="font-cinzel text-xs font-bold uppercase tracking-wider text-maroon-900 dark:text-[#F5EFE4]">
                    {t("voiceModal.sourceVerified")}
                  </span>
                </div>

                {/* Speech Controls for Answer */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      speakText(result.spokenSummary, t("voiceModal.noVoiceInstalled"))
                    }
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#B89550] text-[#FFFDF7] text-[11px] font-cinzel font-bold"
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>{t("voiceModal.speakAnswer")}</span>
                  </button>
                  {isSpeaking && !isPaused && (
                    <button
                      type="button"
                      onClick={pauseSpeaking}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFDF7] dark:bg-[#1E1613] border border-[#B89550]/45 text-[11px] font-cinzel font-bold text-maroon-900 dark:text-[#F5EFE4]"
                    >
                      <Pause className="w-3 h-3" />
                      <span>{t("voiceModal.pauseSpeech")}</span>
                    </button>
                  )}
                  {isSpeaking && isPaused && (
                    <button
                      type="button"
                      onClick={resumeSpeaking}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFDF7] dark:bg-[#1E1613] border border-[#B89550]/45 text-[11px] font-cinzel font-bold text-maroon-900 dark:text-[#F5EFE4]"
                    >
                      <Play className="w-3 h-3" />
                      <span>{t("voiceModal.resumeSpeech")}</span>
                    </button>
                  )}
                  {isLoadingLocalVoice && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF5E9] border border-[#B89550]/45 text-xs font-serif text-[#8C6A18]">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>{language === "te" ? "వాయిస్ లోడ్ అవుతోంది..." : "Loading voice..."}</span>
                </span>
              )}
              {isSpeaking && (
                    <button
                      type="button"
                      onClick={stopSpeaking}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFDF7] dark:bg-[#1E1613] border border-[#B89550]/45 text-[11px] font-cinzel font-bold text-maroon-900 dark:text-[#F5EFE4]"
                    >
                      <Square className="w-3 h-3" />
                      <span>{t("voiceModal.stopSpeaking")}</span>
                    </button>
                  )}
                </div>
              </div>

              {result.citations.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {result.citations.map((c) => (
                    <span
                      key={c}
                      className="px-2.5 py-0.5 rounded-full bg-[#FFFDF7] dark:bg-[#1E1613] border border-[#B89550]/40 font-cinzel text-[11px] font-bold text-[#8C6A18] dark:text-[#E5C55D]"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              )}

              {result.sanskrit && (
                <div className="rounded-xl bg-[#FFFDF7] dark:bg-[#1E1613] border border-[#B89550]/30 p-3.5">
                  <p className="font-sanskrit text-sm sm:text-base text-maroon-950 dark:text-[#F5EFE4] whitespace-pre-line leading-relaxed">
                    {result.sanskrit}
                  </p>
                </div>
              )}

              {language !== "en" && language !== "te" && (
                <p className="text-[11px] font-serif italic text-[#8C6A18] dark:text-[#E5C55D]">
                  {t("voiceModal.translationDisclaimer")}
                </p>
              )}

              {result.translation && (
                <p className="font-serif text-sm text-maroon-900 dark:text-[#F5EFE4] leading-relaxed">
                  {result.translation}
                </p>
              )}

              <p className="font-serif text-sm text-maroon-950/90 dark:text-[#D7CBB8] leading-relaxed whitespace-pre-line">
                {result.spokenSummary}
              </p>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleAskAnother}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFFDF7] dark:bg-[#1E1613] border border-[#B89550]/50 text-xs font-cinzel font-bold text-maroon-900 dark:text-[#F5EFE4] hover:bg-[#F3E9D2]"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#8C6A18]" />
                  <span>{t("voiceModal.askAnother")}</span>
                </button>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
