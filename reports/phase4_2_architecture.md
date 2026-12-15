# Phase 4.2 – Two-Stage Architecture Specification
## SHRIMAD RAMAYANA GPT

## 1. Two-Stage Decision Pipeline

### Stage 1 – Candidate Discovery (`lib/nlp/question-understanding.ts`, `lib/phase2/dynamic-retrieval.ts`)
1. **Multilingual Input Processing:** ICU/Unicode NFC normalization, language detection (`english`, `telugu_script`, `telugu_transliteration`, `mixed`), sentence segmentation, Telugu suffix/morphology handling, POS/NER role tagging, coreference resolution, and directional negation (`phase4-pipeline.ts`).
2. **Generalized Situation & Conflict Extraction:** Extracts `mainIntent`, `actualProblem`, `situationType`, `peopleInvolved`, `userActions`, `othersActions`, `rootCause`, `expectedOutcome`, `emotionalState`, and `temporalContext` across English, Telugu script, Telugu transliteration, and mixed queries.
3. **Non-RAG Multi-Signal Retrieval & RRF Fusion:**
   - **BM25** + **TF-IDF** + **Word N-grams (2-grams)** + **Character 4-grams** + **Field-Weighted Situation/Root-Cause Scoring** + **Verified Concept Expansion** + **Contextual Features** across all 7 Valmiki Ramayana Kandas.
   - Ranks fused via **Reciprocal Rank Fusion (RRF, `k = 60`)** and deduplicated by `incidentId`.
   - Stage 1 generates candidate incidents only; it **never** approves a final answer.

### Stage 2 – Strict Non-Compensatory Evidence Validation (`lib/phase2/incident-evidence.ts`, `lib/phase2/contextual-ranker.ts`, `lib/phase3/response-validator.ts`)
1. **Six-Dimensional Evidence Gate (`evaluateIncidentEvidenceGate`):**
   - Evaluates Situation Alignment, Conflict Alignment, Event Alignment, Character Action Alignment, Principle Alignment, and Shloka Alignment independently.
   - Caps `intentScore` influence so broad intent overlap cannot mask near-zero situational similarity.
   - Enforces the **Generalized Positive Event/Conflict Compatibility Gate** (`INCIDENT_COMPATIBLE_SITUATIONS`) grounded in each verified incident's actual Valmiki Ramayana event and conflict.
2. **Contradiction & Threshold Check:** Rejects contradictions (`contradictionPenalty >= 0.45`), `PARTIAL_MATCH`, `general_life_confusion` fallback guesses, and scores below `0.42`.
3. **Source Verification & Response Generation:** Verifies Kanda/Sarga/Shloka and Devanagari text directly against `data/ValmikiRamayana/1_balakanda.json`–`7_uttarakanda.json`. If any essential condition fails, returns `NO_MATCH`.

---

## 2. Files Modified in Phase 4.2

| File | Responsibility |
| --- | --- |
| `lib/phase2/dynamic-retrieval.ts` | Added field-weighted situation/root-cause scoring, character 4-gram similarity, and Reciprocal Rank Fusion (RRF) tie-breaking in Stage 1 candidate discovery. |
| `lib/phase2/incident-evidence.ts` | Bounded `intentScore` influence, implemented Positive Event/Conflict Compatibility Gate (`INCIDENT_COMPATIBLE_SITUATIONS`), and fixed `valmiki` regex collision that blocked `INC_026`. |
| `lib/phase2/contextual-ranker.ts` | Enforced strict non-compensatory `STRONG_THEMATIC_MATCH` thresholds and prevented `general_life_confusion` from receiving `STRONG_THEMATIC_MATCH`. |
| `lib/nlp/question-understanding.ts` | Refined `SITUATION_CONCEPT_DEFAULTS` (preventing concept bleed for `workplace_insecurity`, `loneliness_isolation`, `grief_bereavement`, `financial_debt`, `father_child_conflict`, `relationship_misunderstanding`), and expanded Telugu/mixed situation patterns. |
