# Phase 4.2 – Semantic Accuracy Report
## SHRIMAD RAMAYANA GPT

## 1. Comparison: Phase 4.1 Baseline vs. Phase 4.2 Upgraded Pipeline

| Metric | Phase 4.1 Audit Baseline | Phase 4.2 Unseen Audit (`420` + `80`) |
| --- | ---: | ---: |
| **Accepted `GUIDANCE` Semantic Precision** | `77.21%` (`437/566`) | **`100.00%` (`267/267`)** |
| **False Semantic Matches** | `129` | **`0`** |
| **Accepted `PARTIAL_MATCH`** | `0` | **`0`** |
| **Source & Shloka Verification (7 Kandas)** | `100.00%` (`566/566`) | **`100.00%` (`267/267`)** |
| **OOD Abstention (`40` cases)** | `100.00%` | **`100.00%` (`40/40`, `0` false guidance)** |
| **Ordinary-Life Abstention (`30` cases)** | `100.00%` | **`100.00%` (`30/30`, `0` false guidance)** |
| **Answerable Coverage (Reported Separately)** | `97.57%` (with 129 semantic mismatches) | **`91.79%` (`257/280`, `0` false matches)** |

## 2. Diagnostic 129-Case Set

- **Fixed Semantically:** `123 / 129` (`95.35%`)
- **Cleanly Abstained (`NO_MATCH`):** `6 / 129` (`4.65%`)
- **Remaining Mismatches:** **`0 / 129`** (`100.00%` precision on accepted responses)
