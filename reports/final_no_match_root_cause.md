# Final Incorrect NO_MATCH Root-Cause Audit

## 1. Incorrect NO_MATCH Trend

| Evaluation Set | Incorrect NO_MATCH | Notes |
|---|---:|---|
| Preserved Baseline (`locked_1500_eval.json`) | 370/1000 (37.00%) | Included `300` `question: undefined` inputs + `70` real `NO_MATCH` failures (`70/700 = 10.00%`) |
| Dev Recheck (`dev_1506_recheck.json`) | 135/1000 (13.50%) | All `1,000` inputs valid; `noMatchFailures = 135` |
| New Independent Locked Eval (`locked_2000_eval.json`) | 174/1500 (11.60%) | All `1,500` inputs valid and unique; `noMatchFailures = 174` |

## 2. Root Causes Identified & Fixed
1. **Corrupted Dataset Inputs (`300/370` in baseline)**: `L1500_0001..L1500_0300` had `question: undefined` in `reports/locked_1500_dataset.json`, triggering automatic abstention.
2. **NLU Precedence & Semantic Frame Gaps (Fixed in `lib/nlp/question-understanding.ts`)**:
   - `"confused"` / `"mind chala confused ga undi"` in `mixed` multi-problem queries was previously captured by `decision_dilemma`, masking `job_rejection`, `anger_injustice`, `conflicting_duties`, and `jealousy_comparison`. Added negative lookaheads to `decision_dilemma`.
   - Expanded `inferSituationFromSemanticFrame` for `hasUnfairCredit` (`zero appreciation`, `cut my authority`, `unjust demand`), `hasJealousy` (`advance rapidly`, `stagnate`), `hasConflictingDuties` (`collided with`, `medical emergency`), and `hasBetrayal` (`venupotu`, `sabotag`, `ఆదుకున్న.*ద్రోహ`).
   - Removed the overly restrictive `hasCareer &&` guard on `hasUnfairCredit` so team/workplace credit theft without explicit career nouns maps directly to `anger_injustice`.

## 3. Remaining NO_MATCH Breakdown (`174/1500` in `locked_2000_eval.json`)
- **By Language**: `en`: `96/785 (12.23%)`, `te_translit`: `39/230 (16.96%)`, `mixed`: `26/250 (10.40%)`, `te_script`: `13/235 (5.53%)`.
- **Top Categories**:
  - `25_multi_problem_simultaneous_scenarios`: `17/60 (28.33%)`
  - `20_helping_people_who_betray_you`: `14/60 (23.33%)`
  - `14_loneliness_surrounded_by_people`: `13/60 (21.67%)`
  - `17_jealousy_and_comparison`: `13/60 (21.67%)`
  - `15_loss_of_confidence_repeated_failures`: `10/60 (16.67%)`
  - `21_separation_from_loved_ones`: `10/60 (16.67%)`
