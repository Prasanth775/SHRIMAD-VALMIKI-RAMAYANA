# Shrimad Ramayana GPT — Benchmark & Regression Test Results

**Execution Date:** 2026-11-30  
**Suites Executed:** Full Vitest Regression Suite (18 existing files + `tests/phase10-benchmark.test.ts`), `npx tsc --noEmit`, `npm run build`.

---

## 1. Summary Metrics (Measured)

| Metric | Measured Result |
|---|---|
| Total Vitest Test Files | 19 passed / 19 total |
| Total Vitest Tests | 447 passed / 447 total |
| Phase 10 Benchmark Cases Passed | 24 / 24 (100%) |
| Shloka Reference & Sanskrit Verification | 21 / 21 GUIDANCE cases Verified |
| Duplicate Shloka Refs in Top-3 Results | 0 / 21 (0%) |
| Out-of-Domain Abstention Accuracy | 2 / 2 (100%) |
| Ambiguous Query Clarification Accuracy | 1 / 1 (100%) |
| Cross-Validation Pass Rate | 21 / 21 GUIDANCE cases |
| TypeScript Check (`tsc --noEmit`) | 0 errors |
| Production Build (`npm run build`) | Passed |

---

## 2. Phase 10 Independent Benchmark Results (24 Cases)

| ID | Category | Expected Type | Actual Type | Detected `situationType` | Top Incident & Shloka Ref | Relevance Classification | Verification Status | Outcome |
|---|---|---|---|---|---|---|---|---|
| BM_01 | Exam fear (English) | GUIDANCE | GUIDANCE | `exam_fear` | `INC_002` (`5.13.52`) | `STRONG_THEMATIC_MATCH` | `Verified` | **PASS** |
| BM_02 | Exam fear (Telugu translit) | GUIDANCE | GUIDANCE | `exam_fear` | `INC_010` (`1.22.12`) | `STRONG_THEMATIC_MATCH` | `Verified` | **PASS** |
| BM_03 | Exam fear (Telugu script) | GUIDANCE | GUIDANCE | `exam_fear` | `INC_010` (`1.22.12`) | `STRONG_THEMATIC_MATCH` | `Verified` | **PASS** |
| BM_04 | Fear of failure | GUIDANCE | GUIDANCE | `fear_of_failure` | `INC_002` (`5.13.52`) | `STRONG_THEMATIC_MATCH` | `Verified` | **PASS** |
| BM_05 | Job rejection | GUIDANCE | GUIDANCE | `job_rejection` | `INC_048` (`6.107.1`) | `STRONG_THEMATIC_MATCH` | `Verified` | **PASS** |
| BM_06 | Workplace insecurity | GUIDANCE | GUIDANCE | `workplace_insecurity` | `INC_004` (`5.13.58`) | `STRONG_THEMATIC_MATCH` | `Verified` | **PASS** |
| BM_07 | Comparison with colleagues | GUIDANCE | GUIDANCE | `workplace_insecurity` | `INC_006` (`4.66.7`) | `STRONG_THEMATIC_MATCH` | `Verified` | **PASS** |
| BM_08 | New office anxiety | GUIDANCE | GUIDANCE | `new_office_anxiety` | `INC_006` (`4.66.7`) | `STRONG_THEMATIC_MATCH` | `Verified` | **PASS** |
| BM_09 | Presentation fear | GUIDANCE | GUIDANCE | `presentation_fear` | `INC_006` (`4.66.7`) | `STRONG_THEMATIC_MATCH` | `Verified` | **PASS** |
| BM_10 | Friendship problems | GUIDANCE | GUIDANCE | `general_life_confusion` | `INC_025` (`4.5.18`) | `STRONG_THEMATIC_MATCH` | `Verified` | **PASS** |
| BM_11 | Friends ignoring user | GUIDANCE | GUIDANCE | `friends_ignoring` | `INC_024` (`3.46.32`) | `STRONG_THEMATIC_MATCH` | `Verified` | **PASS** |
| BM_12 | Betrayal | GUIDANCE | GUIDANCE | `friendship_betrayal` | `INC_024` (`3.46.32`) | `STRONG_THEMATIC_MATCH` | `Verified` | **PASS** |
| BM_13 | Family conflicts | GUIDANCE | GUIDANCE | `general_life_confusion` | `INC_011` (`2.100.15`) | `STRONG_THEMATIC_MATCH` | `Verified` | **PASS** |
| BM_14 | Father-child relationship | GUIDANCE | GUIDANCE | `father_child_conflict` | `INC_011` (`2.100.15`) | `STRONG_THEMATIC_MATCH` | `Verified` | **PASS** |
| BM_15 | Anger management | GUIDANCE | GUIDANCE | `anger_disappointment` | `INC_006` (`4.66.7`) | `STRONG_THEMATIC_MATCH` | `Verified` | **PASS** |
| BM_16 | Disrespect / credit stealing | GUIDANCE | GUIDANCE | `anger_injustice` | `INC_056` (`4.18.18`) | `STRONG_THEMATIC_MATCH` | `Verified` | **PASS** |
| BM_17 | Loneliness | GUIDANCE | GUIDANCE | `loneliness_isolation` | `INC_006` (`4.66.7`) | `STRONG_THEMATIC_MATCH` | `Verified` | **PASS** |
| BM_18 | Financial difficulties | GUIDANCE | GUIDANCE | `financial_debt` | `INC_055` (`2.100.1`) | `STRONG_THEMATIC_MATCH` | `Verified` | **PASS** |
| BM_19 | Responsibility | GUIDANCE | GUIDANCE | `general_life_confusion` | `INC_011` (`2.100.15`) | `DIRECT_MATCH` | `Verified` | **PASS** |
| BM_20 | Decision-making & confusion | GUIDANCE | GUIDANCE | `general_life_confusion` | `INC_019` (`2.19.22`) | `STRONG_THEMATIC_MATCH` | `Verified` | **PASS** |
| BM_21 | Failure & disappointment | GUIDANCE | GUIDANCE | `general_life_confusion` | `INC_002` (`5.13.52`) | `STRONG_THEMATIC_MATCH` | `Verified` | **PASS** |
| BM_22 | Out-of-domain (tech) | NO_MATCH | NO_MATCH | `out_of_domain` | NONE | N/A | N/A | **PASS** |
| BM_23 | Out-of-domain (trivia) | NO_MATCH | NO_MATCH | `out_of_domain` | NONE | N/A | N/A | **PASS** |
| BM_24 | Ambiguous input | CLARIFICATION | CLARIFICATION | `underspecified_emotion` | NONE | N/A | N/A | **PASS** |
