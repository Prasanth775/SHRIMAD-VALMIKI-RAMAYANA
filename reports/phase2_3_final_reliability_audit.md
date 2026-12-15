# Phase 2.3 – Final Reliability & Scriptural Accuracy Audit Report

**Audit Date:** 2026-11-30  
**Audit Mode:** Strictly Audit-Only (Zero application code modified during Phase 2.3)  
**Phase 2.3 Acceptance Targets:** ≥ 95% strict semantic PASS on 200 new unseen questions, 0 unrelated `STRONG_THEMATIC_MATCH`, 100% source verification, 100% translation alignment, 100% non-Valmiki folklore abstention.

---

## 1. Executive Verdict: REQUIRES FURTHER TARGETED CORRECTIONS BEFORE PHASE 3

On a completely new, independent 200-question evaluation set (`reports/phase2_3_validation_200.json`), the system achieved **87.0% (174 / 200)** — **below** the strict **≥ 95%** Phase 2.3 acceptance target — with **25 false negatives**, **1 OOD false negative**, and **2 `STRONG_THEMATIC_MATCH` cases on `general_life_confusion`**.

| Metric | Measured Result | Phase 2.3 Target | Status |
|---|---|---|---|
| **New 200-Question Validation** | **174 / 200 (87.0%)** | ≥ 95% | **NOT MET** |
| **Source Verification (136 GUIDANCE Shlokas)** | 136 / 136 (100.0%) | 100% | **MET** |
| **Stage 2: 141 Returned Shlokas Verification** | 141/141 Source & Translation Verified; 139 Contextually Relevant, 2 Partially Relevant, 0 Incorrect | 100% Source & Translation | **MET** |
| **Stage 3: 50 Complete Response Audit** | 50 / 50 all 8 sections populated & separated | 100% | **MET** |
| **Non-Valmiki Folklore Abstention (10 cases)** | 10 / 10 (100.0%) | 100% | **MET** |
| **Ambiguous Clarification (15 cases)** | 15 / 15 (100.0%) | 100% | **MET** |
| **Out-of-Domain Abstention (15 cases)** | 14 / 15 (93.3%) | 100% | **NEEDS FIX** |
| **Unrelated `STRONG_THEMATIC_MATCH` on `general_life_confusion`** | 2 | 0 | **NOT MET** |
| **False Negatives (`NO_MATCH` on valid queries)** | 25 / 160 (15.6%) | Minimal | **NEEDS FIX** |

---

## 2. Stage 1: Investigation of All 19 Phase 2.2 Failures (`reports/phase2_3_failure_analysis.json`)

- **19 / 19** failures in `reports/phase2_2_validation_200.json` were **False Negatives** (`NO_MATCH` on valid life-problem queries with unfamiliar wording or rare Telugu/mixed stems, e.g., `N004`, `N027`, `N040`, `N042`, `N053`).
- **0 / 19** were fabricated verses or incorrect Shloka references.
- **Root Cause:** Strict `PARTIAL_MATCH` threshold (`0.23`) combined with `general_life_confusion` fallback when the query's phrasing didn't match `situationType` or `TELUGU_SCRIPT_MAP`/`TELUGU_TRANSLIT_MAP` stems.

---

## 3. Stage 2 & 3: 141 Shloka Verification & 50-Response Quality Audit

- **141 Shloka Verification (`reports/phase2_3_141_shloka_verification.json`):**
  - `SOURCE_VERIFIED`: **141 / 141 (100%)**
  - `TRANSLATION_VERIFIED`: **141 / 141 (100%)**
  - `CONTEXTUALLY_RELEVANT`: **139 / 141**
  - `PARTIALLY_RELEVANT`: **2 / 141** (general_life_confusion queries promoted via `intentScore >= 0.45`)
  - `INCORRECT`: **0 / 141**
- **50 Complete Response Audit (`reports/phase2_3_response_quality_audit.json`):**
  - **50 / 50** responses contain all separated sections (Story, Scriptural Connection, Original Sanskrit, Transliteration, English Translation, Telugu Explanation, Practical Life Lesson, Source Reference) with `separationNotice` and `scripturalMessage`.

---

## 4. Stage 4, 5 & 6: New 200-Question Breakdown & Critical Root Causes Discovered

| Group | Passed / Total | Accuracy | Key Failure Root Causes |
|---|---|---|---|
| **English** (`F001–F050`) | 45 / 50 | 90.0% | **Critical OOD Bug (`F041` & `F017`):** `"How should I react when my peers mock my traditional parents?"` matched `\breact\b` (React.js!) in `checkOutOfDomain`, and `"client database"` matched `\bdatabase\b` in `checkOutOfDomain`! Also 3 FNs (`F003`, `F007`, `F043`) from unfamiliar wording (`auditorium terrifies me`, `buying homes`). |
| **Telugu Script** (`F051–F090`) | 31 / 40 | 77.5% | 9 FNs on Telugu phrases not yet in `TELUGU_SCRIPT_MAP` (e.g., `చంచలంగా`, `పుకార్లు`, `విభేదాలను`, `వాదనలు`). |
| **Telugu Transliteration** (`F091–F130`) | 32 / 40 | 80.0% | `nammakam` / `nammakam lekapovadam` / `mosam` / `droham` / `bhayam` / `aandolana` / `avamaanam` / `baadhyata` / `nirasha` / `atma vishwasam` all classified accurately; 8 FNs on unseen translit phrases. |
| **Mixed Telugu–English** (`F131–F160`) | 27 / 30 | 90.0% | 3 FNs. |
| **Ambiguous** (`F161–F175`) | 15 / 15 | 100.0% | All 15 returned `CLARIFICATION`. |
| **Out-of-Domain** (`F176–F190`) | 14 / 15 | 93.3% | 1 OOD failure. |
| **Non-Valmiki Folklore** (`F191–F200`) | 10 / 10 | 100.0% | All 10 returned `NOT_FOUND_IN_VALMIKI_SOURCE`. |

---

## 5. Stage 7: Regression, Build & Source Integrity

- **Vitest Suite (latest run):** **21 / 21** files passed, **449 / 449** tests passed.
- **TypeScript (`npx tsc --noEmit`):** 0 errors.
- **Production Build (`npm run build`):** Succeeded.
- **Original 7-Kanda JSON Integrity:** All 7 SHA-256 hashes verified unchanged.

---

## 6. Recommended Next Corrections Before Phase 3

1. **Fix `checkOutOfDomain` False Triggers (`lib/nlp/question-understanding.ts`):**
   - Never treat the English verb `"react"` (`how should i react`) as React.js unless paired with technical context (`react component`, `react hook`, `next.js`, `hydration`, `state`, `props`) or absence of human/ethical signals!
   - Never treat `"client database"` in an ethical bribery/stealing dilemma (`rival firm offered double salary if i bring over my current employer's client database`) as a SQL/coding question!
2. **Eliminate the 2 Remaining `STRONG_THEMATIC_MATCH` on `general_life_confusion` (`lib/phase2/contextual-ranker.ts`):** Require `understanding.situationType !== "general_life_confusion"` unconditionally for `STRONG_THEMATIC_MATCH`.
3. **Reduce the 25 False Negatives:** Expand general Telugu script/transliteration stems and synonym/lemmatization coverage for unfamiliar English phrasings (`auditorium`, `terrifies`, `mock`, `client audit`, etc.) so valid queries reach `PARTIAL_MATCH` or `STRONG_THEMATIC_MATCH` cleanly.
