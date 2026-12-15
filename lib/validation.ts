import type { ScripturalEvidence } from "./grounding/source-verifier";

export type CanonicalIntent =
  | "FACTUAL_QUESTION"
  | "LIFE_PROBLEM"
  | "STORY_REQUEST"
  | "SHLOKA_REQUEST"
  | "COMPARISON"
  | "FOLLOW_UP"
  | "OUT_OF_DOMAIN";

export interface RamayanaAnswer {
  question: string;
  intent?: CanonicalIntent;
  directAnswer?: string;
  factualDetails?: Record<string, any>;
  kanda: string;
  sarga: string;
  sloka: string;
  slokaMeaning: string;
  story: string;
  lifeLesson: string;
  sources: string[];
  isFallback?: boolean;
  categoryId?: string;
  categoryName?: string;
  groupId?: string;
  groupName?: string;
  teluguMeaning?: string;
  practicalSteps?: string[];
  isGap?: boolean;
  evidence?: ScripturalEvidence;
  // Mandatory Structure Fields (Sections A through I)
  sectionA_Understanding?: string;
  sectionB_Story?: string;
  sectionC_SanskritShloka?: string;
  sectionD_Transliteration?: string;
  sectionD_WordByWord?: string;        // Word-by-word Shloka explanation (Anvaya)
  sectionE_MeaningEnglish?: string;
  sectionE_MeaningTelugu?: string;
  sectionF_LifeLesson?: string;
  sectionG_PracticalApplication?: string[];
  sectionH_SourceReference?: string;
  sectionI_RelevanceExplanation?: string;
  isUnderspecified?: boolean;
  multiProblemIncidents?: RamayanaAnswer[];
}

export interface ValidationResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export const OUT_OF_DATASET_MESSAGE =
  "Sorry, I could not find a reliable answer to your question in the available Ramayana dataset.";

/**
 * Validates and sanitizes the user's incoming question.
 */
export function validateQuestion(input: unknown): ValidationResult<string> {
  if (typeof input !== "string") {
    return { success: false, error: "Question must be a valid text string." };
  }

  const trimmed = input.trim();

  if (trimmed.length === 0) {
    return { success: false, error: "Please enter a question about the Ramayana." };
  }

  if (trimmed.length > 500) {
    return {
      success: false,
      error: "Question exceeds maximum allowed length of 500 characters. Please be more concise.",
    };
  }

  return { success: true, data: trimmed };
}

/**
 * Validates the structured GPT response against the required schema.
 */
export function validateAnswerStructure(raw: unknown, originalQuestion: string): ValidationResult<RamayanaAnswer> {
  if (!raw || typeof raw !== "object") {
    return { success: false, error: "Response is not a valid JSON object." };
  }

  const obj = raw as Record<string, unknown>;

  // Check if it's the standard out-of-dataset response
  const storyStr = String(obj.story || "");
  const meaningStr = String(obj.slokaMeaning || "");
  if (
    storyStr.includes("could not find a reliable answer") ||
    meaningStr.includes("could not find a reliable answer") ||
    String(obj.question || "").includes("could not find")
  ) {
    return {
      success: true,
      data: {
        question: originalQuestion,
        kanda: "N/A",
        sarga: "N/A",
        sloka: "N/A",
        slokaMeaning: OUT_OF_DATASET_MESSAGE,
        story: OUT_OF_DATASET_MESSAGE,
        lifeLesson: "Please ask a question related to the human problems, sargas, and life lessons in Valmiki Ramayana.",
        sources: [],
        isFallback: true,
      },
    };
  }

  // Required field checks
  const required = ["kanda", "sarga", "sloka", "slokaMeaning", "story", "lifeLesson"];
  for (const field of required) {
    if (typeof obj[field] !== "string" || (obj[field] as string).trim().length === 0) {
      return { success: false, error: `Missing or empty required field: ${field}` };
    }
  }

  const sources = Array.isArray(obj.sources)
    ? obj.sources.map((s) => String(s).trim()).filter(Boolean)
    : [];

  return {
    success: true,
    data: {
      question: typeof obj.question === "string" && obj.question.trim().length > 0 ? obj.question : originalQuestion,
      kanda: String(obj.kanda).trim(),
      sarga: String(obj.sarga).trim(),
      sloka: String(obj.sloka).trim(),
      slokaMeaning: String(obj.slokaMeaning).trim(),
      story: String(obj.story).trim(),
      lifeLesson: String(obj.lifeLesson).trim(),
      sources,
      isFallback: false,
    },
  };
}
