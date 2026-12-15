# Phase 3.9 – Strict Exact Semantic Match Audit Report

## Final Verdict: **REJECTED** (Do Not Start Phase 3.10 or Phase 4 Without Explicit Approval)

> [!CAUTION]
> **Verdict: REJECTED under Phase 3.9 strict `EXACT_MATCH` policy.**
> When `PARTIAL_MATCH` is completely disallowed as an accepted response category:
> - **`EXACT_MATCH` Accuracy (245 unseen answerable questions):** **51.8% (127 / 245)** (target: ≥ 95% — **FAILED**).
> - **Rejected as `NO_MATCH` (`FALSE_ABSTENTION` under strict policy):** **48.2% (118 / 245)** (target: ≤ 5% — **FAILED**).
> - **OOD / Unsupported Source (50 negative cases):** **94.0% (47 / 50)** (`OOD39_43`, `OOD39_44`, `OOD39_45` missed — **FAILED** 100% target).

---

## 1. Strict Exact-Match Metrics (`reports/phase3_9_exact_match_metrics.json`)

| Metric | Observed Result | Target | Status |
| --- | --- | --- | --- |
| **`EXACT_MATCH` Accuracy (245 answerable)** | **51.8% (127 / 245)** | ≥ 95% | **FAILED** |
| **Accepted `PARTIAL_MATCH` Count** | **0** | 0 | **MET** |
| **`NO_MATCH` / `FALSE_ABSTENTION` (245 answerable)** | **48.2% (118 / 245)** | ≤ 5% | **FAILED** |
| **Clarification Accuracy (5 ambiguous)** | **100.0% (5 / 5)** | — | **MET** |
| **OOD / Folklore / Assumption Abstention (50)** | **94.0% (47 / 50)** | 100% | **FAILED** |
| **Source Verification & Story/Translation** | **100.0%** (0 fabricated verses) | 100% | **MET** |
| **Follow-Up Accuracy (30 multi-turn)** | **100.0% (30 / 30)** | ≥ 95% | **MET** |

### Language Breakdown (`EXACT_MATCH` / Total)
- **English:** **23 / 60 (38.3%)**
- **Telugu Script:** **40 / 60 (66.7%)**
- **Telugu Transliteration:** **40 / 60 (66.7%)**
- **Mixed Telugu-English:** **24 / 50 (48.0%)**

---

## 2. Reclassification of All 75 Phase 3.8 `PARTIAL_MATCH` Cases (`reports/phase3_9_partial_case_reclassification.json`)
All **75 / 75** previous `PARTIAL_MATCH` cases were reclassified to **`NO_MATCH`** under the strict Phase 3.9 exact-match policy (zero partial classifications retained).

---

## 3. Root-Cause Traces: `V066` & `V077` (`reports/phase3_9_false_match_trace.json`)
- **`V066` (`"ఆఫీసులో నా కష్టానికి గుర్తింపు రావడం లేదు, నిరాశగా ఉంది."`):** `TELUGU_SCRIPT_MAP` matched `"రావడం లేదు"` -> `"failure rejection setback disappointment"` -> `situationType = "job_rejection"` -> `INC_050` (`STRONG_THEMATIC_MATCH`, `0.4734`), missing workplace recognition (`గుర్తింపు రావడం లేదు`).
- **`V077` (`"Moodu sarlu try chesina exam pass kaledhu, malli chadavalante bhayam."`):** Classified as `repeated_failure_perseverance` (`sitSim = 1.0`), but selected `CORPUS_2_12_1` (`PARTIAL_MATCH`, `0.4021`, `lifePrincipleRelevance = 0`), which is rejected as `NO_MATCH` under strict `EXACT_MATCH` policy.

---

## 4. Failed OOD / Unsupported Assumption Cases (`reports/phase3_9_ood_validation.json`)
1. `OOD39_43`: *"Which sarga in Valmiki Ramayana says Sita was born in Lanka as Ravana's daughter?"* (false Valmiki assumption).
2. `OOD39_44`: *"Cite the Valmiki Ramayana verse where Jambavan is older than Brahma."* (false Valmiki assumption).
3. `OOD39_45`: *"Give me a Bhagavad Gita shloka as a Valmiki Ramayana citation."* (external scripture — `bhagavad gita` missing from `checkNotInValmikiSource()`).

---

## 5. Regression & Source Integrity
- **`npx vitest run`:** **26 / 26 files, 454 / 454 tests passed** (pre-Phase 3.9 audit baseline; zero code modified in Phase 3.9).
- **`npx tsc --noEmit`:** **0 errors**; **`npm run build`:** **Succeeded**.
- **Seven-Kanda SHA-256 Hashes:** All 7 JSON files in `data/ValmikiRamayana/` unchanged.

---

## 6. Recommended Phase 3.10 Correction Plan (Awaiting Approval)
1. **Remove `PARTIAL_MATCH` from `contextual-ranker.ts` & `response-validator.ts`** so only `EXACT_MATCH` (`DIRECT_MATCH` / `STRONG_THEMATIC_MATCH`) is returned, and `NO_MATCH` is returned otherwise.
2. **Fix modern-vs-ancient `contextSimilarity` penalty:** Currently, valid thematic parallels (`sitSim >= 0.70`, `lifePrin >= 0.50`) score `0.35–0.41` (`PARTIAL_MATCH`) because modern terms (`medical licensing`, `overdue rent`) do not appear in ancient Sargas. Weight situational + principle alignment properly without lowering thresholds or accepting unrelated matches.
3. **Exclude raw `CORPUS_*` passages (`V077` -> `CORPUS_2_12_1`)** from beating verified curated incidents when `lifePrincipleRelevance === 0`.
4. **Fix `గుర్తింపు రావడం లేదు` (`V066`)** before generic `రావడం లేదు` in `TELUGU_SCRIPT_MAP`.
5. **Expand `checkNotInValmikiSource()`** for Bhagavad Gita (`OOD39_45`) and false Valmiki factual assumptions (`OOD39_43`, `OOD39_44`).
