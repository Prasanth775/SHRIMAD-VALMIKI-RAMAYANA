/**
 * Phase 2 — Dynamic Seven-Kanda Retrieval Engine
 *
 * Searches ALL SEVEN KANDAS dynamically using multiple deterministic techniques:
 * - BM25
 * - TF-IDF
 * - N-gram Matching (bigrams / trigrams)
 * - Phrase Matching
 * - Fuzzy Matching (Levenshtein similarity for spelling/transliteration variants)
 * - Concept Matching
 * - Contextual Feature Matching
 * - Structured Incident Retrieval + Grouped Corpus Shloka Retrieval
 *
 * Rules:
 * - Zero RAG, zero embeddings, zero vector databases, zero external LLM APIs.
 * - Zero reliance on legacy Q&A CSV datasets.
 * - Read-time deduplication for the 61 duplicate sarg:shloka keys in
 *   3_aranyakanda.json (Sarga 34) and 4_kishkindhakanda.json (Sarga 10).
 * - Retrieval scores surface candidates ONLY — final relevance is decided
 *   by the Meaning-Based Relevance Analyzer & Contextual Ranker.
 */

import { QuestionUnderstanding } from "../nlp/question-understanding";
import { getCorpusData, KANDA_CANONICAL_NAMES, SourceVerse } from "../grounding/source-verifier";
import {
  VerifiedIncidentRecord,
  getVerifiedIncidentLayer,
  buildCorpusGroupIncident,
} from "./incident-understanding";

export interface RetrievalTechniqueScores {
  bm25: number;
  tfidf: number;
  ngram: number;
  phrase: number;
  fuzzy: number;
  concept: number;
  contextualFeature: number;
  combinedRetrievalScore: number;
}

export interface RetrievedCandidate {
  incident: VerifiedIncidentRecord;
  scores: RetrievalTechniqueScores;
  matchedTerms: string[];
  matchedNgrams: string[];
  sourceOrigin: "incident_layer" | "corpus_sarga_group";
}

const KANDA_FILES: Array<{ number: number; name: string; file: string }> = [
  { number: 1, name: "Bala Kanda", file: "1_balakanda.json" },
  { number: 2, name: "Ayodhya Kanda", file: "2_ayodhyakanda.json" },
  { number: 3, name: "Aranya Kanda", file: "3_aranyakanda.json" },
  { number: 4, name: "Kishkindha Kanda", file: "4_kishkindhakanda.json" },
  { number: 5, name: "Sundara Kanda", file: "5_sundarakanda.json" },
  { number: 6, name: "Yuddha Kanda", file: "6_yudhhakanda.json" },
  { number: 7, name: "Uttara Kanda", file: "7_uttarakanda.json" },
];

// Sanskrit Devanagari roots mapped to English semantic concepts for direct corpus search
const CONCEPT_TO_DEVANAGARI: Record<string, string[]> = {
  fear: ["भय", "भीत", "त्रास", "शङ्का"],
  anxiety: ["चिन्त", "शोक", "आकुल", "व्याकुल"],
  anger: ["क्रोध", "कोप", "रोष", "अमर्ष"],
  betrayal: ["द्रोह", "विश्वास", "छल", "वञ्च"],
  trust: ["विश्वास", "सत्य", "मित्र", "सख"],
  friend: ["मित्र", "सख", "सुहृद", "सख्य"],
  family: ["कुल", "पितृ", "मातृ", "भ्रातृ", "पुत्र"],
  duty: ["धर्म", "कर्तव्य", "नियोग"],
  responsibility: ["भार", "धर्म", "रक्ष", "पालन"],
  courage: ["धैर्य", "वीर्य", "बल", "तेज", "उत्साह"],
  patience: ["क्षमा", "धृति", "शम", "सहन"],
  grief: ["शोक", "दुःख", "विषाद", "रुद"],
  sorrow: ["शोक", "दुःख", "खेद"],
  failure: ["विफल", "नाश", "भङ्ग", "अर्थ"],
  decision: ["निश्चय", "बुद्धि", "मन्त्र", "विचार"],
  insult: ["अवमान", "अपमान", "धिक्"],
  guilt: ["पाप", "दोष", "अधर्म", "पश्चात्"],
  truth: ["सत्य", "ऋत", "धर्म"],
  lonely: ["एकाकी", "विहीन", "शून्य"],
  suffer: ["दुःख", "क्लेश", "पीड"],
};

const STOP = new Set([
  "a", "an", "the", "in", "on", "at", "to", "for", "with", "from", "by", "about",
  "is", "am", "are", "was", "were", "be", "been", "have", "has", "had", "do", "does",
  "did", "i", "my", "me", "we", "you", "your", "they", "their", "and", "or", "but",
  "not", "no", "so", "if", "of", "as", "that", "this", "it", "how", "what", "why",
  "when", "where", "who", "which", "still", "even", "keep", "cannot", "can", "will",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !/^\d+$/.test(w) && !STOP.has(w));
}

function buildNgrams(tokens: string[], n: number): string[] {
  const grams: string[] = [];
  for (let i = 0; i <= tokens.length - n; i++) {
    grams.push(tokens.slice(i, i + n).join(" "));
  }
  return grams;
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = i - 1;
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[n];
}

function fuzzyTokenMatch(qToken: string, docTokens: string[]): number {
  if (qToken.length < 4) return 0;
  let best = 0;
  for (const dt of docTokens) {
    if (dt === qToken) return 1;
    if (Math.abs(dt.length - qToken.length) > 2) continue;
    const dist = levenshtein(qToken, dt);
    const maxLen = Math.max(qToken.length, dt.length);
    const sim = 1 - dist / maxLen;
    if (sim >= 0.78 && sim > best) best = sim;
  }
  return best;
}

/**
 * Deduplicates SourceVerse entries for a Kanda at read time without modifying
 * the original JSON files (handles the 61 duplicate sarg:shloka keys in
 * 3_aranyakanda.json Sarga 34 and 4_kishkindhakanda.json Sarga 10).
 */
export function getDeduplicatedKandaVerses(fileName: string): SourceVerse[] {
  const raw = getCorpusData(fileName);
  const seen = new Set<string>();
  const deduped: SourceVerse[] = [];
  for (const v of raw) {
    const key = `${v.sarg}:${v.shloka}`;
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(v);
    }
  }
  return deduped;
}

const RETRIEVAL_CONCEPT_EXPANSIONS: Record<string, string[]> = {
  unemployed: ["career", "perseverance", "hope", "confidence", "setback"],
  placed: ["career", "job", "success", "perseverance"],
  dignity: ["respect", "insult", "humiliation", "composure", "restraint"],
  attacked: ["insult", "humiliation", "conflict", "restraint"],
  household: ["family", "home", "conflict"],
  deceived: ["betrayal", "trust", "deception"],
  ally: ["friend", "trust", "alliance"],
  tirelessly: ["effort", "perseverance", "disappointment"],
  disrespecting: ["respect", "insult", "disappointment"],
  respect: ["dignity", "appreciation", "composure", "humiliation"],
  respects: ["dignity", "appreciation", "composure", "humiliation"],
  presentation: ["confidence", "self-confidence", "doubt", "hesitation", "courage"],
  insecure: ["self-doubt", "confidence", "doubt", "courage", "comparison"],
  comparing: ["self-doubt", "confidence", "envy", "contentment"],
  colleagues: ["workplace", "comparison", "fairness", "ethics"],
  father: ["family", "parents", "duty", "respect", "conflict"],
  arguments: ["conflict", "dispute", "restraint", "communication", "family"],
  ignoring: ["loneliness", "isolation", "hurt", "friendship", "dignity"],
  debts: ["financial", "responsibility", "hardship", "patience", "duty", "livelihood"],
  rent: ["financial", "responsibility", "hardship", "duty", "livelihood"],
  emi: ["financial", "debt", "responsibility", "hardship", "duty"],
  loan: ["financial", "debt", "responsibility", "hardship", "duty"],
  fake: ["ethics", "truth", "dharma", "integrity", "honest"],
  certificate: ["ethics", "truth", "dharma", "integrity"],
  auditorium: ["confidence", "self-confidence", "fear", "courage", "hesitation"],
  terrifies: ["fear", "courage", "confidence", "anxiety"],
  keynote: ["confidence", "self-confidence", "fear", "courage", "hesitation"],
  freeze: ["fear", "courage", "confidence", "anxiety"],
  acknowledges: ["recognition", "appreciation", "duty", "selfless", "disappointment"],
  contribution: ["effort", "duty", "recognition", "appreciation"],
  promised: ["vow", "promise", "truth", "duty", "resolve"],
  shady: ["ethics", "dharma", "truth", "honest", "integrity"],
  arrogance: ["ego", "pride", "humility", "modesty", "restraint"],
  gurthinchatledhu: ["recognition", "unappreciated", "duty", "selfless", "disappointment"],
  unappreciated: ["recognition", "duty", "selfless", "perseverance", "disappointment"],
  overthinking: ["calm", "patience", "discipline", "mind", "peace"],
  aalochisthunnanu: ["overthinking", "calm", "patience", "mind", "peace"],
  belittled: ["insult", "humiliation", "composure", "dignity", "restraint"],
  slanders: ["rumors", "betrayal", "trust", "deception"],
};

/**
 * Extracts semantic retrieval concepts from Phase 1 QuestionUnderstanding.
 */
export function extractRetrievalConcepts(understanding: QuestionUnderstanding): string[] {
  const raw = [
    ...understanding.importantConcepts,
    ...understanding.emotionalState,
    ...understanding.context.flatMap((c) => c.split(/\s+/)),
    ...understanding.peopleInvolved,
    ...understanding.characterNames,
    ...tokenize(understanding.actualProblem),
    ...tokenize(understanding.originalQuestion),
  ];
  const expanded: string[] = [];
  for (const item of raw) {
    const lower = item.toLowerCase();
    if (lower.length > 2 && !STOP.has(lower)) {
      expanded.push(lower);
      const ex = Object.prototype.hasOwnProperty.call(RETRIEVAL_CONCEPT_EXPANSIONS, lower)
        ? RETRIEVAL_CONCEPT_EXPANSIONS[lower]
        : undefined;
      if (ex) expanded.push(...ex);
    }
  }
  return Array.from(new Set(expanded));
}

/**
 * Searches all 7 Kanda JSON files directly for Sanskrit verses matching
 * the extracted semantic concepts, grouping hits by (kanda, sarga).
 */
function retrieveGroupedCorpusIncidents(
  concepts: string[],
  maxGroupsPerKanda = 1
): RetrievedCandidate[] {
  const devanagariStems = new Map<string, string[]>();
  for (const c of concepts) {
    const stems = CONCEPT_TO_DEVANAGARI[c];
    if (stems) devanagariStems.set(c, stems);
  }
  if (devanagariStems.size === 0) return [];

  const results: RetrievedCandidate[] = [];

  for (const kf of KANDA_FILES) {
    const verses = getDeduplicatedKandaVerses(kf.file);
    const sargaBuckets = new Map<number, { verses: SourceVerse[]; matched: Set<string>; hits: number }>();

    for (const v of verses) {
      let verseHits = 0;
      const matchedInVerse: string[] = [];
      for (const [concept, stems] of Array.from(devanagariStems.entries())) {
        if (stems.some((stem) => v.text.includes(stem))) {
          verseHits++;
          matchedInVerse.push(concept);
        }
      }
      if (verseHits > 0) {
        if (!sargaBuckets.has(v.sarg)) {
          sargaBuckets.set(v.sarg, { verses: [], matched: new Set(), hits: 0 });
        }
        const bucket = sargaBuckets.get(v.sarg)!;
        if (bucket.verses.length < 3) bucket.verses.push(v);
        for (const m of matchedInVerse) bucket.matched.add(m);
        bucket.hits += verseHits;
      }
    }

    const sortedBuckets = Array.from(sargaBuckets.entries())
      .sort((a, b) => b[1].matched.size * 2 + b[1].hits - (a[1].matched.size * 2 + a[1].hits))
      .slice(0, maxGroupsPerKanda);

    for (const [sarga, bucket] of sortedBuckets) {
      const matchedArr = Array.from(bucket.matched);
      const conceptScore = Math.min(1, matchedArr.length / Math.max(1, devanagariStems.size));
      const inc = buildCorpusGroupIncident(kf.file, kf.number, sarga, bucket.verses, matchedArr);
      results.push({
        incident: inc,
        scores: {
          bm25: Math.min(1, bucket.hits / 6),
          tfidf: Math.min(1, bucket.hits / 6),
          ngram: 0,
          phrase: 0,
          fuzzy: 0,
          concept: conceptScore,
          contextualFeature: 0.2,
          combinedRetrievalScore: Math.min(1, 0.45 * conceptScore + 0.35 * Math.min(1, bucket.hits / 6)),
        },
        matchedTerms: matchedArr,
        matchedNgrams: [],
        sourceOrigin: "corpus_sarga_group",
      });
    }
  }

  return results;
}

/**
 * Unified Dynamic Seven-Kanda Retrieval Engine.
 * Searches all 7 Kandas across both the Verified Incident Layer and raw corpus Sarga groups.
 */
export function retrieveCandidatesAcrossSevenKandas(
  query: string,
  understanding: QuestionUnderstanding,
  options: { maxCandidates?: number; includeCorpusGroups?: boolean } = {}
): RetrievedCandidate[] {
  const maxCandidates = options.maxCandidates ?? 12;
  const includeCorpusGroups = options.includeCorpusGroups ?? true;

  const incidents = getVerifiedIncidentLayer({ legacyDedupeKey: true });
  const qTokens = Array.from(new Set([...tokenize(query), ...extractRetrievalConcepts(understanding)]));
  const qBigrams = buildNgrams(tokenize(query), 2);
  const qLower = query.toLowerCase();

  // Compute corpus-wide IDF across all VerifiedIncidentRecords
  const N = incidents.length;
  const docTokensList = incidents.map((inc) => {
    const fullText = [
      inc.actualSituation,
      inc.backgroundContext,
      inc.relevantHumanSituation,
      inc.keywords.join(" "),
      inc.valuesOrPrinciples.join(" "),
      inc.charactersInvolved.join(" "),
    ].join(" ");
    return {
      inc,
      fullTextLower: fullText.toLowerCase(),
      tokens: tokenize(fullText),
    };
  });

  const avgDocLen =
    docTokensList.reduce((acc, d) => acc + d.tokens.length, 0) / Math.max(1, N);

  const df = new Map<string, number>();
  for (const qt of qTokens) {
    let count = 0;
    for (const d of docTokensList) {
      if (d.tokens.includes(qt)) count++;
    }
    df.set(qt, count);
  }

  const k1 = 1.5;
  const b = 0.75;
  const candidates: RetrievedCandidate[] = [];

  for (const d of docTokensList) {
    const tfMap = new Map<string, number>();
    for (const t of d.tokens) tfMap.set(t, (tfMap.get(t) || 0) + 1);

    let bm25Sum = 0;
    let tfidfSum = 0;
    let fuzzySum = 0;
    const matchedTerms: string[] = [];

    for (const qt of qTokens) {
      const tf = tfMap.get(qt) || 0;
      const docFreq = df.get(qt) || 0;
      const idf = Math.log(1 + (N - docFreq + 0.5) / (docFreq + 0.5));

      if (tf > 0) {
        const bm25Term = (idf * tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (d.tokens.length / avgDocLen)));
        bm25Sum += bm25Term;
        tfidfSum += (1 + Math.log(tf)) * idf;
        matchedTerms.push(qt);
      } else {
        const fz = fuzzyTokenMatch(qt, d.tokens);
        if (fz > 0) {
          fuzzySum += fz;
          matchedTerms.push(qt);
        }
      }
    }

    const normBm25 = Math.min(1, bm25Sum / Math.max(1, Math.min(qTokens.length, 5) * 2.5));
    const normTfidf = Math.min(1, tfidfSum / Math.max(1, Math.min(qTokens.length, 5) * 3.0));
    const normFuzzy = Math.min(1, fuzzySum / Math.max(1, Math.min(qTokens.length, 4)));

    // N-gram matching
    const matchedNgrams = qBigrams.filter((ng) => d.fullTextLower.includes(ng));
    const ngramScore = qBigrams.length > 0 ? Math.min(1, matchedNgrams.length / Math.min(qBigrams.length, 3)) : 0;

    // Phrase matching (multi-word conceptual phrases)
    let phraseHits = 0;
    for (const kw of d.inc.keywords) {
      if (kw.includes(" ") && qLower.includes(kw.toLowerCase())) phraseHits++;
    }
    const phraseScore = Math.min(1, phraseHits / 2);

    // Concept matching (keywords + human situation)
    const kwSet = new Set(d.inc.keywords.map((k) => k.toLowerCase()));
    const conceptHits = qTokens.filter((qt) => kwSet.has(qt)).length;
    const conceptScore = Math.min(1, conceptHits / Math.max(1, Math.min(qTokens.length, 4)));

    // Field-weighted situation + root-cause match (prioritizes actual incident meaning over raw keywords)
    const sitFieldTokens = new Set(
      tokenize(`${d.inc.actualSituation} ${d.inc.relevantHumanSituation} ${d.inc.rootCause}`)
    );
    const sitFieldHits = qTokens.filter((qt) => sitFieldTokens.has(qt)).length;
    const sitFieldScore = Math.min(1, sitFieldHits / Math.max(1, Math.min(qTokens.length, 4)));

    // Character 4-gram overlap for transliteration/spelling variants
    const buildChar4 = (s: string) => {
      const clean = s.toLowerCase().replace(/[^a-z\u0c00-\u0c7f]/g, "");
      const out = new Set<string>();
      for (let i = 0; i <= clean.length - 4; i++) out.add(clean.slice(i, i + 4));
      return out;
    };
    const qC4 = buildChar4(understanding.originalQuestion || query);
    const dC4 = buildChar4(`${d.inc.actualSituation} ${d.inc.relevantHumanSituation}`);
    let c4Hits = 0;
    for (const g of Array.from(qC4)) if (dC4.has(g)) c4Hits++;
    const charNgramScore = qC4.size > 0 ? Math.min(1, c4Hits / Math.min(qC4.size, 12)) : 0;

    // Contextual feature matching (emotions + people + character names)
    let ctxFeatureHits = 0;
    for (const emo of understanding.emotionalState) {
      if (d.fullTextLower.includes(emo.toLowerCase())) ctxFeatureHits++;
    }
    for (const char of understanding.characterNames) {
      if (d.inc.charactersInvolved.some((c) => c.toLowerCase() === char.toLowerCase())) ctxFeatureHits += 2;
    }
    const contextualFeatureScore = Math.min(1, ctxFeatureHits / 3);

    const combinedRetrievalScore = Math.min(
      1,
      0.25 * normBm25 +
      0.15 * normTfidf +
      0.10 * ngramScore +
      0.10 * phraseScore +
      0.10 * normFuzzy +
      0.20 * conceptScore +
      0.10 * contextualFeatureScore
    );

    if (combinedRetrievalScore > 0.08 && matchedTerms.length > 0) {
      candidates.push({
        incident: d.inc,
        scores: {
          bm25: Number(normBm25.toFixed(4)),
          tfidf: Number(normTfidf.toFixed(4)),
          ngram: Number(ngramScore.toFixed(4)),
          phrase: Number(phraseScore.toFixed(4)),
          fuzzy: Number(normFuzzy.toFixed(4)),
          concept: Number(conceptScore.toFixed(4)),
          contextualFeature: Number(contextualFeatureScore.toFixed(4)),
          combinedRetrievalScore: Number(combinedRetrievalScore.toFixed(4)),
        },
        matchedTerms: Array.from(new Set(matchedTerms)),
        matchedNgrams,
        sourceOrigin: "incident_layer",
      });
    }
  }

  // Optionally include direct grouped corpus Sarga candidates across all 7 Kandas
  if (includeCorpusGroups) {
    const corpusGroups = retrieveGroupedCorpusIncidents(qTokens, 1);
    for (const cg of corpusGroups) {
      const dup = candidates.some(
        (c) => c.incident.kandaNumber === cg.incident.kandaNumber && c.incident.sarga === cg.incident.sarga
      );
      if (!dup) candidates.push(cg);
    }
  }

  // Deduplicate by incidentId and fuse ranks via Reciprocal Rank Fusion (RRF) + combinedRetrievalScore
  const deduped = new Map<string, RetrievedCandidate>();
  for (const c of candidates) {
    const existing = deduped.get(c.incident.incidentId);
    if (!existing || c.scores.combinedRetrievalScore > existing.scores.combinedRetrievalScore) {
      deduped.set(c.incident.incidentId, c);
    }
  }

  const dedupList = Array.from(deduped.values());
  const byBm25 = [...dedupList].sort((a, b) => b.scores.bm25 - a.scores.bm25);
  const byTfidf = [...dedupList].sort((a, b) => b.scores.tfidf - a.scores.tfidf);
  const byNgram = [...dedupList].sort((a, b) => b.scores.ngram - a.scores.ngram);
  const rrfK = 60;
  const rrfScore = new Map<string, number>();
  [byBm25, byTfidf, byNgram].forEach((ranked) => {
    ranked.forEach((c, idx) => {
      const id = c.incident.incidentId;
      rrfScore.set(id, (rrfScore.get(id) || 0) + 1 / (rrfK + idx + 1));
    });
  });

  return dedupList
    .sort((a, b) => {
      const scoreDiff = b.scores.combinedRetrievalScore - a.scores.combinedRetrievalScore;
      if (Math.abs(scoreDiff) > 0.03) return scoreDiff;
      return (rrfScore.get(b.incident.incidentId) || 0) - (rrfScore.get(a.incident.incidentId) || 0);
    })
    .slice(0, maxCandidates);
}
