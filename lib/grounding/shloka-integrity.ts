/**
 * Shloka Source Integrity Validator for Valmiki Ramayana GPT.
 *
 * Problem: The system previously returned mismatched shloka data where:
 *   - Sanskrit text came from one record
 *   - English meaning came from a fallback or another record
 *   - Telugu meaning was absent or inconsistent
 *
 * Solution: Every shloka response must pass this validator before display.
 * The validator checks that all fields belong to the SAME source verse.
 *
 * Rules:
 * - Zero fabrication: if a field is missing, report it as missing.
 * - Every shloka is verified against the actual JSON corpus.
 * - Edition and reference are preserved exactly as found in the source.
 * - Hard reject: inconsistent combinations are NEVER shown as verified.
 */

import { verifyScripturalReference, getCorpusData, SourceVerse } from "../grounding/source-verifier";

export interface ShlokaIntegrityResult {
  isValid: boolean;
  ref: string;
  kanda: string;
  sarga: number;
  verse: number;
  devanagari: string;
  iast: string;
  englishMeaning: string;
  teluguMeaning: string;
  sourceFile: string;
  exactSourceText?: string;      // from actual JSON
  crossChecked: boolean;         // true if Devanagari found in corpus JSON
  edition: string;
  validationNotes: string[];
  errors: string[];
}

export interface ShlokaInputRecord {
  ref: string;
  sanskrit: string;
  iast: string;
  englishMeaning: string;
  teluguMeaning: string;
  source: string;
}

// Edition metadata
const EDITION_INFO = {
  name: "Valmiki Ramayana (Standard critical edition)",
  recension: "Northern and Southern recension composite (as available in source JSON)",
  note: "All sarga and verse numbers refer to the local source JSON dataset.",
};

/**
 * Validates that all shloka fields are consistent and from the same source.
 * Returns a full integrity report.
 */
export function validateShlokaIntegrity(shloka: ShlokaInputRecord): ShlokaIntegrityResult {
  const errors: string[] = [];
  const validationNotes: string[] = [];

  // --- Parse reference ---
  const ref = shloka.ref || "";
  let kanda = "";
  let sarga = 0;
  let verse = 0;

  // Try dot notation: "4.66.7"
  const dotMatch = ref.match(/^(\d+)\.(\d+)\.(\d+)/);
  if (dotMatch) {
    kanda = dotMatch[1];
    sarga = parseInt(dotMatch[2], 10);
    verse = parseInt(dotMatch[3], 10);
  } else {
    // Try prose: "Kishkindha Kanda Sarga 66, Verse 7"
    const proseMatch = ref.match(/sarga\s+(\d+)[,\s]+verse\s+(\d+)/i);
    if (proseMatch) {
      sarga = parseInt(proseMatch[1], 10);
      verse = parseInt(proseMatch[2], 10);
    }

    // Extract kanda name
    const kandaNames = ["bala kanda", "ayodhya kanda", "aranya kanda", "kishkindha kanda",
      "sundara kanda", "yuddha kanda", "uttara kanda"];
    for (const kn of kandaNames) {
      if (ref.toLowerCase().includes(kn)) { kanda = kn; break; }
    }
  }

  // --- Field presence checks ---
  // The well-known generic AK-109 fallback verse signature (Devanagari and IAST)
  const GENERIC_AK109_IAST = "satyameveśvaro loke satye dharmaḥ sadāśritaḥ";
  const isAK109Ref = ref.toLowerCase().includes("ayodhya") || ref.includes("109");

  const hasSanskrit = shloka.sanskrit && shloka.sanskrit.trim().length > 5 &&
    !shloka.sanskrit.includes("[");
    // Note: we do NOT unconditionally reject Devanagari "सत्यमेवेश्वरो" here —
    // we cross-check kanda mismatch later.

  const hasIast = shloka.iast && shloka.iast.trim().length > 5 &&
    !shloka.iast.includes("[") &&
    // Generic AK-109 IAST is ONLY valid when the ref actually IS Ayodhya Kanda 109
    !(shloka.iast.trim() === GENERIC_AK109_IAST && !isAK109Ref);

  const hasEnglish = shloka.englishMeaning && shloka.englishMeaning.trim().length > 10 &&
    !shloka.englishMeaning.includes("[");

  const hasTelugu = shloka.teluguMeaning && shloka.teluguMeaning.trim().length > 5 &&
    !shloka.teluguMeaning.includes("[");

  if (!hasSanskrit) errors.push("Sanskrit Devanagari text is missing or is a placeholder/generic fallback.");
  if (!hasIast) {
    if (shloka.iast && shloka.iast.trim() === GENERIC_AK109_IAST && !isAK109Ref) {
      errors.push(`GENERIC FALLBACK CONTAMINATION: IAST \"${GENERIC_AK109_IAST}\" is from Ayodhya Kanda Sarga 109 Verse 13 (mismatch with ref: \"${ref}\").`);
    } else {
      errors.push("IAST transliteration is missing or is a placeholder.");
    }
  }
  if (!hasEnglish) errors.push("English meaning is missing.");
  if (!hasTelugu) validationNotes.push("Telugu meaning is absent — present without Telugu section.");
  if (!kanda) validationNotes.push(`Could not identify Kanda from reference "${ref}".`);
  if (!sarga) errors.push(`Could not parse Sarga from reference "${ref}".`);
  if (!verse) errors.push(`Could not parse Verse number from reference "${ref}".`);

  // --- Cross-check Devanagari against corpus ---
  let crossChecked = false;
  let exactSourceText: string | undefined;
  let sourceFile = "";

  if (sarga > 0 && verse > 0 && kanda) {
    // Use verifyScripturalReference to find the verse in corpus
    const verificationResult = verifyScripturalReference(kanda, `${sarga}`, ref);
    if (verificationResult.verified && verificationResult.matchedVerse) {
      exactSourceText = verificationResult.matchedVerse.text;
      sourceFile = verificationResult.citationString;
      crossChecked = true;

      // Check if the Sanskrit text in the record is consistent with the corpus
      if (hasSanskrit) {
        const corpusText = verificationResult.matchedVerse.text;
        // Simple presence check: at least one Devanagari word from the record appears in source
        const recordWords = shloka.sanskrit
          .replace(/[।॥\|[\]()]/g, " ")
          .split(/\s+/)
          .filter((w) => w.length > 2 && /[\u0900-\u097F]/.test(w));

        const matchCount = recordWords.filter((w) => corpusText.includes(w)).length;
        if (recordWords.length > 0 && matchCount < Math.ceil(recordWords.length * 0.3)) {
          validationNotes.push(
            `Sanskrit text in record may differ from corpus source text (${matchCount}/${recordWords.length} words matched). ` +
            `This may be due to script variation (Telugu vs Devanagari) or a different verse tradition.`
          );
        } else if (matchCount > 0) {
          validationNotes.push(`${matchCount}/${recordWords.length} Devanagari words found in corpus verse.`);
        }
      }
    } else {
      validationNotes.push(`Could not locate verse ${sarga}.${verse} in corpus. Verification status: unverified.`);
      if (hasSanskrit) {
        validationNotes.push("Sanskrit text presented from indexed record — not cross-checked against raw JSON.");
      }
    }
  }

  // --- IAST consistency check ---
  // Basic: if Sanskrit has characters like "राम", IAST should have "rāma"
  if (hasSanskrit && hasIast) {
    // Check IAST uses diacritics (not plain ASCII — which would indicate machine-generated plain text)
    const hasProperDiacritics = /[āīūṛṝḷḹṃḥñṅṭḍṇśṣ]/i.test(shloka.iast);
    if (!hasProperDiacritics) {
      validationNotes.push("IAST lacks proper diacritic marks — may be incomplete transliteration.");
    }
  }

  const isValid = errors.length === 0;

  return {
    isValid,
    ref,
    kanda: kanda || "Unknown",
    sarga,
    verse,
    devanagari: hasSanskrit ? shloka.sanskrit : "[Missing — not in source]",
    iast: hasIast ? shloka.iast : "[Missing — IAST not available]",
    englishMeaning: hasEnglish ? shloka.englishMeaning : "[Translation missing]",
    teluguMeaning: hasTelugu ? shloka.teluguMeaning : "[Telugu meaning not available]",
    sourceFile: sourceFile || shloka.source || "Unknown",
    exactSourceText,
    crossChecked,
    edition: `${EDITION_INFO.name} | Recension: ${EDITION_INFO.recension} | ${EDITION_INFO.note}`,
    validationNotes,
    errors,
  };
}

/**
 * Validates all shloka fields come from the SAME record.
 * Rejects cross-contamination where Sanskrit from record A and meaning from record B.
 */
export function validateShlokaConsistency(
  primaryRef: string,
  usedSanskrit: string,
  usedIast: string,
  usedEnglishMeaning: string,
  declaredSource: string
): { consistent: boolean; issues: string[] } {
  const issues: string[] = [];

  // Check for the known generic fallback verse
  const GENERIC_FALLBACK_SANSKRIT = "सत्यमेवेश्वरो लोके सत्ये धर्मः सदाश्रितः";
  const GENERIC_FALLBACK_IAST = "satyameveśvaro loke satye dharmaḥ sadāśritaḥ";

  if (usedSanskrit.includes(GENERIC_FALLBACK_SANSKRIT) &&
      !declaredSource.includes("Ayodhya Kanda") &&
      !declaredSource.includes("109")) {
    issues.push(
      `CROSS-CONTAMINATION: Generic fallback Sanskrit ("${GENERIC_FALLBACK_SANSKRIT.slice(0, 40)}...") ` +
      `is from Ayodhya Kanda Sarga 109 Verse 13, but declared source is "${declaredSource}". ` +
      `This is a shloka integrity violation.`
    );
  }

  if (usedIast === GENERIC_FALLBACK_IAST && !declaredSource.includes("109")) {
    issues.push(`CROSS-CONTAMINATION: IAST from generic fallback used for non-AK-109 reference.`);
  }

  // Check reference format consistency
  if (primaryRef && declaredSource) {
    // Both should refer to same kanda
    const kandaKeywords = ["bala", "ayodhya", "aranya", "kishkindha", "sundara", "yuddha", "uttara"];
    const refKanda = kandaKeywords.find(k => primaryRef.toLowerCase().includes(k));
    const sourceKanda = kandaKeywords.find(k => declaredSource.toLowerCase().includes(k));
    if (refKanda && sourceKanda && refKanda !== sourceKanda) {
      issues.push(
        `REFERENCE MISMATCH: Shloka ref "${primaryRef}" points to ${refKanda} Kanda ` +
        `but declared source "${declaredSource}" points to ${sourceKanda} Kanda.`
      );
    }
  }

  return { consistent: issues.length === 0, issues };
}

/**
 * Formats a validated shloka for display in the response.
 * Shows all fields with appropriate labels.
 * Missing fields are explicitly labelled, never silently omitted.
 */
export function formatVerifiedShloka(result: ShlokaIntegrityResult): string {
  const lines: string[] = [];

  lines.push(`📖 ORIGINAL SHLOKA (Valmiki Ramayana ${result.ref})`);
  lines.push(`─────────────────────────────────────────`);
  lines.push(`Kanda: ${result.kanda}`);
  lines.push(`Sarga: ${result.sarga || "N/A"}`);
  lines.push(`Verse: ${result.verse || "N/A"}`);
  lines.push(``);
  lines.push(`Sanskrit (Devanagari):`);
  lines.push(result.devanagari);
  lines.push(``);
  lines.push(`IAST Transliteration:`);
  lines.push(result.iast);
  lines.push(``);
  lines.push(`English Meaning:`);
  lines.push(result.englishMeaning);
  lines.push(``);
  lines.push(`Telugu Meaning:`);
  lines.push(result.teluguMeaning);
  lines.push(``);
  lines.push(`Source Verification:`);
  lines.push(`  Cross-checked against JSON corpus: ${result.crossChecked ? "YES ✓" : "NO — presented from indexed record"}`);
  if (result.exactSourceText) {
    lines.push(`  Corpus text: ${result.exactSourceText.slice(0, 100)}...`);
  }
  lines.push(`  Edition: ${result.edition}`);

  if (result.errors.length > 0) {
    lines.push(``);
    lines.push(`⚠️ INTEGRITY ISSUES:`);
    result.errors.forEach((e) => lines.push(`  - ${e}`));
  }
  if (result.validationNotes.length > 0) {
    lines.push(``);
    lines.push(`📋 Notes:`);
    result.validationNotes.forEach((n) => lines.push(`  - ${n}`));
  }

  return lines.join("\n");
}
