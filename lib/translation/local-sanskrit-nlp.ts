import { SANSKRIT_VOCABULARY } from "../nlp/shloka-explainer";
import { devanagariToIAST } from "../phase3/iast";
import type { HybridTargetLanguage, HybridTranslationStatus } from "./shloka-cache";

export interface OfflineResolvedWord {
  devanagari: string;
  iast: string;
  grammaticalRole: string;
  englishMeaning: string;
  teluguMeaning: string | null;
  analysisNote?: string;
}

export interface OfflineNlpTranslationResult {
  targetLanguage: HybridTargetLanguage;
  status: HybridTranslationStatus;
  translationText: string;
  coveragePercent: number;
  resolvedWords: OfflineResolvedWord[];
  unresolvedWords: string[];
  provider: string;
  providerVersion: string;
}

export const OFFLINE_NLP_PROVIDER = "local_sanskrit_nlp";
export const OFFLINE_NLP_VERSION = "local-nlp-v3";

/**
 * Curated Telugu lexical equivalents strictly for known entries in SANSKRIT_VOCABULARY.
 * Never fabricates meanings for unknown words.
 */
const TELUGU_LEXICON_BY_KEY: Record<string, string> = {
  "राम": "శ్రీరాముడు",
  "रामः": "శ్రీరాముడు",
  "राघव": "రఘువంశీయుడు (శ్రీరాముడు)",
  "सीता": "సీతాదేవి",
  "सीताम्": "సీతను",
  "हनुमान्": "హనుమంతుడు",
  "हनुमत्": "హనుమంతుడు",
  "वानरः": "వానరుడు",
  "लक्ष्मण": "లక్ష్మణుడు",
  "रावण": "రావణుడు",
  "दशरथ": "దశరథుడు",
  "विभीषण": "విభీషణుడు",
  "सुग्रीव": "సుగ్రీవుడు",
  "अगस्त्य": "అగస్త్య మహర్షి",
  "जाम्बवान्": "జాంబవంతుడు",
  "धर्म": "ధర్మము",
  "धर्मः": "ధర్మము",
  "सत्य": "సత్యము",
  "सत्यम्": "సత్యము",
  "सत्यमेव": "సత్యమే",
  "अर्थ": "అర్థము, ప్రయోజనము",
  "काम": "కోరిక, కామము",
  "मोक्ष": "మోక్షము",
  "बल": "బలము, శక్తి",
  "बलम्": "బలము",
  "बुद्धि": "బుద్ధి, వివేకము",
  "बुद्धिः": "బుద్ధి",
  "तेजस्": "తేజస్సు",
  "तेजः": "తేజస్సు",
  "सत्त्व": "సత్త్వము, ధైర్యము",
  "सत्त्वम्": "సత్త్వము",
  "उत्साह": "ఉత్సాహము",
  "उत्साहः": "ఉత్సాహము",
  "पराक्रम": "పరాక్రమము",
  "विक्रम": "పరాక్రమము, అడుగు",
  "शौर्य": "శౌర్యము, వీరత్వము",
  "धैर्य": "ధైర్యము, స్థిరత్వము",
  "क्षमा": "క్షమ, ఓర్పు",
  "क्रोध": "కోపము",
  "क्रोधः": "కోపము",
  "शोक": "శోకము, దుఃఖము",
  "भय": "భయము",
  "काल": "కాలము",
  "नीति": "నీతి, ధర్మమార్గము",
  "राज": "రాజు",
  "राजा": "రాజు",
  "पिता": "తండ్రి",
  "माता": "తల్లి",
  "पुत्र": "కుమారుడు",
  "पुत्रः": "కుమారుడు",
  "भार्या": "భార్య",
  "वन": "వనము, అడవి",
  "च": "మరియు",
  "तु": "కానీ, అయితే",
  "हि": "నిశ్చయముగా",
  "एव": "మాత్రమే",
  "इति": "అని",
  "न": "కాదు, లేదు",
  "अपि": "కూడా",
  "वा": "లేదా",
  "सह": "తో",
  "विना": "లేకుండా",
  "तपः": "తపస్సు",
  "तपस्": "తపస్సు",
  "महा": "గొప్ప",
  "सर्व": "అన్ని, సమస్త",
  "लोके": "లోకములో",
  "मनः": "మనస్సు",
  "प्राण": "ప్రాణము",
  "सुख": "సుఖము",
  "दुःख": "దుఃఖము",
};

const PARTICLES = new Set(["च", "एव", "इति", "तु", "हि", "अपि", "न", "वा", "खलु", "सह", "विना"]);

const VIBHAKTI_RULES: Array<{
  suffix: string;
  label: string;
  caseRole: string;
  teSuffix: string;
}> = [
  { suffix: "स्य", label: "genitive (-sya)", caseRole: "genitive", teSuffix: " యొక్క" },
  { suffix: "एषु", label: "locative plural (-eṣu)", caseRole: "locative", teSuffix: "లలో" },
  { suffix: "आत्", label: "ablative (-āt)", caseRole: "ablative", teSuffix: " నుండి" },
  { suffix: "आः", label: "nominative/accusative plural (-āḥ)", caseRole: "nominative", teSuffix: "లు" },
  { suffix: "भिः", label: "instrumental plural (-bhiḥ)", caseRole: "instrumental", teSuffix: "లతో" },
  { suffix: "ेण", label: "instrumental (-eṇa)", caseRole: "instrumental", teSuffix: "తో" },
  { suffix: "एन", label: "instrumental (-ena)", caseRole: "instrumental", teSuffix: "తో" },
  { suffix: "ाय", label: "dative (-āya)", caseRole: "dative", teSuffix: " కొరకు" },
  { suffix: "म्", label: "accusative/neuter (-m)", caseRole: "accusative", teSuffix: "ను" },
  { suffix: "ः", label: "nominative (-ḥ)", caseRole: "nominative", teSuffix: "" },
  { suffix: "ं", label: "anusvara (-ṃ)", caseRole: "accusative", teSuffix: "ను" },
  { suffix: "े", label: "locative (-e)", caseRole: "locative", teSuffix: "లో" },
];

function applyTeluguCaseSuffix(baseMeaning: string, teSuffix: string): string {
  const firstMeaning = baseMeaning.split(",")[0].trim();
  if (!teSuffix) return firstMeaning;
  if (firstMeaning.endsWith(teSuffix.trim())) return firstMeaning;
  return `${firstMeaning}${teSuffix}`;
}

function reconstructSovTeluguSentence(words: OfflineResolvedWord[]): string {
  const subjects: string[] = [];
  const modifiers: string[] = [];
  const objects: string[] = [];
  const verbs: string[] = [];
  const particles: string[] = [];

  for (const w of words) {
    const base = (w.teluguMeaning || "").split(",")[0].trim();
    if (!base) continue;
    const note = w.analysisNote || "";
    const role = w.grammaticalRole;

    if (role === "particle") {
      particles.push(base);
    } else if (role === "verb") {
      verbs.push(base);
    } else if (note.includes("accusative")) {
      objects.push(applyTeluguCaseSuffix(base, "ను"));
    } else if (note.includes("locative")) {
      modifiers.push(applyTeluguCaseSuffix(base, "లో"));
    } else if (note.includes("genitive")) {
      modifiers.push(applyTeluguCaseSuffix(base, " యొక్క"));
    } else if (note.includes("instrumental")) {
      modifiers.push(applyTeluguCaseSuffix(base, "తో"));
    } else if (note.includes("ablative")) {
      modifiers.push(applyTeluguCaseSuffix(base, " నుండి"));
    } else if (note.includes("dative")) {
      modifiers.push(applyTeluguCaseSuffix(base, " కొరకు"));
    } else if (note.includes("nominative")) {
      subjects.push(base);
    } else {
      modifiers.push(base);
    }
  }

  const ordered = [...subjects, ...modifiers, ...objects, ...particles, ...verbs].filter(Boolean);
  if (ordered.length === 0) return "";
  const raw = ordered.join(" ").replace(/\s+/g, " ").trim();
  return raw.endsWith(".") || raw.endsWith("।") ? raw : `${raw}.`;
}

function reconstructSovEnglishSentence(words: OfflineResolvedWord[]): string {
  const subjects: string[] = [];
  const objects: string[] = [];
  const modifiers: string[] = [];
  const verbs: string[] = [];
  const particles: string[] = [];

  for (const w of words) {
    const base = w.englishMeaning.split(",")[0].trim();
    if (!base) continue;
    const note = w.analysisNote || "";
    if (w.grammaticalRole === "particle") {
      particles.push(base);
    } else if (w.grammaticalRole === "verb") {
      verbs.push(base);
    } else if (note.includes("accusative")) {
      objects.push(base);
    } else if (note.includes("nominative")) {
      subjects.push(base);
    } else if (note.includes("locative")) {
      modifiers.push(`in ${base}`);
    } else if (note.includes("genitive")) {
      modifiers.push(`of ${base}`);
    } else if (note.includes("instrumental")) {
      modifiers.push(`with ${base}`);
    } else if (note.includes("ablative")) {
      modifiers.push(`from ${base}`);
    } else {
      modifiers.push(base);
    }
  }

  const ordered = [...subjects, ...verbs, ...objects, ...modifiers, ...particles].filter(Boolean);
  if (ordered.length === 0) return "";
  const joined = ordered.join(" ").replace(/\s+/g, " ").trim();
  return `${joined.charAt(0).toUpperCase()}${joined.slice(1)}.`;
}

export function normalizeDevanagariWord(word: string): string {
  return (word || "")
    .replace(/॥[^॥]*॥/g, "")
    .replace(/[।॥,.!?;:'"()\[\]\d०-९\-–—]/g, "")
    .trim();
}

export function tokenizeSanskritShloka(sanskritText: string): string[] {
  const cleaned = (sanskritText || "")
    .replace(/॥[^॥]*॥/g, " ")
    .replace(/[।॥,.!?;:'"()\[\]\d०-९\-–—]/g, " ")
    .trim();
  return cleaned
    .split(/\s+/)
    .map(normalizeDevanagariWord)
    .filter(Boolean);
}

function lookupSingleStem(token: string): {
  key: string;
  entry: (typeof SANSKRIT_VOCABULARY)[string];
  note?: string;
} | null {
  if (SANSKRIT_VOCABULARY[token]) {
    return { key: token, entry: SANSKRIT_VOCABULARY[token] };
  }

  // Conservative vibhakti suffix stripping
  for (const rule of VIBHAKTI_RULES) {
    if (token.length > rule.suffix.length + 1 && token.endsWith(rule.suffix)) {
      const stem = token.slice(0, -rule.suffix.length);
      if (SANSKRIT_VOCABULARY[stem]) {
        return {
          key: stem,
          entry: SANSKRIT_VOCABULARY[stem],
          note: `vibhakti ${rule.label}`,
        };
      }
    }
  }

  // Conservative compound / enclitic split where both halves exist in SANSKRIT_VOCABULARY
  for (let i = 2; i <= token.length - 1; i++) {
    const left = token.slice(0, i);
    const right = token.slice(i);
    if (SANSKRIT_VOCABULARY[left] && (SANSKRIT_VOCABULARY[right] || PARTICLES.has(right))) {
      return {
        key: left,
        entry: SANSKRIT_VOCABULARY[left],
        note: `split with particle/stem "${right}"`,
      };
    }
  }

  return null;
}

export function translateSanskritOfflineNlp(
  sanskritText: string,
  targetLanguage: HybridTargetLanguage
): OfflineNlpTranslationResult {
  const tokens = tokenizeSanskritShloka(sanskritText);
  if (tokens.length === 0) {
    return {
      targetLanguage,
      status: "unavailable",
      translationText: "",
      coveragePercent: 0,
      resolvedWords: [],
      unresolvedWords: [],
      provider: OFFLINE_NLP_PROVIDER,
      providerVersion: OFFLINE_NLP_VERSION,
    };
  }

  const resolvedWords: OfflineResolvedWord[] = [];
  const unresolvedWords: string[] = [];

  for (const tok of tokens) {
    const hit = lookupSingleStem(tok);
    if (hit) {
      const teMeaning =
        TELUGU_LEXICON_BY_KEY[hit.key] ||
        TELUGU_LEXICON_BY_KEY[tok] ||
        null;
      resolvedWords.push({
        devanagari: tok,
        iast: hit.entry.iast || devanagariToIAST(tok),
        grammaticalRole: PARTICLES.has(hit.key) ? "particle" : hit.entry.grammaticalRole,
        englishMeaning: hit.entry.meaning,
        teluguMeaning: teMeaning,
        analysisNote: hit.note,
      });
    } else {
      unresolvedWords.push(tok);
    }
  }

  const coveragePercent = Math.round((resolvedWords.length / tokens.length) * 100);

  if (resolvedWords.length === 0) {
    return {
      targetLanguage,
      status: "unavailable",
      translationText: "",
      coveragePercent: 0,
      resolvedWords,
      unresolvedWords,
      provider: OFFLINE_NLP_PROVIDER,
      providerVersion: OFFLINE_NLP_VERSION,
    };
  }

  if (targetLanguage === "te") {
    const teParts = resolvedWords
      .map((w) => (w.teluguMeaning ? `${w.devanagari}: ${w.teluguMeaning}` : null))
      .filter((x): x is string => Boolean(x));

    if (teParts.length === 0) {
      return {
        targetLanguage,
        status: "unavailable",
        translationText: "",
        coveragePercent,
        resolvedWords,
        unresolvedWords,
        provider: OFFLINE_NLP_PROVIDER,
        providerVersion: OFFLINE_NLP_VERSION,
      };
    }

    const allHaveTelugu = resolvedWords.every((w) => Boolean(w.teluguMeaning));
    const canGenerateComplete =
      coveragePercent === 100 &&
      unresolvedWords.length === 0 &&
      allHaveTelugu &&
      resolvedWords.length >= 2;

    if (canGenerateComplete) {
      const generatedTe = reconstructSovTeluguSentence(resolvedWords);
      if (generatedTe) {
        return {
          targetLanguage,
          status: "generated",
          translationText: generatedTe,
          coveragePercent,
          resolvedWords,
          unresolvedWords,
          provider: OFFLINE_NLP_PROVIDER,
          providerVersion: OFFLINE_NLP_VERSION,
        };
      }
    }

    const status: HybridTranslationStatus = "partial";

    const translationText =
      "పూర్తి తెలుగు వాక్య అనువాదం ఇంకా అందుబాటులో లేదు. స్థానిక సంస్కృత నిఘంటువులో లభించిన పదాల అర్థాలు క్రింద 'Available Word Meanings' విభాగంలో ఇవ్వబడ్డాయి.";

    return {
      targetLanguage,
      status,
      translationText,
      coveragePercent,
      resolvedWords,
      unresolvedWords,
      provider: OFFLINE_NLP_PROVIDER,
      providerVersion: OFFLINE_NLP_VERSION,
    };
  }

  const enParts = resolvedWords.map(
    (w) => `${w.iast} (${w.grammaticalRole}): ${w.englishMeaning.split(",")[0].trim()}`
  );
  if (
    coveragePercent === 100 &&
    unresolvedWords.length === 0 &&
    resolvedWords.length >= 2
  ) {
    const generatedEn = reconstructSovEnglishSentence(resolvedWords);
    if (generatedEn) {
      return {
        targetLanguage,
        status: "generated",
        translationText: generatedEn,
        coveragePercent,
        resolvedWords,
        unresolvedWords,
        provider: OFFLINE_NLP_PROVIDER,
        providerVersion: OFFLINE_NLP_VERSION,
      };
    }
  }

  const status: HybridTranslationStatus = "partial";

  const translationText =
    "Complete English sentence translation is not yet available. Available word meanings from the local lexicon are shown below.";

  return {
    targetLanguage,
    status,
    translationText,
    coveragePercent,
    resolvedWords,
    unresolvedWords,
    provider: OFFLINE_NLP_PROVIDER,
    providerVersion: OFFLINE_NLP_VERSION,
  };
}
