# Regression Test Results
**Shrimad Valmiki Ramayana GPT**

---

## 1. Full Verification Suite (Post-Final Edit)

| Check | Command | Exit Code | Observed Result |
| --- | --- | ---: | --- |
| Full Vitest Suite | `npx vitest run` | `0` | **`43 / 43` files passed, `488 / 488` tests passed, `0` failed, `0` skipped** (`528.50s`) |
| TypeScript Strict Check | `npx tsc --noEmit` | `0` | `0` errors |
| Production Build | `npm run build` | `0` | Next.js `14.2.35` build succeeded (`12/12` static pages + `/api/*`) |

## 2. Key Audit Regression Suites Included in `43 / 43`

- `tests/phase_master_pipeline_audit.test.ts` (`3 / 3` passed): verifies `POST /api/ask` factual routing (`1.66.13`, `1.18.8`, `INC_032`, Jatayu), blocks `EC11`/`FR06` leaks to `INC_052`/`INC_008`/`INC_066`/`INC_069` (asserts `FR06` → `NO_MATCH`), and enforces `STRONG_THEMATIC_MATCH` on modern institutional queries.
- `tests/phase10-benchmark.test.ts` (`1 / 1` passed): updated `BM_11` (`friends_ignoring`) to expect `NO_MATCH` consistent with strict Valmiki source grounding.
- `tests/phase_life_lesson-audit.test.ts` (`1 / 1` passed): enforces `0` generic template life lessons across all 97+ non-gap incidents.
- `tests/phase_remediation-semantic-gate.test.ts` (`4 / 4` passed): enforces false-match prevention, `INC_029` alignment (`2.100.23`), and `isGap` blocking.
