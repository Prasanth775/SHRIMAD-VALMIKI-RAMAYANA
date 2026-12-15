# Phase 3.16 – Root-Cause Analysis: OOD Classification Priority & Context Separation

## 1. Root Cause of Both Phase 3.15 Independent Audit Failures

1. **Failure 1 — Sports Query (`"Which team won the 2025 Super Bowl?"` → `GUIDANCE – INC_036`)**
   - In `lib/nlp/question-understanding.ts`, `HUMAN_LIFE_SIGNAL_REGEX` includes standalone role/group nouns such as `team`, `family`, `parents`, `friend`, `manager`, `boss`.
   - In `checkOutOfDomain()`, `HUMAN_LIFE_SIGNAL_REGEX.test(clean)` returns `false` (in-domain) **before** `GENERAL_TRIVIA_OOD_REGEX` and `OUT_OF_DOMAIN_PATTERNS` are evaluated.
   - Because `"super bowl"` was absent from the pre-signal strict OOD block and `"team"` matched `HUMAN_LIFE_SIGNAL_REGEX`, `checkOutOfDomain()` exited early with `false`, allowing the query to reach Ramayana retrieval (`INC_036`).

2. **Failure 2 — Travel Itinerary (`"Plan a 5-day family itinerary for Munnar and Alleppey."` → `GUIDANCE – INC_016`)**
   - Travel/itinerary patterns (`itinerary`, `best \d+-day trip`) were only in `OUT_OF_DOMAIN_PATTERNS`, which runs **after** `HUMAN_LIFE_SIGNAL_REGEX`.
   - The word `"family"` matched `HUMAN_LIFE_SIGNAL_REGEX`, short-circuiting `checkOutOfDomain()` before `itinerary` could be detected.

## 2. Broader Classification-Order & Context-Separation Issues Discovered

1. **Standalone Nouns Acting as Human-Life Proof:** Generic words (`team`, `family`, `work`, `job`, `responsibility`) and the blanket `[\u0C00-\u0C7F]` Telugu Unicode range in `HUMAN_LIFE_SIGNAL_REGEX` overrode sports-result, travel-planning, and ordinary shopping intents.
2. **Telugu Transliteration / Script OOD Bypass:** Queries like `"Super Bowl lo ye team gelichindi?"` or `"Munnar ki 5 days family trip plan cheyyi."` bypassed OOD detection because Telugu/mixed sports-result (`gelichindi`, `score`) and trip-planning (`trip plan cheyyi`, `ట్రిప్ ప్లాన్`) patterns were not evaluated with contextual precedence.
3. **Need for Distress-vs-OOD Separation:** A sports-participation bullying query (*"My sports team members are bullying me."*) MUST remain in-domain as a human-life problem, while a sports-result query (*"Which team won the Super Bowl?"*) MUST be rejected as Sports OOD.

## 3. Planned Classification Precedence (Before Retrieval)

1. Detect **genuine human-life distress/conflict/ethics/emotion/Ramayana signals** (explicit emotional distress, relational conflict, bullying, disrespect, ethical coercion, hardship, or epic characters/teachings — never bare `"team"`, `"family"`, `"work"`, `"job"`, or bare Telugu script).
2. Detect **unsupported domain intents** (sports results/scores/tournaments, travel/itinerary/trip planning, coding/STEM/finance/medical dosage/recipes/tax/hardware, ordinary shopping/food/entertainment/commute choices) across English, Telugu script, Telugu transliteration, and mixed queries. If an unsupported domain intent is present **without** a genuine distress/conflict/Ramayana signal, return `OUT_OF_DOMAIN` (`NO_MATCH`).
3. Detect **unsupported Ramayana folklore / non-Valmiki sources** (`checkNotInValmikiSource()`).
4. Detect **ambiguity / underspecified queries** (`checkAmbiguous()`).
5. Only after passing all 4 gates, execute Seven-Kanda retrieval and the **unchanged Phase 3.15 6-dimension evidence gate** (`0.42` threshold).
