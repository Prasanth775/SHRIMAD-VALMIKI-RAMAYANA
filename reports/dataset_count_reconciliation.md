# Dataset Count Reconciliation Report
**Shrimad Ramayana GPT – Phase F**

---

## 1. Discrepancy Explained (`202` vs `165 + 36 = 201`)

- **Input Dataset Count:** `202` questions (`12` job_rejection + `110` across 11 other English themes + `16` telugu_script + `16` telugu_translit + `12` mixed + `12` ambiguous + `12` ordinary_life + `12` ood = `202`).
- **Unique Question Count:** `202` (`0` duplicates).
- **Executed Question Count:** `202`.
- **Root Cause of `165 + 36 = 201`:**
  - Item **`TL03`** (`"Nanna ichina mata kosam nenu na ishtanni vadulukovala?"`, group `telugu_translit`, `lang: "tl"`) had `expectedClass: undefined` in `audit_200_unseen_raw.json`.
  - Because the summary script filtered `x.expectedClass === "ANSWERABLE"`, `TL03` was excluded from `answerableTotal` (`165` instead of `166`), leaving `165 + 12 + 12 + 12 = 201` while `totalQuestions = 202`.
- **Reconciled Totals:**
  - **Answerable:** `166` (`165` + `TL03`)
  - **Non-Answerable Controls:** `36` (`12` ambiguous + `12` ordinary_life + `12` ood)
  - **Total:** `166 + 36 = 202` (`100%` reconciled).
