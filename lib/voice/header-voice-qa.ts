import type { Phase3Answer } from "../phase3/types";
import type { RamayanaAnswer } from "../validation";
import { resolveLocalAnswerTranslation } from "../translation/answerTranslator";
import type { SupportedLanguage } from "../i18n/languages";
import {
  buildNormalizedVoiceSearchQuery,
  buildTeluguCharacterSentence,
  buildTeluguFollowUpResponse,
  detectTeluguFollowUpIntent,
  detectTeluguOrTeluglish,
  extractTeluguCharacterQuery,
} from "./telugu-voice-nlp";

export interface VoiceBackendResult {
  question: string;
  phase3Answer: Phase3Answer | null;
  answer: RamayanaAnswer | null;
  characterProfile?: any | null;
  spokenSummary: string;
  citations: string[];
  sanskrit: string;
  translation: string;
  lifeLesson: string;
}

export interface HeaderVoiceFetchers {
  ask: (body: {
    question: string;
    conversationHistory?: Array<{ question: string; responseType: string }>;
    previousPhase3Answer?: Phase3Answer;
    preferredLanguage?: string;
  }) => Promise<{ ok: boolean; data: any }>;
  character: (name: string) => Promise<{ ok: boolean; data: any }>;
  incidents: (query: string) => Promise<{ ok: boolean; data: any }>;
}

const defaultFetchers: HeaderVoiceFetchers = {
  async ask(body) {
    const res = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return { ok: res.ok, data };
  },
  async character(name) {
    const res = await fetch(`/api/characters?name=${encodeURIComponent(name)}`);
    const data = await res.json();
    return { ok: res.ok, data };
  },
  async incidents(query) {
    const res = await fetch(`/api/incidents?q=${encodeURIComponent(query)}`);
    const data = await res.json();
    return { ok: res.ok, data };
  },
};

export function extractVoiceAnswerSummary(
  data: any,
  question: string,
  language: string = "en"
): VoiceBackendResult {
  const p3: Phase3Answer | null = data?.phase3Answer || null;
  const legacy: RamayanaAnswer | null = data?.answer || null;
  const useTelugu = language === "te" || detectTeluguOrTeluglish(question);

  if (p3) {
    const primaryCard = p3.relevantIncidents?.[0];
    const citations =
      p3.relevantIncidents && p3.relevantIncidents.length > 0
        ? p3.relevantIncidents
            .map((inc) =>
              [inc.kandaName, inc.sargaNumber ? `Sarga ${inc.sargaNumber}` : "", inc.exactShlokaRef]
                .filter(Boolean)
                .join(" · ")
            )
            .filter(Boolean)
        : legacy?.sources && legacy.sources.length > 0
        ? legacy.sources
        : [legacy?.kanda, legacy?.sarga ? `Sarga ${legacy.sarga}` : ""]
            .filter((x): x is string => Boolean(x))
            .slice(0, 1);

    const sanskrit =
      primaryCard?.originalSanskritShloka || legacy?.sectionC_SanskritShloka || "";

    if (useTelugu) {
      const teTranslated = resolveLocalAnswerTranslation(p3, "te" as SupportedLanguage);
      const teCard = teTranslated.incidents?.[0];
      const teUnavailable = (val?: string) =>
        !val || /అందుబాటులో లేదు|translation not available/i.test(val);

      const teStory = !teUnavailable(teCard?.completeRelevantStory)
        ? teCard!.completeRelevantStory
        : "";
      const tePrinciple = !teUnavailable(teCard?.scripturalPrinciple)
        ? teCard!.scripturalPrinciple
        : !teUnavailable(teTranslated.finalGuidance?.mostImportantLesson)
        ? teTranslated.finalGuidance!.mostImportantLesson
        : "";
      const teStep =
        teCard?.modernPracticalSteps?.[0] && !teUnavailable(teCard.modernPracticalSteps[0])
          ? teCard.modernPracticalSteps[0]
          : teTranslated.finalGuidance?.teluguSummary || "";
      const teMeaning =
        teCard?.shlokaMeaningAvailableInTarget && !teUnavailable(teCard?.shlokaMeaning)
          ? teCard!.shlokaMeaning
          : primaryCard?.teluguMeaningStatus === "Available (Verified)" && primaryCard.teluguMeaning
          ? primaryCard.teluguMeaning
          : "";

      const teExplanation =
        (p3.responseType === "CLARIFICATION" &&
          "దయచేసి మీ ప్రశ్నను కొంచెం స్పష్టంగా లేదా మరికొంత వివరంగా అడగండి.") ||
        (p3.responseType === "NO_MATCH" && !teStory &&
          "ఈ ప్రశ్నకు వాల్మీకి రామాయణంలో నేరుగా సరిపోలే సంఘటన దొరకలేదు. దయచేసి మరొక రామాయణ పాత్ర లేదా సందర్భం గురించి అడగండి.") ||
        teStory ||
        teTranslated.finalGuidance?.teluguSummary ||
        "";

      const teLesson =
        p3.responseType === "FOLLOW_UP" || p3.responseType === "CLARIFICATION"
          ? ""
          : tePrinciple || teStep || "";

      if (teExplanation || teLesson) {
        return {
          question,
          phase3Answer: p3,
          answer: legacy,
          spokenSummary: [teExplanation, teLesson].filter(Boolean).join(" "),
          citations,
          sanskrit,
          translation: teMeaning,
          lifeLesson: teLesson,
        };
      }
    }

    const translation =
      primaryCard?.teluguMeaningStatus === "Available (Verified)" && primaryCard.teluguMeaning
        ? primaryCard.teluguMeaning
        : primaryCard?.englishMeaningStatus === "Available (Verified)" && primaryCard.englishMeaning
        ? primaryCard.englishMeaning
        : legacy?.slokaMeaning || legacy?.teluguMeaning || "";

    const explanation =
      (p3.responseType === "FOLLOW_UP" && p3.followUpAnswer?.replyText) ||
      (p3.responseType === "CLARIFICATION" && p3.clarificationQuestion) ||
      primaryCard?.whatActuallyHappened ||
      primaryCard?.completeRelevantStory ||
      legacy?.directAnswer ||
      legacy?.story ||
      p3.finalGuidance?.scripturalBasis ||
      p3.generalGuidanceFallback?.notice ||
      p3.noMatchMessage ||
      "";

    const lifeLesson =
      p3.responseType === "FOLLOW_UP" || p3.responseType === "CLARIFICATION"
        ? ""
        : primaryCard?.practicalLifeLesson ||
          primaryCard?.practicalSolutionGuidance?.modernPracticalSteps?.[0] ||
          p3.finalGuidance?.modernPracticalSuggestions?.[0] ||
          p3.finalGuidance?.mostImportantLesson ||
          p3.generalGuidanceFallback?.steps?.[0] ||
          legacy?.lifeLesson ||
          "";

    const spokenSummary = [explanation, lifeLesson].filter(Boolean).join(" ");

    return {
      question,
      phase3Answer: p3,
      answer: legacy,
      spokenSummary,
      citations,
      sanskrit,
      translation,
      lifeLesson,
    };
  }

  if (legacy) {
    const citations =
      legacy.sources && legacy.sources.length > 0
        ? legacy.sources
        : [legacy.kanda, legacy.sarga ? `Sarga ${legacy.sarga}` : "", legacy.sloka]
            .filter((x): x is string => Boolean(x))
            .slice(0, 1);
    const sanskrit = legacy.sectionC_SanskritShloka || "";
    const translation = legacy.slokaMeaning || legacy.teluguMeaning || "";
    const explanation = legacy.story || legacy.directAnswer || "";
    const lifeLesson = legacy.lifeLesson || "";
    const spokenSummary = [explanation, lifeLesson].filter(Boolean).join(" ");

    return {
      question,
      phase3Answer: null,
      answer: legacy,
      spokenSummary,
      citations,
      sanskrit,
      translation,
      lifeLesson,
    };
  }

  return {
    question,
    phase3Answer: null,
    answer: null,
    spokenSummary: data?.error || "",
    citations: [],
    sanskrit: "",
    translation: "",
    lifeLesson: "",
  };
}

/**
 * Extracts a Ramayana character name from biographical questions like
 * "Who is Lord Rama?", "Who was Hanuman?", "Tell me about Sita Devi."
 */
export function extractCharacterBioQuery(question: string): string | null {
  const teluguChar = extractTeluguCharacterQuery(question);
  if (teluguChar) return teluguChar;

  const q = (question || "").trim();
  const m = q.match(
    /^(?:who\s+(?:is|was)|tell\s+me\s+about|explain\s+about|describe)\s+(?:lord|shri|sri|devi|mata|king|sage|prince|queen|bhagavan)?\s*([a-zA-Z]+(?:\s+[a-zA-Z]+)?)/i
  );
  if (!m) return null;
  const candidate = m[1]
    .replace(/\b(?:devi|ji|maharaj|prabhu|swami)\b/gi, "")
    .trim();
  if (!candidate || /^(dharma|karma|ramayana|exile|forest|war|lanka)$/i.test(candidate)) {
    return null;
  }
  return candidate;
}

function sanitizeFactualSentence(text: string): string {
  return (text || "")
    .replace(/\s+/g, " ")
    .replace(/\.+$/, "")
    .trim();
}

function buildCharacterVoiceResult(
  question: string,
  profile: any,
  useTelugu: boolean = false
): VoiceBackendResult {
  if (useTelugu) {
    const citations: string[] = Array.isArray(profile.relatedEvents)
      ? profile.relatedEvents
          .slice(0, 1)
          .map((ev: any) =>
            [ev.kanda, ev.sarga ? `Sarga ${ev.sarga}` : "", ev.shlokaRef]
              .filter(Boolean)
              .join(" · ")
          )
          .filter(Boolean)
      : [];
    return {
      question,
      phase3Answer: null,
      answer: null,
      characterProfile: profile,
      spokenSummary: buildTeluguCharacterSentence(profile),
      citations,
      sanskrit: "",
      translation: "",
      lifeLesson: "",
    };
  }

  const name = sanitizeFactualSentence(profile.name || "This character");
  const rawRole = sanitizeFactualSentence(profile.role || "");
  const roleText =
    rawRole && !/not specified|unknown/i.test(rawRole)
      ? rawRole.charAt(0).toLowerCase() + rawRole.slice(1)
      : "an important figure in Shrimad Valmiki Ramayana";

  // Include at most primary verified family link if not already mentioned in roleText
  const rels = Array.isArray(profile.familyRelationships)
    ? profile.familyRelationships.filter(
        (r: any) =>
          r?.relationType &&
          r?.characterName &&
          ["father", "mother", "spouse"].includes(String(r.relationType).toLowerCase()) &&
          !roleText.toLowerCase().includes(String(r.characterName).toLowerCase())
      )
    : [];

  const relParts: string[] = [];
  const seenRel = new Set<string>();
  for (const r of rels) {
    const key = `${r.relationType}:${r.characterName}`;
    if (seenRel.has(key)) continue;
    seenRel.add(key);
    relParts.push(`${String(r.relationType).toLowerCase()}: ${r.characterName}`);
    if (relParts.length >= 2) break;
  }

  const singleSentence =
    relParts.length > 0
      ? `${name} is ${roleText} (${relParts.join(", ")}).`
      : `${name} is ${roleText}.`;

  const citations: string[] = Array.isArray(profile.relatedEvents)
    ? profile.relatedEvents
        .slice(0, 1)
        .map((ev: any) =>
          [ev.kanda, ev.sarga ? `Sarga ${ev.sarga}` : "", ev.shlokaRef]
            .filter(Boolean)
            .join(" · ")
        )
        .filter(Boolean)
    : [];

  return {
    question,
    phase3Answer: null,
    answer: null,
    characterProfile: profile,
    spokenSummary: singleSentence,
    citations,
    sanskrit: "",
    translation: "",
    lifeLesson: "",
  };
}

function buildIncidentVoiceResult(question: string, inc: any): VoiceBackendResult {
  const title = inc.title || inc.incidentTitle || "";
  const story = inc.completeStory || inc.story || inc.summary || inc.whatActuallyHappened || "";
  const shloka = inc.originalSanskritShloka || inc.shloka || "";
  const meaning = inc.shlokaMeaning || inc.englishMeaning || "";
  const lesson = inc.practicalLifeLesson || inc.scripturalPrinciple || "";
  const citation = [
    inc.kanda || inc.kandaName,
    inc.sarga || inc.sargaNumber ? `Sarga ${inc.sarga || inc.sargaNumber}` : "",
    inc.exactShlokaRef || (Array.isArray(inc.exactShlokaReferences) ? inc.exactShlokaReferences[0] : ""),
  ]
    .filter(Boolean)
    .join(" · ");

  const spokenSummary = [title ? `${title}.` : "", story, lesson].filter(Boolean).join(" ");

  return {
    question,
    phase3Answer: null,
    answer: null,
    spokenSummary,
    citations: citation ? [citation] : [],
    sanskrit: shloka,
    translation: meaning,
    lifeLesson: lesson,
  };
}

export async function resolveHeaderVoiceQuestion(
  question: string,
  language: string,
  previousResult: VoiceBackendResult | null,
  history: Array<{ question: string; responseType: string }>,
  fetchers: HeaderVoiceFetchers = defaultFetchers
): Promise<{ ok: boolean; error?: string; result?: VoiceBackendResult }> {
  const q = question.trim();
  const useTelugu = language === "te" || detectTeluguOrTeluglish(q);
  const effectiveLang = useTelugu ? "te" : language;

  // 1. Follow-up on an active character profile (e.g. "What about his family?" or Telugu "అతని కుటుంబం గురించి చెప్పండి")
  const followIntent = detectTeluguFollowUpIntent(q);
  if (
    previousResult?.characterProfile &&
    (followIntent ||
      /\b(family|parents|father|mother|wife|husband|brother|children|more|events|actions|qualities|why|what)\b/i.test(q)) &&
    !extractCharacterBioQuery(q)
  ) {
    const prof = previousResult.characterProfile;
    if (useTelugu) {
      const teFollow = buildTeluguFollowUpResponse(prof, followIntent || "events");
      if (teFollow) {
        return {
          ok: true,
          result: {
            question: q,
            phase3Answer: null,
            answer: null,
            characterProfile: prof,
            spokenSummary: teFollow,
            citations: previousResult.citations,
            sanskrit: "",
            translation: "",
            lifeLesson: "",
          },
        };
      }
    }
    if (/\b(family|parents|father|mother|wife|husband|brother|children)\b/i.test(q) && Array.isArray(prof.familyRelationships) && prof.familyRelationships.length > 0) {
      const rels = prof.familyRelationships
        .slice(0, 4)
        .map((r: any) => `${r.relationType}: ${r.characterName}`)
        .filter((s: string) => !s.includes("undefined"))
        .join("; ");
      return {
        ok: true,
        result: {
          question: q,
          phase3Answer: null,
          answer: null,
          characterProfile: prof,
          spokenSummary: `Family relationships of ${prof.name} in Valmiki Ramayana: ${rels}.`,
          citations: previousResult.citations,
          sanskrit: "",
          translation: "",
          lifeLesson: "",
        },
      };
    }
    if (Array.isArray(prof.relatedEvents) && prof.relatedEvents.length > 0) {
      const evs = prof.relatedEvents
        .slice(0, 3)
        .map((e: any) => `${e.title} (${e.kanda} ${e.shlokaRef || ""})`)
        .join("; ");
      return {
        ok: true,
        result: {
          question: q,
          phase3Answer: null,
          answer: null,
          characterProfile: prof,
          spokenSummary: `Key Valmiki Ramayana episodes involving ${prof.name}: ${evs}.`,
          citations: previousResult.citations,
          sanskrit: "",
          translation: "",
          lifeLesson: "",
        },
      };
    }
  }

  // 2. Character biography queries -> query verified /api/characters
  const charCandidate = extractCharacterBioQuery(q);
  if (charCandidate) {
    try {
      const charRes = await fetchers.character(charCandidate);
      if (charRes.ok && charRes.data?.success && charRes.data?.character) {
        return {
          ok: true,
          result: buildCharacterVoiceResult(q, charRes.data.character, useTelugu),
        };
      }
    } catch {
      // Fall through to /api/ask
    }
  }

  // 3. Standard /api/ask query (preserving previousPhase3Answer for follow-ups)
  const searchQuery = useTelugu ? buildNormalizedVoiceSearchQuery(q) : q;
  const askRes = await fetchers.ask({
    question: searchQuery,
    conversationHistory: history.slice(-4),
    previousPhase3Answer: previousResult?.phase3Answer || undefined,
    preferredLanguage: effectiveLang,
  });

  if (!askRes.ok || !askRes.data?.success) {
    return {
      ok: false,
      error: askRes.data?.error || (useTelugu ? "సమాధానం పొందడంలో సమస్య ఏర్పడింది." : "Unable to fetch answer."),
    };
  }

  const extracted = extractVoiceAnswerSummary(askRes.data, q, effectiveLang);
  const isNoMatch =
    askRes.data?.phase3Answer?.responseType === "NO_MATCH" &&
    (!askRes.data?.phase3Answer?.relevantIncidents ||
      askRes.data.phase3Answer.relevantIncidents.length === 0);

  // 4. If /api/ask returned NO_MATCH, check local verified /api/incidents index
  if (isNoMatch) {
    try {
      const incRes = await fetchers.incidents(searchQuery);
      if (
        incRes.ok &&
        incRes.data?.success &&
        Array.isArray(incRes.data?.incidents) &&
        incRes.data.incidents.length > 0
      ) {
        return {
          ok: true,
          result: buildIncidentVoiceResult(q, incRes.data.incidents[0]),
        };
      }
    } catch {
      // Keep honest no-match response from /api/ask
    }
  }

  return { ok: true, result: extracted };
}
