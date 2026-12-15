# Final Multilingual Accuracy Report

## 1. Performance by Language (`locked_2000_eval.json`, 1,500 Answerable Questions)

| Language Style | Answerable | Guidance Returned | Top-1 Accuracy | Recall@3 | Precision@3 (Guided) | Incorrect NO_MATCH |
|---|---:|---:|---:|---:|---:|---:|
| English (`en`) | 785 | 689 | 369/785 (47.01%) | 428/785 (54.52%) | 428/689 (62.12%) | 96/785 (12.23%) |
| Mixed EN+Telugu (`mixed`) | 250 | 224 | 113/250 (45.20%) | 144/250 (57.60%) | 144/224 (64.29%) | 26/250 (10.40%) |
| Telugu Script (`te_script`) | 235 | 222 | 85/235 (36.17%) | 97/235 (41.28%) | 97/222 (43.69%) | 13/235 (5.53%) |
| Telugu Transliteration (`te_translit`) | 230 | 191 | 65/230 (28.26%) | 84/230 (36.52%) | 84/191 (43.98%) | 39/230 (16.96%) |
| **Total Answerable** | **1,500** | **1,326** | **632/1500 (42.13%)** | **753/1500 (50.20%)** | **753/1326 (56.79%)** | **174/1500 (11.60%)** |

## 2. Observations
- **Mixed-language (`mixed`)** achieved the highest Recall@3 (`57.60%`) and Precision@3 on guided answers (`64.29%`), aided by the `decision_dilemma` precedence fix for `"mind chala confused ga undi"` and expanded semantic-frame triggers.
- **Telugu Script (`te_script`)** achieved the lowest Incorrect `NO_MATCH` rate (`13/235 = 5.53%`), showing strong abstention discipline, though incident-level Recall@3 (`41.28%`) lags behind `en` and `mixed`.
- **Telugu Transliteration (`te_translit`)** remains the hardest language tier (`36.52%` Recall@3, `16.96%` Incorrect `NO_MATCH`) due to spelling variation across informal Romanized Telugu tokens.
