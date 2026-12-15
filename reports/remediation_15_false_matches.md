# Remediation of 15 False / Weak GUIDANCE Matches
**Shrimad Ramayana GPT – Phase A & B Remediation**

---

## 1. Generalized Root Causes Identified

1. **Unmapped `EVT_*` & `INC_*` Bypass in `lib/phase2/incident-evidence.ts`:**
   - `INCIDENT_COMPATIBLE_SITUATIONS` only checked `if (allowedSituations && ...)`. Any incident not in the map (e.g., `EVT_UTTARA_016` Ravana uprooting Kailash, `INC_007` Rama hesitating to slay Tataka) bypassed the compatibility gate completely.
2. **Over-Broad Situation Compatibility Entries in `lib/phase2/incident-evidence.ts`:**
   - `INC_026` (Valmiki sheltering Sita) included `forgiveness_reconciliation`, causing friend-betrayal/forgiveness queries (`TL05`, `MX06`) to match sanctuary.
   - `INC_042` (Rama's coronation composure) included `forgiveness_reconciliation`, causing `TL09` (shelter/forgiveness) to match coronation composure.
   - `INC_060` (King Nriga's unintended karmic error) included `ethical_dilemma`, causing `TE12` (confronting a corrupt superior) to match.
3. **Situation Classification Ordering & Telugu Vocabulary Gaps in `lib/nlp/question-understanding.ts`:**
   - `grief_bereavement` ran before `self_doubt_impostor` and lacked exclusions for `ఒంటరితనం` (`TE11`) and `సందేహం` (`TE07`), routing Telugu self-doubt/loneliness into `grief_bereavement` → `EVT_BALA_002` (Krauncha bird).
   - `TE12` (*"తప్పు చేస్తున్న అధికారికి నిజం చెప్పాలా..."*) fell into `guilt_remorse` instead of `ethical_dilemma`.
   - `FER03` (*"face a powerful opponent alone"*) fell into `loneliness_isolation` → `INC_026`.

---

## 2. Generalized Corrections Implemented

- **`lib/phase2/incident-evidence.ts`:**
  - Added `INC_007` (`["ethical_dilemma", "moral_duty_fortitude", "decision_dilemma"]`), `EVT_UTTARA_016` (`["ego_arrogance"]`), `INC_015`, and `INC_023` to `INCIDENT_COMPATIBLE_SITUATIONS`.
  - Added a strict fallback gate for any unmapped `EVT_*` comprehensive event requiring `dim.situationSimilarity >= 0.45 && dim.contextSimilarity >= 0.35`.
  - Tightened `INC_026` (removed `forgiveness_reconciliation`), `INC_042` (removed `forgiveness_reconciliation`), and `INC_060` (kept `["guilt_remorse"]` only).
- **`lib/nlp/question-understanding.ts`:**
  - Moved `self_doubt_impostor` before `grief_bereavement` and excluded `ఒంటరితనం` / `lonely` from `grief_bereavement`.
  - Added Telugu wrongdoing-authority (`తప్పు చేస్తున్న ... అధికారి/నిజం`) to `ethical_dilemma`, `ఒంటరితనం` to `loneliness_isolation`, and `face a powerful opponent` to `general_fear`.
- **Reproducing Regression Test:** `tests/phase_remediation-semantic-gate.test.ts` (4/4 passing after fix; failed on `EVT_BALA_002` prior to final `TE07`/`TE11` ordering fix).
