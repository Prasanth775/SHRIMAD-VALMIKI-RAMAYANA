import type { DailyInspirationEntry } from "./daily-date";

const AUDIT_STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "into", "your", "you",
  "are", "was", "were", "have", "has", "had", "what", "when", "where", "which",
  "who", "whom", "why", "how", "can", "could", "would", "should", "will", "shall",
  "not", "but", "about", "there", "their", "they", "them", "then", "than", "also",
  "been", "being", "does", "did", "doing", "more", "most", "some", "such", "only",
  "very", "much", "many", "each", "other", "all", "any", "one", "two", "three",
  "today", "everyday", "daily", "life", "young", "people", "instead", "before",
  "kanda", "sarga", "shloka", "ramayana", "valmiki", "bala", "ayodhya", "aranya",
  "kishkindha", "sundara", "yuddha", "uttara",
]);

function tokenizeForAudit(text: string): string[] {
  return (text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !AUDIT_STOPWORDS.has(w));
}

export function computeJaccardSimilarity(a: string, b: string): number {
  const sa = new Set(tokenizeForAudit(a));
  const sb = new Set(tokenizeForAudit(b));
  if (sa.size === 0 || sb.size === 0) return 0;
  let inter = 0;
  sa.forEach((t) => {
    if (sb.has(t)) inter++;
  });
  const union = sa.size + sb.size - inter;
  return union === 0 ? 0 : inter / union;
}

export interface UniquenessAuditReport {
  totalEntries: number;
  uniqueCoordinates: number;
  uniqueLifeLessons: number;
  uniqueDailyWisdoms: number;
  exactDuplicateLessons: number;
  exactDuplicateWisdoms: number;
  nearDuplicateLessonPairs: Array<{ dayA: number; dayB: number; similarity: number }>;
  nearDuplicateWisdomPairs: Array<{ dayA: number; dayB: number; similarity: number }>;
  maxLessonSimilarity: number;
  maxWisdomSimilarity: number;
  wordCountOutOfRange: Array<{ day: number; words: number }>;
  topicDistribution: Record<string, number>;
  passed: boolean;
}

/**
 * Runs a full 365-day exact-duplicate, near-duplicate (Jaccard semantic/lexical overlap),
 * word-count, coordinate-uniqueness, and topic-balance audit.
 */
export function run365UniquenessAudit(
  entries: Array<Pick<DailyInspirationEntry, "kandaNumber" | "sargaNumber" | "shlokaNumber" | "practicalApplication" | "dailyWisdom" | "topicCategory">>
): UniquenessAuditReport {
  const coords = new Set<string>();
  const lessonSet = new Set<string>();
  const wisdomSet = new Set<string>();
  const topicDistribution: Record<string, number> = {};
  const wordCountOutOfRange: Array<{ day: number; words: number }> = [];

  let exactDuplicateLessons = 0;
  let exactDuplicateWisdoms = 0;

  entries.forEach((e, idx) => {
    coords.add(`${e.kandaNumber}.${e.sargaNumber}.${e.shlokaNumber}`);

    const normLesson = (e.practicalApplication || "").trim().toLowerCase();
    if (lessonSet.has(normLesson)) exactDuplicateLessons++;
    lessonSet.add(normLesson);

    const normWisdom = (e.dailyWisdom || "").trim().toLowerCase();
    if (wisdomSet.has(normWisdom)) exactDuplicateWisdoms++;
    wisdomSet.add(normWisdom);

    const words = (e.practicalApplication || "").trim().split(/\s+/).filter(Boolean).length;
    if (words < 35 || words > 95) {
      wordCountOutOfRange.push({ day: idx + 1, words });
    }

    const topic = e.topicCategory || "uncategorized";
    topicDistribution[topic] = (topicDistribution[topic] || 0) + 1;
  });

  // Tokenize once for fast O(N^2) pairwise Jaccard across all 66,430 pairs
  const lessonSets = entries.map((e) => new Set(tokenizeForAudit(e.practicalApplication || "")));
  const wisdomSets = entries.map((e) => new Set(tokenizeForAudit(e.dailyWisdom || "")));

  const nearDuplicateLessonPairs: Array<{ dayA: number; dayB: number; similarity: number }> = [];
  const nearDuplicateWisdomPairs: Array<{ dayA: number; dayB: number; similarity: number }> = [];
  let maxLessonSimilarity = 0;
  let maxWisdomSimilarity = 0;

  const jaccardSets = (sa: Set<string>, sb: Set<string>): number => {
    if (sa.size === 0 || sb.size === 0) return 0;
    let inter = 0;
    sa.forEach((t) => {
      if (sb.has(t)) inter++;
    });
    return inter / (sa.size + sb.size - inter);
  };

  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const lSim = jaccardSets(lessonSets[i], lessonSets[j]);
      if (lSim > maxLessonSimilarity) maxLessonSimilarity = lSim;
      if (lSim >= 0.55) {
        nearDuplicateLessonPairs.push({
          dayA: i + 1,
          dayB: j + 1,
          similarity: Number(lSim.toFixed(4)),
        });
      }

      const wSim = jaccardSets(wisdomSets[i], wisdomSets[j]);
      if (wSim > maxWisdomSimilarity) maxWisdomSimilarity = wSim;
      if (wSim >= 0.55) {
        nearDuplicateWisdomPairs.push({
          dayA: i + 1,
          dayB: j + 1,
          similarity: Number(wSim.toFixed(4)),
        });
      }
    }
  }

  const passed =
    entries.length === 365 &&
    coords.size === 365 &&
    exactDuplicateLessons === 0 &&
    exactDuplicateWisdoms === 0 &&
    nearDuplicateLessonPairs.length === 0 &&
    nearDuplicateWisdomPairs.length === 0 &&
    wordCountOutOfRange.length === 0 &&
    Object.keys(topicDistribution).length >= 20;

  return {
    totalEntries: entries.length,
    uniqueCoordinates: coords.size,
    uniqueLifeLessons: lessonSet.size,
    uniqueDailyWisdoms: wisdomSet.size,
    exactDuplicateLessons,
    exactDuplicateWisdoms,
    nearDuplicateLessonPairs: nearDuplicateLessonPairs.slice(0, 25),
    nearDuplicateWisdomPairs: nearDuplicateWisdomPairs.slice(0, 25),
    maxLessonSimilarity: Number(maxLessonSimilarity.toFixed(4)),
    maxWisdomSimilarity: Number(maxWisdomSimilarity.toFixed(4)),
    wordCountOutOfRange: wordCountOutOfRange.slice(0, 25),
    topicDistribution,
    passed,
  };
}
