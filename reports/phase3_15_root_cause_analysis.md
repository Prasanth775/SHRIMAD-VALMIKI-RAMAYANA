# Phase 3.15 – Root Cause Analysis

## 1. Phase 3.14 Independent Audit Failures & Architectural Fixes

1. **Story-Relevance Failures Despite Authentic Shlokas (`INC_018`, `INC_021`, `EVT_BALA_002`, `INC_052`)**
   - **Root Cause:** Retrieval and classification allowed generic `general_life_confusion` or superficial keyword/principle matches to pass without verifying whether the incident's actual event and conflict aligned with the user's dilemma.
   - **Fix:** Created `lib/phase2/incident-evidence.ts` implementing `IncidentEvidenceModel` and `evaluateIncidentEvidenceGate()` across 6 non-compensatory dimensions (`situationAlignment`, `conflictAlignment`, `eventAlignment`, `characterActionAlignment`, `principleAlignment`, `shlokaAlignment`), wired into `lib/phase2/contextual-ranker.ts`. Blocked generic `general_life_confusion` matches lacking strong situation/conflict/principle alignment, and blocked domain-incompatible incidents (e.g., Lakshmana's exile devotion for betrayal; Sugriva-Vali / Vibhishana Sharanagati for peer career comparison; Valmiki's krauncha-bird episode for loneliness).

2. **Ordinary-Life Apparel / Shopping False Matches (`AUD314_MX019`: sneakers vs loafers)**
   - **Root Cause:** `HUMAN_LIFE_SIGNAL_REGEX` (`[\u0C00-\u0C7F]` and `"office"`/`"team"`) bypassed `OUT_OF_DOMAIN_PATTERNS`, and `OUT_OF_DOMAIN_PATTERNS` lacked general A-vs-B footwear/device/commute/food choice patterns.
   - **Fix:** Extended `checkOutOfDomain` in `lib/nlp/question-understanding.ts` to detect trivial everyday shopping/apparel/footwear/food/commute/entertainment choices before `HUMAN_LIFE_SIGNAL_REGEX` when no genuine emotional, ethical, or Ramayana distress signal is present.

3. **OOD & Unsupported-Source Failures (`2025 NBA Finals`, `Rama blesses the squirrel`, `Sita daughter of Ravana`)**
   - **Root Cause:** `"team"` in `HUMAN_LIFE_SIGNAL_REGEX` short-circuited `"Which team won the 2025 NBA Finals?"` before `OUT_OF_DOMAIN_PATTERNS` ran; `checkNotInValmikiSource` had overly narrow regexes for the squirrel folklore motif and `"daughter of Ravana"`.
   - **Fix:** Moved sports patterns before `HUMAN_LIFE_SIGNAL_REGEX` in `checkOutOfDomain` and broadened `checkNotInValmikiSource` for `/\bsquirrel\b/i` and `daughter of ravana`.

4. **Telugu Transliteration & Multilingual Recall (`"Colleagues andaru promotions..."`, `"takkuva chesi"`, `"chesina"` bug)**
   - **Root Cause:** `"chesina"` in `TELUGU_TRANSLIT_MAP` falsely injected `"stress burnout"` into Telugu sentences; `"t?hakkuva"` had an optional `t` instead of `th?akkuva`; `"promotions"` and `"theesukuntunnaru"` were not normalized.
   - **Fix:** Removed `"chesina"` from the burnout regex, fixed `th?akkuva\s+chesi`, and added generalized normalization for promotions, peer comparison, betrayal leaks, and Telugu study/focus phrases.

## 2. Remaining Phase 3.15 False Abstentions (15 / 360 = 4.2%)

- `P315_TT017` (`telugu_translit`, `discipline`, 5 cases): *"Daily morning routine follow avvalekapothunnanu, phone distraction ekkuva ayindi."* (`0.404 < 0.42`).
- `P315_MX017` (`mixed`, `discipline`, 5 cases): *"Night timetable vesukuntunnanu kani social media distraction valla focus miss avuthondi."* (`0.404 < 0.42`).
- `P315_MX018` (`mixed`, `forgiveness`, 5 cases): *"Past lo hurt chesina cousin sorry cheppina kshaminchalekapothunnanu."* (`0.331 < 0.42`).

All 15 abstained cleanly (`NO_MATCH`) with **0 FALSE_MATCH** and **0 PARTIAL_MATCH**, preserving the `0.42` threshold.
