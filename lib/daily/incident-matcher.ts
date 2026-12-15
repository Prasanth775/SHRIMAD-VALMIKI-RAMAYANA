import type { VerifiedIncidentRecord } from "../phase2/incident-understanding";
import { verifyScripturalReference, getCorpusData } from "../grounding/source-verifier";

export interface YouthLessonInput {
  dayNumber: number;
  topicCategory: string;
  reflection: string;
  action: string;
  callToAction: string;
  dailyWisdom: string;
}

export interface IncidentMatchScore {
  score: number;
  matchedKeywords: string[];
  evidenceSummary: string;
}

const MATCH_STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "into", "your", "you",
  "are", "was", "were", "have", "has", "had", "what", "when", "where", "which",
  "who", "why", "how", "can", "could", "would", "should", "will", "not", "but",
  "about", "there", "their", "they", "them", "then", "than", "also", "been",
  "being", "does", "did", "doing", "more", "most", "some", "such", "only",
  "today", "daily", "life", "young", "people", "instead", "before", "after",
  "make", "keep", "take", "give", "without", "every", "one", "two", "three",
  "four", "five", "ten", "once", "even", "just", "real", "true", "good",
  "person", "people", "thing", "things", "time", "times", "week", "month",
  "months", "year", "years", "second", "seconds", "minute", "minutes", "hour",
  "hours", "water", "drink", "word", "words", "work", "feel", "stay", "leave",
  "move", "moving", "next", "first", "last", "other", "another", "much", "many",
]);

const TOPIC_EXPANSION_RULES: Array<{ test: RegExp; concepts: string[] }> = [
  {
    test: /confidence|self-respect|self-doubt|worthy|courage|fear|anxiety|overthink|stage/i,
    concepts: ["courage", "strength", "fear", "doubt", "resolve", "steadiness", "hanuman", "jambavan", "overcome", "leap", "confidence"],
  },
  {
    test: /career|unemployment|job|rejection|failure|setback|persever|difficult|resilien/i,
    concepts: ["effort", "perseverance", "duty", "action", "failure", "setback", "patience", "steadiness", "exile", "search", "resolve", "dharma"],
  },
  {
    test: /education|exam|learn|study|discipline|consisten|procrastinat|laziness|time|distract|social media|phone/i,
    concepts: ["discipline", "focus", "teacher", "guru", "tapas", "austerity", "restraint", "senses", "steadiness", "study", "vishwamitra"],
  },
  {
    test: /compar|jealous|envy|ego|humil|arrogance|success|criticism|respect/i,
    concepts: ["ego", "pride", "arrogance", "humility", "jealousy", "envy", "respect", "calm", "ravana", "parashurama", "kaikeyi", "manthara"],
  },
  {
    test: /honest|truth|integrity|trust|loyal|betray|promis|commit|responsib|ethic|peer/i,
    concepts: ["truth", "satya", "vow", "promise", "integrity", "trust", "loyalty", "dasharatha", "bharata", "vibhishana", "sugriva", "dharma"],
  },
  {
    test: /family|parent|mother|father|brother|elder|home/i,
    concepts: ["father", "mother", "brother", "family", "duty", "obedience", "dasharatha", "kausalya", "sumitra", "bharata", "lakshmana"],
  },
  {
    test: /anger|emotion|calm|patience|decision|impuls/i,
    concepts: ["anger", "krodha", "calm", "patience", "composure", "forbearance", "equanimity", "counsel", "wise", "restraint"],
  },
  {
    test: /friend|companion|leader|team|gratitude|kindness|compassion|help|purpose|growth|value/i,
    concepts: ["friend", "alliance", "teamwork", "leadership", "gratitude", "kindness", "compassion", "service", "jatayu", "guha", "shabari"],
  },
];

function tokenize(text: string): string[] {
  return (text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !MATCH_STOPWORDS.has(w));
}

export function scoreYouthLessonAgainstIncident(
  youth: YouthLessonInput,
  rec: VerifiedIncidentRecord
): IncidentMatchScore {
  const youthText = `${youth.topicCategory} ${youth.reflection} ${youth.action} ${youth.callToAction} ${youth.dailyWisdom}`;
  const baseTokens = new Set(tokenize(youthText));

  for (const rule of TOPIC_EXPANSION_RULES) {
    if (rule.test.test(youth.topicCategory)) {
      for (const c of rule.concepts) baseTokens.add(c);
    }
  }

  const principlesText = (rec.valuesOrPrinciples || []).join(" ").toLowerCase();
  const humanSitText = Array.isArray(rec.relevantHumanSituation)
    ? rec.relevantHumanSituation.join(" ").toLowerCase()
    : String(rec.relevantHumanSituation || "").toLowerCase();
  const situationText = `${rec.actualSituation || ""} ${rec.englishTranslation || ""}`.toLowerCase();
  const storyText = `${rec.backgroundContext || ""} ${rec.completeStory || ""} ${(rec.practicalSteps || []).join(" ")}`.toLowerCase();

  let score = 0;
  const matchedKeywords = new Set<string>();

  baseTokens.forEach((tok) => {
    const re = new RegExp(`\\b${tok.slice(0, Math.max(4, tok.length - 1))}`, "i");
    if (re.test(principlesText)) {
      score += 3;
      matchedKeywords.add(tok);
    } else if (re.test(humanSitText)) {
      score += 3;
      matchedKeywords.add(tok);
    } else if (re.test(situationText)) {
      score += 2;
      matchedKeywords.add(tok);
    } else if (re.test(storyText)) {
      score += 1;
      matchedKeywords.add(tok);
    }
  });

  const principleLabel = (rec.valuesOrPrinciples || []).slice(0, 2).join(", ") || "Ramayana Dharma";
  const evidenceSummary = `${rec.incidentId} (${rec.kanda}, Sarga ${rec.sarga}) — Principles: ${principleLabel}. Situation: ${rec.actualSituation.slice(0, 140)}`;

  return {
    score,
    matchedKeywords: Array.from(matchedKeywords).slice(0, 8),
    evidenceSummary,
  };
}

export interface IncidentCoordinateCandidate {
  kandaNumber: number;
  sargaNumber: number;
  shlokaNumber: number;
  sanskrit: string;
  englishTranslation: string;
  englishAvailable: boolean;
  teluguTranslation: string;
  teluguAvailable: boolean;
  sourceFile: string;
  isExplicitIncidentRef: boolean;
}

const KANDA_FILE_BY_NUM: Record<number, { name: string; file: string }> = {
  1: { name: "Bala Kanda", file: "1_balakanda.json" },
  2: { name: "Ayodhya Kanda", file: "2_ayodhyakanda.json" },
  3: { name: "Aranya Kanda", file: "3_aranyakanda.json" },
  4: { name: "Kishkindha Kanda", file: "4_kishkindhakanda.json" },
  5: { name: "Sundara Kanda", file: "5_sundarakanda.json" },
  6: { name: "Yuddha Kanda", file: "6_yudhhakanda.json" },
  7: { name: "Uttara Kanda", file: "7_uttarakanda.json" },
};

export function collectVerifiedIncidentCoordinates(
  rec: VerifiedIncidentRecord
): IncidentCoordinateCandidate[] {
  const kMeta = KANDA_FILE_BY_NUM[rec.kandaNumber];
  if (!kMeta) return [];

  const results: IncidentCoordinateCandidate[] = [];
  const seen = new Set<string>();

  const tryAdd = (
    sargaNum: number,
    shlokaNum: number,
    enTrans: string,
    teTrans: string,
    isExplicitIncidentRef: boolean
  ) => {
    const key = `${rec.kandaNumber}.${sargaNum}.${shlokaNum}`;
    if (seen.has(key)) return;
    const verification = verifyScripturalReference(kMeta.name, sargaNum, shlokaNum);
    if (!verification.verified || !verification.sourceText) return;
    seen.add(key);

    const rawEn = (enTrans || "").trim();
    const englishAvailable = Boolean(rawEn && !/unavailable in local source/i.test(rawEn));
    const rawTe = (teTrans || "").trim();
    const teluguAvailable = Boolean(rawTe && !/unavailable in local source/i.test(rawTe));

    results.push({
      kandaNumber: rec.kandaNumber,
      sargaNumber: sargaNum,
      shlokaNumber: shlokaNum,
      sanskrit: verification.sourceText.trim(),
      englishTranslation: englishAvailable ? rawEn : "Translation Unavailable",
      englishAvailable,
      teluguTranslation: teluguAvailable ? rawTe : "Translation Unavailable",
      teluguAvailable,
      sourceFile: verification.evidence?.sourceFile || kMeta.file,
      isExplicitIncidentRef,
    });
  };

  // 1. Explicit exactShlokaReferences on the incident
  for (const ref of rec.exactShlokaReferences || []) {
    const m = ref.match(/^(\d+)\.(\d+)\.(\d+)$/);
    if (m && Number(m[1]) === rec.kandaNumber) {
      const isPrimary = results.length === 0;
      tryAdd(
        Number(m[2]),
        Number(m[3]),
        isPrimary ? rec.englishTranslation : "",
        isPrimary ? rec.teluguTranslation : "",
        true
      );
    }
  }

  // 2. Supporting Shloka Evidence items
  for (const ev of rec.supportingShlokaEvidence || []) {
    if (Number.isFinite(ev.sarga) && Number.isFinite(ev.shloka)) {
      tryAdd(
        ev.sarga,
        ev.shloka,
        ev.translationStatus === "Available" ? ev.englishTranslation : "",
        ev.translationStatus === "Available" ? ev.teluguTranslation : "",
        true
      );
    }
  }

  // 3. Same-Sarga corpus verses from the incident's primary Sarga
  const primarySarga = results[0]?.sargaNumber || Number(String(rec.sarga).split("-")[0]) || 1;
  const rows = getCorpusData(kMeta.file);
  for (const row of rows) {
    if (row.sarg === primarySarga) {
      tryAdd(row.sarg, row.shloka, "", "", false);
    }
  }

  return results;
}
