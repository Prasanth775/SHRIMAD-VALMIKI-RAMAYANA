export type LangStyle = "en" | "te_script" | "te_translit" | "mixed";

export type AdversarialStyle =
  | "implicit_problem"
  | "problem_at_end"
  | "misleading_keyword"
  | "consequence_only"
  | "indirect_feeling"
  | "contradictory"
  | "sarcasm"
  | "short_complex"
  | "long_distractor"
  | "superficially_similar"
  | "multi_intent"
  | "informal_typo"
  | "keyword_ambiguity";

export interface HardcoreCase {
  id: string;
  isControl: boolean;
  category25: string;
  lang: LangStyle;
  adversarialStyle: AdversarialStyle | "ood_poisoned" | "ood_general" | "non_valmiki" | "ambiguous_noise";
  question: string;
  actualProblem: string;
  primaryCategory: string;
  secondaryCategories: string[];
  expectedIncidents: string[];
  expectedKandaSarga: string[];
  expectedMatchClassification: "EXACT_MATCH" | "SEMANTIC_MATCH" | "THEMATIC_MATCH" | "PARTIAL_MATCH" | "NO_MATCH";
  verifiedShlokaRefs: string[];
  sourceSupported: boolean;
}
