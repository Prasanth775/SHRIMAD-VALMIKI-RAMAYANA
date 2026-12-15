# Final Candidate Pool Recall Audit

## 1. Executive Summary
Candidate Pool Recall is the primary retrieval bottleneck across both the preserved 1,506-question baseline (`reports/locked_1500_eval.json`) and the new 2,000-question independent locked evaluation (`reports/locked_2000_eval.json`). Whenever a relevant incident enters the candidate pool, the downstream ranker promotes it into the Top-3 almost every time.

| Evaluation Set | Candidate Pool Recall | Recall@3 | Pool-to-Top-3 Conversion |
|---|---:|---:|---:|
| Preserved Baseline (`locked_1500_eval.json`) | 510/1000 (51.00%) | 510/1000 (51.00%) | 510/510 (100.00%) |
| Baseline Non-Undefined Subset (`L1500_0301..1000`) | 510/700 (72.86%) | 510/700 (72.86%) | 510/510 (100.00%) |
| Dev Recheck (`dev_1506_recheck.json`, valid inputs) | 655/1000 (65.50%) | 653/1000 (65.30%) | 653/655 (99.69%) |
| New Independent Locked Eval (`locked_2000_eval.json`) | 755/1500 (50.33%) | 753/1500 (50.20%) | 753/755 (99.74%) |

## 2. Root-Cause Findings
1. **Baseline Input Defect (`L1500_0001..L1500_0300`)**: In the preserved `reports/locked_1500_dataset.json`, 300 answerable entries had `question: undefined`, creating 300 artificial pool misses and `NO_MATCH` results. On the valid 700-question subset (`L1500_0301..L1500_1000`), baseline Candidate Pool Recall was `510/700 (72.86%)`.
2. **Pool Exclusion Drives Top-3 Misses**: In `locked_2000_eval.json`, out of `573` guided Top-3 misses, **`571/573 (99.65%)`** had `poolHit: false`. Only `2` cases had the expected incident in the pool without reaching Top-3.
3. **Top Categories with Pool Misses (`locked_2000_eval.json`)**:
   - `02_complex_family_conflicts`: 43 Top-3 misses
   - `01_indirectly_expressed_problems`: 35 Top-3 misses
   - `03_parent_child_misunderstandings`: 34 Top-3 misses
   - `20_helping_people_who_betray_you`: 31 Top-3 misses
   - `19_keeping_promises_despite_loss`: 30 Top-3 misses
   - `12_duty_vs_relationships`: 29 Top-3 misses
   - `17_jealousy_and_comparison`: 29 Top-3 misses
   - `23_misunderstanding_intentions`: 28 Top-3 misses

## 3. Conclusion
- Downstream ranking from candidate pool to Top-3 is near-optimal (`753/755 = 99.74%`).
- Achieving >90% Recall@3 requires expanding candidate generation for implicit/metaphorical phrasing, multi-clause family/duty conflicts, and underrepresented incident families (`INC_038`, `INC_052`, `INC_063`, `INC_069`, `INC_027`, `INC_050`) without weakening `0%` false acceptance.
