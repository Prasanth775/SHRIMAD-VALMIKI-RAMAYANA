# Multilingual Stress Test Report

**Date:** 2026-12-03  
**Evaluations Covered:**  
1. 1,000-Q Hardcore Dev/Regression Set (`700` answerable: 175 per language)  
2. 1,506-Q Independent Locked Evaluation (`1,000` answerable + `506` controls, `SHA-256: 8AE80442DC811F2DEB36994B21013F1953DF4D7DDB8FE3B1936B4B0C6E7426F4`)

---

## 1. 1,000-Q Hardcore Dev Set (Post-Fix, Balanced 175 per Language)

| Language | Answerable | Guidance | Top-1 Accuracy | Recall@3 | Precision@3 (Guided) | Incorrect NO_MATCH |
| --- | --- | --- | --- | --- | --- | --- |
| English (`en`) | 175 | 116 | `62/175 (35.43%)` | `71/175 (40.57%)` | `71/116 (61.21%)` | `59/175 (33.71%)` |
| Telugu Script (`te_script`) | 175 | 148 | `81/175 (46.29%)` | `96/175 (54.86%)` | `96/148 (64.86%)` | `27/175 (15.43%)` |
| Telugu Transliteration (`te_translit`) | 175 | 134 | `67/175 (38.29%)` | `81/175 (46.29%)` | `81/134 (60.45%)` | `41/175 (23.43%)` |
| Mixed (`mixed`) | 175 | 123 | `74/175 (42.29%)` | `85/175 (48.57%)` | `85/123 (69.11%)` | `52/175 (29.71%)` |

---

## 2. 1,506-Q Independent Locked Evaluation (Untouched)

| Language | Answerable | Guidance | Top-1 Accuracy | Recall@3 | Precision@3 (Guided) | Incorrect NO_MATCH |
| --- | --- | --- | --- | --- | --- | --- |
| English (`en`) | 525 | 372 | `281/525 (53.52%)` | `321/525 (61.14%)` | `321/372 (86.29%)` | `153/525 (29.14%)` |
| Telugu Script (`te_script`) | 175 | 96 | `55/175 (31.43%)` | `63/175 (36.00%)` | `63/96 (65.63%)` | `79/175 (45.14%)` |
| Telugu Transliteration (`te_translit`) | 150 | 74 | `43/150 (28.67%)` | `52/150 (34.67%)` | `52/74 (70.27%)` | `76/150 (50.67%)` |
| Mixed (`mixed`) | 150 | 88 | `63/150 (42.00%)` | `74/150 (49.33%)` | `74/88 (84.09%)` | `62/150 (41.33%)` |

**Multilingual Observation:** English Recall@3 improved strongly (`30.29%` → `40.57%` on hardcore dev; `61.14%` on locked 1,506-Q), while unseen Telugu script (`36.00%` Recall@3) and Telugu transliteration (`34.67%` Recall@3) suffered higher `NO_MATCH` rates (`45.14%` / `50.67%`) on indirect/consequence-only wrappers where Telugu emotional/situational vocabulary was not matched by English-centric lexical/BM25F expansion.
