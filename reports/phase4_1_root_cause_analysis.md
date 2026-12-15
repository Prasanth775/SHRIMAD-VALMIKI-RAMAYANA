# Phase 4.1 – Root-Cause Analysis

## 1. Directional Negation Failure (`66.7%` vs `>= 98%` Required)

- **Audit Test Cases:**
  1. `"Nenu atanini respect cheyyanu."`
     - **Expected:** `isNegated: true`, `direction: "user_to_other"`, `subject: "nenu"`, `object: "atanini"`, `action: "respect"`
     - **Actual:** `isNegated: false`, `direction: "none"`
  2. `"Atanu nannu respect cheyyatledu."`
     - **Expected:** `isNegated: true`, `direction: "other_to_user"`, `subject: "atanu"`, `object: "nannu"`, `action: "respect"`
     - **Actual:** `isNegated: false`, `direction: "none"`
- **Root Cause:** `detectNegationPhase4()` in `lib/nlp/phase4-pipeline.ts` only implemented directional subject-object rules for English (`I do not <verb> him`, `He does not <verb> me`, `I am not getting <noun>`). For Telugu transliteration, it only matched separated `<word> ledhu/ledu/lenu` forms, missing inflectional negative verb suffixes (`cheyyanu`, `cheyyatledu`, `cheyyaledu`, `cheyyakudadhu`, `inchanu`, `inchaledu`, `matladatledu`, `pattinchukovatledu`, `gauravinchadam ledu`) and Telugu SOV subject-object pronoun roles (`nenu ... atanini/aameni` vs `atanu/aame ... nannu`).
- **Affected Component:** `detectNegationPhase4()` and `analyzeDependencyAndSituationPhase4()` in `lib/nlp/phase4-pipeline.ts`.
- **Proposed General Solution:** Implement a generalized Telugu SOV + English SVO grammatical subject-object-action-negation parser that extracts `(subject, object, action, negativeMorphology, direction)` across English, Telugu script, Telugu transliteration, and mixed queries.
- **Regression Risks:** Must not misclassify positive Telugu past/present verbs (`avamaninchadu`, `respect chesadu`) as negated, and must preserve existing English directional negation and `"confidence ledhu"` affirmative lack-of-confidence behavior.

## 2. Pure-English Misclassified as Mixed Language (`AUD4_E007`)

- **Audit Test ID & Question:** `AUD4_E007` — *"I declined an overseas promotion so I could stay and care for my elderly father."*
- **Expected NLP Output:** `language: "english"`
- **Actual NLP Output:** `language: "mixed"`
- **Root Cause:** `detectLanguage()` in `lib/nlp/question-understanding.ts` checked `TELUGU_TRANSLIT_MAP.some(([regex]) => regex.test(text))`. Because `TELUGU_TRANSLIT_MAP` includes English loanwords (`promotions?`, `discipline`, `goals?`, `routine`, `timetable`, `packages?`) for semantic normalization, `"promotion"` triggered `translitMatches = true` even when `teluguParticleCount === 0`, causing `englishContentWords >= 2 && teluguParticleCount <= 4` to return `"mixed"`.
- **Affected Component:** `detectLanguage()` in `lib/nlp/question-understanding.ts`.
- **Proposed General Solution:** Require genuine Telugu-phonetic tokens (`teluguParticleCount >= 1` or pure Telugu translit stems, excluding English words) to enter the `telugu_transliteration` / `mixed` branch.
- **Regression Risks:** None on Telugu transliteration or mixed queries if `teluguParticleRegex` covers Telugu function/verb/noun stems comprehensively.

## 3. Situation Extraction & Answerable Coverage (`93.8%` vs `>= 95%` Required; `6.3%` False Abstentions)

- **Audit Test IDs & Questions:**
  1. `AUD4_E019`: *"An old friend apologized for slandering me years ago, yet bitterness lingers."* → `NO_MATCH` (`general_life_confusion`)
  2. `AUD4_TS016`: *"నా స్నేహితులంతా ఉన్నత స్థానాల్లో స్థిరపడ్డారు, నేను మాత్రం వెనుకబడిపోయాను."* → `NO_MATCH`
  3. `AUD4_TS020`: *"నా కష్టానికి గుర్తింపు రావడం లేదు, అందరి ముందు చులకన చేస్తున్నారు."* → `NO_MATCH`
- **Root Cause:**
  - `AUD4_E019`: `forgiveness_reconciliation` checked `resentment lingers`, missing `"bitterness lingers"` / `"lingering bitterness"`, causing it to fall back to `general_life_confusion` and get rejected by the Phase 3.15 evidence gate.
  - `AUD4_TS016`: `"ఉన్నత స్థానాల్లో స్థిరపడ్డారు"` ("settled in high positions") lacked generalized Telugu script normalization to `career comparison settled high positions`, allowing `INC_021`/`INC_025` or sub-`0.42` scoring.
  - `AUD4_TS020`: `"నా కష్టానికి"` ("for my hard work") + `"చులకన చేస్తున్నారు"` ("belittling") lacked generalized Telugu root normalization for `work effort` + `public humiliation` and lacked `anger_injustice` / `anger_disrespect` alignment above `0.42`.
- **Affected Component:** `lib/nlp/question-understanding.ts` (Telugu script/English morphological & semantic normalization) and `lib/nlp/phase4-pipeline.ts` (situation representation).
- **Proposed General Solution:** Add generalized morphological/semantic normalization for Telugu script career-comparison/belittling/effort stems and lingering-resentment/bitterness expressions without hardcoding individual questions or lowering the `0.42` threshold.
- **Regression Risks:** Must preserve 100% OOD abstention, 0 false matches, and the Phase 3.15 6-dimension evidence gate.
