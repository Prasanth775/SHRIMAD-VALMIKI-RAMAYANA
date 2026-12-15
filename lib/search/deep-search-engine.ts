import {
  parseQuestion,
  checkOutOfDomain,
  checkAmbiguous,
  checkNotInValmikiSource,
  QuestionUnderstanding,
} from "../nlp/question-understanding";
import { extractIntentProfile } from "../nlp/intent-profile";
import { getCorpusData, KANDA_CANONICAL_NAMES, SourceVerse } from "../grounding/source-verifier";
import {
  VerifiedIncidentRecord,
  getVerifiedIncidentLayer,
} from "../phase2/incident-understanding";
import { RetrievedCandidate } from "../phase2/dynamic-retrieval";
import { searchStructuredMetadata } from "../phase2/hybrid-search";
import { analyzeMeaningRelevance } from "../phase2/relevance-analyzer";
import { classifyAndRankCandidates, ClassifiedRankedCandidate } from "../phase2/contextual-ranker";
import { evaluateIncidentEvidenceGate } from "../phase2/incident-evidence";
import { scoreWithMLReranker } from "../phase2/ml-reranker";
import { verifyIncidentAgainstSource } from "../phase2/source-verification";
import { buildSourceGroundedExplanation } from "../phase2/explanation-engine";
import { validateCandidateEndToEnd } from "../phase2/cross-validation";
import { Phase2PipelineOutput, Phase2SelectedIncident } from "../phase2/pipeline";
import { matchProfileToOntology, scoreIncidentOntologyAlignment } from "./corpus-ontology";
import { computeProximityScore, predictLTRScore } from "./ltr-ranker";
import {
  DeepQuestionProfile,
  ExpandedSearchQuery,
  KandaRetrievalStats,
  DeepCandidateProvenance,
  DeepSearchCandidate,
  DeepSearchDiagnostics,
  NoMatchDiagnosticOutcome,
  RelationshipContext,
} from "./deep-search-types";

const KANDA_FILES: Array<{ number: number; name: string; file: string }> = [
  { number: 1, name: "Bala Kanda", file: "1_balakanda.json" },
  { number: 2, name: "Ayodhya Kanda", file: "2_ayodhyakanda.json" },
  { number: 3, name: "Aranya Kanda", file: "3_aranyakanda.json" },
  { number: 4, name: "Kishkindha Kanda", file: "4_kishkindhakanda.json" },
  { number: 5, name: "Sundara Kanda", file: "5_sundarakanda.json" },
  { number: 6, name: "Yuddha Kanda", file: "6_yudhhakanda.json" },
  { number: 7, name: "Uttara Kanda", file: "7_uttarakanda.json" },
];

const STOP_WORDS = new Set([
  "a", "an", "the", "in", "on", "at", "to", "for", "with", "from", "by", "about",
  "is", "am", "are", "was", "were", "be", "been", "have", "has", "had", "do", "does",
  "did", "i", "my", "me", "we", "you", "your", "they", "their", "and", "or", "but",
  "not", "no", "so", "if", "of", "as", "that", "this", "it", "how", "what", "why",
  "when", "where", "who", "which", "still", "even", "keep", "cannot", "can", "will",
  "should", "would", "could", "very", "much", "feel", "feeling", "being",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097f\u0c00-\u0c7f\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !/^\d+$/.test(w) && !STOP_WORDS.has(w));
}

// Faithful multilingual phrase/concept normalizations (Telugu script + transliteration -> English corpus terms)
const MULTILINGUAL_EXPANSIONS: Array<{ pattern: RegExp; english: string }> = [
  { pattern: /సవతి\s*తల్లి|savati\s*talli/i, english: "stepmother Kaikeyi Manthara favoritism" },
  { pattern: /అసూయ|asooya|asuya/i, english: "jealousy envy poisoned mind" },
  { pattern: /తండ్రి\s*మనసు|వ్యతిరేకంగా|poisoned.*father/i, english: "turned father mind against me Dasharatha Kaikeyi" },
  { pattern: /తమ్ముడు|తమ్ముడి|\b(thammudu|thammudi|anna|annayya)\b/i, english: "brother younger brother sibling Lakshmana Bharata" },
  { pattern: /\b(nanna|thandri|tandri)\b|నాన్న|తండ్రి/i, english: "father parent child relationship Dasharatha Rama" },
  { pattern: /\b(dhuram|dooram|peduthunnadu|pedthunadu|matladatled|pattinchukovatled|chesukovatled)\b/i, english: "emotional distance communication misunderstanding reconciliation" },
  { pattern: /అపార్థం|అపార్ధం|apardham|apardam/i, english: "misunderstanding dispute reconciliation" },
  { pattern: /మాటలు\s*ఆగిపో|matalu\s*aagipo/i, english: "stopped speaking estrangement reconciliation" },
  { pattern: /కుటుంబానికి\s*దూరంగా|కుటుంబ.*దూరం|dooranga|dooram/i, english: "separated from family separation longing exile" },
  { pattern: /మనసు.*భారంగా|భారంగా\s*ఉంది|bharanga/i, english: "heavy heart sorrow separation grief" },
  { pattern: /నాన్నగారి\s*మాట|తండ్రి\s*మాట|nanna\s*maata|ichina\s*maata/i, english: "father promise solemn vow honor word" },
  { pattern: /భర్త|భార్య|bhartha|bharya/i, english: "husband wife spouse marriage" },
  { pattern: /భయం|bhayam|bayam/i, english: "fear anxiety hesitation" },
  { pattern: /కోపం|kopam/i, english: "anger outburst composure" },
  { pattern: /మోసం|ద్రోహం|droham|mosam/i, english: "betrayal deception breach of trust" },
  { pattern: /ఉద్యోగం|udyogam|job/i, english: "career job rejection unemployment" },
  { pattern: /పరీక్ష|pariksha|exam/i, english: "exam failure study fear" },
  { pattern: /అప్పు|appu|debt|dabbu|జీతం|salary/i, english: "financial debt salary livelihood household burden" },
  { pattern: /అన్యాయం|రాజకీయ|unfair|injustice|politics/i, english: "unfair treatment injustice partiality dharma accountability" },
];

// ── Seven-Kanda Corpus & Incident Index (Lazy Singleton) ─────────────────────

interface BM25FIncidentDoc {
  inc: VerifiedIncidentRecord;
  fields: {
    situation: string[];
    rootCause: string[];
    characters: string[];
    principles: string[];
    narrative: string[];
    metadata: string[];
  };
  allTokens: Set<string>;
}

interface CorpusSargaDoc {
  kandaNumber: number;
  kandaName: string;
  sarga: string;
  shlokaCount: number;
  tokens: Set<string>;
  sampleRef: string;
}

interface SevenKandaDeepIndex {
  incidentDocs: BM25FIncidentDoc[];
  incidentsByKanda: Map<number, BM25FIncidentDoc[]>;
  sargaDocsByKanda: Map<number, CorpusSargaDoc[]>;
  idf: Map<string, number>;
  totalSargas: number;
  totalShlokas: number;
  avgFieldLen: {
    situation: number;
    rootCause: number;
    characters: number;
    principles: number;
    narrative: number;
    metadata: number;
  };
}

let cachedDeepIndex: SevenKandaDeepIndex | null = null;

export function getSevenKandaDeepIndex(): SevenKandaDeepIndex {
  if (cachedDeepIndex) return cachedDeepIndex;

  const incidents = getVerifiedIncidentLayer().filter((i) => !i.isGap);
  const incidentDocs: BM25FIncidentDoc[] = [];
  const incidentsByKanda = new Map<number, BM25FIncidentDoc[]>();
  const df = new Map<string, number>();

  for (const kf of KANDA_FILES) incidentsByKanda.set(kf.number, []);

  for (const inc of incidents) {
    const fields = {
      situation: tokenize(`${inc.actualSituation} ${inc.relevantHumanSituation}`),
      rootCause: tokenize(inc.rootCause),
      characters: tokenize(inc.charactersInvolved.join(" ")),
      principles: tokenize(`${inc.valuesOrPrinciples.join(" ")} ${inc.keywords.join(" ")}`),
      narrative: tokenize(`${inc.backgroundContext} ${inc.completeStory || ""} ${inc.englishTranslation} ${inc.originalSanskritText}`),
      metadata: tokenize(`${inc.kanda} sarga ${inc.sarga} ${inc.exactShlokaReferences.join(" ")}`),
    };
    const allTokens = new Set<string>([
      ...fields.situation,
      ...fields.rootCause,
      ...fields.characters,
      ...fields.principles,
      ...fields.narrative,
      ...fields.metadata,
    ]);
    for (const t of Array.from(allTokens)) {
      df.set(t, (df.get(t) || 0) + 1);
    }
    const doc: BM25FIncidentDoc = { inc, fields, allTokens };
    incidentDocs.push(doc);
    const list = incidentsByKanda.get(inc.kandaNumber) || [];
    list.push(doc);
    incidentsByKanda.set(inc.kandaNumber, list);
  }

  const N = Math.max(1, incidentDocs.length);
  const idf = new Map<string, number>();
  for (const [term, freq] of Array.from(df.entries())) {
    idf.set(term, Math.log((N - freq + 0.5) / (freq + 0.5) + 1));
  }

  const avg = (getter: (d: BM25FIncidentDoc) => number) =>
    Math.max(1, incidentDocs.reduce((s, d) => s + getter(d), 0) / N);

  const avgFieldLen = {
    situation: avg((d) => d.fields.situation.length),
    rootCause: avg((d) => d.fields.rootCause.length),
    characters: avg((d) => d.fields.characters.length),
    principles: avg((d) => d.fields.principles.length),
    narrative: avg((d) => d.fields.narrative.length),
    metadata: avg((d) => d.fields.metadata.length),
  };

  // Index all 636 Sargas & 22,681 deduplicated Shlokas across all 7 Kandas
  const sargaDocsByKanda = new Map<number, CorpusSargaDoc[]>();
  let totalSargas = 0;
  let totalShlokas = 0;

  for (const kf of KANDA_FILES) {
    const raw = getCorpusData(kf.file);
    const seen = new Set<string>();
    const sargaMap = new Map<string, SourceVerse[]>();
    for (const v of raw) {
      const s = String(v.sarg ?? "").trim();
      const sh = String(v.shloka ?? "").trim();
      const txt = String(v.text ?? "").trim();
      if (!s || !sh || !txt) continue;
      // Deduplicate only genuine duplicate verses (identical sarg + shloka + text),
      // preserving the 26 distinct verses in 3_aranyakanda.json that share sarg=34.
      const key = `${s}:${sh}:${txt}`;
      if (seen.has(key)) continue;
      seen.add(key);
      totalShlokas++;
      const arr = sargaMap.get(s) || [];
      arr.push(v);
      sargaMap.set(s, arr);
    }
    const sargaDocs: CorpusSargaDoc[] = [];
    for (const [sarga, verses] of Array.from(sargaMap.entries())) {
      const sargaTokens = new Set<string>();
      for (const v of verses) {
        const devaWords = String(v.text || "").match(/[\u0900-\u097f]{2,}/g) || [];
        for (const dw of devaWords) sargaTokens.add(dw);
      }
      sargaDocs.push({
        kandaNumber: kf.number,
        kandaName: KANDA_CANONICAL_NAMES[kf.file] || kf.name,
        sarga,
        shlokaCount: verses.length,
        tokens: sargaTokens,
        sampleRef: `${kf.number}.${sarga}.${verses[0]?.shloka ?? 1}`,
      });
    }
    totalSargas += sargaDocs.length;
    sargaDocsByKanda.set(kf.number, sargaDocs);
  }

  cachedDeepIndex = {
    incidentDocs,
    incidentsByKanda,
    sargaDocsByKanda,
    idf,
    totalSargas,
    totalShlokas,
    avgFieldLen,
  };
  return cachedDeepIndex;
}

// ── Stage A: Advanced NLP / NLU Question Understanding ───────────────────────

export function buildDeepQuestionProfile(query: string): DeepQuestionProfile {
  const parsed = parseQuestion(query);
  const base = parsed.understanding!;
  const intentProfile = extractIntentProfile(query);

  const hasTeluguScript = /[\u0c00-\u0c7f]/.test(query);
  const hasEnglish = /[a-zA-Z]{2,}/.test(query);
  const hasTranslit = /\b(nenu|naaku|naa|thammudu|thammudi|apardham|savati|talli|kopam|bhayam|droham|valla|chesaru|chesindi|unnanu|undi|undhi|aagipoyayi|kalavali)\b/i.test(query);

  let language: DeepQuestionProfile["language"] = "en";
  if (hasTeluguScript && hasEnglish) language = "mixed";
  else if (hasTeluguScript) language = "te_script";
  else if (hasTranslit) language = "te_translit";

  // Build faithful multilingual expansion text
  const expParts: string[] = [];
  for (const rule of MULTILINGUAL_EXPANSIONS) {
    if (rule.pattern.test(query)) expParts.push(rule.english);
  }
  const normalizedQuestion = expParts.length > 0 ? `${query} ${expParts.join(" ")}` : query;

  // Determine precise relationship context
  const pSet = new Set(base.peopleInvolved || []);
  let relationshipContext: RelationshipContext = "none";
  if (pSet.has("stepfamily")) relationshipContext = "stepfamily";
  else if (pSet.has("spouse")) relationshipContext = "spouse";
  else if (pSet.has("father")) relationshipContext = "father_child";
  else if (pSet.has("mother")) relationshipContext = "mother_child";
  else if (pSet.has("sibling")) relationshipContext = "siblings";
  else if (pSet.has("family")) relationshipContext = "family_general";
  else if (pSet.has("friends")) relationshipContext = "friendship";
  else if (pSet.has("boss/manager") || pSet.has("colleagues")) relationshipContext = "workplace_leadership";

  const negativeConstraints: string[] = [
    "Do not invent dialogue, events, or scriptural citations.",
  ];
  if (relationshipContext !== "none" && relationshipContext !== "friendship" && relationshipContext !== "workplace_leadership") {
    negativeConstraints.push("Family relationship context: block unrelated non-family perseverance or demon-illusion incidents.");
  }

  return {
    originalQuestion: query,
    normalizedQuestion,
    language,
    mainProblem: base.mainProblem || query,
    actualSituation: base.actualProblem || base.situationType,
    underlyingMeaning: base.situationType.replace(/_/g, " "),
    emotionalState: base.emotionalState || [],
    peopleInvolved: base.peopleInvolved || [],
    relationshipContext,
    conflictOrDifficulty: base.situationType,
    causeOfProblem: base.rootCause || "Not explicitly stated",
    actionsTaken: base.userActions || [],
    desiredOutcome: base.expectedOutcome || "Source-grounded clarity",
    guidanceRequested: base.intent,
    negativeConstraints,
    baseUnderstanding: base,
    intentProfile,
  };
}

// ── Stage B: Multi-Query Semantic Expansion ──────────────────────────────────

export function generateExpandedQueries(profile: DeepQuestionProfile): ExpandedSearchQuery[] {
  const queries: ExpandedSearchQuery[] = [];
  const push = (q: string, strategy: ExpandedSearchQuery["strategy"], weight: number) => {
    const clean = q.trim();
    if (clean.length >= 2 && !queries.some((x) => x.queryText.toLowerCase() === clean.toLowerCase())) {
      queries.push({ queryText: clean, strategy, weight });
    }
  };

  push(profile.originalQuestion, "original", 1.0);
  if (profile.normalizedQuestion !== profile.originalQuestion) {
    push(profile.normalizedQuestion, "multilingual_normalized", 0.95);
  }
  push(profile.mainProblem, "core_problem", 0.9);
  push(`${profile.actualSituation} ${profile.conflictOrDifficulty.replace(/_/g, " ")}`, "situation_description", 0.85);

  if (profile.peopleInvolved.length > 0) {
    push(`${profile.peopleInvolved.join(" ")} ${profile.conflictOrDifficulty.replace(/_/g, " ")}`, "relevant_relationships", 0.8);
  }
  if (profile.actionsTaken.length > 0) {
    push(`${profile.actionsTaken.join(" ")} ${profile.desiredOutcome}`, "relevant_actions", 0.75);
  }
  if (profile.causeOfProblem && profile.causeOfProblem !== "Not explicitly stated") {
    push(`${profile.causeOfProblem} ${profile.emotionalState.join(" ")}`, "causes_consequences", 0.75);
  }

  // Relationship-faithful corpus concepts (never injecting unrelated dharma/courage)
  const relConcepts: Record<RelationshipContext, string> = {
    stepfamily: "Kaikeyi Manthara Dasharatha Bharata jealousy favoritism exile",
    father_child: "Dasharatha Rama vow promise obedience exile Ayodhya",
    mother_child: "Kausalya Rama mother blessing duty separation",
    siblings: "Lakshmana Bharata Rama Sugriva Vali brother sibling loyalty misunderstanding",
    spouse: "Sita Rama separation hardship devotion loyalty Chitrakuta Panchavati",
    family_general: "Rama Bharata Kausalya Ayodhya Chitrakuta family duty separation reunion",
    friendship: "Sugriva Rama Vibhishana friendship trust betrayal loyalty",
    workplace_leadership: "Rama Sugriva Vibhishana Hanuman council leadership consultation",
    none: "",
  };
  if (relConcepts[profile.relationshipContext]) {
    push(relConcepts[profile.relationshipContext], "corpus_concepts", 0.72);
  }

  const sitConcepts: Record<string, string> = {
    leadership_conflict: "leading by example duty accountability responsible decisions listening to advice courage self-control protecting serving others Sugriva Rama Vibhishana Hanuman council cooperation",
    forgiveness_reconciliation: "Vibhishana Rama shelter surrender sharanagati forgiveness reconciliation",
    ethical_dilemma: "conflicting duties dharma dilemma ethical decisions competing obligations consequences wise counsel Dasharatha Rama Lakshmana Bharata truth conscience",
    father_child_conflict: "father child relationship parent emotional distance communication misunderstanding vow duty reconciliation Dasharatha Rama",
    caregiver_burden: "Rama Bharata Chitrakuta mother father elders family duty",
    anger_injustice: "unfair treatment injustice partiality favoritism accountability dharma Rama Sugriva Vali Lakshmana Bharata",
    repeated_failure_perseverance: "patience during prolonged hardship perseverance setbacks endurance courage Hanuman Sampati Rama",
    job_rejection: "Hanuman Sampati Jatayu Jambavan perseverance setback effort",
    exam_fear: "Aditya Hridayam Rama Hanuman strength fear composure",
    decision_dilemma: "Rama Bharata dharma sankatam duty choice truth difficult decisions wise counsel",
  };
  if (sitConcepts[profile.conflictOrDifficulty]) {
    push(sitConcepts[profile.conflictOrDifficulty], "corpus_concepts", 0.74);
  }

  const sf = profile.baseUnderstanding.semanticFrame;
  if (sf?.transliterationNormalization && sf.transliterationNormalization.changedTokens.length > 0) {
    push(sf.transliterationNormalization.normalized, "translit_normalized", 0.96);
  }
  if (sf?.simultaneousProblems && sf.simultaneousProblems.length > 0) {
    const simText = sf.simultaneousProblems
      .map((p) => `${p.problemType.replace(/_/g, " ")} ${p.evidence}`)
      .join(" ");
    push(simText, "semantic_frame", 0.94);
  }
  if (sf?.rootCause?.value) {
    push(sf.rootCause.value, "semantic_frame", 0.88);
  }
  if (sf?.relationships?.value && sf.relationships.value.length > 0) {
    push(`${sf.relationships.value.join(" ")} ${sf.actualSituation.value || ""}`, "semantic_frame", 0.85);
  }

  const ontNodes = matchProfileToOntology(profile);
  if (ontNodes.length > 0) {
    const ontTerms = ontNodes.slice(0, 2).flatMap((n) => n.corpusTerms).slice(0, 10).join(" ");
    push(ontTerms, "corpus_concepts", 0.78);
  }

  return queries.slice(0, 12);
}

// ── Stage C: Exhaustive BM25F + TF-IDF Lexical Retrieval across ALL 7 Kandas ─

function scoreBM25F(queryTokens: string[], doc: BM25FIncidentDoc, index: SevenKandaDeepIndex): number {
  const k1 = 1.4;
  const b = 0.65;
  const fieldWeights: Array<[keyof BM25FIncidentDoc["fields"], number]> = [
    ["situation", 3.0],
    ["rootCause", 2.2],
    ["characters", 2.0],
    ["principles", 1.8],
    ["narrative", 1.5],
    ["metadata", 1.2],
  ];

  let score = 0;
  for (const qt of Array.from(new Set(queryTokens))) {
    const idf = index.idf.get(qt) || 0.4;
    let pseudoTf = 0;
    for (const [fname, w] of fieldWeights) {
      const fTokens = doc.fields[fname];
      const tf = fTokens.filter((t) => t === qt).length;
      if (tf > 0) {
        const avgLen = index.avgFieldLen[fname];
        pseudoTf += w * (tf / (1 - b + b * (fTokens.length / avgLen)));
      }
    }
    if (pseudoTf > 0) {
      score += idf * ((pseudoTf * (k1 + 1)) / (pseudoTf + k1));
    }
  }
  return score;
}

interface RawRetrievalHit {
  incident: VerifiedIncidentRecord;
  bm25fScore: number;
  tfidfScore: number;
  phraseScore: number;
  semanticFrameScore?: number;
  queriesMatched: Set<string>;
  methodsMatched: Set<"bm25f" | "tfidf" | "phrase" | "metadata" | "semantic_frame" | "e5_semantic" | "corpus_sarga">;
  originalRanks: Record<string, number>;
}

const CONCEPT_DEVANAGARI_DISCOVERY: Record<string, string[]> = {
  fear: ["भय", "भीत", "त्रास"],
  anger: ["क्रोध", "कोप", "रोष"],
  betrayal: ["द्रोह", "छल", "विश्वास"],
  grief: ["शोक", "दुःख", "विषाद"],
  duty: ["धर्म", "कर्तव्य", "सत्य"],
  family: ["पितृ", "मातृ", "भ्रातृ", "पुत्र", "कुल"],
  promise: ["सत्य", "प्रतिज्ञा", "वचन"],
  friendship: ["मित्र", "सख", "सुहृद"],
  courage: ["धैर्य", "वीर्य", "बल", "उत्साह"],
  jealousy: ["ईर्ष्या", "असूया", "मत्सर"],
};

function searchSanskritCorpusSargas(
  profile: DeepQuestionProfile,
  index: SevenKandaDeepIndex,
  topK: number = 6
) {
  const concepts = [
    ...(profile.baseUnderstanding.importantConcepts || []),
    ...(profile.emotionalState || []),
    profile.conflictOrDifficulty.replace(/_/g, " "),
  ]
    .join(" ")
    .toLowerCase();

  const targetDeva: string[] = [];
  for (const [k, roots] of Object.entries(CONCEPT_DEVANAGARI_DISCOVERY)) {
    if (concepts.includes(k)) targetDeva.push(...roots);
  }
  if (targetDeva.length === 0) return [];

  const scored: Array<{
    kandaNumber: number;
    kandaName: string;
    sarga: string;
    sampleRef: string;
    shlokaCount: number;
    matchedDevanagariTerms: string[];
    evidenceClass: "sanskrit_corpus_sarga";
    score: number;
  }> = [];

  for (const kf of KANDA_FILES) {
    const sargas = index.sargaDocsByKanda.get(kf.number) || [];
    for (const s of sargas) {
      const matched: string[] = [];
      for (const root of targetDeva) {
        for (const tok of Array.from(s.tokens)) {
          if (tok.includes(root)) {
            matched.push(root);
            break;
          }
        }
      }
      if (matched.length > 0) {
        scored.push({
          kandaNumber: s.kandaNumber,
          kandaName: s.kandaName,
          sarga: s.sarga,
          sampleRef: s.sampleRef,
          shlokaCount: s.shlokaCount,
          matchedDevanagariTerms: Array.from(new Set(matched)),
          evidenceClass: "sanskrit_corpus_sarga",
          score: matched.length,
        });
      }
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || b.shlokaCount - a.shlokaCount)
    .slice(0, topK)
    .map(({ score: _score, ...rest }) => rest);
}

function searchSemanticFrameChannel(
  profile: DeepQuestionProfile,
  index: SevenKandaDeepIndex,
  matchedOntology: ReturnType<typeof matchProfileToOntology>,
  topK: number = 35
): Array<{ incident: VerifiedIncidentRecord; score: number; rank: number }> {
  const sf = profile.baseUnderstanding.semanticFrame;
  const problemTerms = new Set<string>([
    ...(sf?.actualSituation?.value ? sf.actualSituation.value.replace(/_/g, " ").split(/\s+/) : []),
    ...(sf?.simultaneousProblems || []).flatMap((p) => p.problemType.replace(/_/g, " ").split(/\s+/)),
    ...(sf?.underlyingConcept?.value || []),
  ].filter((w) => w.length >= 3));

  const relTerms = new Set((sf?.relationships?.value || []).map((r) => r.toLowerCase()));
  const rootTerms = new Set((sf?.rootCause?.value || "").toLowerCase().split(/\s+/).filter((w) => w.length >= 4));

  const scored: Array<{ incident: VerifiedIncidentRecord; score: number }> = [];
  for (const doc of index.incidentDocs) {
    let score = 0;
    const sitText = `${doc.inc.actualSituation} ${doc.inc.relevantHumanSituation} ${doc.inc.keywords.join(" ")}`.toLowerCase();
    const rcText = `${doc.inc.rootCause} ${doc.inc.consequences.join(" ")}`.toLowerCase();
    const charText = `${doc.inc.charactersInvolved.join(" ")} ${doc.inc.backgroundContext}`.toLowerCase();

    for (const pt of Array.from(problemTerms)) {
      if (sitText.includes(pt)) score += 0.22;
    }
    for (const rt of Array.from(relTerms)) {
      if (rt !== "self" && charText.includes(rt)) score += 0.28;
    }
    for (const rct of Array.from(rootTerms)) {
      if (rcText.includes(rct) || sitText.includes(rct)) score += 0.18;
    }
    const ontScore = scoreIncidentOntologyAlignment(matchedOntology, doc.inc, profile);
    score += ontScore * 0.85;

    if (score >= 0.45) {
      scored.push({ incident: doc.inc, score: Number(score.toFixed(4)) });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map((x, idx) => ({ ...x, rank: idx + 1 }));
}

export async function searchSevenKandasBM25F(
  queries: ExpandedSearchQuery[],
  index: SevenKandaDeepIndex,
  topKPerKanda: number = 15
): Promise<{ hits: Map<string, RawRetrievalHit>; kandaStats: KandaRetrievalStats[] }> {
  const hits = new Map<string, RawRetrievalHit>();
  const kandaStats: KandaRetrievalStats[] = [];

  await Promise.all(
    KANDA_FILES.map(async (kf) => {
      const kandaDocs = index.incidentsByKanda.get(kf.number) || [];
      const sargaDocs = index.sargaDocsByKanda.get(kf.number) || [];
      let topKandaScore = 0;
      const kandaCandidates = new Set<string>();

      for (const q of queries) {
        const qTokens = tokenize(q.queryText);
        if (qTokens.length === 0) continue;

        const qRanked: Array<{ doc: BM25FIncidentDoc; bm25f: number; tfidf: number; phrase: number }> = [];
        const qLower = q.queryText.toLowerCase();

        for (const doc of kandaDocs) {
          const bm25f = scoreBM25F(qTokens, doc, index) * q.weight;
          if (bm25f <= 0) continue;

          let tfidf = 0;
          for (const qt of Array.from(new Set(qTokens))) {
            if (doc.allTokens.has(qt)) tfidf += index.idf.get(qt) || 0.3;
          }
          tfidf = Math.min(1, tfidf / Math.max(1, qTokens.length * 2.2));

          const sitText = `${doc.inc.actualSituation} ${doc.inc.relevantHumanSituation}`.toLowerCase();
          let phrase = 0;
          for (let i = 0; i < qTokens.length - 1; i++) {
            const bg = `${qTokens[i]} ${qTokens[i + 1]}`;
            if (sitText.includes(bg) || qLower.includes(bg)) phrase += 0.25;
          }
          phrase = Math.min(1, phrase);

          qRanked.push({ doc, bm25f, tfidf, phrase });
        }

        qRanked.sort((a, b) => b.bm25f - a.bm25f);
        const slice = qRanked.slice(0, topKPerKanda);
        slice.forEach((item, idx) => {
          const id = item.doc.inc.incidentId;
          kandaCandidates.add(id);
          if (item.bm25f > topKandaScore) topKandaScore = item.bm25f;

          const existing = hits.get(id) || {
            incident: item.doc.inc,
            bm25fScore: 0,
            tfidfScore: 0,
            phraseScore: 0,
            queriesMatched: new Set<string>(),
            methodsMatched: new Set(),
            originalRanks: {},
          };
          existing.bm25fScore = Math.max(existing.bm25fScore, Number(Math.min(1, item.bm25f / 10).toFixed(4)));
          existing.tfidfScore = Math.max(existing.tfidfScore, Number(item.tfidf.toFixed(4)));
          existing.phraseScore = Math.max(existing.phraseScore, Number(item.phrase.toFixed(4)));
          existing.queriesMatched.add(q.strategy);
          existing.methodsMatched.add("bm25f");
          if (item.tfidf > 0) existing.methodsMatched.add("tfidf");
          if (item.phrase > 0) existing.methodsMatched.add("phrase");
          existing.originalRanks[`bm25f:${q.strategy}:k${kf.number}`] = idx + 1;
          hits.set(id, existing);
        });
      }

      kandaStats.push({
        kandaNumber: kf.number,
        kandaName: kf.name,
        sargaCountIndexed: sargaDocs.length,
        shlokaCountIndexed: sargaDocs.reduce((s, d) => s + d.shlokaCount, 0),
        queriesExecuted: queries.length,
        candidatesFound: kandaCandidates.size,
        topBm25fScore: Number(Math.min(1, topKandaScore / 10).toFixed(4)),
      });
    })
  );

  kandaStats.sort((a, b) => a.kandaNumber - b.kandaNumber);
  return { hits, kandaStats };
}

// ── Stages D, E, F, G: Semantic + RRF Fusion + Deep Rerank + Adaptive 2nd Pass ─

export interface DeepSearchPipelineResult {
  phase2Output: Phase2PipelineOutput;
  diagnostics: DeepSearchDiagnostics;
}

export async function runDeepSearchPipeline(
  rawQuery: string,
  options: { maxResults?: number; enableAdaptiveSearch?: boolean; useDenseE5?: boolean } = {}
): Promise<DeepSearchPipelineResult> {
  const query = (rawQuery || "").trim();
  const maxResults = Math.min(3, Math.max(1, options.maxResults ?? 3));
  const useDenseE5 =
    typeof options.useDenseE5 === "boolean"
      ? options.useDenseE5
      : process.env.RAMAYANA_USE_E5 === "true";
  const index = getSevenKandaDeepIndex();

  if (!query || query.length < 2) {
    return {
      phase2Output: {
        query: rawQuery || "",
        status: "INVALID_INPUT",
        understanding: null,
        intentProfile: null,
        extractedConcepts: [],
        totalCandidatesRetrieved: 0,
        kandasSearched: [],
        selectedIncidents: [],
        rejectedCandidatesCount: 0,
        rejectedSummary: [],
        abstentionReason: "Question is empty or too short to process.",
      },
      diagnostics: {
        engineMode: "deep_search_v2",
        allSevenKandasSearched: false,
        totalSargasIndexed: index.totalSargas,
        totalShlokasIndexed: index.totalShlokas,
        expandedQueries: [],
        kandaStats: [],
        semanticModelId: "local-bm25f-metadata",
        semanticModelAvailable: false,
        adaptiveSecondSearchTriggered: false,
        totalUniqueCandidatesFused: 0,
        topRerankedCandidates: [],
        noMatchDiagnostic: "INCOMPLETE_SEARCH_OR_INDEXING",
      },
    };
  }

  const profile = buildDeepQuestionProfile(query);

  if (checkOutOfDomain(query)) {
    return {
      phase2Output: {
        query,
        status: "OUT_OF_DOMAIN",
        understanding: profile.baseUnderstanding,
        intentProfile: profile.intentProfile,
        extractedConcepts: [],
        totalCandidatesRetrieved: 0,
        kandasSearched: [],
        selectedIncidents: [],
        rejectedCandidatesCount: 0,
        rejectedSummary: [],
        abstentionCategory: "OUT_OF_DOMAIN",
        abstentionReason: "Question is outside the Valmiki Ramayana guidance domain.",
      },
      diagnostics: {
        engineMode: "deep_search_v2",
        allSevenKandasSearched: false,
        totalSargasIndexed: index.totalSargas,
        totalShlokasIndexed: index.totalShlokas,
        expandedQueries: [],
        kandaStats: [],
        semanticModelId: "local-bm25f-metadata",
        semanticModelAvailable: false,
        adaptiveSecondSearchTriggered: false,
        totalUniqueCandidatesFused: 0,
        topRerankedCandidates: [],
        noMatchDiagnostic: "NO_INCIDENT_AFTER_COMPREHENSIVE_SEARCH",
      },
    };
  }

  const notInValmikiReason = checkNotInValmikiSource(query);
  if (notInValmikiReason) {
    return {
      phase2Output: {
        query,
        status: "ABSTAINED",
        understanding: profile.baseUnderstanding,
        intentProfile: profile.intentProfile,
        extractedConcepts: [],
        totalCandidatesRetrieved: 0,
        kandasSearched: KANDA_FILES.map((k) => k.name),
        selectedIncidents: [],
        rejectedCandidatesCount: 0,
        rejectedSummary: [],
        abstentionCategory: "NOT_FOUND_IN_VALMIKI_SOURCE",
        abstentionReason: notInValmikiReason,
      },
      diagnostics: {
        engineMode: "deep_search_v2",
        allSevenKandasSearched: true,
        totalSargasIndexed: index.totalSargas,
        totalShlokasIndexed: index.totalShlokas,
        expandedQueries: [],
        kandaStats: [],
        semanticModelId: "local-bm25f-metadata",
        semanticModelAvailable: false,
        adaptiveSecondSearchTriggered: false,
        totalUniqueCandidatesFused: 0,
        topRerankedCandidates: [],
        noMatchDiagnostic: "NO_INCIDENT_AFTER_COMPREHENSIVE_SEARCH",
      },
    };
  }

  if (checkAmbiguous(query)) {
    return {
      phase2Output: {
        query,
        status: "AMBIGUOUS",
        understanding: profile.baseUnderstanding,
        intentProfile: profile.intentProfile,
        extractedConcepts: [],
        totalCandidatesRetrieved: 0,
        kandasSearched: [],
        selectedIncidents: [],
        rejectedCandidatesCount: 0,
        rejectedSummary: [],
        abstentionReason: "Your question is brief or ambiguous. Please describe the specific situation.",
      },
      diagnostics: {
        engineMode: "deep_search_v2",
        allSevenKandasSearched: false,
        totalSargasIndexed: index.totalSargas,
        totalShlokasIndexed: index.totalShlokas,
        expandedQueries: [],
        kandaStats: [],
        semanticModelId: "local-bm25f-metadata",
        semanticModelAvailable: false,
        adaptiveSecondSearchTriggered: false,
        totalUniqueCandidatesFused: 0,
        topRerankedCandidates: [],
      },
    };
  }

  // Stage B: Multi-query expansion + Corpus Ontology matching
  const matchedOntology = matchProfileToOntology(profile);
  const expandedQueries = generateExpandedQueries(profile);

  // Stage C: Exhaustive 7-Kanda BM25F + TF-IDF + Phrase search
  const { hits, kandaStats } = await searchSevenKandasBM25F(expandedQueries, index, 15);

  // Stage D: Structured metadata search (100% local, zero embeddings)
  const e5Scores = new Map<string, number>();
  const semanticModelAvailable = false;

  const allIncidents = index.incidentDocs.map((d) => d.inc);
  const metaRanked = searchStructuredMetadata(profile.baseUnderstanding, allIncidents, 35);
  for (const m of metaRanked) {
    const inc = index.incidentDocs.find((d) => d.inc.incidentId === m.incidentId)?.inc;
    if (!inc) continue;
    const existing = hits.get(m.incidentId) || {
      incident: inc,
      bm25fScore: 0,
      tfidfScore: 0,
      phraseScore: 0,
      semanticFrameScore: 0,
      queriesMatched: new Set<string>(),
      methodsMatched: new Set(),
      originalRanks: {},
    };
    existing.methodsMatched.add("metadata");
    existing.originalRanks["metadata"] = m.rank;
    hits.set(m.incidentId, existing);
  }

  // Stage D2: Compositional Semantic-Frame & Relationship Channel + Separate Sanskrit Corpus Sarga Discovery
  const sfRanked = searchSemanticFrameChannel(profile, index, matchedOntology, 35);
  for (const s of sfRanked) {
    const existing = hits.get(s.incident.incidentId) || {
      incident: s.incident,
      bm25fScore: 0,
      tfidfScore: 0,
      phraseScore: 0,
      semanticFrameScore: 0,
      queriesMatched: new Set<string>(),
      methodsMatched: new Set(),
      originalRanks: {},
    };
    existing.semanticFrameScore = s.score;
    existing.methodsMatched.add("semantic_frame");
    existing.originalRanks["semantic_frame"] = s.rank;
    hits.set(s.incident.incidentId, existing);
  }
  const corpusSargaDiscovery = searchSanskritCorpusSargas(profile, index, 6);

  // Stage E & F helper: Fuse via RRF & Deep Rerank
  const fuseAndRerank = (hitMap: Map<string, RawRetrievalHit>): DeepSearchCandidate[] => {
    const hitList = Array.from(hitMap.values());
    const rrfMap = new Map<string, number>();
    const rrfK = 60;

    const addRankList = (sortedIds: string[], weight: number = 1) => {
      sortedIds.forEach((id, idx) => {
        rrfMap.set(id, (rrfMap.get(id) || 0) + weight / (rrfK + idx + 1));
      });
    };

    addRankList([...hitList].sort((a, b) => b.bm25fScore - a.bm25fScore).map((x) => x.incident.incidentId), 1.0);
    if (e5Scores.size > 0) {
      addRankList([...hitList].sort((a, b) => (e5Scores.get(b.incident.incidentId) || 0) - (e5Scores.get(a.incident.incidentId) || 0)).map((x) => x.incident.incidentId), 1.0);
    }
    addRankList([...hitList].sort((a, b) => b.tfidfScore - a.tfidfScore).map((x) => x.incident.incidentId), 0.9);
    addRankList([...hitList].sort((a, b) => b.phraseScore - a.phraseScore).map((x) => x.incident.incidentId), 0.8);
    addRankList(metaRanked.map((m) => m.incidentId), 1.0);
    addRankList(sfRanked.map((s) => s.incident.incidentId), 1.15);

    const fused = hitList
      .map((h) => ({ hit: h, rrfScore: rrfMap.get(h.incident.incidentId) || 0 }))
      .sort((a, b) => b.rrfScore - a.rrfScore)
      .slice(0, 60);

    const evaluatedForRanker = fused.map((item) => {
      const h = item.hit;
      const e5 = e5Scores.get(h.incident.incidentId) || 0;
      const syntheticCandidate: RetrievedCandidate = {
        incident: h.incident,
        scores: {
          bm25: h.bm25fScore,
          tfidf: h.tfidfScore,
          ngram: 0,
          phrase: h.phraseScore,
          fuzzy: 0,
          concept: 0,
          contextualFeature: 0,
          combinedRetrievalScore: Math.min(1, Math.max(h.bm25fScore, e5)),
        },
        matchedTerms: Array.from(h.queriesMatched),
        matchedNgrams: [],
        sourceOrigin: "incident_layer",
      };
      const ontTokens = matchedOntology.slice(0, 2).flatMap((n) => tokenize(n.corpusTerms.join(" ")));
      const understandingForDim: QuestionUnderstanding =
        (profile.language !== "en" && profile.normalizedQuestion !== profile.originalQuestion) || ontTokens.length > 0
          ? {
              ...profile.baseUnderstanding,
              importantConcepts: Array.from(
                new Set([
                  ...(profile.baseUnderstanding.importantConcepts || []),
                  ...tokenize(profile.normalizedQuestion),
                  ...ontTokens,
                ])
              ),
            }
          : profile.baseUnderstanding;
      const dim = analyzeMeaningRelevance(understandingForDim, profile.intentProfile, syntheticCandidate);
      return { item, h, e5, syntheticCandidate, dim };
    });

    const rankedResult = classifyAndRankCandidates(
      profile.baseUnderstanding,
      profile.intentProfile,
      evaluatedForRanker.map((x) => ({ candidate: x.syntheticCandidate, dimensions: x.dim })),
      maxResults
    );

    const reranked: Array<DeepSearchCandidate & { _rankScore?: number; _ranked?: ClassifiedRankedCandidate }> = [];
    const normQueryTokens = tokenize(profile.normalizedQuestion);
    evaluatedForRanker.forEach(({ item, h, e5, syntheticCandidate, dim }, fIdx) => {
      const classified = rankedResult.allClassified.find(
        (c) => c.candidate.incident.incidentId === h.incident.incidentId
      );
      const gate = evaluateIncidentEvidenceGate(
        profile.baseUnderstanding,
        h.incident,
        dim,
        profile.intentProfile.fineProblemId !== "GENERAL_DISTRESS" ? 0.6 : 0.2
      );
      const ml = scoreWithMLReranker(
        profile.baseUnderstanding,
        syntheticCandidate,
        dim,
        profile.intentProfile.fineProblemId !== "GENERAL_DISTRESS" ? 0.6 : 0.2,
        e5
      );
      const proximityScore = computeProximityScore(
        normQueryTokens,
        `${h.incident.actualSituation} ${h.incident.relevantHumanSituation} ${h.incident.backgroundContext}`
      );
      const ontologyAlignment = scoreIncidentOntologyAlignment(matchedOntology, h.incident, profile);
      const sf = profile.baseUnderstanding.semanticFrame;
      const sitText = `${h.incident.actualSituation} ${h.incident.relevantHumanSituation} ${h.incident.keywords.join(" ")}`.toLowerCase();
      const relTerms = (sf?.relationships?.value || []).filter((r) => r !== "self");
      const charHay = `${h.incident.charactersInvolved.join(" ")} ${h.incident.backgroundContext}`.toLowerCase();
      const relSim = relTerms.length > 0
        ? relTerms.filter((r) => charHay.includes(r.toLowerCase())).length / relTerms.length
        : dim.characterActionRelevance;
      const simProblems = sf?.simultaneousProblems || [];
      const simProblemHit = simProblems.length > 0
        ? simProblems.filter((sp) =>
            sp.problemType.replace(/_/g, " ").split(/\s+/).some((w) => w.length >= 4 && sitText.includes(w))
          ).length / simProblems.length
        : dim.situationSimilarity;
      const emotionOnlyPenalty =
        dim.emotionalSimilarity > 0.5 &&
        dim.situationSimilarity < 0.18 &&
        dim.rootCauseSimilarity < 0.15 &&
        dim.characterActionRelevance < 0.20
          ? 0.08
          : 0;
      const incidentLevelSemanticScore = Math.max(
        0,
        Math.min(
          1,
          0.22 * dim.situationSimilarity +
            0.14 * simProblemHit +
            0.14 * dim.rootCauseSimilarity +
            0.12 * relSim +
            0.10 * dim.characterActionRelevance +
            0.08 * dim.consequenceSimilarity +
            0.08 * dim.outcomeRelevance +
            0.12 * dim.lifePrincipleRelevance -
            0.15 * dim.contradictionPenalty -
            emotionOnlyPenalty
        )
      );

      const ltrScore = predictLTRScore([
        h.bm25fScore,
        h.tfidfScore,
        h.phraseScore,
        proximityScore,
        ontologyAlignment,
        dim.situationSimilarity,
        dim.rootCauseSimilarity,
        dim.characterActionRelevance,
        gate.allEssentialPass ? 1 : -1,
        gate.allEssentialPass ? 1 : 0,
        dim.consequenceSimilarity,
        dim.outcomeRelevance,
        Math.min(1, h.queriesMatched.size / 8),
        h.incident.incidentId.startsWith("INC_") ? 1 : 0,
        h.incident.evidenceVerificationStatus === "Verified" ? 1 : 0.5,
      ]);

      let contextualScore = classified ? classified.contextualScore : 0;
      if (e5 >= 0.80 && gate.allEssentialPass && classified?.category !== "DIRECT_MATCH" && contextualScore < 0.55) {
        contextualScore = Math.min(1, Math.max(contextualScore, contextualScore * 0.8 + e5 * 0.2));
      }
      if (!gate.allEssentialPass) {
        contextualScore = Math.min(contextualScore, 0.32);
      }

      let relevanceClassification: DeepSearchCandidate["relevanceClassification"] = "NO_MATCH";
      if (gate.allEssentialPass && classified) {
        if (
          classified.passesThreshold &&
          (classified.category === "DIRECT_MATCH" || classified.category === "STRONG_THEMATIC_MATCH")
        ) {
          relevanceClassification = classified.category;
        } else if (
          classified.category === "PARTIAL_MATCH" &&
          contextualScore >= 0.40 &&
          dim.contradictionPenalty < 0.25 &&
          dim.situationSimilarity >= 0.28 &&
          (contextualScore >= 0.55 ||
            profile.emotionalState.length > 0 ||
            profile.peopleInvolved.length > 0 ||
            /\b(obey|true|humble|praise|colleagues?|deadline|duty|dharma|moral|ethical|dilemma|conscience)\b/i.test(
              profile.originalQuestion
            ))
        ) {
          relevanceClassification = "PARTIAL_MATCH";
        }
      } else if (
        gate.allEssentialPass &&
        classified &&
        profile.language !== "en" &&
        e5 >= 0.85 &&
        contextualScore >= 0.42
      ) {
        relevanceClassification = "STRONG_THEMATIC_MATCH";
      }

      const provenance: DeepCandidateProvenance = {
        kanda: h.incident.kanda,
        kandaNumber: h.incident.kandaNumber,
        sarga: h.incident.sarga,
        queriesMatched: Array.from(h.queriesMatched),
        methodsMatched: Array.from(h.methodsMatched),
        originalRanks: h.originalRanks,
        fusionRank: fIdx + 1,
        rrfScore: Number(item.rrfScore.toFixed(5)),
      };

      const rankedObj: ClassifiedRankedCandidate = classified
        ? {
            ...classified,
            contextualScore: Number(contextualScore.toFixed(4)),
            category:
              relevanceClassification === "NO_MATCH"
                ? "UNRELATED"
                : relevanceClassification,
            passesThreshold: relevanceClassification !== "NO_MATCH" && gate.allEssentialPass,
          }
        : {
            rank: fIdx + 1,
            candidate: syntheticCandidate,
            dimensions: dim,
            contextualScore: Number(contextualScore.toFixed(4)),
            category: "UNRELATED",
            classificationReason: "No classified match",
            whatMatches: [],
            whatDoesNotMatch: [],
            passesThreshold: false,
          };

      const combinedRankScore =
        0.28 * incidentLevelSemanticScore +
        0.35 * Number(contextualScore.toFixed(4)) +
        0.17 * ontologyAlignment +
        0.10 * h.bm25fScore +
        0.05 * proximityScore +
        0.05 * ltrScore;

      reranked.push({
        incident: h.incident,
        provenance,
        bm25fScore: h.bm25fScore,
        tfidfScore: h.tfidfScore,
        phraseScore: h.phraseScore,
        semanticE5Score: Number(e5.toFixed(4)),
        contextualScore: Number(contextualScore.toFixed(4)),
        mlScore: ltrScore > 0 ? ltrScore : ml.mlScore,
        relevanceClassification,
        dimensions: dim,
        gatePassed: gate.allEssentialPass,
        gateReasons: gate.rejectionReasons || [],
        contradictionFlags: dim.contradictions || [],
        _rankScore: combinedRankScore,
        _ranked: rankedObj,
      });
    });

    reranked.sort((a, b) => {
      if (a.gatePassed !== b.gatePassed) return a.gatePassed ? -1 : 1;
      const scoreA = a._rankScore ?? a.contextualScore;
      const scoreB = b._rankScore ?? b.contextualScore;
      const aIsCurated = a.incident.evidenceClass === "curated_verified" || a.incident.incidentId.startsWith("INC_");
      const bIsCurated = b.incident.evidenceClass === "curated_verified" || b.incident.incidentId.startsWith("INC_");
      const samePrimaryRef =
        Boolean(a.incident.exactShlokaReferences[0]) &&
        a.incident.exactShlokaReferences[0] === b.incident.exactShlokaReferences[0];
      if (a.gatePassed === b.gatePassed && aIsCurated !== bIsCurated && (samePrimaryRef || Math.abs(scoreA - scoreB) < 0.12)) {
        return aIsCurated ? -1 : 1;
      }
      return scoreB - scoreA;
    });
    return reranked;
  };

  let reranked = fuseAndRerank(hits);

  // Stage G: Adaptive Second Search if Pass 1 produced weak results
  let adaptiveSecondSearchTriggered = false;
  let adaptiveReason: string | undefined;
  const topPass1 = reranked[0];
  const needsAdaptive =
    (options.enableAdaptiveSearch ?? true) &&
    (!topPass1 || !topPass1.gatePassed || topPass1.contextualScore < 0.42);

  if (needsAdaptive) {
    adaptiveSecondSearchTriggered = true;
    adaptiveReason = !topPass1
      ? "Zero candidates retrieved in Pass 1"
      : !topPass1.gatePassed
      ? "Pass 1 top candidates failed evidence/relationship-coherence gate"
      : `Pass 1 top contextualScore (${topPass1.contextualScore}) < 0.42`;

    const adaptiveQueries: ExpandedSearchQuery[] = [
      {
        queryText: `${profile.peopleInvolved.join(" ")} ${profile.emotionalState.join(" ")} ${profile.normalizedQuestion}`,
        strategy: "adaptive_second_pass",
        weight: 0.9,
      },
    ];
    const pass2 = await searchSevenKandasBM25F(adaptiveQueries, index, 20);
    for (const [id, hit] of Array.from(pass2.hits.entries())) {
      if (!hits.has(id)) {
        hits.set(id, hit);
      } else {
        const cur = hits.get(id)!;
        cur.bm25fScore = Math.max(cur.bm25fScore, hit.bm25fScore);
        hit.queriesMatched.forEach((qm) => cur.queriesMatched.add(qm));
      }
    }
    reranked = fuseAndRerank(hits);
  }

  // Verify selected incidents against the 7 original Kanda JSON files
  // For multi-problem queries, preserve diversity across simultaneousProblems in Top-3
  const simProblems = profile.baseUnderstanding.semanticFrame?.simultaneousProblems || [];
  let orderedReranked = [...(reranked as Array<DeepSearchCandidate & { _ranked?: ClassifiedRankedCandidate }>)];
  if (simProblems.length >= 2) {
    const passing = orderedReranked.filter((c) => c.gatePassed && c.relevanceClassification !== "NO_MATCH");
    const nonPassing = orderedReranked.filter((c) => !c.gatePassed || c.relevanceClassification === "NO_MATCH");
    if (passing.length >= 2) {
      const chosen: typeof passing = [passing[0]];
      const covered = new Set<string>();
      const tagProblems = (c: (typeof passing)[0]) => {
        const hay = `${c.incident.actualSituation} ${c.incident.relevantHumanSituation} ${c.incident.keywords.join(" ")}`.toLowerCase();
        return simProblems
          .filter((sp) => sp.problemType.replace(/_/g, " ").split(/\s+/).some((w) => w.length >= 4 && hay.includes(w)))
          .map((sp) => sp.problemType);
      };
      tagProblems(passing[0]).forEach((t) => covered.add(t));
      const remaining = passing.slice(1);
      while (chosen.length < maxResults && remaining.length > 0) {
        let bestIdx = 0;
        let bestGain = -1;
        for (let idx = 0; idx < remaining.length; idx++) {
          if (remaining[idx].contextualScore < passing[0].contextualScore * 0.72) continue;
          const gain = tagProblems(remaining[idx]).filter((t) => !covered.has(t)).length;
          if (gain > bestGain) {
            bestGain = gain;
            bestIdx = idx;
          }
        }
        const picked = remaining.splice(bestIdx, 1)[0];
        tagProblems(picked).forEach((t) => covered.add(t));
        chosen.push(picked);
      }
      orderedReranked = [...chosen, ...remaining, ...nonPassing];
    }
  }

  const selectedIncidents: Phase2SelectedIncident[] = [];
  const rejectedSummary: Phase2PipelineOutput["rejectedSummary"] = [];
  const hasStrongMatch = orderedReranked.some(
    (c) =>
      c.incident.evidenceClass !== "sanskrit_corpus_sarga" &&
      c.gatePassed &&
      (c.relevanceClassification === "DIRECT_MATCH" || c.relevanceClassification === "STRONG_THEMATIC_MATCH")
  );

  for (const cand of orderedReranked) {
    if (cand.incident.evidenceClass === "sanskrit_corpus_sarga") continue;
    if (hasStrongMatch && cand.relevanceClassification === "PARTIAL_MATCH") continue;
    if (cand.relevanceClassification === "NO_MATCH" || !cand.gatePassed || !cand._ranked) {
      rejectedSummary.push({
        incidentId: cand.incident.incidentId,
        category: cand.relevanceClassification,
        reason: cand.gateReasons[0] || "Failed evidence or relevance threshold.",
      });
      continue;
    }
    if (selectedIncidents.length >= maxResults) break;

    const verification = verifyIncidentAgainstSource(cand.incident);
    const explanation = buildSourceGroundedExplanation(cand._ranked, verification);
    const cross = validateCandidateEndToEnd(
      profile.baseUnderstanding,
      cand._ranked,
      verification,
      explanation
    );

    if (verification.status === "Rejected" || !cross.passed) {
      rejectedSummary.push({
        incidentId: cand.incident.incidentId,
        category: cand.relevanceClassification,
        reason: cross.failedChecks[0] || "Failed strict source verification.",
        verificationStatus: verification.status,
      });
      continue;
    }

    selectedIncidents.push({
      rank: selectedIncidents.length + 1,
      incidentId: cand.incident.incidentId,
      kanda: cand.incident.kanda,
      sarga: cand.incident.sarga,
      shlokaRefs: cand.incident.exactShlokaReferences,
      relevanceCategory: cand.relevanceClassification,
      contextualScore: cand.contextualScore,
      classificationReason: `DeepSearchV2 (RRF #${cand.provenance.fusionRank}, sit=${cand.dimensions.situationSimilarity.toFixed(2)}, rc=${cand.dimensions.rootCauseSimilarity.toFixed(2)}, act=${cand.dimensions.characterActionRelevance.toFixed(2)}, out=${cand.dimensions.outcomeRelevance.toFixed(2)})`,
      verificationStatus: verification.status,
      verificationReport: verification,
      dimensions: cand.dimensions,
      explanation,
    });
  }

  let noMatchDiagnostic: NoMatchDiagnosticOutcome | undefined;
  if (selectedIncidents.length === 0) {
    if (!semanticModelAvailable && reranked.length === 0) {
      noMatchDiagnostic = "RETRIEVAL_MODEL_FAILED";
    } else if (rejectedSummary.some((r) => r.verificationStatus === "FAILED_VERIFICATION")) {
      noMatchDiagnostic = "CANDIDATE_FAILED_SOURCE_VERIFICATION";
    } else if (reranked.some((r) => r.gatePassed && r.contextualScore >= 0.28)) {
      noMatchDiagnostic = "CANDIDATE_REJECTED_BY_RANKING";
    } else if (reranked.length > 0) {
      noMatchDiagnostic = "INCIDENT_FOUND_INSUFFICIENT_EVIDENCE";
    } else {
      noMatchDiagnostic = "NO_INCIDENT_AFTER_COMPREHENSIVE_SEARCH";
    }
  }

  const phase2Output: Phase2PipelineOutput = {
    query,
    status: selectedIncidents.length > 0 ? "COMPLETED" : "ABSTAINED",
    understanding: profile.baseUnderstanding,
    intentProfile: profile.intentProfile,
    extractedConcepts: expandedQueries.map((q) => q.strategy),
    totalCandidatesRetrieved: hits.size,
    kandasSearched: KANDA_FILES.map((k) => k.name),
    selectedIncidents,
    rejectedCandidatesCount: rejectedSummary.length,
    rejectedSummary: rejectedSummary.slice(0, 8),
    abstentionCategory: selectedIncidents.length === 0 ? "NO_MATCH" : undefined,
    abstentionReason:
      selectedIncidents.length === 0
        ? "Comprehensive seven-Kanda search completed, but no verified incident met the required semantic and source-evidence thresholds."
        : undefined,
  };

  const channelContributions: Record<string, number> = {};
  for (const h of Array.from(hits.values())) {
    for (const m of Array.from(h.methodsMatched)) {
      channelContributions[m] = (channelContributions[m] || 0) + 1;
    }
  }

  const diagnostics: DeepSearchDiagnostics = {
    engineMode: "deep_search_v2",
    allSevenKandasSearched: kandaStats.length === 7,
    totalSargasIndexed: index.totalSargas,
    totalShlokasIndexed: index.totalShlokas,
    expandedQueries,
    kandaStats,
    semanticModelId: "local-bm25f-metadata",
    semanticModelAvailable,
    adaptiveSecondSearchTriggered,
    adaptiveReason,
    totalUniqueCandidatesFused: hits.size,
    candidateIncidentIds: Array.from(hits.keys()),
    channelContributions,
    corpusSargaDiscovery,
    topRerankedCandidates: reranked.slice(0, 8).map((c) => ({
      incidentId: c.incident.incidentId,
      kanda: c.incident.kanda,
      sarga: c.incident.sarga,
      fusionRank: c.provenance.fusionRank,
      rrfScore: c.provenance.rrfScore,
      bm25fScore: c.bm25fScore,
      semanticE5Score: c.semanticE5Score,
      mlScore: c.mlScore,
      contextualScore: c.contextualScore,
      relevanceClassification: c.relevanceClassification,
      gatePassed: c.gatePassed,
      methodsMatched: c.provenance.methodsMatched,
    })),
    noMatchDiagnostic,
  };

  return { phase2Output, diagnostics };
}
