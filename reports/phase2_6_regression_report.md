# Phase 2.6 Regression Report

## 1. Full Automated Vitest Suite (`npx vitest run`)
- **Result:** **23 / 23 test files passed**, **451 / 451 tests passed** (0 failed, 0 skipped).
- Key suites verified after the final edit:
  - `tests/phase2_6-200-validation.test.ts` (**96.0%** answerable pass, **100%** abstention pass, **96.5%** overall)
  - `tests/phase2_4-200-validation.test.ts` (**98.0%**, `196 / 200`, `156 / 156` verified Shlokas)
  - `tests/phase2_2-200-validation.test.ts` (passed)
  - `tests/phase2-100-validation.test.ts` (passed)
  - `tests/phase10-benchmark.test.ts` (24/24 benchmark cases passed)
  - `tests/regression-100.test.ts` (100-question regression suite passed)
  - `tests/phase2.test.ts`, `tests/phase3.test.ts`, `tests/universal-qa.test.ts`, `tests/shloka-integrity.test.ts`, `tests/api.test.ts`

## 2. Phase 2.5 100-Question Independent Audit Re-Check
- **Answerable `FULL_PASS`:** **97.8% (88 / 90)** (improved from 81.1% before Phase 2.6)
- **Appropriate Abstention:** **100.0% (10 / 10)** (improved from 90.0% before Phase 2.6)
- **Overall Pass:** **98.0% (98 / 100)**
- **Wrong Incident / Wrong Shloka / Unsupported Story / Translation Mismatch:** **0 / 0 / 0 / 0**

## 3. TypeScript & Production Build
- **`npx tsc --noEmit`:** Exited with code `0` (0 errors).
- **`npm run build`:** Exited with code `0` (`✓ Compiled successfully`, `✓ Generating static pages (6/6)`).
