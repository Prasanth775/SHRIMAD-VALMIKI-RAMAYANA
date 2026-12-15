/**
 * Phase 3 — Stateless Follow-Up Question Handler
 *
 * Handles contextual follow-up questions against a previous Phase3Answer:
 * - Explain in Telugu
 * - Why is this incident relevant?
 * - What happened after this? (reads subsequent verses from the same Sarga)
 * - Show the original Sanskrit Shloka
 * - Is there another relevant incident?
 * - Missing translation inquiry
 * - Details of an already selected incident
 *
 * Strictly deterministic: never invents context, verses, or translations.
 */

import { Phase3Answer, Phase3IncidentCard } from "./types";
import { getDeduplicatedKandaVerses } from "../phase2/dynamic-retrieval";
import { resolveKandaFileName } from "../grounding/source-verifier";

export type FollowUpIntent =
  | "explain_in_telugu"
  | "show_original_shloka"
  | "why_relevant"
  | "what_happened_next"
  | "another_incident"
  | "translation_availability"
  | "practical_lesson"
  | "incident_details";

function normalizeFollowUpInput(query: string): string {
  return (query || "").trim().replace(/\s+/g, " ").toLowerCase();
}

function hasTeluguTerm(q: string, stemRegex: RegExp): boolean {
  return stemRegex.test(q);
}

/**
 * Unicode-safe follow-up intent detector supporting English, Telugu script,
 * Telugu transliteration, and mixed Telugu-English.
 */
export function detectFollowUpIntent(query: string): FollowUpIntent | null {
  const q = normalizeFollowUpInput(query);
  if (!q) return null;

  // 1. Explain in Telugu / Telugu meaning
  if (
    /\b(explain.*telugu|telugu\s+lo(\s+(explain\s+cheyyi|cheppandi|vivarinchandi|artham))?|in\s+telugu|telugu\s+(meaning|translation|explanation|artham)|meaning\s+in\s+telugu)\b/i.test(q) ||
    hasTeluguTerm(q, /తెలుగు[\u0C00-\u0C7F]*\s*(?:లో|అర్థ[\u0C00-\u0C7F]*|తాత్పర్య[\u0C00-\u0C7F]*|చెప్ప[\u0C00-\u0C7F]*|వివరించ[\u0C00-\u0C7F]*)/) ||
    hasTeluguTerm(q, /తెలుగులో/)
  ) {
    // Distinguish "Is the Telugu translation available?" from "Explain in Telugu"
    if (!/\b(available|missing|unavailable)\b/i.test(q) && !/అందుబాటులో/.test(q)) {
      return "explain_in_telugu";
    }
  }

  // 2. Show original Sanskrit / Shloka or ask what Shloka/verse means
  if (
    /\b((?:show|give|explain)\s+(?:me\s+)?(?:the\s+|this\s+|that\s+)?(?:relevant\s+|original\s+)?(?:shloka|verse|sanskrit)|original\s+(shloka|sanskrit)|what\s+does\s+(?:this|that|the)\s+(?:shloka|verse)\s+(?:actually\s+)?mean|(?:shloka|verse)\s+meaning|sanskrit\s+(?:verse|text|chupinchandi)|shloka\s+(?:chupinchandi|cheppandi))\b/i.test(q) ||
    hasTeluguTerm(q, /(?:^|[^\u0C00-\u0C7F])(శ్లోక[\u0C00-\u0C7F]*|సంస్కృత[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/)
  ) {
    return "show_original_shloka";
  }

  // 3. Why is this incident/story relevant?
  if (
    /\b(why\s+is\s+(this|that|it).*relevant|why.*relevant\s+to\s+my|how\s+does\s+(this|that).*relate|is\s+(?:this|that)\s+(?:incident|story)\s+(?:really\s+)?(?:related|relevant)|enduku\s+relevant)\b/i.test(q) ||
    hasTeluguTerm(q, /సంబంధం\s*ఏమిటి|ఎందుకు\s*సరిపోతుంది/)
  ) {
    return "why_relevant";
  }

  // 4. What happened after this?
  if (
    /\b(what\s+happened\s+(after|next)|after\s+this|what\s+followed|taruvatha\s+em\s+jarigindi)\b/i.test(q) ||
    hasTeluguTerm(q, /తరువాత\s*ఏం|ఆ\s*తర్వాత/)
  ) {
    return "what_happened_next";
  }

  // 5. Another relevant incident / story / example (including explicit second / third story requests)
  if (
    /\b((?:another|other|next|second|2nd|third|3rd|one\s+more)\s+(?:[a-z]+\s+){0,4}(?:incident|story|example|episode)|(?:inkoka|inko)\s+(?:incident|story|katha|example)|rendo\s+(?:story|katha)|moodo\s+(?:story|katha))\b/i.test(q) ||
    hasTeluguTerm(q, /(మరో|వేరే|రెండో|రెండవ|మూడో|మూడవ)\s*(?:సంఘటన|కథ|ఉదాహరణ)/)
  ) {
    return "another_incident";
  }

  // 6. Translation availability / missing translation inquiry
  if (
    /\b(missing\s+translation|is\s+(the\s+)?(telugu|english)?\s*translation\s+available|why\s+is\s+(the\s+)?translation\s+(missing|unavailable)|translation\s+available)\b/i.test(q) ||
    hasTeluguTerm(q, /అనువాదం\s*అందుబాటులో/)
  ) {
    return "translation_availability";
  }

  // 7. Practical lesson inquiry
  if (
    /\b(practical\s+lesson|life\s+lesson|explain\s+(the\s+)?lesson|how\s+(?:can|do)\s+i\s+apply\s+(?:this|it)|apply\s+(?:this|it|the\s+same\s+lesson)(?:\s+\w+){0,3}\s+(?:in|to|at)\s+(?:my\s+)?(?:life|job|work|workplace|career|studies|exam|family))\b/i.test(q) ||
    hasTeluguTerm(q, /జీవిత\s*పాఠ[\u0C00-\u0C7F]*|ఆచరణాత్మక\s*పాఠ[\u0C00-\u0C7F]*/)
  ) {
    return "practical_lesson";
  }

  // 8. Complete / full incident or story details (including short ambiguous deictic follow-ups like "What about this?")
  if (
    /\b(more\s+details|tell\s+me\s+more(?:\s+about\s+(this|that|incident|story))?|elaborate(?:\s+on\s+(this|that))?|what\s+about\s+(this|that|it)|explain\s+(?:this|that|the)\s+(?:same\s+)?(?:story|incident)(?:\s+(?:more|in\s+detail))?|(explain|tell\s+me|give)\s+(the\s+|this\s+)?(?:(?:complete|full|entire)\s+)?(incident|story)|complete\s+(incident|story)|full\s+(incident|story)|poorthi\s+(katha|story))\b/i.test(q) ||
    hasTeluguTerm(q, /వివరంగా\s*చెప్ప[\u0C00-\u0C7F]*|పూర్తి\s*(?:సంఘటన|కథ)|సంపూర్ణ[\u0C00-\u0C7F]*\s*వివర[\u0C00-\u0C7F]*/)
  ) {
    return "incident_details";
  }

  return null;
}

export function isPhase3FollowUp(query: string, previous?: Phase3Answer | null): boolean {
  if (!previous) return false;
  return detectFollowUpIntent(query) !== null;
}

function selectTargetIncident(query: string, previous: Phase3Answer): Phase3IncidentCard | null {
  const incidents = previous.relevantIncidents;
  if (!incidents || incidents.length === 0) return null;

  const q = query.toLowerCase();
  if ((/\b(second|2nd|another|other|next|rendo)\b/i.test(q) || /రెండో|రెండవ|మరో/.test(q)) && incidents.length > 1) {
    return incidents[1];
  }
  if ((/\b(third|3rd|moodo)\b/i.test(q) || /మూడో|మూడవ/.test(q)) && incidents.length > 2) {
    return incidents[2];
  }
  if (previous.bestMatch) {
    const best = incidents.find((i) => i.incidentId === previous.bestMatch?.incidentId);
    if (best) return best;
  }
  return incidents[0];
}

export function handlePhase3FollowUp(
  query: string,
  previous: Phase3Answer
): Phase3Answer {
  const q = query.trim();
  const intent = detectFollowUpIntent(q);
  const target = selectTargetIncident(q, previous);

  if (!target) {
    return {
      ...previous,
      responseType: "FOLLOW_UP",
      yourQuestion: q,
      followUpAnswer: {
        followUpIntent: "no_prior_incident",
        replyText:
          "No verified Valmiki Ramayana incident was selected in the previous response to elaborate on. Please ask a new question with situational details.",
      },
    };
  }

  // 1. Explain in Telugu
  if (intent === "explain_in_telugu") {
    const telMeaning =
      target.teluguMeaningStatus === "Available (Verified)"
        ? target.teluguMeaning
        : "ఈ శ్లోకానికి స్థానిక మూలంలో తెలుగు అనువాదం అందుబాటులో లేదు (Unavailable in local source).";

    const replyText = [
      `సందర్భం (${target.kandaName}, సర్గ ${target.sargaNumber}, శ్లోకం ${target.exactShlokaRef}):`,
      `సంస్కృత శ్లోకం: ${target.originalSanskritShloka}`,
      `తెలుగు తాత్పర్యం: ${telMeaning}`,
      `మీ పరిస్థితితో సంబంధం (${target.relevanceClassification}): ${target.connectionToUserSituation}`,
      `ఆచరణాత్మక పాఠం: ${target.practicalLifeLesson}`,
    ].join("\n\n");

    return {
      ...previous,
      responseType: "FOLLOW_UP",
      yourQuestion: q,
      followUpAnswer: {
        followUpIntent: "explain_in_telugu",
        targetIncidentId: target.incidentId,
        replyText,
        referencedShlokas: [
          {
            ref: target.exactShlokaRef,
            sanskrit: target.originalSanskritShloka,
            englishMeaning: target.englishMeaning,
            teluguMeaning: target.teluguMeaning,
          },
        ],
      },
    };
  }

  // 2. Show original Shloka / Sanskrit
  if (intent === "show_original_shloka") {
    return {
      ...previous,
      responseType: "FOLLOW_UP",
      yourQuestion: q,
      followUpAnswer: {
        followUpIntent: "show_original_shloka",
        targetIncidentId: target.incidentId,
        replyText: `Original Sanskrit Shloka from ${target.kandaName}, Sarga ${target.sargaNumber} (${target.exactShlokaRef}) — Verification: ${target.verificationStatus}.`,
        referencedShlokas: [
          {
            ref: target.exactShlokaRef,
            sanskrit: target.originalSanskritShloka,
            englishMeaning: target.englishMeaning,
            teluguMeaning: target.teluguMeaning,
          },
        ],
      },
    };
  }

  // 3. Why is this incident relevant?
  if (intent === "why_relevant") {
    const conn = previous.explainTheConnection.find((c) => c.incidentId === target.incidentId);
    const replyText = conn
      ? `${conn.whyRelevant}\n\nMatching aspect: ${conn.matchingPartOfUserProblem}\nSupporting Ramayana event: ${conn.supportingRamayanaEventOrDecision}\nDifferences/Limits: ${conn.differingAspects.join(" ") || "See comparison limits."}`
      : `${target.connectionToUserSituation}`;

    return {
      ...previous,
      responseType: "FOLLOW_UP",
      yourQuestion: q,
      followUpAnswer: {
        followUpIntent: "why_relevant",
        targetIncidentId: target.incidentId,
        replyText,
      },
    };
  }

  // 4. What happened after this? (grounded in Sarga verses & incident outcome)
  if (intent === "what_happened_next") {
    const fileName = resolveKandaFileName(target.kandaName);
    const sargaNum = parseInt(target.sargaNumber.replace(/[^0-9].*$/, ""), 10);
    const dot = target.exactShlokaRef.match(/^\d+\.(\d+)\.(\d+)/);
    const shlokaNum = dot ? parseInt(dot[2], 10) : 1;

    let nextVerses: Array<{ ref: string; sanskrit: string; englishMeaning: string; teluguMeaning: string }> = [];
    if (fileName && !isNaN(sargaNum)) {
      const verses = getDeduplicatedKandaVerses(fileName).filter(
        (v) => v.sarg === sargaNum && v.shloka > shlokaNum && v.shloka <= shlokaNum + 2
      );
      nextVerses = verses.map((v) => ({
        ref: `${target.kandaName} ${v.sarg}.${v.shloka}`,
        sanskrit: v.text,
        englishMeaning: "Unavailable in local source (subsequent raw Sarga verse)",
        teluguMeaning: "Unavailable in local source (subsequent raw Sarga verse)",
      }));
    }

    const replyText = [
      `Outcome of ${target.incidentTitle} (${target.kandaName}, Sarga ${target.sargaNumber}):`,
      target.consequencesAndOutcome,
      nextVerses.length > 0
        ? `Following Sanskrit verses in Sarga ${sargaNum} (${nextVerses.map((v) => v.ref).join(", ")}) are shown below directly from the local source JSON (translations not fabricated).`
        : `No subsequent verses were retrieved within Sarga ${target.sargaNumber}.`,
    ].join("\n\n");

    return {
      ...previous,
      responseType: "FOLLOW_UP",
      yourQuestion: q,
      followUpAnswer: {
        followUpIntent: "what_happened_next",
        targetIncidentId: target.incidentId,
        replyText,
        referencedShlokas: nextVerses,
      },
    };
  }

  // 5. Another relevant incident
  if (intent === "another_incident") {
    const wantsThird = /\b(third|3rd|moodo)\b/i.test(q) || /మూడో|మూడవ/.test(q);
    const wantsSecond = /\b(second|2nd|rendo)\b/i.test(q) || /రెండో|రెండవ/.test(q);

    if (wantsThird && previous.relevantIncidents.length < 3) {
      return {
        ...previous,
        responseType: "FOLLOW_UP",
        yourQuestion: q,
        followUpAnswer: {
          followUpIntent: "another_incident_unavailable",
          replyText: `Only ${previous.relevantIncidents.length} verified Valmiki Ramayana incident(s) passed the relevance threshold for your original question, so a third story is not available. No unrelated incident will be forced.`,
        },
      };
    }

    if ((wantsSecond && previous.relevantIncidents.length < 2) || previous.relevantIncidents.length <= 1) {
      return {
        ...previous,
        responseType: "FOLLOW_UP",
        yourQuestion: q,
        followUpAnswer: {
          followUpIntent: "another_incident_unavailable",
          replyText:
            "Only one verified Valmiki Ramayana incident passed the relevance threshold for your original question. No additional incident will be forced.",
        },
      };
    }

    return {
      ...previous,
      responseType: "FOLLOW_UP",
      yourQuestion: q,
      followUpAnswer: {
        followUpIntent: "another_incident",
        targetIncidentId: target.incidentId,
        replyText: `Another relevant incident is #${target.rank}: ${target.incidentTitle} (${target.kandaName}, Sarga ${target.sargaNumber}, Shloka ${target.exactShlokaRef}) — [${target.relevanceClassification}].\n\n${target.whatActuallyHappened}\n\nConnection: ${target.connectionToUserSituation}`,
        referencedShlokas: [
          {
            ref: target.exactShlokaRef,
            sanskrit: target.originalSanskritShloka,
            englishMeaning: target.englishMeaning,
            teluguMeaning: target.teluguMeaning,
          },
        ],
      },
    };
  }

  // 6. Translation availability / missing translation inquiry
  if (intent === "translation_availability") {
    const isTelAvail = target.teluguMeaningStatus === "Available (Verified)";
    const isEngAvail = target.englishMeaningStatus === "Available (Verified)";
    return {
      ...previous,
      responseType: "FOLLOW_UP",
      yourQuestion: q,
      followUpAnswer: {
        followUpIntent: "translation_availability",
        targetIncidentId: target.incidentId,
        replyText:
          `For ${target.incidentTitle} (${target.exactShlokaRef}):\n` +
          `- English translation: ${target.englishMeaningStatus}${isEngAvail ? ` — "${target.englishMeaning}"` : ""}\n` +
          `- Telugu translation: ${target.teluguMeaningStatus}${isTelAvail ? ` — "${target.teluguMeaning}"` : ""}\n\n` +
          "Note: The original seven Kanda JSON files contain Devanagari Sanskrit verses only. When a verse is retrieved directly from the corpus without a curated annotation, the system reports the translation as 'Unavailable in local source' rather than fabricating one.",
      },
    };
  }

  // 6b. Practical lesson inquiry
  if (intent === "practical_lesson") {
    return {
      ...previous,
      responseType: "FOLLOW_UP",
      yourQuestion: q,
      followUpAnswer: {
        followUpIntent: "practical_lesson",
        targetIncidentId: target.incidentId,
        replyText:
          `Practical Life Lesson (${target.kandaName}, Sarga ${target.sargaNumber}, ${target.exactShlokaRef}):\n\n` +
          `${target.practicalLifeLesson}\n\n` +
          `Connection to your situation: ${target.connectionToUserSituation}`,
      },
    };
  }

  // 7. General details about the selected incident
  return {
    ...previous,
    responseType: "FOLLOW_UP",
    yourQuestion: q,
    followUpAnswer: {
      followUpIntent: "incident_details",
      targetIncidentId: target.incidentId,
      replyText: `${target.incidentTitle} (${target.kandaName}, Sarga ${target.sargaNumber}, Shloka ${target.exactShlokaRef}):\n\nCharacters: ${target.charactersInvolved.join(", ")}\nContext: ${target.backgroundContext}\nActions & Decisions: ${target.importantActionsAndDecisions.join(" ")}\nOutcome: ${target.consequencesAndOutcome}`,
      referencedShlokas: [
        {
          ref: target.exactShlokaRef,
          sanskrit: target.originalSanskritShloka,
          englishMeaning: target.englishMeaning,
          teluguMeaning: target.teluguMeaning,
        },
      ],
    },
  };
}
