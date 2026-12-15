# Phase 3.8 – Root Cause Analysis (Pre-Implementation)

## 1. Why `FULL_PASS` Was 52.0% and `PARTIAL_MATCH` Was 35.3% in Phase 3.7

Diagnostic inspection of `phase3_7_answer_evaluation.json` against `contextual-ranker.ts` and `question-understanding.ts` revealed the primary architectural bottleneck:

1. **`general_life_confusion` Fallbacks Suppressing `STRONG_THEMATIC_MATCH`:**
   - In `contextual-ranker.ts`, `hasSpecificSituation = understanding.situationType !== "general_life_confusion"` blocks `STRONG_THEMATIC_MATCH` whenever `situationType` falls back to `general_life_confusion`.
   - Even when a candidate achieved `situationSimilarity = 1.00`, `lifePrincipleRelevance = 1.00`, `characterActionRelevance = 1.00`, and `contextualScore = 0.5079` (e.g., `V008`), it was downgraded to `PARTIAL_MATCH` solely because `question-understanding.ts` lacked general patterns for `"disabled father"`, `"aging mother"`, `"daily arguments"`, `"slanders"`, `"belittled"`, `"not smart enough"`, `"conflicting obligations"`, or `"final-round rejections"`.
2. **Context-Destroying Phrase Expansion (Fix B / `V066`):**
   - In `TELUGU_SCRIPT_MAP`, `ఆఫీసు[\u0C00-\u0C7F]*` ("office") was bundled into the same regex as `మీటింగ్|మాట్లాడాలి|కంగారు` and expanded to `"office meeting presentation speaking fear anxiety"`. Consequently, `"ఆఫీసులో నా కష్టానికి గుర్తింపు రావడం లేదు"` (workplace recognition) was corrupted into `presentation_fear` and matched `INC_002` (`5.13.52`) as a `STRONG_THEMATIC_MATCH`.
3. **Situation Misclassification (`V006`, `V077`):**
   - In `V006` (`"terrified of making mistakes"` at a new job), `"mistakes"` triggered `guilt_remorse` instead of `new_office_anxiety` / `general_fear`.
   - In `V077` (`"Moodu sarlu try chesina exam pass kaledhu, malli chadavalante bhayam"`), `exam_fear` matched `INC_010` (`1.22.12`, immunity to physical fatigue) rather than perseverance after repeated failure (`1.42.13` / `5.13.52`).

## 2. Why the 7 `FALSE_ABSTENTION`s Occurred

- `V004` (`"final-round rejections"`): plural `rejections` missed singular `rejected|rejection` in `situationType`, falling to `general_life_confusion` and `contextualScore = 0.1955 < 0.22`.
- `V020` (`"not smart enough"`): missed `self_doubt_impostor` (`contextualScore = 0.1858 < 0.22`).
- `V025` (`"conflicting obligations: attending my sick child"`): missed `conflicting_duties` (`contextualScore = 0.1943 < 0.22`).
- `V033` (`"terrify me about whether my skills will stay relevant"`): missed `general_fear` (`terrify` vs `terrifies|terrified`).
- `V103` & `V149` (`"gurthinchatledhu"` / `"recognize cheyatledhu"`): `INC_036`/`INC_031` scored `0.2006`, just under `0.22`, due to sparse token overlap between Telugu translit and `WORKPLACE_CONFLICT` incidents.
- `V108` (`"ekkuva aalochisthunnanu, mind calm ga ledhu"`): `overthinking_anxiety` lacked retrieval concepts connecting `"calm"` / `"overthinking"` to `INC_010` / `INC_008`.

## 3. Why `NEG02` (`"Why does React useMemo recompute on every render?"`) Missed OOD

- `OUT_OF_DOMAIN_PATTERNS` and `checkOutOfDomain()` scoped `react` to `react(?:\.?js|\s+(?:component|hook|state|props|router|dom|native))`, omitting React hooks (`useMemo`, `useState`, `useEffect`, `useCallback`, `useRef`, `useContext`, `useReducer`) and rendering terms (`re-?render`, `jsx`, `tsx`).

## 4. Planned Phase 3.8 Corrections

1. **Fix `TELUGU_SCRIPT_MAP` & `TELUGU_TRANSLIT_MAP` (Context-Preserving Normalization):** Separate `ఆఫీసు[\u0C00-\u0C7F]*` (`"office workplace"`) from `మీటింగ్|మాట్లాడాలి|కంగారు` (`"meeting speaking fear"`).
2. **Fix Structured Intent & `situationType` Disambiguation:** Distinguish `new_office_anxiety` from `guilt_remorse` (`making mistakes` vs `past mistake`), `repeated_failure_perseverance` from `exam_fear` (`pass kaledhu` / `failed twice`), and cover `family_duty`, `conflicting_duties`, `self_doubt_impostor`, `job_rejection`, `anger_disrespect`, `friendship_betrayal`, and `general_fear` (`terrify`).
3. **Fix OOD Detection (`NEG02` & General Software Engineering):** Add React hooks (`useMemo|useState|useEffect|...`), Java/Python/SQL/API/compiler/rendering technical context without false-positiving on real-world life questions.
4. **Fix Retrieval & Semantic Validation (`response-validator.ts`, `relevance-analyzer.ts`, `contextual-ranker.ts`, `dynamic-retrieval.ts`):** Ensure `STRONG_RELEVANCE` vs `PARTIAL_RELEVANCE` vs `INSUFFICIENT_EVIDENCE` vs `UNRELATED` are cleanly evaluated and `overthinking_anxiety` / `workplace_recognition` retrieve the genuinely relevant incidents.
