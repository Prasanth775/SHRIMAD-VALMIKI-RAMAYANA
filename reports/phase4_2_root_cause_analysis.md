# Phase 4.2 – Root Cause Analysis of the 129 Semantic Failures
## SHRIMAD RAMAYANA GPT

## 1. Baseline Failure Summary

From `reports/phase4_1_semantic_source_results.json` and `reports/phase4_1_final_semantic_source_audit.md`:
- **Total Audited `GUIDANCE` Responses:** `566` (`561` non-follow-up + `5` follow-up)
- **Citations & Sanskrit Verse Grounding:** `566 / 566` (`100.0%`) verified against the 7 original Kanda JSON files
- **Follow-Up `GUIDANCE` Semantic Accuracy:** `5 / 5` (`100.0%`)
- **Non-Follow-Up `GUIDANCE` Semantic Failures:** **`129 / 561` (`22.99%`)** — all failing **Criterion 4** (incident genuinely relates to user's stated problem) and **Criterion 7** (no unrelated or loosely associated guidance).

---

## 2. Systemic Architectural Root Causes

Inspection of `lib/phase2/incident-evidence.ts`, `lib/phase2/contextual-ranker.ts`, `lib/phase2/relevance-analyzer.ts`, `lib/nlp/question-understanding.ts`, and `lib/phase2/incident-understanding.ts` revealed **four interacting architectural flaws**:

### Root Cause 1: `intentScore >= 0.45` Bypassed Non-Compensatory Evidence Checks
In `lib/phase2/incident-evidence.ts` (lines 101–128):
- `situationAlignment = Math.max(dim.situationSimilarity, intentScore * 0.85)`
- `conflictAlignment = Math.max(dim.contextSimilarity, dim.situationSimilarity * 0.75, intentScore * 0.70)`
- `eventAlignment = Math.max(dim.characterActionRelevance, dim.decisionSimilarity, intentScore * 0.75)`
- `if (eventAlignment < 0.14 && intentScore < 0.45)` and `if (principleAlignment < 0.16 && intentScore < 0.45)` **skipped** event and principle checks whenever `intentScore >= 0.45`.
- Similarly, `lib/phase2/contextual-ranker.ts` (lines 187–188) allowed `intentScore >= 0.45` to substitute for both `dim.situationSimilarity >= 0.28` and `dim.lifePrincipleRelevance >= 0.22`.
- **Effect:** Any candidate with a broad intent-profile match passed the 6-dimensional gate even when `dim.situationSimilarity` or `dim.lifePrincipleRelevance` was near zero.

### Root Cause 2: Concept Bleed from `SITUATION_CONCEPT_DEFAULTS`
In `lib/nlp/question-understanding.ts`, `SITUATION_CONCEPT_DEFAULTS` appended broad concept tokens (`perseverance`, `effort`, `hope`, `mental`, `strength`, `patience`, `duty`, `fear`) directly into `p.normalized` and `p.extractedKeywords`.
- **Effect:** Queries about **workplace insecurity / peer comparison** received `mental strength`, pulling `INC_010` (*Bala/Atibala*); queries about **financial debt** or **loneliness** received `perseverance`/`effort`/`hope`, pulling `INC_049` (*Hanuman's Search*).

### Root Cause 3: Over-Broad Metadata & Missing Conflict/Event Boundaries on Specific Incidents
- **`INC_050` (*Sugriva Corrects His Delay*, `4.30.1`):** Indexed with `relevantHumanSituation: "Coping with disappointment"` and generic keyword `"disappointment"`, causing it to match `grief_bereavement` (18x), `anger_injustice` (8x), `repeated_failure_perseverance` (4x), `job_rejection` (1x), and `exam_fear` (1x).
- **`INC_002` / `INC_049` (*Hanuman's Search & Dread*, `5.13.52`):** Generic `fear` / `despair` / `perseverance` tokens matched `loneliness_isolation` (17x), `financial_debt` (10x), and `workplace_insecurity` (3x) instead of actual isolation or livelihood duty.
- **`INC_010` (*Bala/Atibala*, `1.22.12`):** Generic `mental strength` / `discipline` tokens matched `workplace_insecurity` (10x) peer-promotion comparison queries.
- **`INC_011` (*Rama's Questions to Bharata*, `2.100.15`):** Generic `family` / `kutumbam` / `duty` nouns matched `grief_bereavement` (3x), `loneliness_isolation` (2x), `keeping_promises` (2x), `guilt_remorse` (2x), `burnout_exhaustion` (2x), and `self_doubt_impostor` (1x).
- **Other Unrelated Mappings:** `INC_005` (*Jatayu confronts Ravana*) matched `friendship_betrayal` and `self_doubt_impostor`; `INC_016` (*Sita insists on exile*) matched `father_child_conflict`; `INC_051` (*Sanjeevani*) matched `personal_discipline` (phone distraction); `INC_036` (*judicial restraint*) matched `conflicting_duties`; `INC_042` (*coronation composure*) matched `grief_bereavement`; `INC_021` (*Vibhishana asylum*) matched leaked family struggles; `EVT_BALA_002` (*Krauncha grief*) matched `forgiveness_reconciliation`.

### Root Cause 4: `characterActionAlignment` Unchecked & `decisionSimilarity` Artificial Floor
In `lib/phase2/relevance-analyzer.ts` (lines 607–615), `decisionSimilarity` and `consequenceSimilarity` had an artificial `0.2` floor (`Math.max(0.2, ...)`), and `evaluateIncidentEvidenceGate()` never enforced a minimum threshold on `characterActionAlignment`.

---

## 3. Remediation Strategy (Two-Stage Architecture)

1. **Stage 1 (Candidate Discovery):** Enhance `dynamic-retrieval.ts` with field-weighted BM25 + TF-IDF + character 4-gram scoring fused via **Reciprocal Rank Fusion (RRF)**, giving higher weight to `actualSituation` and `rootCause` than generic `keywords`.
2. **Stage 2 (Strict Non-Compensatory 6D Evidence Gate):**
   - Remove the `intentScore >= 0.45` bypasses in `incident-evidence.ts` and `contextual-ranker.ts`.
   - Remove the `0.2` artificial floor on `decisionSimilarity` / `consequenceSimilarity` when real overlap is absent.
   - Enforce **Conflict & Event Domain Compatibility** in `incident-evidence.ts` so incidents whose actual Valmiki Ramayana event/conflict belongs to a distinct domain (e.g., Sugriva's delay, Hanuman's search in Lanka, Bala/Atibala fatigue immunity, Jatayu's battle, Vibhishana's asylum, judicial extortion) are **rejected** when the user's actual situation/conflict is unrelated (e.g., bereavement, mortgage/hospital debt, loneliness, peer promotion comparison, phone distraction, co-founder betrayal).
   - Abstain cleanly (`NO_MATCH`) whenever no candidate passes all 6 non-compensatory dimensions.
