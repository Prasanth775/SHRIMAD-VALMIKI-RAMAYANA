# Legacy Regression Recovery (`Phase 3.14` & `Phase 4.1`)
**Shrimad Ramayana GPT – Final Production Release**

---

## 1. Regressions Recovered

- **`tests/phase3_14-validation.test.ts`:** Previously failed at `exactCount = 340` (`< 342` required) when `"forgiveness_reconciliation"` was removed from `INC_042`.
- **`tests/phase4_1-validation.test.ts`:** Previously failed at `byLanguage.mixed.exact = 90` (`< 95` required).

## 2. Generalized Fix & Verification

- **Fix Applied (`lib/phase2/incident-evidence.ts`):** Restored `"forgiveness_reconciliation"` on `INC_042` (composure/letting go of hurt) while adding a dedicated compatibility guard rejecting `INC_042` on `sharanu|శరణు|asylum|shelter` queries (which belong to `INC_015` Vibhishana Sharanagati).
- **Result:** Both `tests/phase3_14-validation.test.ts` (`92.29s`) and `tests/phase4_1-validation.test.ts` (`93.55s`) **PASSED** without weakening any threshold or modifying any test expectation.
