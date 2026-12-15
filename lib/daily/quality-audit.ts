import type { DailyInspirationEntry } from "./daily-date";
import youth365Data from "../../data/daily/youth_365_lessons.json";
import { computeJaccardSimilarity } from "./uniqueness-audit";

const ACTION_STOPWORDS = new Set([
  "today", "your", "with", "that", "this", "from", "into", "before", "after",
  "without", "instead", "rather", "than", "when", "what", "every", "one", "two",
  "three", "more", "most", "some", "have", "make", "keep", "take", "give", "let",
  "will", "just", "only", "very", "much", "even", "also", "then", "them", "they",
  "their", "about", "over", "under", "through", "during", "while", "where",
  "four", "five", "once", "real", "person", "thing", "time", "week", "month",
  "months", "year", "years", "second", "seconds", "minute", "minutes", "hour",
  "hours", "water", "drink", "word", "words", "work", "feel", "stay", "leave", "next",
]);

function stemTokens(text: string): string[] {
  return (text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !ACTION_STOPWORDS.has(w));
}

export interface QualityAuditGroup {
  groupKey: string;
  reason: string;
  days: number[];
  sample: string[];
}

export interface QualityAuditEntryIssue {
  day: number;
  coordinate: string;
  kandaName: string;
  topicCategory: string;
  englishAvailable: boolean;
  teluguAvailable: boolean;
  evidenceOverlapCount: number;
  selfLessonWisdomSimilarity: number;
  matchedIncidentId?: string;
  groundingEvidence?: string;
  status?: "VERIFIED" | "NEEDS REVIEW" | "REJECTED";
  reasons: string[];
}

export interface Daily365QualityAuditReport {
  generatedAt: string;
  totalEntries: number;
  summary: {
    duplicateMoralPrincipleGroupsCount: number;
    repeatedPracticalActionGroupsCount: number;
    lessonWisdomSelfOverlapCount: number;
    weakOrQuestionableConnectionCount: number;
    insufficientSourceReferenceCount: number;
    invalidCoordinateCount: number;
    entriesRequiringManualReviewCount: number;
    fullyGroundedAndDistinctCount: number;
    verifiedCount: number;
    needsReviewCount: number;
    rejectedCount: number;
  };
  duplicateMoralPrincipleGroups: QualityAuditGroup[];
  repeatedPracticalActionGroups: QualityAuditGroup[];
  lessonWisdomSelfOverlaps: Array<{
    day: number;
    similarity: number;
    dailyWisdom: string;
    practicalApplication: string;
  }>;
  weakOrQuestionableConnections: QualityAuditEntryIssue[];
  insufficientSourceReferences: QualityAuditEntryIssue[];
  entriesRequiringManualReview: QualityAuditEntryIssue[];
  verifiedEntries: QualityAuditEntryIssue[];
  needsReviewEntries: QualityAuditEntryIssue[];
  rejectedEntries: QualityAuditEntryIssue[];
}

const ACTION_ARCHETYPES: Array<{ key: string; label: string; regex: RegExp }> = [
  { key: "phone_screen_detox", label: "Put phone away / reduce screen or social media", regex: /\b(phone|screen|social media|scrolling|notifications?|doomscroll|app)\b/i },
  { key: "pause_breathe", label: "Pause / take slow breaths before reacting", regex: /\b(pause|breath|breathe|ten seconds|count to|cool down)\b/i },
  { key: "write_journal_list", label: "Write down / list thoughts, goals, or gratitude", regex: /\b(write down|journal|list three|notebook|pen and paper)\b/i },
  { key: "thank_gratitude", label: "Thank or express gratitude to someone", regex: /\b(thank|gratitude|appreciat|blessing)\b/i },
  { key: "apologize_admit", label: "Admit mistake / apologize cleanly", regex: /\b(apologiz|admit|i was wrong|own your mistake)\b/i },
  { key: "timer_focused_block", label: "Work in a focused / timed study or work block", regex: /\b(timer|minutes|focused hour|uninterrupted|pomodoro|block)\b/i },
  { key: "listen_parents_elders", label: "Listen respectfully / help parents or elders", regex: /\b(parent|mother|father|elder|family)\b/i },
  { key: "ask_feedback_mentor", label: "Ask a mentor, teacher, or peer for feedback/help", regex: /\b(mentor|teacher|feedback|ask for help|guidance)\b/i },
];

export function run365QualityAudit(
  entries: Array<Omit<DailyInspirationEntry, "dateKey" | "displayDate">>
): Daily365QualityAuditReport {
  const youthEntries = youth365Data.entries;
  const youthByWisdom = new Map(youthEntries.map((y) => [y.dailyWisdom, y]));

  // 1. Duplicate moral-principle groups (lexical/conceptual overlap >= 0.32 across reflection+callToAction)
  const moralGroupsMap = new Map<string, Set<number>>();
  const moralTexts = entries.map((e, idx) => {
    const y = youthByWisdom.get(e.dailyWisdom) || youthEntries[idx];
    return y ? `${y.reflection} ${y.callToAction}` : e.practicalApplication;
  });

  for (let i = 0; i < moralTexts.length; i++) {
    for (let j = i + 1; j < moralTexts.length; j++) {
      const sim = computeJaccardSimilarity(moralTexts[i], moralTexts[j]);
      if (sim >= 0.32) {
        const key = `moral_overlap_${i + 1}_${j + 1}`;
        if (!moralGroupsMap.has(key)) moralGroupsMap.set(key, new Set([i + 1, j + 1]));
      }
    }
  }

  // Also cluster by shared dominant 2-token moral signature inside callToAction
  const ctaSignatureMap = new Map<string, number[]>();
  youthEntries.forEach((y, idx) => {
    const toks = Array.from(new Set(stemTokens(y.callToAction))).sort();
    if (toks.length >= 2) {
      for (let a = 0; a < toks.length; a++) {
        for (let b = a + 1; b < toks.length; b++) {
          const pair = `${toks[a]}+${toks[b]}`;
          if (!ctaSignatureMap.has(pair)) ctaSignatureMap.set(pair, []);
          ctaSignatureMap.get(pair)!.push(idx + 1);
        }
      }
    }
  });

  const duplicateMoralPrincipleGroups: QualityAuditGroup[] = [];
  for (const [pair, days] of Array.from(ctaSignatureMap.entries())) {
    if (days.length >= 4) {
      duplicateMoralPrincipleGroups.push({
        groupKey: `cta_concept_${pair}`,
        reason: `Shared call-to-action moral concept pair (${pair}) across ${days.length} days`,
        days,
        sample: days.slice(0, 3).map((d) => `Day ${d}: ${youthEntries[d - 1]?.callToAction || ""}`),
      });
    }
  }
  for (const [key, daySet] of Array.from(moralGroupsMap.entries())) {
    const days = Array.from(daySet);
    duplicateMoralPrincipleGroups.push({
      groupKey: key,
      reason: "Moral reflection/call-to-action Jaccard similarity >= 0.32",
      days,
      sample: days.map((d) => `Day ${d}: ${moralTexts[d - 1]}`),
    });
  }

  // 2. Repeated practical-action groups
  const actionBuckets = new Map<string, { label: string; days: number[] }>();
  entries.forEach((e, idx) => {
    const y = youthByWisdom.get(e.dailyWisdom) || youthEntries[idx];
    if (!y) return;
    for (const arch of ACTION_ARCHETYPES) {
      if (arch.regex.test(y.action)) {
        if (!actionBuckets.has(arch.key)) {
          actionBuckets.set(arch.key, { label: arch.label, days: [] });
        }
        actionBuckets.get(arch.key)!.days.push(idx + 1);
      }
    }
  });

  const repeatedPracticalActionGroups: QualityAuditGroup[] = [];
  for (const [key, bucket] of Array.from(actionBuckets.entries())) {
    if (bucket.days.length >= 5) {
      repeatedPracticalActionGroups.push({
        groupKey: key,
        reason: `${bucket.label} (appears in ${bucket.days.length} days)`,
        days: bucket.days,
        sample: bucket.days.slice(0, 3).map((d) => `Day ${d}: ${youthEntries[d - 1]?.action || ""}`),
      });
    }
  }

  // 3. Daily Wisdom vs Life Lesson self-overlap + Ramayana grounding + source sufficiency
  const lessonWisdomSelfOverlaps: Daily365QualityAuditReport["lessonWisdomSelfOverlaps"] = [];
  const weakOrQuestionableConnections: QualityAuditEntryIssue[] = [];
  const insufficientSourceReferences: QualityAuditEntryIssue[] = [];
  const entriesRequiringManualReview: QualityAuditEntryIssue[] = [];
  const verifiedEntries: QualityAuditEntryIssue[] = [];
  const needsReviewEntries: QualityAuditEntryIssue[] = [];
  const rejectedEntries: QualityAuditEntryIssue[] = [];
  let invalidCoordinateCount = 0;

  entries.forEach((e, idx) => {
    const day = idx + 1;
    const coord = `${e.kandaNumber}.${e.sargaNumber}.${e.shlokaNumber}`;
    const reasons: string[] = [];

    if (!e.provenance?.verified || !e.originalSanskrit?.trim()) {
      invalidCoordinateCount++;
      reasons.push("Missing verified Sanskrit verse or provenance");
    }

    const selfSim = Number(computeJaccardSimilarity(e.practicalApplication, e.dailyWisdom).toFixed(4));
    if (selfSim >= 0.35) {
      lessonWisdomSelfOverlaps.push({
        day,
        similarity: selfSim,
        dailyWisdom: e.dailyWisdom,
        practicalApplication: e.practicalApplication,
      });
      reasons.push(`Daily Wisdom overlaps with Life Lesson (Jaccard=${selfSim})`);
    }

    // Check thematic/lexical overlap between the verified incident + verse evidence and the youth lesson/topic
    const verseEvidenceText = [
      e.englishAvailable ? e.englishTranslation : "",
      e.meaning?.whatItCommunicates || "",
      e.meaning?.dharmaWisdom || "",
      e.groundingEvidence || "",
      ...(e.wordBreakdown || []).filter((w) => w.englishAvailable).map((w) => w.englishMeaning),
    ].join(" ");

    const verseTokens = new Set(stemTokens(verseEvidenceText));
    const youthTokens = new Set(stemTokens(`${e.topicCategory} ${e.practicalApplication} ${e.dailyWisdom}`));
    let overlapCount = 0;
    youthTokens.forEach((t) => {
      if (verseTokens.has(t)) overlapCount++;
    });

    const hasIncidentEvidence = Boolean(e.matchedIncidentId && e.groundingEvidence);
    const isInsufficientSource = !e.englishAvailable && !hasIncidentEvidence;
    const isWeakConnection = overlapCount === 0 || (e.sourceGroundingStatus === "REJECTED");

    // Require verse-level English translation OR strong principle-level overlap (>= 3 tokens) for VERIFIED;
    // verses without English translation and only 1-2 overlap tokens are flagged NEEDS REVIEW (not auto-approved).
    let status: "VERIFIED" | "NEEDS REVIEW" | "REJECTED";
    if (!e.provenance?.verified || !e.originalSanskrit?.trim() || overlapCount === 0 || e.sourceGroundingStatus === "REJECTED") {
      status = "REJECTED";
    } else if (
      hasIncidentEvidence &&
      e.sourceGroundingStatus === "VERIFIED" &&
      selfSim < 0.35 &&
      (e.englishAvailable ? overlapCount >= 2 : overlapCount >= 3)
    ) {
      status = "VERIFIED";
    } else {
      status = "NEEDS REVIEW";
    }

    const issueObj: QualityAuditEntryIssue = {
      day,
      coordinate: coord,
      kandaName: e.kandaName,
      topicCategory: e.topicCategory,
      englishAvailable: e.englishAvailable,
      teluguAvailable: e.teluguAvailable,
      evidenceOverlapCount: overlapCount,
      selfLessonWisdomSimilarity: selfSim,
      matchedIncidentId: e.matchedIncidentId,
      groundingEvidence: e.groundingEvidence,
      status,
      reasons: [],
    };

    if (isInsufficientSource) {
      reasons.push(
        "Neither full English verse translation nor verified incident-level evidence is available locally"
      );
      insufficientSourceReferences.push({
        ...issueObj,
        reasons: [...reasons],
      });
    }

    if (isWeakConnection) {
      reasons.push(
        `Weak or unrelated Ramayana connection (overlapTokens=${overlapCount})`
      );
      weakOrQuestionableConnections.push({
        ...issueObj,
        reasons: [...reasons],
      });
    }

    if (status === "VERIFIED") {
      verifiedEntries.push({
        ...issueObj,
        reasons: ["Strongly supported by verified local Valmiki incident evidence"],
      });
    } else if (status === "NEEDS REVIEW") {
      if (reasons.length === 0) {
        reasons.push(
          `Incident grounding requires manual review (status=${e.sourceGroundingStatus || "unknown"}, overlapTokens=${overlapCount})`
        );
      }
      needsReviewEntries.push({ ...issueObj, reasons });
      entriesRequiringManualReview.push({ ...issueObj, reasons });
    } else {
      rejectedEntries.push({ ...issueObj, reasons });
      entriesRequiringManualReview.push({ ...issueObj, reasons });
    }
  });

  return {
    generatedAt: new Date().toISOString(),
    totalEntries: entries.length,
    summary: {
      duplicateMoralPrincipleGroupsCount: duplicateMoralPrincipleGroups.length,
      repeatedPracticalActionGroupsCount: repeatedPracticalActionGroups.length,
      lessonWisdomSelfOverlapCount: lessonWisdomSelfOverlaps.length,
      weakOrQuestionableConnectionCount: weakOrQuestionableConnections.length,
      insufficientSourceReferenceCount: insufficientSourceReferences.length,
      invalidCoordinateCount,
      entriesRequiringManualReviewCount: entriesRequiringManualReview.length,
      fullyGroundedAndDistinctCount: verifiedEntries.length,
      verifiedCount: verifiedEntries.length,
      needsReviewCount: needsReviewEntries.length,
      rejectedCount: rejectedEntries.length,
    },
    duplicateMoralPrincipleGroups,
    repeatedPracticalActionGroups,
    lessonWisdomSelfOverlaps,
    weakOrQuestionableConnections,
    insufficientSourceReferences,
    entriesRequiringManualReview,
    verifiedEntries,
    needsReviewEntries,
    rejectedEntries,
  };
}
