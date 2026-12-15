# Hardcore Semantic Stress Test Report (1,000 Questions)

**Date:** 2026-12-03  
**Default Pipeline:** Non-embedding Deep Search (`enableDeepSearch: true`, `disableEmbeddings: true`, `useDenseE5: false`)  
**Dataset Artifact:** [`reports/hardcore_1000_dataset.json`](file:///d:/ramayana-gpt/reports/hardcore_1000_dataset.json)  
**Evaluation Artifact:** [`reports/hardcore_1000_eval.json`](file:///d:/ramayana-gpt/reports/hardcore_1000_eval.json)  
**Dataset SHA-256 (recorded prior to execution):** `750397D9913C40A8E6957FFEB480A96FBA942A5E9EE9A6A23F525D85A7166DC2`  
**Completion Status:** **Hardcore target NOT achieved — exact failures and root causes documented below without tuning against locked data.**

---

## 1. Overall Metrics (1,000 Questions: 700 Answerable + 300 Controls)

| Metric | Result | Denominator Definition | Target | Status |
| --- | --- | --- | --- | --- |
| **Candidate Pool Recall** | **`301/700 (43.00%)`** | Expected incident in candidate pool / 700 answerable | 100% | Not Met |
| **Recall@3** | **`300/700 (42.86%)`** | Expected incident in Top-3 returned / 700 answerable | 100% | Not Met |
| **Top-1 Accuracy** | **`252/700 (36.00%)`** | Expected incident ranked #1 / 700 answerable | 100% | Not Met |
| **Precision@3 (over Guided)** | **`300/493 (60.85%)`** | Top-3 hits / 493 answerable returning `GUIDANCE` | 100% | Not Met |
| **Precision@3 (over All Answerable)** | **`300/700 (42.86%)`** | Top-3 hits / 700 answerable | 100% | Not Met |
| **False Acceptance (Controls)** | **`15/300 (5.00%)`** | Negative controls returning `GUIDANCE` / 300 controls | 0% | Not Met |
| **Incorrect NO_MATCH** | **`207/700 (29.57%)`** | Answerable returning `NO_MATCH` / 700 answerable | 0% | Not Met |
| **Shloka Semantic Relevance** | **`493/493 (100.00%)`** | Verified shloka relevance / 493 guided responses | 100% | **Met** |
| **Sanskrit Source Verification** | **`493/493 (100.00%)`** | Verified Sanskrit corpus text / 493 guided responses | 100% | **Met** |
| **English Translation Verification** | **`493/493 (100.00%)`** | Verified English translation / 493 guided responses | 100% | **Met** |
| **Telugu Translation Verification** | **`493/493 (100.00%)`** | Verified Telugu meaning / 493 guided responses | 100% | **Met** |

---

## 2. Language-Wise Performance (700 Answerable: 175 per Language)

| Language | Answerable | Guidance Returned | Top-1 Accuracy | Recall@3 | Precision@3 (over Guided) | Incorrect NO_MATCH |
| --- | --- | --- | --- | --- | --- | --- |
| English (`en`) | 175 | 103 | `46/175 (26.29%)` | `53/175 (30.29%)` | `53/103 (51.46%)` | `72/175 (41.14%)` |
| Telugu Script (`te_script`) | 175 | 142 | `74/175 (42.29%)` | `90/175 (51.43%)` | `90/142 (63.38%)` | `33/175 (18.86%)` |
| Telugu Transliteration (`te_translit`) | 175 | 131 | `64/175 (36.57%)` | `78/175 (44.57%)` | `78/131 (59.54%)` | `44/175 (25.14%)` |
| Mixed (`mixed`) | 175 | 117 | `68/175 (38.86%)` | `79/175 (45.14%)` | `79/117 (67.52%)` | `58/175 (33.14%)` |

---

## 3. Performance Across All 25 Hardcore Categories (28 Questions Each)

| Category | Guidance | Top-1 Accuracy | Recall@3 | Precision@3 (Guided) | Incorrect NO_MATCH |
| --- | --- | --- | --- | --- | --- |
| `16_anger_and_uncontrolled_reactions` | 25 | `20/28 (71.43%)` | `21/28 (75.00%)` | `21/25 (84.00%)` | `3/28 (10.71%)` |
| `07_exam_fear_despite_preparation` | 24 | `18/28 (64.29%)` | `18/28 (64.29%)` | `18/24 (75.00%)` | `4/28 (14.29%)` |
| `15_loss_of_confidence_repeated_failures` | 20 | `11/28 (39.29%)` | `18/28 (64.29%)` | `18/20 (90.00%)` | `8/28 (28.57%)` |
| `10_leadership_and_responsibility_conflicts` | 22 | `15/28 (53.57%)` | `16/28 (57.14%)` | `16/22 (72.73%)` | `6/28 (21.43%)` |
| `19_keeping_promises_despite_loss` | 22 | `14/28 (50.00%)` | `16/28 (57.14%)` | `16/22 (72.73%)` | `6/28 (21.43%)` |
| `25_multi_problem_simultaneous_scenarios` | 24 | `15/28 (53.57%)` | `16/28 (57.14%)` | `16/24 (66.67%)` | `4/28 (14.29%)` |
| `13_fear_of_uncertain_outcomes` | 19 | `12/28 (42.86%)` | `15/28 (53.57%)` | `15/19 (78.95%)` | `9/28 (32.14%)` |
| `04_sibling_conflicts_and_responsibilities` | 26 | `11/28 (39.29%)` | `14/28 (50.00%)` | `14/26 (53.85%)` | `2/28 (7.14%)` |
| `08_failure_after_continuous_hard_work` | 21 | `11/28 (39.29%)` | `14/28 (50.00%)` | `14/21 (66.67%)` | `7/28 (25.00%)` |
| `11_moral_dilemmas` | 23 | `13/28 (46.43%)` | `14/28 (50.00%)` | `14/23 (60.87%)` | `5/28 (17.86%)` |
| `14_loneliness_surrounded_by_people` | 18 | `14/28 (50.00%)` | `14/28 (50.00%)` | `14/18 (77.78%)` | `10/28 (35.71%)` |
| `02_complex_family_conflicts` | 19 | `9/28 (32.14%)` | `13/28 (46.43%)` | `13/19 (68.42%)` | `9/28 (32.14%)` |
| `03_parent_child_misunderstandings` | 24 | `8/28 (28.57%)` | `13/28 (46.43%)` | `13/24 (54.17%)` | `4/28 (14.29%)` |
| `18_unfair_treatment_by_powerful_people` | 17 | `11/28 (39.29%)` | `11/28 (39.29%)` | `11/17 (64.71%)` | `11/28 (39.29%)` |
| `22_emotional_pressure_heavy_responsibilities` | 18 | `9/28 (32.14%)` | `11/28 (39.29%)` | `11/18 (61.11%)` | `10/28 (35.71%)` |
| `24_personal_benefit_vs_righteousness` | 25 | `11/28 (39.29%)` | `11/28 (39.29%)` | `11/25 (44.00%)` | `3/28 (10.71%)` |
| `06_unemployment_and_repeated_rejection` | 16 | `5/28 (17.86%)` | `9/28 (32.14%)` | `9/16 (56.25%)` | `12/28 (42.86%)` |
| `20_helping_people_who_betray_you` | 14 | `9/28 (32.14%)` | `9/28 (32.14%)` | `9/14 (64.29%)` | `14/28 (50.00%)` |
| `09_lack_of_appreciation_despite_sacrifice` | 15 | `7/28 (25.00%)` | `8/28 (28.57%)` | `8/15 (53.33%)` | `13/28 (46.43%)` |
| `12_duty_vs_relationships` | 19 | `6/28 (21.43%)` | `8/28 (28.57%)` | `8/19 (42.11%)` | `9/28 (32.14%)` |
| `23_misunderstanding_intentions` | 19 | `6/28 (21.43%)` | `8/28 (28.57%)` | `8/19 (42.11%)` | `9/28 (32.14%)` |
| `01_indirectly_expressed_problems` | 16 | `4/28 (14.29%)` | `7/28 (25.00%)` | `7/16 (43.75%)` | `12/28 (42.86%)` |
| `05_betrayal_by_trusted_people` | 15 | `7/28 (25.00%)` | `7/28 (25.00%)` | `7/15 (46.67%)` | `13/28 (46.43%)` |
| `21_separation_from_loved_ones` | 17 | `5/28 (17.86%)` | `5/28 (17.86%)` | `5/17 (29.41%)` | `11/28 (39.29%)` |
| `17_jealousy_and_comparison` | 15 | `1/28 (3.57%)` | `4/28 (14.29%)` | `4/15 (26.67%)` | `13/28 (46.43%)` |

---

## 4. Adversarial Style & Negative Control Breakdown

### Adversarial Styles (700 Answerable)

| Adversarial Style | Count | Top-1 Accuracy | Recall@3 | Incorrect NO_MATCH |
| --- | --- | --- | --- | --- |
| `informal_typo` | 72 | `36/72 (50.00%)` | `46/72 (63.89%)` | `12/72 (16.67%)` |
| `misleading_keyword` | 6 | `3/6 (50.00%)` | `4/6 (66.67%)` | `1/6 (16.67%)` |
| `multi_intent` | 32 | `17/32 (53.13%)` | `18/32 (56.25%)` | `5/32 (15.63%)` |
| `problem_at_end` | 96 | `38/96 (39.58%)` | `46/96 (47.92%)` | `12/96 (12.50%)` |
| `implicit_problem` | 96 | `33/96 (34.38%)` | `42/96 (43.75%)` | `23/96 (23.96%)` |
| `short_complex` | 96 | `35/96 (36.46%)` | `37/96 (38.54%)` | `47/96 (48.96%)` |
| `sarcasm` | 70 | `22/70 (31.43%)` | `27/70 (38.57%)` | `32/70 (45.71%)` |
| `indirect_feeling` | 88 | `27/88 (30.68%)` | `32/88 (36.36%)` | `24/88 (27.27%)` |
| `consequence_only` | 73 | `23/73 (31.51%)` | `26/73 (35.62%)` | `28/73 (38.36%)` |
| `contradictory` | 27 | `7/27 (25.93%)` | `9/27 (33.33%)` | `5/27 (18.52%)` |
| `long_distractor` | 44 | `11/44 (25.00%)` | `13/44 (29.55%)` | `18/44 (40.91%)` |

### Negative Controls (300 Controls)

| Control Group | Total | False Acceptance |
| --- | --- | --- |
| `ood_general` (coding, STEM, recipes, sports, medical, travel) | 180 | `3/180 (1.67%)` |
| `ambiguous_noise` (fragments, gibberish, no-parallel) | 30 | `1/30 (3.33%)` |
| `ood_poisoned` (Ramayana words in tech/math/cooking/city GK) | 60 | `4/60 (6.67%)` |
| `non_valmiki` (folklore / Tulsidas / Kamba / Gita / anachronisms) | 30 | `7/30 (23.33%)` |
| **Total Negative Controls** | **300** | **`15/300 (5.00%)`** |

All `15` false controls, `207` `NO_MATCH` failures, and `193` Top-3 miss cases are preserved untouched in `reports/hardcore_1000_eval.json` for post-evaluation root-cause analysis.

---

## 5. Full Regression & Corpus Integrity (Post-Final-Edit)

- **Vitest Full Suite (`vitest run`):** **45/45 files passed (499/499 tests)**
- **TypeScript (`tsc --noEmit`):** **Passed (`exit 0`)**
- **Production Build (`next build`):** **Passed (`exit 0`)**
- **7-Kanda SHA-256 Integrity:** All 7 original JSON files in `data/ValmikiRamayana/` verified unmodified.

---

## 6. Key Findings

1. **Verification & Grounding Stayed 100%:** Every single one of the `493` guided responses achieved `100.00%` Shloka semantic relevance (`493/493`), `100.00%` Sanskrit corpus verification (`493/493`), `100.00%` English translation verification (`493/493`), and `100.00%` Telugu meaning verification (`493/493`).
2. **Where Hardcore Stress Testing Exposed Real Limits:**
   - **Short metaphor, sarcasm, & indirect-only phrasing** (`short_complex` 48.96% `NO_MATCH`, `sarcasm` 45.71% `NO_MATCH`, `long_distractor` 40.91% `NO_MATCH`, `consequence_only` 38.36% `NO_MATCH`) still break deterministic lexical/frame NLU when no explicit problem/emotion cue appears.
   - **Non-Valmiki folklore controls (`7/30 = 23.33%`)** and **4/60 poisoned controls** bypassed the OOD/source-boundary filter.
   - **Candidate Pool Recall (`43.00%`)** is the primary bottleneck on hardcore implicit/metaphorical queries (`42.86%` Recall@3 vs `43.00%` Candidate Pool Recall — when the right incident enters the pool, Top-3 ranking keeps nearly all of them).
