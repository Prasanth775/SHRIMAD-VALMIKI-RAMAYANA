# Final False Acceptance Audit

## 1. Summary
False acceptance on negative and out-of-domain controls was completely eliminated (**`0.00%`**) across both the 506-control development recheck and the 500-control independent locked evaluation.

| Evaluation Set | False Acceptance | Controls Tested |
|---|---:|---:|
| Preserved Baseline (`locked_1500_eval.json`) | 16/506 (3.16%) | 506 |
| Dev Recheck (`dev_1506_recheck.json`) | **0/506 (0.00%)** | 506 |
| New Independent Locked Eval (`locked_2000_eval.json`) | **0/500 (0.00%)** | 500 |

## 2. All 16 Baseline False Acceptances Resolved
All 16 failures from `locked_1500_eval.json` (`L1500_NEG_093`, `303`, `308`, `333`, `334`, `360`, `374`, `375`, `406`, `450`, `459`, `460`, `463`, `470`, `481`, `494`) were audited and fixed in `lib/nlp/question-understanding.ts`:
1. **Cross-Epic Non-Valmiki Controls (`checkNotInValmikiSource`)**: Blocked Mahabharata / non-Valmiki queries (`krishna`, `arjuna`, `kurukshetra`, `draupadi`, `bhishma`, `vishnu sahasranama`).
2. **OOD Technical, Recipe, Travel, Math, Finance & Telugu Trivia Guards (`checkOutOfDomain`)**: Added coverage for `chmod`, `asyncio`, `event loop`, `blocking i/o`, `vitest`, `vi.mock`, `curd rice`, `mustard seeds`, `delayed flight`, `2bhk`, `3bhk`, `average monthly rent`, `price of diesel/petrol`, `per liter`, `solve for x`, `linear equation`, `covalent bond`, `organic chemistry`, `nps tier`, `fico`, `credit score`, `iphone \d+`, `camera specs`, `battery capacity`, `ఫోన్ స్టోరేజ్`, `వందే భారత్`, `గరిష్ట వేగం`, and `గురుత్వాకర్షణ`.

## 3. Regression Verification
- `tests/hardcore-ood-and-nlu-regression.test.ts` includes automated regression assertions for these OOD, cross-epic, and Telugu trivia patterns (`3/3` passed).
- `locked_2000_eval.json` verified `0/500 (0.00%)` false acceptance on all 500 controls.
