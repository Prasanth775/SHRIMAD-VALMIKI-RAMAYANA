# Final Independent Locked Evaluation Report (1,506 Questions)

**Date:** 2026-12-03  
**Default Pipeline:** Non-embedding Deep Search (`enableDeepSearch: true`, `disableEmbeddings: true`, `useDenseE5: false`)  
**Dataset Artifact:** [`reports/locked_1500_dataset.json`](file:///d:/ramayana-gpt/reports/locked_1500_dataset.json)  
**Evaluation Artifact:** [`reports/locked_1500_eval.json`](file:///d:/ramayana-gpt/reports/locked_1500_eval.json)  
**Dataset SHA-256 (recorded prior to execution):** `8AE80442DC811F2DEB36994B21013F1953DF4D7DDB8FE3B1936B4B0C6E7426F4`  
**Evaluation Protocol:** Evaluated **once untouched**; no tuning or label edits performed after execution.

---

## 1. Overall Metrics (1,506 Questions: 1,000 Answerable + 506 Negative Controls)

| Metric | Result | Explicit Denominator Definition | Target |
| --- | --- | --- | --- |
| **Candidate Pool Recall** | **`510/1000 (51.00%)`** | Answerable questions with expected incident in candidate pool / 1,000 | 100% |
| **Recall@3** | **`510/1000 (51.00%)`** | Answerable questions with expected incident in Top-3 / 1,000 | 100% |
| **Top-1 Accuracy** | **`442/1000 (44.20%)`** | Answerable questions with expected incident ranked #1 / 1,000 | 100% |
| **Precision@3 (Incident-Level)** | **`897/1662 (53.97%)`** | Relevant retrieved incidents in Top-3 / all retrieved incidents in Top-3 | 100% |
| **Precision@3 (Question-Level, Guided)** | **`510/630 (80.95%)`** | Answerable questions with Top-3 hit / 630 answerable returning `GUIDANCE` | 100% |
| **Incorrect NO_MATCH** | **`370/1000 (37.00%)`** | Answerable questions returning `NO_MATCH` / 1,000 | 0% |
| **False Acceptance (Controls)** | **`16/506 (3.16%)`** | Negative controls returning `GUIDANCE` / 506 negative controls | 0% |
| **Shloka Semantic Relevance** | **`630/630 (100.00%)`** | Verified shloka relevance / 630 guided responses | 100% |
| **Sanskrit Source Verification** | **`630/630 (100.00%)`** | Verified Sanskrit corpus text / 630 guided responses | 100% |
| **English Translation Verification** | **`630/630 (100.00%)`** | Verified English translation / 630 guided responses | 100% |
| **Telugu Translation Verification** | **`630/630 (100.00%)`** | Verified Telugu meaning / 630 guided responses | 100% |

---

## 2. Language-Wise Performance (1,000 Answerable)

| Language | Answerable | Guidance | Top-1 Accuracy | Recall@3 | Precision@3 (Guided) | Incorrect NO_MATCH |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| English (`en`) | 525 | 372 | `281/525 (53.52%)` | `321/525 (61.14%)` | `321/372 (86.29%)` | `153/525 (29.14%)` |
| Telugu Script (`te_script`) | 175 | 96 | `55/175 (31.43%)` | `63/175 (36.00%)` | `63/96 (65.63%)` | `79/175 (45.14%)` |
| Telugu Transliteration (`te_translit`) | 150 | 74 | `43/150 (28.67%)` | `52/150 (34.67%)` | `52/74 (70.27%)` | `76/150 (50.67%)` |
| Mixed (`mixed`) | 150 | 88 | `63/150 (42.00%)` | `74/150 (49.33%)` | `74/88 (84.09%)` | `62/150 (41.33%)` |

---

## 3. Category-Wise Performance Highlights (25 Semantic Categories)

- **Strongest Categories:**
  - `08_failure_after_continuous_hard_work`: **`28/40 (70.00%)`** Recall@3 (`100.00%` Precision on Guided)
  - `13_fear_of_uncertain_outcomes`: **`28/40 (70.00%)`** Recall@3 (`100.00%` Precision on Guided)
  - `04_sibling_conflicts_and_responsibilities`: **`26/40 (65.00%)`** Recall@3 (`92.86%` Precision on Guided)
  - `05_betrayal_by_trusted_people`: **`26/40 (65.00%)`** Recall@3 (`92.86%` Precision on Guided)
  - `11_moral_dilemmas`: **`26/40 (65.00%)`** Recall@3 (`92.86%` Precision on Guided)
  - `22_emotional_pressure_heavy_responsibilities`: **`26/40 (65.00%)`** Recall@3 (`92.86%` Precision on Guided)
  - `10_leadership_and_responsibility_conflicts`: **`27/42 (64.29%)`** Recall@3 (`90.00%` Precision on Guided)
  - `07_exam_fear_despite_preparation`: **`25/40 (62.50%)`** Recall@3 (`89.29%` Precision on Guided)
  - `14_loneliness_surrounded_by_people`: **`25/40 (62.50%)`** Recall@3 (`92.59%` Precision on Guided)
- **Weakest Categories (Remaining Gaps):**
  - `25_multi_problem_simultaneous_scenarios`: `4/40 (10.00%)` Recall@3 (`24/40 = 60.00%` `NO_MATCH`)
  - `20_helping_people_who_betray_you`: `7/40 (17.50%)` Recall@3 (`24/40 = 60.00%` `NO_MATCH`)
  - `01_indirectly_expressed_problems`: `6/34 (17.65%)` Recall@3 (`12/34 = 35.29%` `NO_MATCH`)
  - `02_complex_family_conflicts`: `10/40 (25.00%)` Recall@3 (`12/40 = 30.00%` `NO_MATCH`)
  - `17_jealousy_and_comparison`: `13/40 (32.50%)` Recall@3 (`23/40 = 57.50%` `NO_MATCH`)

---

## 4. Remaining Failures & Honest Assessment

- **Total Remaining Failures in 1,506-Q Locked Evaluation:**
  - `370/1000 (37.00%)` incorrect `NO_MATCH`
  - `120` Top-3 misses among guided responses (`630 - 510`)
  - `16/506 (3.16%)` false acceptances on controls (`ood_poisoned`: `5/95`, `ood_general`: `10/311`, `non_valmiki`: `1/50`, `ambiguous_noise`: `0/50`)
  - `0/630 (0.00%)` Shloka / Sanskrit / Translation verification failures
- **Conclusion:** All 100% source-grounding and verification targets (`Shloka`, `Sanskrit`, `English`, `Telugu`) were achieved, and precision on guided responses reached `80.95%` (`86.29%` in English). However, 100% blind Recall@3 (`51.00%`) and 0% `NO_MATCH` (`37.00%`) were **not** achieved due to remaining unseen indirect/multi-problem/Telugu phrasings dropping out before candidate retrieval.
