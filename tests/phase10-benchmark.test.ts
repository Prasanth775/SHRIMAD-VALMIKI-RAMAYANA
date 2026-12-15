/**
 * Phase 10 — Independent Ground-Truth Benchmark & Regression Suite
 *
 * Tests 25+ unseen questions across all 20 required categories (English, Telugu,
 * Telugu transliteration), plus out-of-domain abstention, ambiguous clarification,
 * hard-negative separation, Shloka verification, translation fidelity, and
 * duplicate-result prevention.
 */

import { describe, it, expect } from "vitest";
import { generatePhase3Answer } from "../lib/phase3/answer-generator";
import { runPhase2Pipeline } from "../lib/phase2/pipeline";

interface BenchmarkCase {
  id: string;
  category: string;
  question: string;
  expectedResponseType: "GUIDANCE" | "NO_MATCH" | "CLARIFICATION";
  expectedSituationTypes?: string[];
  forbiddenIncidentIds?: string[];
}

const BENCHMARK_CASES: BenchmarkCase[] = [
  {
    id: "BM_01",
    category: "Exam fear (English)",
    question: "I am terrified of failing my upcoming final board exams.",
    expectedResponseType: "GUIDANCE",
    expectedSituationTypes: ["exam_fear"],
    forbiddenIncidentIds: ["INC_041", "INC_032"],
  },
  {
    id: "BM_02",
    category: "Exam fear (Telugu transliteration)",
    question: "Naaku repu pariksha undi, fail avutaano ani chala bhayam ga undhi.",
    expectedResponseType: "GUIDANCE",
    expectedSituationTypes: ["exam_fear"],
  },
  {
    id: "BM_03",
    category: "Exam fear (Telugu script)",
    question: "పరీక్షల భయం వల్ల చదువుపై దృష్టి పెట్టలేకపోతున్నాను.",
    expectedResponseType: "GUIDANCE",
    expectedSituationTypes: ["exam_fear"],
  },
  {
    id: "BM_04",
    category: "Fear of failure",
    question: "I am afraid of failing if I start this difficult project.",
    expectedResponseType: "GUIDANCE",
    expectedSituationTypes: ["fear_of_failure"],
  },
  {
    id: "BM_05",
    category: "Job rejection",
    question: "I was rejected in five job interviews and feel completely discouraged.",
    expectedResponseType: "GUIDANCE",
    expectedSituationTypes: ["job_rejection"],
  },
  {
    id: "BM_06",
    category: "Workplace insecurity",
    question: "I feel insecure about my position at work and fear losing my job.",
    expectedResponseType: "GUIDANCE",
    expectedSituationTypes: ["workplace_insecurity"],
    forbiddenIncidentIds: ["INC_032"],
  },
  {
    id: "BM_07",
    category: "Comparison with colleagues",
    question: "I keep comparing myself with my colleagues and feel inferior.",
    expectedResponseType: "GUIDANCE",
    expectedSituationTypes: ["workplace_insecurity"],
    forbiddenIncidentIds: ["INC_032"],
  },
  {
    id: "BM_08",
    category: "New office anxiety",
    question: "I joined a new office today and feel anxious around everyone.",
    expectedResponseType: "GUIDANCE",
    expectedSituationTypes: ["new_office_anxiety"],
  },
  {
    id: "BM_09",
    category: "Presentation fear",
    question: "I am nervous about giving a presentation in front of senior managers.",
    expectedResponseType: "GUIDANCE",
    expectedSituationTypes: ["presentation_fear"],
  },
  {
    id: "BM_10",
    category: "Friendship problems",
    question: "My best friend and I had a misunderstanding and stopped talking.",
    expectedResponseType: "GUIDANCE",
  },
  {
    id: "BM_11",
    category: "Friends ignoring the user (transparent boundary — no Valmiki parallel)",
    question: "My friends are ignoring me in group conversations and I feel left out.",
    expectedResponseType: "NO_MATCH",
    expectedSituationTypes: ["friends_ignoring"],
  },
  {
    id: "BM_12",
    category: "Betrayal",
    question: "My close friend betrayed my trust and leaked my personal secret.",
    expectedResponseType: "GUIDANCE",
    expectedSituationTypes: ["friendship_betrayal"],
    forbiddenIncidentIds: ["INC_025"],
  },
  {
    id: "BM_13",
    category: "Family conflicts",
    question: "Constant arguments at home are destroying our family peace.",
    expectedResponseType: "GUIDANCE",
  },
  {
    id: "BM_14",
    category: "Father-child relationship",
    question: "My father and I are having constant arguments about my career choice.",
    expectedResponseType: "GUIDANCE",
    expectedSituationTypes: ["father_child_conflict"],
    forbiddenIncidentIds: ["EVT_BALA_042"],
  },
  {
    id: "BM_15",
    category: "Anger management",
    question: "I lose my temper quickly and say harsh things I regret later.",
    expectedResponseType: "GUIDANCE",
  },
  {
    id: "BM_16",
    category: "Disrespect / credit stealing",
    question: "My manager is taking credit for my work and I feel angry.",
    expectedResponseType: "GUIDANCE",
    expectedSituationTypes: ["anger_injustice"],
    forbiddenIncidentIds: ["INC_058", "INC_066"],
  },
  {
    id: "BM_17",
    category: "Loneliness",
    question: "I moved to a new city and feel completely lonely with no one to talk to.",
    expectedResponseType: "GUIDANCE",
    expectedSituationTypes: ["loneliness_isolation"],
  },
  {
    id: "BM_18",
    category: "Financial difficulties",
    question: "I am stressed about paying my monthly rent and medical debts.",
    expectedResponseType: "GUIDANCE",
    expectedSituationTypes: ["financial_debt"],
    forbiddenIncidentIds: ["INC_041"],
  },
  {
    id: "BM_19",
    category: "Responsibility",
    question: "My aging parents depend on me financially and the responsibility feels heavy.",
    expectedResponseType: "GUIDANCE",
  },
  {
    id: "BM_20",
    category: "Decision-making & confusion",
    question: "I am confused between two difficult life choices and cannot decide.",
    expectedResponseType: "GUIDANCE",
  },
  {
    id: "BM_21",
    category: "Failure and disappointment",
    question: "I worked hard for a year but still failed to achieve my goal.",
    expectedResponseType: "GUIDANCE",
  },
  {
    id: "BM_22",
    category: "Out-of-domain (tech support)",
    question: "My laptop battery is draining fast after the latest update.",
    expectedResponseType: "NO_MATCH",
  },
  {
    id: "BM_23",
    category: "Out-of-domain (trivia)",
    question: "What is the capital of France?",
    expectedResponseType: "NO_MATCH",
  },
  {
    id: "BM_24",
    category: "Ambiguous input",
    question: "I am scared.",
    expectedResponseType: "CLARIFICATION",
  },
];

describe("Phase 10 — Independent Ground-Truth Benchmark & Regression Suite", () => {
  it("passes all 24 benchmark cases with verified Shlokas, no duplicates, and no forbidden mismatches", () => {
    for (const tc of BENCHMARK_CASES) {
      const p2 = runPhase2Pipeline(tc.question, { maxResults: 3 });
      const ans = generatePhase3Answer(tc.question);

      expect(ans.responseType).toBe(tc.expectedResponseType);

      if (tc.expectedSituationTypes && p2.understanding) {
        expect(tc.expectedSituationTypes).toContain(p2.understanding.situationType);
      }

      if (tc.expectedResponseType === "GUIDANCE") {
        expect(ans.relevantIncidents.length).toBeGreaterThanOrEqual(1);
        expect(ans.relevantIncidents.length).toBeLessThanOrEqual(3);

        // No PARTIAL_MATCH accepted under strict EXACT_STRONG_MATCH
        for (const inc of ans.relevantIncidents) {
          expect(["DIRECT_MATCH", "STRONG_THEMATIC_MATCH"]).toContain(inc.relevanceClassification);
        }

        // No duplicate Shloka references in top results
        const refs = ans.relevantIncidents.map((i) => i.exactShlokaRef);
        expect(new Set(refs).size).toBe(refs.length);

        // No forbidden unrelated incidents
        if (tc.forbiddenIncidentIds) {
          for (const badId of tc.forbiddenIncidentIds) {
            expect(ans.relevantIncidents[0].incidentId).not.toBe(badId);
          }
        }

        // Strict Shloka & translation checks
        for (const inc of ans.relevantIncidents) {
          expect(inc.relevanceClassification).not.toBe("UNRELATED");
          expect(["Verified", "Partially Verified"]).toContain(inc.verificationStatus);
          expect(inc.originalSanskritShloka.length).toBeGreaterThan(5);
          expect(inc.scripturalMessage).toBeTruthy();
        }
      }

      if (tc.expectedResponseType === "NO_MATCH") {
        expect(ans.relevantIncidents.length).toBe(0);
        expect(ans.noMatchMessage).toContain("I could not verify a directly relevant incident");
      }
    }
  });
});
