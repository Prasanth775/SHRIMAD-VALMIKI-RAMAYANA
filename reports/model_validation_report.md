# Model Validation Report
**Shrimad Valmiki Ramayana GPT**

---

## 1. Held-Out Validation & Test Metrics (`reports/ml_training_metrics.json`)

| Model | Val Precision | Val Recall | Val F1 | Test Precision | Test Recall | Test F1 | Test Confusion (`TP/FP/TN/FN`) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| **`logistic_regression`** | `0.8571` | `1.0000` | `0.9231` | **`1.0000`** | **`0.8000`** | **`0.8889`** | `4 / 0 / 15 / 1` |
| `mlp_cross_encoder` | `0.8571` | `1.0000` | `0.9231` | `1.0000` | `0.6000` | `0.7500` | `3 / 0 / 15 / 2` |
| `boosted_stumps` | `0.8571` | `1.0000` | `0.9231` | `1.0000` | `0.8000` | `0.8889` | `4 / 0 / 15 / 1` |

## 2. Precision-Recall Curve (`logistic_regression` on Held-Out Test Set)
- `th = 0.30`: `P = 1.0000`, `R = 1.0000`
- `th = 0.40 – 0.70`: `P = 1.0000`, `R = 0.8000`
- `th = 0.80 – 0.90`: `P = 1.0000`, `R = 0.4000`

## 3. Error Analysis
- **Validation False Positive (`1`):** `"Someone insulted me publicly at work and rage is clouding my judgment."` vs `INC_069` (`prob = 0.5594`) — cleanly blocked at `exactMatchThreshold = 0.70` and by `evaluateIncidentEvidenceGate`.
- **Held-Out Test False Positives (`0`):** Zero false positives across all `15` test hard negatives.
- **Held-Out Test False Negative (`1`):** `"My team members refuse to cooperate during a critical project launch."` vs `INC_032` (`prob = 0.3849`).
