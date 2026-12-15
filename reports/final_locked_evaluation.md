# Final Locked Evaluation Report (2,000 Questions)

## 1. Dataset Lock & Integrity
- **Script**: `scripts/evaluate-locked-2000.ts`
- **Dataset Artifact**: `reports/locked_2000_dataset.json`
- **Evaluation Artifact**: `reports/locked_2000_eval.json`
- **Dataset SHA-256 (logged prior to execution)**: `BE4183A979AA3469746C940D35BE0A188FB3C4B8E49C8CFDDF7F5E6DAE84B120`
- **Counts**: `2,000` total (`1,500` unique valid answerable questions across all 25 categories, 4 languages, and unseen incident families + `500` unique negative/OOD/non-Valmiki controls; `0` invalid/undefined entries).
- **Execution**: Evaluated once untouched via `/api/ask` (`enableDeepSearch: true`, `disableEmbeddings: true`).

## 2. Headline Metrics (`locked_2000_eval.json`)

| Metric | Observed Result | Target | Status |
|---|---:|---:|---|
| Candidate Pool Recall | 755/1500 (50.33%) | 100% | Below target |
| Recall@3 | 753/1500 (50.20%) | 100% | Below target |
| Top-1 Accuracy | 632/1500 (42.13%) | 100% | Below target |
| Incident-level Precision@3 | 1290/3533 (36.51%) | 100% | Below target |
| Question-level Precision@3 (Guided) | 753/1326 (56.79%) | — | — |
| Incorrect NO_MATCH | 174/1500 (11.60%) | 0% | Improved from 37.00% baseline |
| **False Acceptance** | **0/500 (0.00%)** | **0%** | **Target achieved** |
| **Shloka Semantic Relevance** | **1326/1326 (100.00%)** | **100%** | **Target achieved** |
| **Sanskrit Source Verification** | **1326/1326 (100.00%)** | **100%** | **Target achieved** |
| **English Translation Verification** | **1326/1326 (100.00%)** | **100%** | **Target achieved** |
| **Telugu Translation Verification** | **1326/1326 (100.00%)** | **100%** | **Target achieved** |

## 3. Preserved Baseline Comparison
- `reports/locked_1500_dataset.json` (SHA-256: `8AE80442DC811F2DEB36994B21013F1953DF4D7DDB8FE3B1936B4B0C6E7426F4`) and `reports/locked_1500_eval.json` (SHA-256: `BFF89A6CCA506347F0ACB537C4F41E72048AF4EA096088F030B01029BF61F270`) were preserved unmodified.
- On the 1,506-question development recheck (`reports/dev_1506_recheck.json`, after fixing the 300 `undefined` inputs in the TS source files and applying NLU/OOD fixes), False Acceptance dropped from `16/506 (3.16%)` to `0/506 (0.00%)`, Incorrect `NO_MATCH` dropped from `370/1000 (37.00%)` to `135/1000 (13.50%)`, and Recall@3 rose from `510/1000 (51.00%)` to `653/1000 (65.30%)`.
