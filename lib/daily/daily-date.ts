export interface DailyWordBreakdownItem {
  devanagari: string;
  iast: string;
  grammaticalRole: string;
  englishMeaning: string;
  englishAvailable: boolean;
  teluguMeaning: string | null;
  confidence: "high" | "partial" | "unknown";
}

export interface DailyInspirationMeaning {
  whatItCommunicates: string;
  ramayanaContext: string;
  dharmaWisdom: string;
  modernLifeRelation: string;
}

export interface DailyInspirationEntry {
  id: string;
  incidentId: string;
  dateKey: string;
  displayDate: string;
  kandaNumber: number;
  kandaName: string;
  kandaSlug: string;
  sargaNumber: number;
  shlokaNumber: number;
  referenceLabel: string;
  exploreUrl: string;
  originalSanskrit: string;
  transliteration: string;
  wordBreakdown: DailyWordBreakdownItem[];
  englishTranslation: string;
  englishAvailable: boolean;
  teluguTranslation: string;
  teluguAvailable: boolean;
  meaning: DailyInspirationMeaning;
  contemplationQuestion: string;
  practicalApplication: string;
  dailyWisdom: string;
  topicCategory: string;
  matchedIncidentId?: string;
  sourceGroundingStatus?: "VERIFIED" | "NEEDS REVIEW" | "REJECTED";
  groundingEvidence?: string;
  teluguGuidance?: {
    dailyWisdom?: string;
    practicalApplication?: string;
    contemplationQuestion?: string;
  };
  shortPreview: string;
  provenance: {
    sourceFile: string;
    verified: boolean;
    translationNote: string;
  };
}

export interface PreviousInspirationItem {
  dayNumber: number;
  dayLabel: string;
  relativeLabel: string;
  dateKey: string;
  displayDate: string;
  entry: DailyInspirationEntry;
}

/**
 * Formats a Date or YYYY-MM-DD string into a deterministic local YYYY-MM-DD key
 * without UTC off-by-one shifts.
 */
export function toLocalDateKey(input?: Date | string): string {
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return toLocalDateKey(parsed);
    }
  }
  const d = input instanceof Date && !Number.isNaN(input.getTime()) ? input : new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
