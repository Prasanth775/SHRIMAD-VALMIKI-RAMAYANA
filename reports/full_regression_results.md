# Full Regression Results (Post-Remediation)
**Shrimad Ramayana GPT – Phase G**

---

## 1. Command Execution Summary

| Check | Command | Exit Code | Observed Result |
| --- | --- | ---: | --- |
| TypeScript Check | `npx tsc --noEmit` | `0` | `0` errors |
| Next.js Production Build | `npm run build` | `0` | Next.js `14.2.35` build succeeded (`0` errors) |
| Full Vitest Regression Suite | `npx vitest run` | `1` | `39 / 41` files passed, `2 / 41` failed; `482 / 484` tests passed, `2 / 484` failed (`0` skipped) |
| Remediation Regression Test | `npx vitest run tests/phase_remediation-semantic-gate.test.ts` | `0` | `4 / 4` tests passed |

---

## 2. Failed Vitest Suites (`2 / 41`)

1. **`tests/phase3_14-validation.test.ts`:**
   - **Failure:** `AssertionError: expected 340 to be greater than or equal to 342` (`exactCount >= 342`).
   - **Cause:** Tightening `INCIDENT_COMPATIBLE_SITUATIONS` (`INC_026`, `INC_042`, `INC_060`, `EVT_*`) rejected 2 borderline cases in the legacy Phase 3.14 400-question set.
2. **`tests/phase4_1-validation.test.ts`:**
   - **Failure:** `AssertionError: expected 90 to be greater than or equal to 95` (`byLanguage.mixed.exact >= 95`).
   - **Cause:** Same tightening rejected mixed-language cases that previously matched `INC_026` / `INC_042` / `grief_bereavement`.
