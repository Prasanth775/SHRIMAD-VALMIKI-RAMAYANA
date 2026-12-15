"use client";

import React, { useState } from "react";
import { RamayanaAnswer } from "@/lib/validation";
import { BookOpen, Sparkles, Scroll, HeartHandshake, Check, Copy, ArrowLeft, ShieldAlert, CheckCircle2, BookmarkCheck, FileText } from "lucide-react";

interface AnswerSectionProps {
  answer: RamayanaAnswer;
  onAskAnother?: () => void;
}

export const AnswerSection: React.FC<AnswerSectionProps> = ({ answer, onAskAnother }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const fullText = `SHRIMAD VALMIKI RAMAYANA GPT — COMPREHENSIVE SCRIPTURAL GUIDANCE
======================================================================
A. UNDERSTANDING THE QUESTION:
${answer.sectionA_Understanding || answer.question}

B. RELEVANT RAMAYANA STORY:
${answer.sectionB_Story || answer.story}

C. ORIGINAL SANSKRIT SHLOKA:
${answer.sectionC_SanskritShloka || answer.sloka}

D. SHLOKA TRANSLITERATION (IAST):
${answer.sectionD_Transliteration || ""}

E. SHLOKA MEANING:
[English]: ${answer.sectionE_MeaningEnglish || answer.slokaMeaning}
[తెలుగు తాత్పర్యం]: ${answer.sectionE_MeaningTelugu || answer.teluguMeaning || ""}

F. LIFE LESSON:
${answer.sectionF_LifeLesson || answer.lifeLesson}

G. PRACTICAL APPLICATION:
${(answer.sectionG_PracticalApplication || answer.practicalSteps || []).map((step, idx) => `${idx + 1}. ${step}`).join("\n")}

H. SOURCE REFERENCE:
${answer.sectionH_SourceReference || answer.sources.join(" • ")}
======================================================================`;

    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (answer.isFallback) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 my-10">
        <div className="bg-cream-100 rounded-3xl p-8 border-2 border-amber-600/30 text-center shadow-divine">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-amber-100 border border-amber-400 flex items-center justify-center text-3xl">
            🪷
          </div>
          <h3 className="font-cinzel text-xl font-bold text-maroon-900 mb-2">
            Authentic Scriptural Boundary Notice
          </h3>
          <p className="font-serif text-lg text-maroon-800 leading-relaxed mb-6">
            {answer.slokaMeaning}
          </p>
          <div className="text-left bg-white/70 p-5 rounded-2xl border border-amber-400/30 mb-6 text-sm text-maroon-950 font-serif space-y-2">
            <p className="font-bold text-maroon-900">General Ethical Guidance:</p>
            <p>{answer.lifeLesson}</p>
          </div>
          <p className="text-xs text-maroon-700/80 mb-6">
            Valmiki Ramayana GPT answers questions exclusively using verified incidents from the Seven Kandas. When an exact incident is unavailable, we refuse to hallucinate scripture.
          </p>
          {onAskAnother && (
            <button
              onClick={onAskAnother}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-maroon-800 hover:bg-maroon-900 text-cream-50 font-serif font-medium text-sm transition-colors shadow"
            >
              <ArrowLeft className="w-4 h-4" />
              Ask Another Question
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 my-10 animate-fadeIn">
      {/* Sacred Parchment Card */}
      <div className="relative rounded-3xl bg-cream-50 border-2 border-gold-500/50 shadow-divine overflow-hidden">
        {/* Top Regal Header Banner */}
        <div className="bg-gradient-to-r from-maroon-900 via-maroon-800 to-maroon-900 px-6 sm:px-8 py-5 text-cream-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-gold-500">
          <div>
            <div className="flex items-center gap-2 text-gold-300 text-xs font-semibold uppercase tracking-wider mb-1">
              <Scroll className="w-4 h-4 text-gold-400" />
              <span>Valmiki Ramayana Scripture &amp; Life Guidance</span>
              {answer.groupName && (
                <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-gold-500/20 text-gold-300 text-[10px] border border-gold-400/30">
                  {answer.groupName}
                </span>
              )}
            </div>
            <h2 className="font-cinzel text-xl sm:text-2xl font-bold tracking-wide text-cream-50">
              {answer.categoryName ? `${answer.categoryName}` : answer.question}
            </h2>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-cream-50/10 hover:bg-cream-50/20 text-cream-100 text-xs font-medium border border-gold-400/40 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-gold-300" />}
              <span>{copied ? "Copied All" : "Copy Guidance"}</span>
            </button>
            {onAskAnother && (
              <button
                onClick={onAskAnother}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gold-500 hover:bg-gold-600 text-maroon-950 text-xs font-bold transition-colors shadow"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>New Question</span>
              </button>
            )}
          </div>
        </div>

        {/* Canonical Reference Badges */}
        <div className="px-6 sm:px-8 py-4 bg-cream-100/90 border-b border-gold-500/20 flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-maroon-800/10 border border-maroon-700/30 text-maroon-900 font-cinzel text-xs font-bold">
            <BookOpen className="w-3.5 h-3.5 text-maroon-700" />
            <span>Kanda: {answer.kanda}</span>
          </div>

          {answer.sarga && answer.sarga !== "N/A" && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-500/15 border border-gold-600/40 text-maroon-900 font-cinzel text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-gold-700" />
              <span>{answer.sarga}</span>
            </div>
          )}

          {answer.categoryId && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-600/40 text-amber-950 font-mono text-xs font-bold">
              <span>{answer.categoryId}</span>
            </div>
          )}

          {answer.sources && answer.sources.length > 0 && (
            <div className="text-xs text-maroon-800/70 font-sans ml-auto">
              {answer.sources[0]}
            </div>
          )}
        </div>

        {/* Gap Notice */}
        {answer.isGap && (
          <div className="mx-6 sm:mx-8 mt-6 p-4 rounded-2xl bg-amber-50 border border-amber-400 text-amber-950 flex items-start gap-3 text-sm">
            <ShieldAlert className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold mb-1">Authentic Scriptural Boundary Acknowledgment</p>
              <p className="text-xs text-amber-900 leading-relaxed">
                This life problem is recognized in our 75-category taxonomy. Rather than fabricating or forcing an unverified story, we transparently acknowledge that our current index lacks an individually verified narrative for this specific scenario.
              </p>
            </div>
          </div>
        )}

        {/* Main Content Body: Mandatory 8 Sections (A through H) */}
        <div className="p-6 sm:p-8 space-y-8">
          
          {/* Direct Answer Highlight for Factual & Story Inquiries */}
          {answer.directAnswer && (
            <div className="rounded-2xl bg-gradient-to-r from-amber-50 via-cream-100 to-amber-50 border-2 border-amber-600/40 p-5 sm:p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-5 h-5 text-amber-700" />
                <h3 className="font-cinzel text-sm sm:text-base font-bold text-maroon-900 uppercase tracking-wider">
                  Direct Scriptural Answer
                </h3>
              </div>
              <p className="font-serif text-base sm:text-lg font-semibold text-maroon-950 leading-relaxed whitespace-pre-line">
                {answer.directAnswer}
              </p>
            </div>
          )}

          {/* Section A: Understanding the User's Question */}
          <div className="rounded-2xl bg-cream-100/50 border border-gold-500/30 p-5 sm:p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2.5 h-2.5 rounded-full bg-gold-600" />
              <h3 className="font-cinzel text-sm sm:text-base font-bold text-maroon-900 uppercase tracking-wider">
                A. Understanding the User&apos;s Question
              </h3>
            </div>
            <p className="font-serif text-base sm:text-lg text-maroon-950 leading-relaxed">
              {answer.sectionA_Understanding || answer.question}
            </p>
          </div>

          {/* Section B: Relevant Ramayana Story (~140 words) */}
          <div className="rounded-2xl bg-white/80 border border-gold-500/30 p-5 sm:p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <BookOpen className="w-4 h-4 text-maroon-700" />
              <h3 className="font-cinzel text-sm sm:text-base font-bold text-maroon-900 uppercase tracking-wider">
                B. Relevant Ramayana Story
              </h3>
            </div>
            <p className="font-serif text-base sm:text-lg text-maroon-950 leading-relaxed whitespace-pre-line">
              {answer.sectionB_Story || answer.story}
            </p>
          </div>

          {/* Section C & D: Sanskrit Shloka and Transliteration */}
          <div className="rounded-2xl bg-cream-100/70 border border-gold-500/40 p-5 sm:p-6 shadow-inner space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-lg text-gold-600">🕉️</span>
              <h3 className="font-cinzel text-sm sm:text-base font-bold text-maroon-900 uppercase tracking-wider">
                C. Original Sanskrit Shloka &amp; D. Transliteration
              </h3>
            </div>

            {/* Original Sanskrit Shloka */}
            <div className="bg-white/70 p-4 rounded-xl border border-gold-500/30">
              <p className="text-[10px] uppercase font-bold tracking-wider text-maroon-700 mb-1">
                Original Sanskrit Shloka (Devanagari):
              </p>
              <div className="font-sanskrit text-lg sm:text-xl text-maroon-950 leading-relaxed font-semibold whitespace-pre-line tracking-wide">
                {answer.sectionC_SanskritShloka || answer.sloka.split("\n\n[IAST]:")[0]}
              </div>
            </div>

            {/* IAST Transliteration */}
            {(answer.sectionD_Transliteration || answer.sloka.includes("[IAST]:")) && (
              <div className="bg-cream-50/80 p-3.5 rounded-xl border border-gold-400/20">
                <p className="text-[10px] uppercase font-bold tracking-wider text-maroon-700 mb-1">
                  IAST Transliteration:
                </p>
                <p className="font-mono text-sm text-maroon-900 italic">
                  {answer.sectionD_Transliteration || answer.sloka.split("[IAST]:")[1]?.trim() || ""}
                </p>
              </div>
            )}
          </div>

          {/* Section E: Shloka Meaning (English + Simple Telugu) */}
          <div className="rounded-2xl bg-white/70 border border-gold-500/30 p-5 sm:p-6 space-y-4 shadow-sm">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-maroon-700" />
              <h3 className="font-cinzel text-sm sm:text-base font-bold text-maroon-900 uppercase tracking-wider">
                E. Shloka Meaning (English &amp; Telugu)
              </h3>
            </div>

            <div>
              <p className="text-[11px] uppercase font-bold tracking-wider text-maroon-800 mb-1">
                English Translation:
              </p>
              <p className="font-serif text-base sm:text-lg text-maroon-950 italic pl-3 border-l-2 border-gold-600">
                &ldquo;{answer.sectionE_MeaningEnglish || answer.slokaMeaning}&rdquo;
              </p>
            </div>

            {(answer.sectionE_MeaningTelugu || answer.teluguMeaning) && (
              <div className="pt-2">
                <p className="text-[11px] uppercase font-bold tracking-wider text-maroon-800 mb-1">
                  తెలుగు తాత్పర్యం (Telugu Meaning):
                </p>
                <p className="font-serif text-base sm:text-lg text-maroon-950 pl-3 border-l-2 border-maroon-700 leading-relaxed">
                  {answer.sectionE_MeaningTelugu || answer.teluguMeaning}
                </p>
              </div>
            )}
          </div>

          {/* Section F: Life Lesson (~50 words) */}
          <div className="rounded-2xl bg-gradient-to-br from-cream-100 to-gold-400/20 border-2 border-gold-500/60 p-5 sm:p-6 shadow-md">
            <div className="flex items-center gap-2 mb-3">
              <HeartHandshake className="w-5 h-5 text-maroon-800" />
              <h3 className="font-cinzel text-sm sm:text-base font-bold text-maroon-900 uppercase tracking-wider">
                F. Life Lesson
              </h3>
            </div>
            <p className="font-serif text-base sm:text-lg text-maroon-950 font-medium leading-relaxed">
              {answer.sectionF_LifeLesson || answer.lifeLesson}
            </p>
          </div>

          {/* Section G: Practical Application */}
          <div className="rounded-2xl bg-cream-50 border border-gold-500/40 p-5 sm:p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-700" />
              <h3 className="font-cinzel text-sm sm:text-base font-bold text-maroon-900 uppercase tracking-wider">
                G. Practical Application (Modern Action Steps)
              </h3>
            </div>
            <p className="text-xs text-maroon-700/80 mb-3 italic">
              Note: Practical modern reflections are derived from eternal principles and offered for daily life application, clearly separated from historical scripture.
            </p>
            <ul className="space-y-2.5">
              {(answer.sectionG_PracticalApplication || answer.practicalSteps || []).map((step, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm sm:text-base text-maroon-950 font-serif">
                  <span className="font-bold text-gold-700 mt-0.5">•</span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Section H: Source Reference */}
          <div className="rounded-2xl bg-cream-100/60 border border-gold-500/30 p-4 sm:p-5 flex items-start gap-3">
            <BookmarkCheck className="w-5 h-5 text-maroon-800 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-xs uppercase font-bold tracking-wider text-maroon-800 mb-0.5">
                H. Verified Source Reference
              </p>
              <p className="text-sm text-maroon-950 font-serif">
                {answer.sectionH_SourceReference || answer.sources.join(" • ")}
              </p>
            </div>
          </div>

          {/* Section I: Grounding & Relevance Explanation */}
          {answer.sectionI_RelevanceExplanation && (
            <div className="rounded-2xl bg-white/70 border border-gold-500/20 p-4 sm:p-5 flex items-start gap-3 text-xs text-maroon-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0 mt-0.5" />
              <div>
                <p className="uppercase font-bold tracking-wider text-maroon-800 mb-0.5 text-[11px]">
                  I. Grounding &amp; Relevance Explanation
                </p>
                <p className="font-serif leading-relaxed text-maroon-950">
                  {answer.sectionI_RelevanceExplanation}
                </p>
              </div>
            </div>
          )}

          {/* Multi-Problem Companion Incidents */}
          {answer.multiProblemIncidents && answer.multiProblemIncidents.length > 0 && (
            <div className="pt-6 border-t border-gold-500/30">
              <h4 className="font-cinzel text-base font-bold text-maroon-900 mb-4">
                Additional Ramayana Guidance for Companion Question
              </h4>
              <div className="space-y-4">
                {answer.multiProblemIncidents.map((sec, idx) => (
                  <div key={idx} className="p-4 bg-white/70 rounded-2xl border border-gold-500/30">
                    <p className="font-bold text-maroon-900 text-sm mb-1">{sec.categoryName} ({sec.kanda} {sec.sarga})</p>
                    <p className="text-sm text-maroon-950 font-serif mb-2">{sec.story}</p>
                    <p className="text-xs text-maroon-800 italic">Lesson: {sec.lifeLesson}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </section>
  );
};
