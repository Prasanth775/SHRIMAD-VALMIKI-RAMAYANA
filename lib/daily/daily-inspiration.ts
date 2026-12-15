import crypto from "node:crypto";
import { verifyScripturalReference, getCorpusData } from "../grounding/source-verifier";
import { getVerifiedIncidentLayer, VerifiedIncidentRecord } from "../phase2/incident-understanding";
import { devanagariToIAST } from "../phase3/iast";
import { explainShlokaWordByWord } from "../nlp/shloka-explainer";
import youth365Data from "../../data/daily/youth_365_lessons.json";
import {
  scoreYouthLessonAgainstIncident,
  collectVerifiedIncidentCoordinates,
} from "./incident-matcher";
import teAuthoringData from "../../data/translations/te_authoring.json";
import daily365LifeLessonsTe from "../../data/translations/daily_365_life_lessons_te.json";

import {
  toLocalDateKey,
  type DailyWordBreakdownItem,
  type DailyInspirationMeaning,
  type DailyInspirationEntry,
  type PreviousInspirationItem,
} from "./daily-date";

export {
  toLocalDateKey,
  type DailyWordBreakdownItem,
  type DailyInspirationMeaning,
  type DailyInspirationEntry,
  type PreviousInspirationItem,
};

const KANDA_SLUG_BY_NUMBER: Record<number, { name: string; slug: string; file: string; theme: string }> = {
  1: {
    name: "Bala Kanda",
    slug: "bala-kanda",
    file: "1_balakanda.json",
    theme: "foundational discipline, reverence for teachers, and noble beginnings",
  },
  2: {
    name: "Ayodhya Kanda",
    slug: "ayodhya-kanda",
    file: "2_ayodhyakanda.json",
    theme: "unwavering adherence to truth, filial duty, and equanimity in adversity",
  },
  3: {
    name: "Aranya Kanda",
    slug: "aranya-kanda",
    file: "3_aranyakanda.json",
    theme: "resilience during forest exile, protection of the virtuous, and pure devotion",
  },
  4: {
    name: "Kishkindha Kanda",
    slug: "kishkindha-kanda",
    file: "4_kishkindhakanda.json",
    theme: "loyal friendship, awakening hidden strength, and purposeful leadership",
  },
  5: {
    name: "Sundara Kanda",
    slug: "sundara-kanda",
    file: "5_sundarakanda.json",
    theme: "fearless service, hope amidst despair, and devotion to Sri Rama",
  },
  6: {
    name: "Yuddha Kanda",
    slug: "yuddha-kanda",
    file: "6_yudhhakanda.json",
    theme: "righteousness in conflict, refuge for the sincere, and the triumph of dharma",
  },
  7: {
    name: "Uttara Kanda",
    slug: "uttara-kanda",
    file: "7_uttarakanda.json",
    theme: "righteous governance (Rama Rajya), civic duty, and enduring legacy",
  },
};

const TARGET_ANNUAL_POOL_SIZE = 365;

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

type CuratedSeed = Omit<DailyInspirationEntry, "dateKey" | "displayDate">;

let cachedVerifiedSeeds: CuratedSeed[] | null = null;

/**
 * Formats a YYYY-MM-DD key into a human-readable date string (e.g. "December 8, 2026")
 * deterministically without timezone drift.
 */
export function formatDateKeyDisplay(dateKey: string): string {
  const m = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dateKey;
  const year = Number(m[1]);
  const monthIdx = Number(m[2]) - 1;
  const day = Number(m[3]);
  return `${MONTH_NAMES[monthIdx] || m[2]} ${day}, ${year}`;
}

/**
 * Shifts a YYYY-MM-DD key by `deltaDays` calendar days using UTC calendar math.
 */
export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const m = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dateKey;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + deltaDays));
  const y = dt.getUTCFullYear();
  const mo = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const da = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${mo}-${da}`;
}

function getEpochDayNumber(dateKey: string): number {
  const m = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return 0;
  return Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86_400_000);
}

function parsePrimaryCoordinates(rec: VerifiedIncidentRecord): {
  sargaNumber: number;
  shlokaNumber: number;
} {
  const ref = rec.exactShlokaReferences?.[0] || "";
  const m = ref.match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (m) {
    return { sargaNumber: Number(m[2]), shlokaNumber: Number(m[3]) };
  }
  const ev = rec.supportingShlokaEvidence?.[0];
  if (ev && Number.isFinite(ev.sarga) && Number.isFinite(ev.shloka)) {
    return { sargaNumber: ev.sarga, shlokaNumber: ev.shloka };
  }
  const sargaNum = Number(String(rec.sarga).split("-")[0]) || 1;
  return { sargaNumber: sargaNum, shlokaNumber: 1 };
}

function formatHumanSituation(val: unknown): string {
  if (Array.isArray(val)) {
    return val.slice(0, 2).map((s) => String(s).trim()).filter(Boolean).join(" and ");
  }
  return typeof val === "string" ? val.trim() : "";
}

function buildContemplationQuestion(rec: VerifiedIncidentRecord): string {
  const principle = rec.valuesOrPrinciples?.[0] || "steadfast dharma";
  const situation = formatHumanSituation(rec.relevantHumanSituation) || rec.actualSituation || "a testing moment";
  return `When facing ${situation.replace(/\.$/, "").toLowerCase()}, how can you uphold ${principle.toLowerCase()} in thought, speech, and action today?`;
}

function trimYouthPracticalToLimit(text: string, maxWords = 88): string {
  const cleaned = (text || "").replace(/\s+/g, " ").trim();
  const words = cleaned.split(" ").filter(Boolean);
  if (words.length <= maxWords) return cleaned;
  // Trim cleanly at sentence boundary if possible
  const sentences = cleaned.split(/(?<=[.!?])\s+/).filter(Boolean);
  const kept: string[] = [];
  for (const s of sentences) {
    const next = [...kept, s].join(" ");
    if (next.split(/\s+/).length <= maxWords) {
      kept.push(s);
    } else {
      break;
    }
  }
  return kept.length > 0 ? kept.join(" ") : `${words.slice(0, maxWords).join(" ")}.`;
}

function getYouthAngle(
  principleOrConcept: string,
  kandaNumber: number
): { reflection: string; action: string; callToAction: string } {
  const lower = principleOrConcept.toLowerCase();

  if (/truth|honest|satya|promise|vow|integrity/.test(lower)) {
    return {
      reflection:
        "Are shortcuts, half-truths, or peer pressure silently weakening your self-respect?",
      action:
        "Today, keep every small promise you make, admit mistakes honestly instead of hiding behind excuses, and refuse to compromise your integrity for easy approval.",
      callToAction:
        "Stand firmly by truth today—real character begins the moment you refuse to fake who you are.",
    };
  }
  if (/anger|calm|patience|forbear|equanimity|composure|krodha|shanti/.test(lower)) {
    return {
      reflection:
        "How much energy are you losing to sudden anger, jealousy, or endless arguments?",
      action:
        "When provoked by critics, setbacks, or comparisons on social media, pause for ten quiet seconds before reacting and channel that energy into focused self-improvement.",
      callToAction:
        "Master your temper before it masters your future—calm strength always outlasts impulsive rage.",
    };
  }
  if (/confidence|self-doubt|potential|strength|courage|fear|bold|utsaha|bala/.test(lower)) {
    return {
      reflection:
        "Have fear of rejection, career uncertainty, or past failures convinced you that you are not enough?",
      action:
        "Stop scrolling past others' success, write down one clear goal you have been avoiding, and take the first courageous step toward it today.",
      callToAction:
        "Awaken your hidden strength now—courage grows only when you act despite your fear.",
    };
  }
  if (/effort|persever|discipline|penance|tapas|diligen|work|enthusiasm/.test(lower)) {
    return {
      reflection:
        "Are laziness, procrastination, and phone distractions quietly stealing your best years?",
      action:
        "Put your phone away for one dedicated hour today, attack your hardest study or career task first, and honor your routine even when motivation fades.",
      callToAction:
        "Choose daily discipline over temporary comfort—small, relentless effort builds an unstoppable life.",
    };
  }
  if (/duty|dharma|service|responsib|family|father|mother|brother|protect/.test(lower)) {
    return {
      reflection:
        "Do you neglect family duties or avoid hard responsibilities while chasing easy distractions?",
      action:
        "Listen respectfully to your parents or mentors today, complete one overdue responsibility without complaining, and support someone who depends on you.",
      callToAction:
        "Step up and own your responsibilities today—true maturity is measured by who can rely on you.",
    };
  }
  if (/friend|compassion|kind|devot|trust|loyal|love|humil/.test(lower)) {
    return {
      reflection:
        "Are toxic comparisons or shallow friendships pulling you away from your real goals?",
      action:
        "Be the loyal, honest friend who encourages others sincerely, speaks with humility, and surrounds yourself with people who respect your growth.",
      callToAction:
        "Build relationships rooted in loyalty and respect—the company you keep shapes who you become.",
    };
  }

  const byKanda: Record<number, { reflection: string; action: string; callToAction: string }> = {
    1: {
      reflection: "Are distractions and lack of direction holding back your learning years?",
      action: "Respect your teachers, commit to one focused hour of skill-building today, and replace idle scrolling with purposeful preparation.",
      callToAction: "Invest in discipline today—your future self is shaped by the habits you build now.",
    },
    2: {
      reflection: "Do unexpected setbacks or family tensions shake your composure and commitments?",
      action: "Stay calm under pressure today, honor your word even when it is inconvenient, and choose integrity over excuses.",
      callToAction: "Hold steady when life tests you—unshakable character turns adversity into strength.",
    },
    3: {
      reflection: "Are prolonged struggles or criticism tempting you to lower your standards?",
      action: "Protect your focus, refuse negative thinking, and take one principled step forward despite external difficulties.",
      callToAction: "Stay resolute in hard seasons—resilience today prepares you for tomorrow's breakthroughs.",
    },
    4: {
      reflection: "Have self-doubt and comparison made you forget your own potential?",
      action: "Encourage a struggling peer, drop hesitation, and take concrete action on a goal you have postponed.",
      callToAction: "Rise above doubt today—you are far more capable than your fears suggest.",
    },
    5: {
      reflection: "Does the size of your career or personal challenge make you want to quit?",
      action: "Break one overwhelming goal into a single doable step today and execute it with fearless focus.",
      callToAction: "Move forward without fear—every monumental leap begins with one decisive step.",
    },
    6: {
      reflection: "Are ego, anger, or unfair competition clouding your judgment?",
      action: "Compete fairly, control reactive speech, and act with courage and respect even under pressure.",
      callToAction: "Choose righteousness over ego—true victory belongs to those who conquer themselves.",
    },
    7: {
      reflection: "Are you thinking only about instant gratification instead of your long-term legacy?",
      action: "Make one wise decision today that serves your family, career growth, and peace of mind long-term.",
      callToAction: "Take charge of your life today—build a future you will be proud to stand behind.",
    },
  };
  return byKanda[kandaNumber] || byKanda[1];
}

function buildPracticalApplication(
  rec: VerifiedIncidentRecord,
  kandaName: string,
  sargaNumber: number,
  shlokaNumber: number
): string {
  const principlesList =
    rec.valuesOrPrinciples && rec.valuesOrPrinciples.length > 0
      ? rec.valuesOrPrinciples.join(" ")
      : "steadfast dharma and self-discipline";
  const angle = getYouthAngle(principlesList, rec.kandaNumber);
  const customStep = rec.practicalSteps?.find((s) => s && s.trim().length > 10 && s.trim().length <= 130)?.trim();

  const body = customStep
    ? `${angle.reflection} Guided by ${kandaName} (${sargaNumber}.${shlokaNumber}), ${customStep.charAt(0).toLowerCase()}${customStep.slice(1)} ${angle.callToAction}`
    : `${angle.reflection} Guided by ${kandaName} (${sargaNumber}.${shlokaNumber}), ${angle.action.charAt(0).toLowerCase()}${angle.action.slice(1)} ${angle.callToAction}`;

  return trimYouthPracticalToLimit(body, 88);
}

function buildCorpusPracticalLifeLesson(
  kMeta: { name: string; theme: string },
  kandaNumber: number,
  sargaNum: number,
  shlokaNum: number,
  knownWords: Array<{ iast: string; meaning: string }>
): string {
  const primaryConcept = knownWords[0]?.meaning.split(",")[0].trim() || "steadfastness";
  const secondaryConcept = knownWords[1]?.meaning.split(",")[0].trim() || "discipline";
  const angle = getYouthAngle(`${primaryConcept} ${secondaryConcept}`, kandaNumber);

  const body = `${angle.reflection} Reflecting on ${primaryConcept} in ${kMeta.name} (${sargaNum}.${shlokaNum}), ${angle.action.charAt(0).toLowerCase()}${angle.action.slice(1)} ${angle.callToAction}`;
  return trimYouthPracticalToLimit(body, 88);
}

function buildMeaning(rec: VerifiedIncidentRecord, englishTranslation: string, kandaName: string, sarga: number): DailyInspirationMeaning {
  const situation = rec.actualSituation?.trim() || `This verse appears in ${kandaName}, Sarga ${sarga}.`;
  const context = rec.backgroundContext?.trim() || rec.completeStory?.trim() || situation;
  const principles =
    rec.valuesOrPrinciples && rec.valuesOrPrinciples.length > 0
      ? `Core Ramayana Dharma: ${rec.valuesOrPrinciples.join(", ")}.`
      : `This episode illustrates steadfast adherence to dharma in ${kandaName}.`;
  const humanSit = formatHumanSituation(rec.relevantHumanSituation);
  const modern = humanSit
    ? `In daily life, this wisdom speaks directly to ${humanSit.replace(/\.$/, "").toLowerCase()}, reminding us to act with clarity rather than impulse.`
    : `In modern life, this teaching encourages steadiness, integrity, and thoughtful action under pressure.`;

  return {
    whatItCommunicates:
      englishTranslation !== "Translation Unavailable"
        ? `${englishTranslation} ${situation}`
        : situation,
    ramayanaContext: context,
    dharmaWisdom: principles,
    modernLifeRelation: modern,
  };
}

/**
 * Returns all source-verified Ramayana Daily Inspiration entries distributed round-robin
 * across all 7 Kandas (Bala -> Uttara) so consecutive days span the entire epic.
 */
export function getVerifiedDailyEntries(): CuratedSeed[] {
  if (cachedVerifiedSeeds) return cachedVerifiedSeeds;

  const rawIncidents = getVerifiedIncidentLayer().filter(
    (r) => !r.isGap && r.evidenceClass !== "sanskrit_corpus_sarga"
  );

  const incidentPools = rawIncidents
    .map((rec) => ({
      rec,
      coords: collectVerifiedIncidentCoordinates(rec),
    }))
    .filter((item) => item.coords.length > 0);

  const usedCoords = new Set<string>();
  const kandaCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
  const matchedSeeds: CuratedSeed[] = [];

  for (const y of youth365Data.entries) {
    let bestItem: (typeof incidentPools)[number] | null = null;
    let bestMatch = { score: -1, matchedKeywords: [] as string[], evidenceSummary: "" };
    let bestRank = -Infinity;
    let bestCoord: (typeof incidentPools)[number]["coords"][number] | null = null;

    for (const item of incidentPools) {
      const nextUnused = item.coords.find(
        (c) => !usedCoords.has(`${c.kandaNumber}.${c.sargaNumber}.${c.shlokaNumber}`)
      );
      if (!nextUnused) continue;

      const match = scoreYouthLessonAgainstIncident(y, item.rec);
      const kCount = kandaCounts[item.rec.kandaNumber] || 0;
      const kandaBalanceBonus = Math.max(0, 52 - kCount) * 0.55;
      const overCapPenalty = kCount >= 56 ? -500 : kCount >= 52 ? -8 : 0;
      const weakMatchPenalty = match.score < 3 ? -1000 : 0;
      const explicitBonus = nextUnused.isExplicitIncidentRef ? 0.5 : 0;
      const rank = match.score + kandaBalanceBonus + overCapPenalty + weakMatchPenalty + explicitBonus;

      if (
        rank > bestRank ||
        (rank === bestRank && bestItem && item.rec.incidentId < bestItem.rec.incidentId)
      ) {
        bestRank = rank;
        bestItem = item;
        bestMatch = match;
        bestCoord = nextUnused;
      }
    }

    if (!bestItem || !bestCoord) continue;

    const { rec } = bestItem;
    const kMeta = KANDA_SLUG_BY_NUMBER[rec.kandaNumber];
    if (!kMeta) continue;

    const coordKey = `${bestCoord.kandaNumber}.${bestCoord.sargaNumber}.${bestCoord.shlokaNumber}`;
    usedCoords.add(coordKey);
    kandaCounts[rec.kandaNumber] = (kandaCounts[rec.kandaNumber] || 0) + 1;

    const sanskrit = bestCoord.sanskrit;
    const iast = devanagariToIAST(sanskrit);
    const breakdown = explainShlokaWordByWord(
      sanskrit,
      iast,
      bestCoord.englishAvailable ? bestCoord.englishTranslation : "",
      coordKey
    );

    const wordBreakdown: DailyWordBreakdownItem[] = breakdown.words.map((w) => {
      const hasKnownMeaning =
        w.confidence !== "unknown" && !/meaning not in local lexicon/i.test(w.meaning);
      return {
        devanagari: w.devanagari,
        iast: w.iast,
        grammaticalRole: w.grammaticalRole,
        englishMeaning: hasKnownMeaning ? w.meaning : "Meaning unavailable in local lexicon",
        englishAvailable: hasKnownMeaning,
        teluguMeaning: null,
        confidence: w.confidence,
      };
    });

    const sourceGroundingStatus: "VERIFIED" | "NEEDS REVIEW" | "REJECTED" =
      bestMatch.score >= 3 && bestMatch.matchedKeywords.length >= 2
        ? "VERIFIED"
        : bestMatch.score >= 1
          ? "NEEDS REVIEW"
          : "REJECTED";

    const actionLower = `${y.action.charAt(0).toLowerCase()}${y.action.slice(1)}`;
    const topicPhrase = y.topicCategory.toLowerCase();
    let combined = `${y.reflection} Grounded in ${kMeta.name} (${bestCoord.sargaNumber}.${bestCoord.shlokaNumber}) on ${topicPhrase}, ${actionLower} ${y.callToAction}`;
    if (combined.trim().split(/\s+/).length < 38) {
      const keyConcept = wordBreakdown
        .find((w) => w.englishAvailable)
        ?.englishMeaning.split(",")[0]
        .trim()
        .toLowerCase();
      if (keyConcept) {
        combined = `${combined} Let the Ramayana ideal of ${keyConcept} anchor your resolve.`;
      } else {
        combined = `${combined} Practice this steady discipline one deliberate step at a time.`;
      }
    }

    const entryId = `VR-${bestCoord.kandaNumber}-${bestCoord.sargaNumber}-${bestCoord.shlokaNumber}`;
    const englishPractical = trimYouthPracticalToLimit(combined, 88);
    const englishPracticalHash = crypto
      .createHash("sha256")
      .update(englishPractical, "utf8")
      .digest("hex");

    const teInc = (teAuthoringData as any)?.incidents?.[rec.incidentId];
    const tePrinciple =
      teInc?.scripturalPrinciple?.reviewStatus === "approved" && teInc?.scripturalPrinciple?.te
        ? String(teInc.scripturalPrinciple.te).trim()
        : undefined;

    const teLessonRec = (daily365LifeLessonsTe as any)?.entries?.[entryId];
    const tePracticalText =
      typeof teLessonRec?.teLifeLesson === "string"
        ? teLessonRec.teLifeLesson.trim()
        : "";
    const isTeLessonApproved =
      teLessonRec?.reviewStatus === "approved" &&
      tePracticalText.length > 0 &&
      /[\u0C00-\u0C7F]/.test(tePracticalText) &&
      teLessonRec?.sourceHash === englishPracticalHash;
    const tePractical = isTeLessonApproved ? tePracticalText : undefined;

    const teContemplation =
      teInc?.finalGuidance?.mostImportantLesson?.reviewStatus === "approved" &&
      teInc?.finalGuidance?.mostImportantLesson?.te
        ? String(teInc.finalGuidance.mostImportantLesson.te).trim()
        : undefined;

    matchedSeeds.push({
      id: entryId,
      incidentId: rec.incidentId,
      matchedIncidentId: rec.incidentId,
      sourceGroundingStatus,
      groundingEvidence: `${bestMatch.evidenceSummary} [Matched concepts: ${bestMatch.matchedKeywords.join(", ") || "none"}]`,
      kandaNumber: bestCoord.kandaNumber,
      kandaName: kMeta.name,
      kandaSlug: kMeta.slug,
      sargaNumber: bestCoord.sargaNumber,
      shlokaNumber: bestCoord.shlokaNumber,
      referenceLabel: `${kMeta.name.toUpperCase()}, SARGA ${bestCoord.sargaNumber}, SHLOKA ${bestCoord.shlokaNumber}`,
      exploreUrl: `/kandas/${kMeta.slug}/${bestCoord.sargaNumber}?shloka=${bestCoord.shlokaNumber}`,
      originalSanskrit: sanskrit,
      transliteration: iast,
      wordBreakdown,
      englishTranslation: bestCoord.englishTranslation,
      englishAvailable: bestCoord.englishAvailable,
      teluguTranslation: bestCoord.teluguTranslation,
      teluguAvailable: bestCoord.teluguAvailable,
      meaning: buildMeaning(rec, bestCoord.englishTranslation, kMeta.name, bestCoord.sargaNumber),
      contemplationQuestion: buildContemplationQuestion(rec),
      practicalApplication: englishPractical,
      dailyWisdom: y.dailyWisdom,
      topicCategory: y.topicCategory,
      teluguGuidance:
        tePrinciple || tePractical || teContemplation
          ? {
              dailyWisdom: tePrinciple,
              practicalApplication: tePractical,
              contemplationQuestion: teContemplation,
            }
          : undefined,
      shortPreview: y.dailyWisdom,
      provenance: {
        sourceFile: bestCoord.sourceFile,
        verified: true,
        translationNote: bestCoord.englishAvailable
          ? "Sanskrit verified from local 7-Kanda corpus; translations from verified local incident records."
          : "Sanskrit verified from local 7-Kanda corpus; shloka translation unavailable locally (incident context verified).",
      },
    });
  }

  // Round-robin interleave the incident-matched entries across all 7 Kandas
  const matchedByKanda = new Map<number, CuratedSeed[]>();
  for (let k = 1; k <= 7; k++) matchedByKanda.set(k, []);
  for (const s of matchedSeeds) {
    matchedByKanda.get(s.kandaNumber)?.push(s);
  }
  const interleavedMatched: CuratedSeed[] = [];
  let maxBucketLen = 0;
  for (let k = 1; k <= 7; k++) {
    maxBucketLen = Math.max(maxBucketLen, matchedByKanda.get(k)!.length);
  }
  for (let i = 0; i < maxBucketLen; i++) {
    for (let k = 1; k <= 7; k++) {
      const b = matchedByKanda.get(k)!;
      if (i < b.length) interleavedMatched.push(b[i]);
    }
  }

  cachedVerifiedSeeds = interleavedMatched;
  return cachedVerifiedSeeds;
}


/**
 * Deterministically selects the Ramayana Daily Inspiration for a given calendar date.
 * Same date always returns the exact same entry across renders, refreshes, and timezones.
 */
export function getDailyInspirationByDate(dateInput: Date | string): DailyInspirationEntry {
  const dateKey = toLocalDateKey(dateInput);
  const displayDate = formatDateKeyDisplay(dateKey);
  const entries = getVerifiedDailyEntries();
  if (entries.length === 0) {
    throw new Error("No verified Ramayana Daily Inspiration entries available in local corpus.");
  }
  const dayNum = getEpochDayNumber(dateKey);
  const index = ((dayNum % entries.length) + entries.length) % entries.length;
  return {
    ...entries[index],
    dateKey,
    displayDate,
  };
}

export function getDailyInspiration(dateInput?: Date | string): DailyInspirationEntry {
  return getDailyInspirationByDate(dateInput ?? toLocalDateKey(new Date()));
}

/**
 * Returns Day 1 (Today), Day 2 (Yesterday), Day 3 (2 Days Ago), Day 4 (3 Days Ago), etc.,
 * each resolved deterministically via getDailyInspirationByDate.
 */
export function getPreviousInspirations(
  dateInput?: Date | string,
  limit = 4
): PreviousInspirationItem[] {
  const baseKey = toLocalDateKey(dateInput);
  const safeLimit = Math.max(1, Math.min(limit, 30));
  const items: PreviousInspirationItem[] = [];

  for (let offset = 0; offset < safeLimit; offset++) {
    const dk = shiftDateKey(baseKey, -offset);
    const entry = getDailyInspirationByDate(dk);
    const relativeLabel =
      offset === 0
        ? "Today's Inspiration"
        : offset === 1
        ? "Yesterday's Inspiration"
        : `${offset} Days Ago`;

    items.push({
      dayNumber: offset + 1,
      dayLabel: `Day ${offset + 1}`,
      relativeLabel,
      dateKey: dk,
      displayDate: entry.displayDate,
      entry,
    });
  }

  return items;
}
