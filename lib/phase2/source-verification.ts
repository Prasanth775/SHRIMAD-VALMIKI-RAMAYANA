/**
 * Phase 2 — Strict Source Verification Engine
 *
 * Verifies every selected incident against the local Seven Kanda JSON files:
 * 1. Kanda name
 * 2. Sarga number
 * 3. Exact Shloka number
 * 4. Original Sanskrit text (exact or substring match against local JSON)
 * 5. Shloka-to-incident relationship
 * 6. English translation availability and consistency
 * 7. Telugu translation availability and consistency
 * 8. Source integrity & reference consistency
 *
 * Assigns verification status:
 * - "Verified"
 * - "Partially Verified"
 * - "Unverified"
 * - "Rejected"
 */

import {
  resolveKandaFileName,
  KANDA_CANONICAL_NAMES,
  SourceVerse,
} from "../grounding/source-verifier";
import { getDeduplicatedKandaVerses } from "./dynamic-retrieval";
import { EvidenceVerificationStatus, VerifiedIncidentRecord } from "./incident-understanding";

export interface SourceVerificationReport {
  incidentId: string;
  status: EvidenceVerificationStatus;
  kandaValid: boolean;
  sargaValid: boolean;
  shlokaValid: boolean;
  sanskritMatchedSource: boolean;
  shlokaIncidentConsistent: boolean;
  translationEntityConsistent: boolean;
  englishTranslationAvailable: boolean;
  englishTranslationConsistent: boolean;
  teluguTranslationAvailable: boolean;
  teluguTranslationConsistent: boolean;
  referenceConsistent: boolean;
  canonicalCitation: string;
  sourceFile: string | null;
  exactSourceSanskrit: string | null;
  verifiedShlokaTexts: Record<string, string>;
  surroundingContext: {
    prevRef?: string;
    prevSanskrit?: string;
    nextRef?: string;
    nextSanskrit?: string;
  };
  issues: string[];
}

function normalizeDevanagariForCompare(text: string): string {
  return text
    .replace(/ं/g, "म")
    .replace(/[।॥\|0-9०-९\s\-\.\,\;\:\?\!]/g, "")
    .trim();
}

function parseKandaNumberFromName(kanda: string): number {
  const lower = kanda.toLowerCase();
  if (lower.includes("bala")) return 1;
  if (lower.includes("ayodhya")) return 2;
  if (lower.includes("aranya")) return 3;
  if (lower.includes("kishkindha")) return 4;
  if (lower.includes("sundara")) return 5;
  if (lower.includes("yuddha") || lower.includes("yudhha")) return 6;
  if (lower.includes("uttara")) return 7;
  return 0;
}

/**
 * Verifies a single VerifiedIncidentRecord strictly against the 7 Kanda JSON files.
 * Never fabricates missing verses or silently falls back to adjacent shlokas.
 */
export function verifyIncidentAgainstSource(incident: VerifiedIncidentRecord): SourceVerificationReport {
  const issues: string[] = [];

  if (incident.isGap) {
    return {
      incidentId: incident.incidentId,
      status: "Rejected",
      kandaValid: false,
      sargaValid: false,
      shlokaValid: false,
      sanskritMatchedSource: false,
      shlokaIncidentConsistent: false,
      translationEntityConsistent: false,
      englishTranslationAvailable: false,
      englishTranslationConsistent: false,
      teluguTranslationAvailable: false,
      teluguTranslationConsistent: false,
      referenceConsistent: false,
      canonicalCitation: "Unindexed Gap",
      sourceFile: null,
      exactSourceSanskrit: null,
      verifiedShlokaTexts: {},
      surroundingContext: {},
      issues: ["Gap incident has no verified canonical verse in the 7 Kandas."],
    };
  }

  const evidence = incident.supportingShlokaEvidence[0];
  if (!evidence) {
    return {
      incidentId: incident.incidentId,
      status: "Rejected",
      kandaValid: false,
      sargaValid: false,
      shlokaValid: false,
      sanskritMatchedSource: false,
      shlokaIncidentConsistent: false,
      translationEntityConsistent: false,
      englishTranslationAvailable: false,
      englishTranslationConsistent: false,
      teluguTranslationAvailable: false,
      teluguTranslationConsistent: false,
      referenceConsistent: false,
      canonicalCitation: "Missing Evidence",
      sourceFile: null,
      exactSourceSanskrit: null,
      verifiedShlokaTexts: {},
      surroundingContext: {},
      issues: ["No supporting shloka evidence attached."],
    };
  }

  // 1. Kanda validation
  const fileName = resolveKandaFileName(incident.kanda) || resolveKandaFileName(String(incident.kandaNumber));
  const kandaValid = Boolean(fileName);
  if (!kandaValid || !fileName) {
    issues.push(`Invalid or unknown Kanda name: '${incident.kanda}'.`);
    return {
      incidentId: incident.incidentId,
      status: "Rejected",
      kandaValid: false,
      sargaValid: false,
      shlokaValid: false,
      sanskritMatchedSource: false,
      shlokaIncidentConsistent: false,
      translationEntityConsistent: false,
      englishTranslationAvailable: false,
      englishTranslationConsistent: false,
      teluguTranslationAvailable: false,
      teluguTranslationConsistent: false,
      referenceConsistent: false,
      canonicalCitation: evidence.ref,
      sourceFile: null,
      exactSourceSanskrit: null,
      verifiedShlokaTexts: {},
      surroundingContext: {},
      issues,
    };
  }

  const canonicalKanda = KANDA_CANONICAL_NAMES[fileName];
  const verses = getDeduplicatedKandaVerses(fileName);

  // 2. Sarga & Shloka validation (strict fail-closed — no adjacent fallback)
  const sargaVerses = verses.filter((v) => v.sarg === evidence.sarga);
  const sargaValid = sargaVerses.length > 0;
  if (!sargaValid) {
    issues.push(`Sarga ${evidence.sarga} not found in ${canonicalKanda} (${fileName}).`);
  }

  const exactVerse: SourceVerse | undefined = sargaVerses.find((v) => v.shloka === evidence.shloka);
  const shlokaValid = Boolean(exactVerse);
  if (!shlokaValid) {
    issues.push(`Shloka ${evidence.shloka} not found in ${canonicalKanda} Sarga ${evidence.sarga}.`);
  }

  // 3. Sanskrit text match
  let sanskritMatchedSource = false;
  if (exactVerse) {
    const srcNorm = normalizeDevanagariForCompare(exactVerse.text);
    const evNorm = normalizeDevanagariForCompare(evidence.sanskritText);
    // Require substantial Devanagari character overlap (same verse)
    if (srcNorm.length > 5 && evNorm.length > 5) {
      const prefix = srcNorm.slice(0, Math.min(18, srcNorm.length));
      sanskritMatchedSource = evNorm.includes(prefix) || srcNorm.includes(evNorm.slice(0, Math.min(18, evNorm.length)));
    }
    if (!sanskritMatchedSource) {
      issues.push(
        `Sanskrit text mismatch at ${canonicalKanda} ${evidence.sarga}.${evidence.shloka}.`
      );
    }
  }

  // 4. Reference consistency (check dot ref kanda number vs incident kanda)
  let referenceConsistent = true;
  const dotMatch = evidence.ref.match(/^(\d+)\.(\d+)\.(\d+)/);
  if (dotMatch) {
    const refKandaNum = parseInt(dotMatch[1], 10);
    const expectedKandaNum = parseKandaNumberFromName(canonicalKanda);
    if (refKandaNum !== expectedKandaNum || parseInt(dotMatch[2], 10) !== evidence.sarga) {
      referenceConsistent = false;
      issues.push(`Reference '${evidence.ref}' inconsistent with ${canonicalKanda} Sarga ${evidence.sarga}.`);
    }
  }

  // 5. Shloka-to-incident relationship & surrounding context extraction
  const shlokaIncidentConsistent = kandaValid && sargaValid && shlokaValid && referenceConsistent;
  const verifiedShlokaTexts: Record<string, string> = {};
  for (const ev of incident.supportingShlokaEvidence) {
    const matchV = verses.find((v) => v.sarg === ev.sarga && v.shloka === ev.shloka);
    if (matchV) {
      verifiedShlokaTexts[ev.ref] = matchV.text;
    }
  }

  const surroundingContext: SourceVerificationReport["surroundingContext"] = {};
  if (exactVerse) {
    const idx = sargaVerses.findIndex((v) => v.shloka === exactVerse.shloka);
    const kNum = parseKandaNumberFromName(canonicalKanda);
    if (idx > 0) {
      const prev = sargaVerses[idx - 1];
      surroundingContext.prevRef = `${kNum}.${prev.sarg}.${prev.shloka}`;
      surroundingContext.prevSanskrit = prev.text;
    }
    if (idx >= 0 && idx < sargaVerses.length - 1) {
      const next = sargaVerses[idx + 1];
      surroundingContext.nextRef = `${kNum}.${next.sarg}.${next.shloka}`;
      surroundingContext.nextSanskrit = next.text;
    }
  }

  // 6. English & Telugu translation availability & Sanskrit-to-Translation entity consistency
  const eng = evidence.englishTranslation;
  const tel = evidence.teluguTranslation;
  const englishTranslationAvailable = Boolean(eng && eng !== "Unavailable in local source" && eng.length > 10);
  const teluguTranslationAvailable = Boolean(tel && tel !== "Unavailable in local source" && tel.length > 5);

  const hasTeluguScript = /[\u0C00-\u0C7F]/.test(tel);
  const englishTranslationConsistent = englishTranslationAvailable && !eng.includes("[");
  const teluguTranslationConsistent = teluguTranslationAvailable && hasTeluguScript && !tel.includes("[");

  let translationEntityConsistent = true;
  if (exactVerse && englishTranslationAvailable) {
    const sktText = exactVerse.text;
    const entityPairs: Array<{ skt: RegExp; eng: RegExp; label: string }> = [
      { skt: /मातलि/, eng: /\bmatali\b/i, label: "Matali" },
      { skt: /अगस्त्य/, eng: /\bagastya\b/i, label: "Agastya" },
      { skt: /विष्णु|त्रिविक्रम/, eng: /\bvishnu\b/i, label: "Vishnu" },
      { skt: /शबरी/, eng: /\b(shabari|sabari)\b/i, label: "Shabari" },
      { skt: /जटायु/, eng: /\bjatayu\b/i, label: "Jatayu" },
      { skt: /सुग्रीव|कपि\s*राज/, eng: /\bsugriva\b/i, label: "Sugriva" },
      { skt: /विभीषण|रावण अनुज/, eng: /\bvibhishana\b/i, label: "Vibhishana" },
      { skt: /भरत/, eng: /\bbharata\b/i, label: "Bharata" },
      { skt: /अहल्या/, eng: /\bahalya\b/i, label: "Ahalya" },
      { skt: /परशुराम/, eng: /\b(parashurama|parasurama)\b/i, label: "Parashurama" },
      { skt: /नारद/, eng: /\bnarada\b/i, label: "Narada" },
      { skt: /वाल्मीकि/, eng: /\bvalmiki\b/i, label: "Valmiki" },
      { skt: /कैकेय/, eng: /\bkaikeyi\b/i, label: "Kaikeyi" },
      { skt: /दशरथ/, eng: /\b(dasharatha|dasaratha)\b/i, label: "Dasharatha" },
    ];
    for (const pair of entityPairs) {
      if (pair.eng.test(eng) && !pair.skt.test(sktText)) {
        translationEntityConsistent = false;
        issues.push(`Translation mentions '${pair.label}' which is absent from Sanskrit verse ${evidence.ref}.`);
      }
    }
  }

  if (!englishTranslationAvailable) issues.push("English translation unavailable in local source.");
  if (!teluguTranslationAvailable) issues.push("Telugu translation unavailable in local source.");
  else if (!hasTeluguScript) issues.push("Telugu translation lacks Telugu Unicode characters.");

  // 7. Determine Verification Status
  let status: EvidenceVerificationStatus;
  if (!kandaValid || !sargaValid || !shlokaValid || !sanskritMatchedSource || !referenceConsistent) {
    status = "Rejected";
  } else if (englishTranslationConsistent && teluguTranslationConsistent && translationEntityConsistent) {
    status = "Verified";
  } else if (sanskritMatchedSource) {
    status = "Partially Verified";
  } else {
    status = "Unverified";
  }

  return {
    incidentId: incident.incidentId,
    status,
    kandaValid,
    sargaValid,
    shlokaValid,
    sanskritMatchedSource,
    shlokaIncidentConsistent,
    translationEntityConsistent,
    englishTranslationAvailable,
    englishTranslationConsistent,
    teluguTranslationAvailable,
    teluguTranslationConsistent,
    referenceConsistent,
    canonicalCitation: `Valmiki Ramayana, ${canonicalKanda} Sarga ${evidence.sarga}, Shloka ${evidence.shloka}`,
    sourceFile: fileName,
    exactSourceSanskrit: exactVerse ? exactVerse.text : null,
    verifiedShlokaTexts,
    surroundingContext,
    issues,
  };
}
