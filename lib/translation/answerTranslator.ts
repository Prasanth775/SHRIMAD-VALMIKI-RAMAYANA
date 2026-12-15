import { Phase3Answer } from "@/lib/phase3/types";
import { SupportedLanguage } from "@/lib/i18n/languages";
import teAuthoringData from "@/data/translations/te_authoring.json";
import hiAuthoringData from "@/data/translations/hi_authoring.json";
import taAuthoringData from "@/data/translations/ta_authoring.json";
import knAuthoringData from "@/data/translations/kn_authoring.json";
import bnAuthoringData from "@/data/translations/bn_authoring.json";
import mrAuthoringData from "@/data/translations/mr_authoring.json";
import guAuthoringData from "@/data/translations/gu_authoring.json";
import mlAuthoringData from "@/data/translations/ml_authoring.json";
import paAuthoringData from "@/data/translations/pa_authoring.json";

export type LocalFieldStatus = "verified" | "reviewed" | "unavailable";

export interface LocalIncidentTranslation {
  incidentId: string;
  incidentTitle: string;
  completeRelevantStory: string;
  shlokaMeaning: string;
  shlokaMeaningAvailableInTarget: boolean;
  shlokaMeaningIsVerifiedSource: boolean;
  scripturalPrinciple: string;
  modernPracticalSteps: string[];
  limitationNote: string;
  fieldAvailability: {
    incidentTitle: LocalFieldStatus;
    story: LocalFieldStatus;
    shlokaMeaning: LocalFieldStatus;
    scripturalPrinciple: LocalFieldStatus;
    modernPracticalSteps: LocalFieldStatus;
    limitationNote: LocalFieldStatus;
  };
}

export interface LocalAnswerTranslationResult {
  targetLanguage: SupportedLanguage;
  isFullyTranslatedLocally: boolean;
  hasVerifiedTeluguMeanings: boolean;
  originalQuestion: string;
  incidents: LocalIncidentTranslation[];
  finalGuidance: {
    mostImportantLesson: string;
    modernPracticalSuggestions: string[];
    combinedLimitations: string[];
    separationNotice: string;
    teluguSummary?: string;
    availability: {
      mostImportantLesson: LocalFieldStatus;
      modernPracticalSuggestions: LocalFieldStatus;
      combinedLimitations: LocalFieldStatus;
      teluguSummary: LocalFieldStatus;
    };
  } | null;
}

interface AuthoringTextField {
  en?: string;
  reviewStatus?: string;
  [langCode: string]: string | undefined;
}

interface AuthoringListField {
  en?: string[];
  reviewStatus?: string;
  [langCode: string]: string[] | string | undefined;
}

interface AuthoringIncidentEntry {
  shlokaMeaning?: AuthoringTextField;
  incidentTitle?: AuthoringTextField;
  completeStory?: AuthoringTextField;
  scripturalPrinciple?: AuthoringTextField;
  modernPracticalSteps?: AuthoringListField;
  practicalSolutionsAndModernSteps?: AuthoringListField;
  limitationNote?: AuthoringTextField;
  finalGuidance?: {
    mostImportantLesson?: AuthoringTextField;
    modernPracticalSuggestions?: AuthoringListField;
    combinedLimitations?: AuthoringListField;
    separationNotice?: AuthoringTextField;
  };
}

interface AuthoringPack {
  incidents?: Record<string, AuthoringIncidentEntry>;
}

// Registry of local authoring packs that contain approved translations.
// Pending-review languages remain on disk under data/translations/{code}_authoring.json
// without inflating the client bundle until translations are reviewed and approved.
const AUTHORING_PACKS: Partial<Record<SupportedLanguage, AuthoringPack>> = {
  te: teAuthoringData as AuthoringPack,
  hi: hiAuthoringData as AuthoringPack,
  ta: taAuthoringData as AuthoringPack,
  kn: knAuthoringData as AuthoringPack,
  bn: bnAuthoringData as AuthoringPack,
  mr: mrAuthoringData as AuthoringPack,
  gu: guAuthoringData as AuthoringPack,
  ml: mlAuthoringData as AuthoringPack,
  pa: paAuthoringData as AuthoringPack,
};

function isApprovedStatus(status?: string): "verified" | "reviewed" | null {
  if (status === "verified") return "verified";
  if (status === "approved" || status === "reviewed") return "reviewed";
  return null;
}

function resolveApprovedLangText(
  field: AuthoringTextField | undefined,
  lang: SupportedLanguage
): {
  text: string;
  status: LocalFieldStatus;
} {
  const approved = isApprovedStatus(field?.reviewStatus);
  const raw = field?.[lang];
  const clean = (typeof raw === "string" ? raw : "").trim();
  if (approved && clean.length > 0) {
    return { text: clean, status: approved };
  }
  return { text: "", status: "unavailable" };
}

function resolveApprovedLangList(
  field: AuthoringListField | undefined,
  lang: SupportedLanguage
): {
  items: string[];
  status: LocalFieldStatus;
} {
  const approved = isApprovedStatus(field?.reviewStatus);
  const raw = field?.[lang];
  const items = Array.isArray(raw)
    ? raw.map((s) => (s || "").trim()).filter(Boolean)
    : [];
  if (approved && items.length > 0) {
    return { items, status: approved };
  }
  return { items: [], status: "unavailable" };
}

export function getAuthoringEntry(
  language: SupportedLanguage,
  incidentId: string
): AuthoringIncidentEntry | undefined {
  return AUTHORING_PACKS[language]?.incidents?.[incidentId];
}

export function getTeluguAuthoringEntry(
  incidentId: string
): AuthoringIncidentEntry | undefined {
  return getAuthoringEntry("te", incidentId);
}

/**
 * 100% local-only answer content resolver.
 * Uses only data already present in the local Phase3Answer and approved entries
 * from data/translations/te_authoring.json.
 * Pending/unreviewed fields remain "unavailable" and never leak English into Telugu.
 */
export function resolveLocalAnswerTranslation(
  phase3: Phase3Answer,
  targetLanguage: SupportedLanguage,
  submittedQuestion?: string
): LocalAnswerTranslationResult {
  const originalQuestion = (submittedQuestion || phase3.yourQuestion || "").trim();
  const isEnglish = targetLanguage === "en";
  const isTelugu = targetLanguage === "te";

  const incidents: LocalIncidentTranslation[] = phase3.relevantIncidents.map((inc) => {
    const hasVerifiedEnglish =
      inc.englishMeaningStatus === "Available (Verified)" &&
      Boolean(inc.englishMeaning?.trim());
    const hasVerifiedTelugu =
      inc.teluguMeaningStatus === "Available (Verified)" &&
      Boolean(inc.teluguMeaning?.trim());

    if (isEnglish) {
      return {
        incidentId: inc.incidentId,
        incidentTitle: inc.incidentTitle,
        completeRelevantStory: inc.completeRelevantStory,
        shlokaMeaning: inc.englishMeaning || "",
        shlokaMeaningAvailableInTarget: hasVerifiedEnglish,
        shlokaMeaningIsVerifiedSource: hasVerifiedEnglish,
        scripturalPrinciple: inc.practicalSolutionGuidance.scripturalPrinciple,
        modernPracticalSteps: [...inc.practicalSolutionGuidance.modernPracticalSteps],
        limitationNote: inc.practicalSolutionGuidance.limitationNote,
        fieldAvailability: {
          incidentTitle: inc.incidentTitle ? "reviewed" : "unavailable",
          story: inc.completeRelevantStory ? "verified" : "unavailable",
          shlokaMeaning: hasVerifiedEnglish ? "verified" : "unavailable",
          scripturalPrinciple: inc.practicalSolutionGuidance.scripturalPrinciple
            ? "reviewed"
            : "unavailable",
          modernPracticalSteps:
            inc.practicalSolutionGuidance.modernPracticalSteps.length > 0
              ? "reviewed"
              : "unavailable",
          limitationNote: inc.practicalSolutionGuidance.limitationNote
            ? "reviewed"
            : "unavailable",
        },
      };
    }

    const authoring = getAuthoringEntry(targetLanguage, inc.incidentId);
    const packShloka = resolveApprovedLangText(authoring?.shlokaMeaning, targetLanguage);
    const shlokaMeaning =
      isTelugu && hasVerifiedTelugu ? inc.teluguMeaning : packShloka.text;
    const shlokaMeaningStatus: LocalFieldStatus =
      isTelugu && hasVerifiedTelugu ? "verified" : packShloka.status;

    const title = resolveApprovedLangText(authoring?.incidentTitle, targetLanguage);
    const story = resolveApprovedLangText(authoring?.completeStory, targetLanguage);
    const principle = resolveApprovedLangText(authoring?.scripturalPrinciple, targetLanguage);
    const steps = resolveApprovedLangList(
      authoring?.modernPracticalSteps || authoring?.practicalSolutionsAndModernSteps,
      targetLanguage
    );
    const limitation = resolveApprovedLangText(authoring?.limitationNote, targetLanguage);

    return {
      incidentId: inc.incidentId,
      incidentTitle: title.text,
      completeRelevantStory: story.text,
      shlokaMeaning,
      shlokaMeaningAvailableInTarget: shlokaMeaningStatus !== "unavailable",
      shlokaMeaningIsVerifiedSource: shlokaMeaningStatus === "verified",
      scripturalPrinciple: principle.text,
      modernPracticalSteps: steps.items,
      limitationNote: limitation.text,
      fieldAvailability: {
        incidentTitle: title.status,
        story: story.status,
        shlokaMeaning: shlokaMeaningStatus,
        scripturalPrinciple: principle.status,
        modernPracticalSteps: steps.status,
        limitationNote: limitation.status,
      },
    };
  });

  const hasVerifiedTeluguMeanings = incidents.some(
    (inc) => inc.shlokaMeaningAvailableInTarget
  );

  const allFieldsAvailable =
    isEnglish ||
    incidents.every(
      (inc) =>
        inc.fieldAvailability.story !== "unavailable" &&
        inc.fieldAvailability.shlokaMeaning !== "unavailable" &&
        inc.fieldAvailability.scripturalPrinciple !== "unavailable"
    );

  return {
    targetLanguage,
    isFullyTranslatedLocally: allFieldsAvailable,
    hasVerifiedTeluguMeanings,
    originalQuestion,
    incidents,
    finalGuidance: phase3.finalGuidance
      ? (() => {
          const primaryAuthoring = incidents[0]
            ? getAuthoringEntry(targetLanguage, incidents[0].incidentId)
            : undefined;
          const packLesson = resolveApprovedLangText(
            primaryAuthoring?.finalGuidance?.mostImportantLesson,
            targetLanguage
          ).text;
          const localLesson = !isEnglish
            ? packLesson ||
              (incidents[0]?.fieldAvailability.scripturalPrinciple !== "unavailable"
                ? incidents[0].scripturalPrinciple
                : "")
            : "";
          const localSuggestions = !isEnglish
            ? Array.from(
                new Set(
                  incidents.flatMap((inc) =>
                    inc.fieldAvailability.modernPracticalSteps !== "unavailable"
                      ? inc.modernPracticalSteps
                      : []
                  )
                )
              )
            : [];
          const localLimitations = !isEnglish
            ? Array.from(
                new Set(
                  incidents
                    .map((inc) =>
                      inc.fieldAvailability.limitationNote !== "unavailable"
                        ? inc.limitationNote
                        : ""
                    )
                    .filter(Boolean)
                )
              )
            : [];
          const packSeparation = resolveApprovedLangText(
            primaryAuthoring?.finalGuidance?.separationNotice,
            targetLanguage
          ).text;
          const localSeparationNotice =
            !isEnglish && (localLesson || localSuggestions.length > 0)
              ? packSeparation ||
                (isTelugu
                  ? "గమనిక: పైన పేర్కొన్న శాస్త్రీయ ఆధారం వాల్మీకి రామాయణ మూలానికి చెందినది; ఆధునిక ఆచరణాత్మక సూచనలు సమకాలీన అన్వయాలు మాత్రమే తప్ప మూల శ్లోకాలు కావు."
                  : "")
              : "";

          const mostImportantLesson = isEnglish
            ? phase3.finalGuidance.mostImportantLesson
            : localLesson;
          const modernPracticalSuggestions = isEnglish
            ? [...phase3.finalGuidance.modernPracticalSuggestions]
            : localSuggestions;
          const combinedLimitations = isEnglish
            ? [...phase3.finalGuidance.combinedLimitations]
            : localLimitations;
          const separationNotice = isEnglish
            ? phase3.finalGuidance.separationNotice
            : localSeparationNotice;

          return {
            mostImportantLesson,
            modernPracticalSuggestions,
            combinedLimitations,
            separationNotice,
            teluguSummary:
              isTelugu ? phase3.finalGuidance.teluguSummary : undefined,
            availability: {
              mostImportantLesson: mostImportantLesson
                ? ("reviewed" as const)
                : ("unavailable" as const),
              modernPracticalSuggestions:
                modernPracticalSuggestions.length > 0
                  ? ("reviewed" as const)
                  : ("unavailable" as const),
              combinedLimitations:
                combinedLimitations.length > 0
                  ? ("reviewed" as const)
                  : ("unavailable" as const),
              teluguSummary:
                isTelugu && phase3.finalGuidance.teluguSummary
                  ? ("reviewed" as const)
                  : ("unavailable" as const),
            },
          };
        })()
      : null,
  };
}
