import { getCorpusData } from "../grounding/source-verifier";
import { getVerifiedIncidentLayer } from "../phase2/incident-understanding";
import { devanagariToIAST } from "../phase3/iast";

export interface KandaMetadata {
  kandaNumber: number;
  slug: string;
  fileName: string;
  name: string;
  sanskritName: string;
  teluguName: string;
  description: string;
  sargaCount: number;
  shlokaCount: number;
}

export interface SargaSummary {
  kandaNumber: number;
  kandaName: string;
  kandaSlug: string;
  sargaNumber: number;
  title: string | null;
  shlokaCount: number;
}

export interface ExplorerShlokaItem {
  index: number;
  recordId: string;
  kandaNumber: number;
  kandaName: string;
  sargaNumber: number;
  shlokaNumber: number;
  originalSanskrit: string;
  iast: string;
  englishTranslation: string;
  englishAvailable: boolean;
  teluguTranslation: string;
  teluguAvailable: boolean;
}

export interface CorpusCoverageStats {
  dataDirectory: string;
  files: string[];
  totalSargas: number;
  totalShlokas: number;
  sanskritAvailableCount: number;
  englishAvailableCount: number;
  teluguAvailableCount: number;
  kandas: KandaMetadata[];
}

const KANDA_DEFS: Array<Omit<KandaMetadata, "sargaCount" | "shlokaCount">> = [
  {
    kandaNumber: 1,
    slug: "bala-kanda",
    fileName: "1_balakanda.json",
    name: "Bala Kanda",
    sanskritName: "बालकाण्डम्",
    teluguName: "బాలకాండ",
    description:
      "The Book of Youth — Sage Valmiki's inspiration, the birth and early training of Sri Rama and his brothers under Sage Vishwamitra, and the sacred marriage to Sita Devi.",
  },
  {
    kandaNumber: 2,
    slug: "ayodhya-kanda",
    fileName: "2_ayodhyakanda.json",
    name: "Ayodhya Kanda",
    sanskritName: "अयोध्याकाण्डम्",
    teluguName: "అయోధ్యకాండ",
    description:
      "The Book of Ayodhya — Rama's adherence to King Dasharatha's vow, acceptance of fourteen years of exile with composure, and Bharata's devotion at Chitrakuta.",
  },
  {
    kandaNumber: 3,
    slug: "aranya-kanda",
    fileName: "3_aranyakanda.json",
    name: "Aranya Kanda",
    sanskritName: "अरण्यकाण्डम्",
    teluguName: "అరణ్యకాండ",
    description:
      "The Book of the Forest — Life in Dandakaranya, meetings with great sages, Shabari's pure devotion, Jatayu's sacrifice, and the abduction of Sita by Ravana.",
  },
  {
    kandaNumber: 4,
    slug: "kishkindha-kanda",
    fileName: "4_kishkindhakanda.json",
    name: "Kishkindha Kanda",
    sanskritName: "किष्किन्धाकाण्डम्",
    teluguName: "కిష్కింధకాండ",
    description:
      "The Book of Kishkindha — The sacred friendship of Rama and Sugriva, Hanuman's awakening by Jambavan, and the search for Sita across the southern ocean.",
  },
  {
    kandaNumber: 5,
    slug: "sundara-kanda",
    fileName: "5_sundarakanda.json",
    name: "Sundara Kanda",
    sanskritName: "सुन्दरकाण्डम्",
    teluguName: "సుందరకాండ",
    description:
      "The Book of Beauty — Hanuman's leap across the ocean to Lanka, overcoming despair in Ashoka Vatika, delivering Rama's ring to Sita, and returning with hope.",
  },
  {
    kandaNumber: 6,
    slug: "yuddha-kanda",
    fileName: "6_yudhhakanda.json",
    name: "Yuddha Kanda",
    sanskritName: "युद्धकाण्डम्",
    teluguName: "యుద్ధకాండ",
    description:
      "The Book of War — Vibhishana's refuge, construction of Rama Setu, the battle for dharma, Aditya Hridayam, victory over Ravana, and the triumphant return to Ayodhya.",
  },
  {
    kandaNumber: 7,
    slug: "uttara-kanda",
    fileName: "7_uttarakanda.json",
    name: "Uttara Kanda",
    sanskritName: "उत्तरकाण्डम्",
    teluguName: "ఉత్తరకాండ",
    description:
      "The Final Book — Rama's reign of dharma (Rama Rajya), Lava and Kusha singing the Ramayana in Ayodhya, and the closing chapters of the epic.",
  },
];

let cachedTranslationIndex: Map<string, { en: string; te: string }> | null = null;

/**
 * Maps ONLY exact canonical Kanda.Sarga.Shloka coordinates from verified local incident
 * records. Never attaches one shloka's translation to any other shloka.
 */
function getVerifiedTranslationIndex(): Map<string, { en: string; te: string }> {
  if (cachedTranslationIndex) return cachedTranslationIndex;
  const map = new Map<string, { en: string; te: string }>();

  const records = getVerifiedIncidentLayer().filter(
    (r) => !r.isGap && r.evidenceClass !== "sanskrit_corpus_sarga"
  );

  for (const rec of records) {
    // 1. Check per-shloka evidence items (exact ref + exact translation)
    for (const ev of rec.supportingShlokaEvidence || []) {
      const key = `${rec.kandaNumber}.${ev.sarga}.${ev.shloka}`;
      const en =
        ev.englishTranslation && !/unavailable in local source/i.test(ev.englishTranslation)
          ? ev.englishTranslation.trim()
          : "";
      const te =
        ev.teluguTranslation && !/unavailable in local source/i.test(ev.teluguTranslation)
          ? ev.teluguTranslation.trim()
          : "";
      if ((en || te) && !map.has(key)) {
        map.set(key, { en, te });
      }
    }

    // 2. If record cites a single primary K.S.V reference and has top-level verified translations
    if (rec.exactShlokaReferences.length === 1) {
      const m = rec.exactShlokaReferences[0].match(/^(\d+)\.(\d+)\.(\d+)$/);
      if (m) {
        const key = `${m[1]}.${m[2]}.${m[3]}`;
        const en =
          rec.englishTranslation && !/unavailable in local source/i.test(rec.englishTranslation)
            ? rec.englishTranslation.trim()
            : "";
        const te =
          rec.teluguTranslation && !/unavailable in local source/i.test(rec.teluguTranslation)
            ? rec.teluguTranslation.trim()
            : "";
        if ((en || te) && !map.has(key)) {
          map.set(key, { en, te });
        }
      }
    }
  }

  cachedTranslationIndex = map;
  return map;
}

export function resolveKandaMeta(kandaParam: string | number): (typeof KANDA_DEFS)[number] | null {
  if (typeof kandaParam === "number") {
    return KANDA_DEFS.find((k) => k.kandaNumber === kandaParam) || null;
  }
  const clean = String(kandaParam || "").trim().toLowerCase();
  const num = Number(clean);
  if (Number.isInteger(num) && num >= 1 && num <= 7) {
    return KANDA_DEFS.find((k) => k.kandaNumber === num) || null;
  }
  return (
    KANDA_DEFS.find(
      (k) => k.slug === clean || k.name.toLowerCase() === clean || k.slug.replace(/-/g, "") === clean
    ) || null
  );
}

let cachedCorpusStats: CorpusCoverageStats | null = null;
let cachedSargasByKanda: Map<number, SargaSummary[]> | null = null;

/**
 * Centralized single-source-of-truth count and Sarga index builder.
 * Reads directly from the 7 original Kanda JSON files:
 * - Kanda Sarga count = distinct Sarga identifiers present in that Kanda's JSON.
 * - Kanda & Sarga Shloka count = exact number of Shloka records/rows (preserving duplicates).
 */
function ensureCanonicalCountsIndex(): {
  stats: CorpusCoverageStats;
  sargasByKanda: Map<number, SargaSummary[]>;
} {
  if (cachedCorpusStats && cachedSargasByKanda) {
    return { stats: cachedCorpusStats, sargasByKanda: cachedSargasByKanda };
  }

  const transMap = getVerifiedTranslationIndex();
  const sargasByKanda = new Map<number, SargaSummary[]>();
  const kandas: KandaMetadata[] = [];

  let totalSargas = 0;
  let totalShlokas = 0;
  let sanskritAvailableCount = 0;
  let englishAvailableCount = 0;
  let teluguAvailableCount = 0;

  for (const def of KANDA_DEFS) {
    const verses = getCorpusData(def.fileName);
    const sargaCounts = new Map<number, number>();
    const sargaOrder: number[] = [];

    for (const v of verses) {
      const sNum = Number(v.sarg);
      if (Number.isFinite(sNum)) {
        if (!sargaCounts.has(sNum)) {
          sargaCounts.set(sNum, 0);
          sargaOrder.push(sNum);
        }
        sargaCounts.set(sNum, (sargaCounts.get(sNum) || 0) + 1);
      }

      if (typeof v.text === "string" && v.text.trim()) sanskritAvailableCount++;
      const t = transMap.get(`${def.kandaNumber}.${v.sarg}.${v.shloka}`);
      if (t?.en) englishAvailableCount++;
      if (t?.te) teluguAvailableCount++;
    }

    const sargas: SargaSummary[] = sargaOrder.map((sNum) => ({
      kandaNumber: def.kandaNumber,
      kandaName: def.name,
      kandaSlug: def.slug,
      sargaNumber: sNum,
      title: null, // Original 7 Kanda JSONs store { kaanda, sarg, shloka, text } without Sarga titles
      shlokaCount: sargaCounts.get(sNum) || 0,
    }));

    sargasByKanda.set(def.kandaNumber, sargas);

    const kandaMeta: KandaMetadata = {
      ...def,
      sargaCount: sargas.length,
      shlokaCount: verses.length,
    };
    kandas.push(kandaMeta);
    totalSargas += kandaMeta.sargaCount;
    totalShlokas += kandaMeta.shlokaCount;
  }

  cachedSargasByKanda = sargasByKanda;
  cachedCorpusStats = {
    dataDirectory: "data/ValmikiRamayana",
    files: KANDA_DEFS.map((k) => k.fileName),
    totalSargas,
    totalShlokas,
    sanskritAvailableCount,
    englishAvailableCount,
    teluguAvailableCount,
    kandas,
  };

  return { stats: cachedCorpusStats, sargasByKanda: cachedSargasByKanda };
}

/**
 * Dynamically computes Sarga and Shloka counts for all 7 Kandas from the local JSON files.
 */
export function getSevenKandasSummary(): KandaMetadata[] {
  return ensureCanonicalCountsIndex().stats.kandas;
}

/**
 * Dynamically lists EVERY available Sarga in the given Kanda in original source order.
 */
export function getKandaSargas(kandaParam: string | number): {
  kanda: KandaMetadata;
  sargas: SargaSummary[];
} | null {
  const def = resolveKandaMeta(kandaParam);
  if (!def) return null;

  const { stats, sargasByKanda } = ensureCanonicalCountsIndex();
  const kanda = stats.kandas.find((k) => k.kandaNumber === def.kandaNumber);
  const sargas = sargasByKanda.get(def.kandaNumber) || [];
  if (!kanda) return null;

  return { kanda, sargas };
}

/**
 * Dynamically loads EVERY Shloka in a Kanda + Sarga in exact original source order,
 * preserving exact Sanskrit text and mapping verified EN/TE translations strictly by coordinate.
 */
export function getSargaDetail(
  kandaParam: string | number,
  sargaNumber: number
): {
  kanda: KandaMetadata;
  sargaNumber: number;
  shlokas: ExplorerShlokaItem[];
  prevSarga: number | null;
  nextSarga: number | null;
} | null {
  const sargaListRes = getKandaSargas(kandaParam);
  if (!sargaListRes) return null;

  const { kanda, sargas } = sargaListRes;
  const sargaIdx = sargas.findIndex((s) => s.sargaNumber === sargaNumber);
  if (sargaIdx === -1) return null;

  const verses = getCorpusData(kanda.fileName).filter((v) => Number(v.sarg) === sargaNumber);
  const transMap = getVerifiedTranslationIndex();

  const shlokas: ExplorerShlokaItem[] = verses.map((v, idx) => {
    const key = `${kanda.kandaNumber}.${v.sarg}.${v.shloka}`;
    const trans = transMap.get(key);
    const en = trans?.en || "";
    const te = trans?.te || "";
    return {
      index: idx,
      recordId: key,
      kandaNumber: kanda.kandaNumber,
      kandaName: kanda.name,
      sargaNumber: Number(v.sarg),
      shlokaNumber: Number(v.shloka),
      originalSanskrit: v.text,
      iast: devanagariToIAST(v.text),
      englishTranslation: en || "English translation unavailable in the local source.",
      englishAvailable: Boolean(en),
      teluguTranslation: te || "Telugu translation unavailable in the local source.",
      teluguAvailable: Boolean(te),
    };
  });

  return {
    kanda,
    sargaNumber,
    shlokas,
    prevSarga: sargaIdx > 0 ? sargas[sargaIdx - 1].sargaNumber : null,
    nextSarga: sargaIdx < sargas.length - 1 ? sargas[sargaIdx + 1].sargaNumber : null,
  };
}

/**
 * Computes exact coverage statistics across all 7 original Kanda JSON files.
 */
export function getCorpusCoverageStats(): CorpusCoverageStats {
  return ensureCanonicalCountsIndex().stats;
}
