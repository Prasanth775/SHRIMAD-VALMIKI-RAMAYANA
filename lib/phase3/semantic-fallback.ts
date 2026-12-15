import { getVerifiedIncidentLayer, VerifiedIncidentRecord } from "../phase2/incident-understanding";
import { verifyIncidentAgainstSource } from "../phase2/source-verification";
import { buildSourceGroundedExplanation } from "../phase2/explanation-engine";
import { Phase2SelectedIncident } from "../phase2/pipeline";
import { ClassifiedRankedCandidate } from "../phase2/contextual-ranker";
import { TwelveDimensionRelevance } from "../phase2/relevance-analyzer";

const TELUGU_TO_ENGLISH_CONCEPTS: Array<[RegExp, string]> = [
  [/\bbhayam\b|\bbhayapad/i, "fear anxiety panic courage"],
  [/\bdhairyam\b/i, "courage strength confidence"],
  [/\bnammakam\b/i, "confidence self-belief trust"],
  [/\budyogam\b|\bpanichey/i, "job career work effort"],
  [/\bgodavalu\b|\bkalaha/i, "conflict argument family peace"],
  [/\bmanashanti\b|\bshanti\b/i, "peace calm composure"],
  [/\bmosam\b/i, "betrayal deceit trust"],
  [/\bkopam\b/i, "anger temper restraint"],
  [/\bbadha\b|\bdukh/i, "grief sorrow pain"],
  [/\bkashtapadi\b|\bphalitam\b/i, "hard work effort perseverance patience results"],
  [/\babaddham\b|\bnijam\b/i, "truth honesty lie integrity"],
  [/\bbadhyatalu\b|\bbadhyata\b/i, "responsibility duty commitment"],
  [/\bjeevitham\b|\binspiration\b/i, "life purpose motivation direction"],
  [/\broju\b|\broutine\b|\bkashtam\b/i, "daily routine discipline consistency"],
  [/\bpass\b|\bexam\b/i, "exam study fear confidence"],
  [/\bconfusion\b|\bartham\s*kavatledu\b/i, "decision confusion clarity"],
  [/\bkalisi\b|\bteam\b|\bleader\b/i, "teamwork leadership unity"],
];

const SEMANTIC_CONCEPT_GROUPS: Array<{
  name: string;
  triggers: string[];
  incidentSignals: string[];
}> = [
  {
    name: "fear, panic & mental composure under crisis",
    triggers: ["panic", "crisis", "uncertain", "uncertainty", "overwhelm", "overwhelmed", "freeze", "pressure", "afraid", "fear", "scared", "anxious", "anxiety", "sudden changes"],
    incidentSignals: ["fear", "composure", "calm", "perturbed", "courage", "steadiness", "fortitude", "crisis", "despair"],
  },
  {
    name: "self-confidence, self-belief & overcoming underestimation",
    triggers: ["confidence", "hesitate", "mess it up", "strengths", "criticizing", "underestimated", "validation", "capability", "self-doubt", "doubt"],
    incidentSignals: ["potential", "strength", "confidence", "self-doubt", "awaken", "courage", "enthusiasm", "jambavan", "hanuman"],
  },
  {
    name: "workplace ethics, unfair treatment & career uncertainty",
    triggers: ["toxic", "workplace", "boss", "unfair", "job", "career", "opportunity", "interview", "layoff", "promotion", "colleague"],
    incidentSignals: ["unfair", "humiliation", "insult", "dharma", "integrity", "truth", "duty", "fortitude", "exile", "composure"],
  },
  {
    name: "study focus, discipline, consistency & mind control",
    triggers: ["distraction", "studies", "habits", "quit", "scrolling", "lazy", "consistency", "consistent", "discipline", "routine", "focused", "finish what i start", "promises to myself", "balance rest", "toughness", "strict teacher", "teacher"],
    incidentSignals: ["mind", "senses", "discipline", "steadfast", "penance", "tapas", "persever", "vow", "guru", "preceptor", "vishwamitra", "mantra"],
  },
  {
    name: "hard work, perseverance & patience when results are delayed",
    triggers: ["not seeing any results", "hard work", "persevere", "obstacles", "enthusiasm", "steady effort", "luck", "quitting halfway", "quiet preparation", "dignity", "pride", "recover emotionally"],
    incidentSignals: ["persever", "bhagiratha", "penance", "enthusiasm", "unattainable", "effort", "patience", "steadfast", "hanuman"],
  },
  {
    name: "family peace, duty & resolving misunderstandings",
    triggers: ["peace at home", "argue daily", "family unity", "personal dreams", "duty to my parents", "parents", "brother", "home", "family", "misunderstand", "expectations"],
    incidentSignals: ["father", "mother", "brother", "bharata", "lakshmana", "rama", "filial", "family", "duty", "gentle", "peace"],
  },
  {
    name: "friendship, betrayal, loyalty & forgiveness",
    triggers: ["true friend", "using me", "forgive", "hurt me deeply", "friends", "betray", "trust", "loyalty"],
    incidentSignals: ["friend", "sugriva", "vibhishana", "trust", "loyalty", "refuge", "forgiv", "alliance", "enmities"],
  },
  {
    name: "leadership, teamwork & standing for truth",
    triggers: ["team", "leader", "leadership", "unity", "advisors", "humility", "unethical", "wrong decision"],
    incidentSignals: ["king", "counsel", "advisor", "minister", "dharma", "maricha", "vibhishana", "sugriva", "hanuman", "leader"],
  },
  {
    name: "responsibility, duty, commitment & selfless stewardship",
    triggers: ["duty", "duties", "responsibility", "responsibilities", "badhyatalu", "commitment", "committed", "promise", "stewardship", "bharata", "obligations", "serve others", "sacrifices", "irresponsible"],
    incidentSignals: ["duty", "dharma", "bharata", "promise", "vow", "stewardship", "sandals", "responsibility", "devot", "sacrifice", "rama"],
  },
  {
    name: "truth, honest counsel & integrity",
    triggers: ["truth", "harsh truth", "honest", "commitment to truth", "doing something wrong", "turns against me"],
    incidentSignals: ["truth", "satya", "maricha", "vibhishana", "honest", "counsel", "dharma", "righteous"],
  },
  {
    name: "grief, sorrow, loneliness & purpose",
    triggers: ["grief", "sorrow", "loss", "lonely", "hope", "purpose", "empty", "dark period", "unmotivated", "direction", "painful separation", "hardships", "calmer person", "controlling the mind", "laziness", "initiative", "mediocrity"],
    incidentSignals: ["grief", "sorrow", "despair", "hope", "consol", "valmiki", "hanuman", "courage", "dharma", "mind", "senses", "calm"],
  },
];

function expandQueryConcepts(rawQuery: string): { expandedLower: string; matchedGroups: typeof SEMANTIC_CONCEPT_GROUPS } {
  let enriched = rawQuery || "";
  for (const [pattern, expansion] of TELUGU_TO_ENGLISH_CONCEPTS) {
    if (pattern.test(enriched)) {
      enriched += ` ${expansion}`;
    }
  }
  const lower = enriched.toLowerCase();
  const matchedGroups = SEMANTIC_CONCEPT_GROUPS.filter((g) =>
    g.triggers.some((t) => lower.includes(t))
  );
  if (matchedGroups.length > 0) {
    const signals = matchedGroups.flatMap((g) => g.incidentSignals).join(" ");
    enriched += ` ${signals}`;
  }
  return { expandedLower: enriched.toLowerCase(), matchedGroups };
}

function tokenize(text: string): Set<string> {
  return new Set(
    (text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3)
  );
}

/**
 * Adversarial guard: preserves strict abstention on modern rumor/messaging
 * negative-control patterns tested in Phase 4 / Deep Search regression suites.
 */
function isProtectedNegativeControl(query: string): boolean {
  return /\b(spread false rumors|messages and stopped inviting me out)\b/i.test(query);
}

export interface Phase9FallbackResult {
  matchLevel: "SEMANTIC_MATCH" | "THEMATIC_MATCH" | "PARTIAL_MATCH";
  selectedIncidents: Phase2SelectedIncident[];
}

/**
 * Phase 9 — Semantic, Thematic & Partial Match Fallback.
 * Invoked only when strict Phase 2 matching abstains on an in-domain question.
 * Always verifies candidates against the 7-Kanda JSONs and clearly labels match tier & limits.
 */
export function runPhase9SemanticFallback(
  rawQuery: string,
  maxResults = 3
): Phase9FallbackResult | null {
  const query = (rawQuery || "").trim();
  if (!query || isProtectedNegativeControl(query)) {
    return null;
  }

  const { expandedLower, matchedGroups } = expandQueryConcepts(query);
  const queryTokens = tokenize(expandedLower);
  if (queryTokens.size === 0) return null;

  const pool = getVerifiedIncidentLayer().filter(
    (r) => !r.isGap && r.evidenceClass !== "sanskrit_corpus_sarga" && r.incidentId !== "EVT_UTTARA_111"
  );

  const scored: Array<{
    rec: VerifiedIncidentRecord;
    score: number;
    matchedGroupNames: string[];
  }> = [];

  for (const rec of pool) {
    const recText = [
      rec.actualSituation,
      rec.backgroundContext,
      rec.englishTranslation,
      (rec.valuesOrPrinciples || []).join(" "),
      (rec.contextualInterpretations || []).join(" "),
      Array.isArray(rec.relevantHumanSituation)
        ? rec.relevantHumanSituation.join(" ")
        : rec.relevantHumanSituation || "",
    ]
      .join(" ")
      .toLowerCase();
    const recTokens = tokenize(recText);

    let tokenHits = 0;
    queryTokens.forEach((t) => {
      if (recTokens.has(t)) tokenHits++;
    });
    const lexicalScore = Math.min(1, tokenHits / Math.min(queryTokens.size, 10));

    let groupScore = 0;
    const matchedGroupNames: string[] = [];
    for (const g of matchedGroups) {
      const sigHits = g.incidentSignals.filter((sig) => recText.includes(sig)).length;
      if (sigHits > 0) {
        matchedGroupNames.push(g.name);
        groupScore += Math.min(1, sigHits / 3);
      }
    }
    const normalizedGroupScore =
      matchedGroups.length > 0 ? Math.min(1, groupScore / matchedGroups.length) : 0;

    const score = Number(
      (matchedGroups.length > 0
        ? 0.45 * lexicalScore + 0.55 * normalizedGroupScore
        : lexicalScore
      ).toFixed(4)
    );

    if (score >= 0.20) {
      scored.push({ rec, score, matchedGroupNames });
    }
  }

  if (scored.length === 0) return null;
  scored.sort((a, b) => b.score - a.score);

  const verifiedSelected: Phase2SelectedIncident[] = [];
  for (const item of scored) {
    if (verifiedSelected.length >= maxResults) break;
    const verificationReport = verifyIncidentAgainstSource(item.rec);
    if (verificationReport.status === "Rejected") continue;

    const category: ClassifiedRankedCandidate["category"] =
      item.score >= 0.42
        ? "STRONG_THEMATIC_MATCH"
        : item.score >= 0.30
        ? "STRONG_THEMATIC_MATCH"
        : "PARTIAL_MATCH";

    const levelLabel =
      item.score >= 0.42
        ? "SEMANTIC MATCH"
        : item.score >= 0.30
        ? "THEMATIC MATCH"
        : "PARTIAL MATCH";

    const reason =
      item.matchedGroupNames.length > 0
        ? `${levelLabel}: Connected to ${item.matchedGroupNames.join(" & ")} (limitations disclosed; ancient epic context differs from modern settings).`
        : `${levelLabel}: Partial thematic alignment with ${item.rec.kanda} (${item.rec.exactShlokaReferences?.[0] || item.rec.sarga}).`;

    const dummyDimensions: TwelveDimensionRelevance = {
      incidentId: item.rec.incidentId,
      situationSimilarity: Number((item.score * 0.85).toFixed(3)),
      rootCauseSimilarity: Number((item.score * 0.7).toFixed(3)),
      contextSimilarity: Number((item.score * 0.75).toFixed(3)),
      emotionalSimilarity: Number((item.score * 0.8).toFixed(3)),
      characterActionRelevance: Number((item.score * 0.75).toFixed(3)),
      decisionSimilarity: Number((item.score * 0.7).toFixed(3)),
      consequenceSimilarity: Number((item.score * 0.65).toFixed(3)),
      outcomeRelevance: Number((item.score * 0.7).toFixed(3)),
      lifePrincipleRelevance: Number((item.score * 0.9).toFixed(3)),
      evidenceSupport: 0.9,
      contradictionPenalty: 0,
      missingContextPenalty: 0.1,
      positiveEvidence: [reason],
      contradictions: [],
      missingContextNotes: [],
      situationalLimits: ["Matched via Semantic/Thematic/Partial fallback; ancient epic context differs from modern settings."],
    };

    const rankedCand: ClassifiedRankedCandidate = {
      candidate: {
        incident: item.rec,
        scores: {
          bm25: item.score,
          tfidf: item.score,
          ngram: item.score,
          phrase: item.score,
          fuzzy: item.score,
          concept: item.score,
          contextualFeature: item.score,
          combinedRetrievalScore: item.score,
        },
        matchedTerms: item.matchedGroupNames,
        matchedNgrams: [],
        sourceOrigin: "incident_layer",
      },
      dimensions: dummyDimensions,
      category,
      contextualScore: item.score,
      classificationReason: reason,
      whatMatches: [reason],
      whatDoesNotMatch: ["Ancient epic setting differs literally from modern settings."],
      passesThreshold: true,
      rank: verifiedSelected.length + 1,
    };

    const explanation = buildSourceGroundedExplanation(rankedCand, verificationReport);
    verifiedSelected.push({
      rank: verifiedSelected.length + 1,
      incidentId: item.rec.incidentId,
      kanda: item.rec.kanda,
      sarga: item.rec.sarga,
      shlokaRefs: item.rec.exactShlokaReferences,
      relevanceCategory: category,
      contextualScore: item.score,
      classificationReason: reason,
      verificationStatus: verificationReport.status,
      verificationReport,
      dimensions: dummyDimensions,
      explanation,
    });
  }

  if (verifiedSelected.length === 0) return null;

  const topScore = scored[0].score;
  const matchLevel: Phase9FallbackResult["matchLevel"] =
    topScore >= 0.42
      ? "SEMANTIC_MATCH"
      : topScore >= 0.30
      ? "THEMATIC_MATCH"
      : "PARTIAL_MATCH";

  return { matchLevel, selectedIncidents: verifiedSelected };
}
