# Phase 3.7 – Independent Acceptance Audit Report

## Final Verdict: **REJECTED** (Do Not Start Phase 4)

> [!CAUTION]
> **Verdict: REJECTED for Phase 4 authorization.**
> When `GENUINE_PARTIAL_MATCH` is strictly separated from `FULL_PASS` on 150 brand-new unseen questions (`reports/phase3_7_answer_evaluation.json`), `FULL_PASS` is **52.0% (78 / 150)** (with **35.3% (53 / 150)** `GENUINE_PARTIAL_MATCH` = **87.3%** combined relevant), **2** `FALSE_MATCH`es occurred among `STRONG_THEMATIC_MATCH` answers (`V066`, `V077`), and **1** OOD programming query (`NEG02`: `"Why does React useMemo recompute on every render?"`) was not abstained (**96.7%** vs **100%** target).

---

## 1. Strict Acceptance Criteria Check

| Criterion | Observed Result | Target | Status |
| --- | --- | --- | --- |
| **Unseen Answerable `FULL_PASS` (150 questions)** | **52.0% (78 / 150)** | ≥ 95% | **FAILED** |
| **Genuine Partial Matches (reported separately)** | **35.3% (53 / 150)** (87.3% combined relevant) | Separate | Reported |
| **`FALSE_MATCH`es among Strong Matches** | **2** (`V066`, `V077`) | 0 | **FAILED** |
| **Total `FALSE_MATCH`es (all tiers)** | **12 / 150 (8.0%)** | — | — |
| **`FALSE_ABSTENTION` Rate** | **4.7% (7 / 150)** | ≤ 5% | **MET** |
| **Verified Shloka References** | **100.0%** (0 fabricated verses) | 100% | **MET** |
| **Follow-Up Accuracy (30 multi-turn)** | **100.0% (30 / 30)** | ≥ 95% | **MET** |
| **OOD / Folklore / Clarification Abstention (30 cases)** | **96.7% (29 / 30)** (`NEG02` missed) | 100% | **FAILED** |
| **Existing Regression Suites (`npx vitest run`)** | **25/25 files, 453/453 tests passed** | Pass | **MET** |
| **TypeScript / Production Build / 7-Kanda SHA-256** | **0 TS errors**, build OK, hashes unchanged | Pass | **MET** |

---

## 2. Language Breakdown (150 Unseen Questions)

| Language | Total | `FULL_PASS` | `GENUINE_PARTIAL_MATCH` | Combined Relevant |
| --- | --- | --- | --- | --- |
| **English** | 40 | 14 (35.0%) | 17 (42.5%) | 31 / 40 (77.5%) |
| **Telugu Script** | 35 | 23 (65.7%) | 9 (25.7%) | 32 / 35 (91.4%) |
| **Telugu Transliteration** | 40 | 23 (57.5%) | 13 (32.5%) | 36 / 40 (90.0%) |
| **Mixed Telugu-English** | 35 | 18 (51.4%) | 14 (40.0%) | 32 / 35 (91.4%) |
| **Total** | **150** | **78 (52.0%)** | **53 (35.3%)** | **131 / 150 (87.3%)** |

---

## 3. Audit of the 14 Remaining Cases from Phase 3.6 (`reports/phase3_7_remaining_match_audit.json`)

- **13 / 14** remained `FALSE_MATCH` (superficial keyword/emotion overlap from `PARTIAL_MATCH` fallbacks such as `INC_016`, `EVT_BALA_042`, `INC_011`, `INC_035`, `INC_026`, `INC_049`, `INC_009`, `INC_019`).
- **1 / 14** (`Q076`) was rejected as `NO_MATCH` (`UNSUPPORTED_ANSWER`).

---

## 4. Key Defects Discovered in Phase 3.7

1. **OOD Regression Gap (`NEG02`):** `"Why does React useMemo recompute on every render?"` was not caught because `OUT_OF_DOMAIN_PATTERNS` only matched `react(?:\.?js|\s+(?:component|hook|state|props|router|dom|native))` and omitted React hooks (`useMemo`, `useState`, `useEffect`, `useCallback`, `useRef`) and `render`.
2. **Telugu Script Over-Expansion (`V066`):** `"ఆఫీసులో నా కష్టానికి గుర్తింపు రావడం లేదు, నిరాశగా ఉంది."` mapped `"ఆఫీసులో"` to `"office meeting presentation speaking fear anxiety"`, misclassifying workplace recognition as `presentation_fear` and returning `INC_002` (`5.13.52`) as `STRONG_THEMATIC_MATCH`.
3. **High `PARTIAL_MATCH` Rate (35.3%):** Over a third of valid answers are `PARTIAL_MATCH` rather than `STRONG_THEMATIC_MATCH`, keeping strict `FULL_PASS` at **52.0%** when `PARTIAL_MATCH` is separated.
4. **Architecture & Hardcoding Audit (`reports/phase3_7_architecture_audit.json`):** Zero hardcoded question-to-incident mappings or test-ID exceptions exist; however, `response-validator.ts` still relies partly on explicit domain-mismatch regexes rather than deep situational role matching.

---

## 5. Regression & Source Integrity

- **`npx vitest run`:** **25 / 25 test files, 453 / 453 tests passed**.
- **`npx tsc --noEmit`:** **0 errors**.
- **`npm run build`:** **Succeeded**.
- **Seven-Kanda JSON SHA-256 Hashes:** All 7 files in `data/ValmikiRamayana/` match the original baseline unchanged.

Per Phase 3.7 instructions, **no code was modified and Phase 4 has NOT been started**.
