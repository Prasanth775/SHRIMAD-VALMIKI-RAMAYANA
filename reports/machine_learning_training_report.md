# Machine Learning Training Report
**Shrimad Valmiki Ramayana GPT**

---

## 1. Dataset Construction (`scripts/build-ml-dataset.ts`)
- **Location:** `data/ml/train.jsonl`, `data/ml/val.jsonl`, `data/ml/test.jsonl`, `data/ml/dataset_metadata.json`.
- **Total Labeled Pairs:** `135` (`32` positives, `103` hard negatives).
- **Group-Split Integrity:** Split by `familyId` (`16` problem families) into `train = 91`, `val = 24`, `test = 20` — **zero paraphrase/translation leakage** across splits.
- **Languages Covered:** English, Telugu script, Telugu transliteration, Mixed Telugu-English.
- **Hard Negatives Included:** Exam fear vs `INC_052`/`INC_070`, Job rejection vs `INC_010` (Bala/Atibala), Friends disrespect vs `INC_069`, Financial debt vs `INC_032` (Setu bridge), `friends_ignoring` vs `INC_069`/`INC_052`/`INC_008`/`INC_066`.

## 2. Features & Models Trained (`scripts/train-ml-models.ts`)
- **14 Pair Features (`lib/phase2/ml-reranker.ts`):** `situationSimilarity`, `rootCauseSimilarity`, `contextSimilarity`, `emotionalSimilarity`, `characterActionRelevance`, `decisionSimilarity`, `consequenceSimilarity`, `lifePrincipleRelevance`, `evidenceSupport`, `bm25Normalized`, `denseE5Score`, `intentProfileScore`, `compatibilityMatch`, `contradictionPenalty`.
- **Models Trained & Compared:**
  1. **Logistic Regression** (L2-regularized `l2 = 0.01`, `epochs = 400`, `lr = 0.08`)
  2. **MLP Cross-Encoder (`14 → 16 → 8 → 1` ReLU/Sigmoid)** (`l2 = 0.005`, `epochs = 350`, `lr = 0.04`)
  3. **Boosted Decision Stumps** (`25` AdaBoost rounds)
- **Training Duration:** `131 ms`.
- **Saved Artifact:** `models/ramayana_ml_models_v1.json` (`version: v1.0.0`, `bestModelName: logistic_regression`, `exactMatchThreshold: 0.7`).
