# Final Top-1 Ranking Audit

## 1. Observed Top-1 Performance

| Evaluation Set | Top-1 Accuracy | Recall@3 | Top-1 Conversion (among Top-3 Hits) |
|---|---:|---:|---:|
| Preserved Baseline (`locked_1500_eval.json`) | 442/1000 (44.20%) | 510/1000 (51.00%) | 442/510 (86.67%) |
| Dev Recheck (`dev_1506_recheck.json`) | 570/1000 (57.00%) | 653/1000 (65.30%) | 570/653 (87.29%) |
| New Independent Locked Eval (`locked_2000_eval.json`) | 632/1500 (42.13%) | 753/1500 (50.20%) | 632/753 (83.93%) |

## 2. Diagnosis
1. **Strong In-Top-3 Ordering**: When at least one expected incident reaches Top-3, it ranks `#1` in **`632/753 (83.93%)`** of cases on the 2,000-question locked evaluation (`570/653 = 87.29%` on `dev_1506_recheck.json`).
2. **Primary Bottleneck**: `747/1500 (49.80%)` of answerable questions in `locked_2000_eval.json` failed before Top-1 ranking (`174` `NO_MATCH` + `573` Top-3 misses, `571` of which were absent from the candidate pool).
3. **Remaining Top-1 Competition (`121` cases in `locked_2000_eval.json`)**:
   - Categories with lower Top-1-within-Top-3 conversion include `15_loss_of_confidence_repeated_failures` (`10/60` Top-1 vs `37/60` Recall@3) and `23_misunderstanding_intentions` (`7/60` Top-1 vs `27/60` Recall@3), where related Ayodhya/Sundara incidents tie or outrank the primary expected incident.
   - `16_anger_and_emotional_instability` (`0/20` Top-1, `3/20` Recall@3) and `22_grief_and_bereavement` (`0/20` Top-1, `0/20` Recall@3) in the new unseen seed batch show missing incident-family alignment for those specific variants.
