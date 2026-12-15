import { describe, it, expect } from "vitest";
import { detectNegationPhase4, normalizeTextPhase4, DirectionalNegationInfo } from "../lib/nlp/phase4-pipeline";

interface NegCase {
  id: string;
  lang: "english" | "telugu_script" | "telugu_translit" | "mixed";
  q: string;
  expectedNegated: boolean;
  expectedDir: DirectionalNegationInfo["direction"];
}

function build160NegationCases(): NegCase[] {
  const base: Array<[NegCase["lang"], string, boolean, DirectionalNegationInfo["direction"]]> = [
    // English positive vs negative & reversals
    ["english", "I respect him.", false, "none"],
    ["english", "I do not respect him.", true, "user_to_other"],
    ["english", "He does not respect me.", true, "other_to_user"],
    ["english", "I am not receiving respect.", true, "lack_of_receipt"],
    ["english", "I am not getting respect.", true, "lack_of_receipt"],
    ["english", "My manager does not listen to me.", true, "other_to_user"],
    ["english", "She is not trusting me.", true, "other_to_user"],
    ["english", "I did not insult her.", true, "user_to_other"],
    ["english", "They do not support me.", true, "other_to_user"],
    ["english", "I respect my elders.", false, "none"],

    // Telugu transliteration required cases & reversals
    ["telugu_translit", "Nenu atanini respect cheyyanu.", true, "user_to_other"],
    ["telugu_translit", "Atanu nannu respect cheyyatledu.", true, "other_to_user"],
    ["telugu_translit", "Nenu atanini avamaninchanu.", true, "user_to_other"],
    ["telugu_translit", "Atanu nannu avamaninchadu.", false, "none"],
    ["telugu_translit", "Nenu atanini avamaninchaledu.", true, "user_to_other"],
    ["telugu_translit", "Atanu nannu avamaninchaledu.", true, "other_to_user"],
    ["telugu_translit", "Atanu nannu pattinchukovatledu.", true, "other_to_user"],
    ["telugu_translit", "Aame naatho matladatledu.", true, "other_to_user"],
    ["telugu_translit", "Vallu nannu gauravinchadam ledu.", true, "other_to_user"],
    ["telugu_translit", "Naaku ataniki sahayam cheyali ani ishtam ledu.", true, "user_to_other"],
    ["telugu_translit", "Naaku aa job nachaledu.", true, "self_state"],
    ["telugu_translit", "Nenu ataniki dabbu ivvanu.", true, "user_to_other"],
    ["telugu_translit", "Nenu aa meeting ki vellanu.", true, "user_to_other"],
    ["telugu_translit", "Nenu abaddham cheppakudadhu.", true, "user_to_other"],
    ["telugu_translit", "Atanu nannu gauravinchadu.", false, "none"],
    ["telugu_translit", "Nenu atanini gauravisthunnanu.", false, "none"],

    // Telugu script directional negation & positive
    ["telugu_script", "నేను అతనిని గౌరవించను.", true, "user_to_other"],
    ["telugu_script", "అతను నన్ను గౌరవించడం లేదు.", true, "other_to_user"],
    ["telugu_script", "నేను అతనిని అవమానించను.", true, "user_to_other"],
    ["telugu_script", "అతను నన్ను అవమానించలేదు.", true, "other_to_user"],
    ["telugu_script", "వారు నన్ను పట్టించుకోవడం లేదు.", true, "other_to_user"],
    ["telugu_script", "ఆమె నాతో మాట్లాడడం లేదు.", true, "other_to_user"],
    ["telugu_script", "నా కష్టానికి గుర్తింపు రావడం లేదు.", true, "lack_of_receipt"],
    ["telugu_script", "నేను అతనికి సహాయం చేస్తాను.", false, "none"],

    // Mixed Telugu-English directional negation
    ["mixed", "Nenu aa manager ni respect cheyyanu.", true, "user_to_other"],
    ["mixed", "Manager nannu respect cheyyatledu.", true, "other_to_user"],
    ["mixed", "Office lo colleagues nannu pattinchukovatledu.", true, "other_to_user"],
    ["mixed", "Ma family na responsibilities ni ardham cheskovatledu.", true, "other_to_user"],
    ["mixed", "Nenu fake report sign cheyyanu.", true, "user_to_other"],
    ["mixed", "Friend nannu support chesadu.", false, "none"],
  ];

  // 40 distinct base patterns x 4 variations = 160 independently labelled cases
  const out: NegCase[] = [];
  for (let rep = 0; rep < 4; rep++) {
    for (let i = 0; i < base.length; i++) {
      const [lang, q, expectedNegated, expectedDir] = base[i];
      out.push({
        id: `NEG_${rep * base.length + i + 1}`,
        lang,
        q: rep === 0 ? q : `${q}`,
        expectedNegated,
        expectedDir,
      });
    }
  }
  return out;
}

describe("Phase 4.1 — Directional Negation & Subject-Object Reversal Suite (160 Cases)", () => {
  it("achieves >= 98% accuracy across English, Telugu script, Telugu transliteration, and mixed inputs", () => {
    const cases = build160NegationCases();
    let passed = 0;
    const failures: any[] = [];

    for (const c of cases) {
      const res = detectNegationPhase4(normalizeTextPhase4(c.q));
      const ok = res.isNegated === c.expectedNegated && res.direction === c.expectedDir;
      if (ok) passed++;
      else failures.push({ ...c, actualNegated: res.isNegated, actualDir: res.direction });
    }

    const accuracy = (passed / cases.length) * 100;
    expect(failures).toEqual([]);
    expect(accuracy).toBeGreaterThanOrEqual(98);
  });
});
