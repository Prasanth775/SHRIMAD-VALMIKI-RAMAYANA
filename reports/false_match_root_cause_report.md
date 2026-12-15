# False Match Root Cause Report
**Shrimad Valmiki Ramayana GPT**

---

## 1. Historical & Newly Caught False Matches Resolved
1. **`FR06` (*"Friends are ignoring my messages..."*) → `INC_069 (5.11.1)`:**
   - **Root Cause:** `INC_069` was missing from `INCIDENT_COMPATIBLE_SITUATIONS` and the unmapped-incident fallback gate only checked `EVT_*` IDs.
   - **Fix:** Mapped `INC_044/061/062/065/067/069` in `lib/phase2/incident-evidence.ts` and generalized the unmapped-incident gate to all unmapped `INC_*` IDs.
2. **`NU49` (*"What is the current interest rate for home loans?"*) → `INC_011 (2.100.15)`:**
   - **Root Cause:** `"loan"` triggered `financial_debt` without catching banking/interest-rate OOD queries.
   - **Fix:** Added banking/loan-rate OOD patterns in `lib/nlp/question-understanding.ts` (avoiding `"EMI"` alone so `"Education loan EMI"` financial-stress queries remain in-domain).
3. **`STRONG_THEMATIC_MATCH` Exposure on Modern Institutional Queries:**
   - **Root Cause:** Previously `POST /api/ask` and `Phase3AnswerView.tsx` displayed `STRONG_THEMATIC_MATCH` alongside `DIRECT_MATCH`.
   - **Fix:** Implemented `evaluateExactMatchGate` (`lib/phase3/exact-match-gate.ts`) in `app/api/ask/route.ts` and updated `components/Phase3AnswerView.tsx` so only `EXACT_MATCH` is displayed as verified guidance (`0` false `EXACT_MATCH` in `reports/exact_match_independent_evaluation.json`).
