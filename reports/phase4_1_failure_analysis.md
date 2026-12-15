# Phase 4.1 – Independent Audit Run 1 Failure Analysis
## SHRIMAD RAMAYANA GPT

## 1. Run 1 Summary (Verdict: REJECTED)

Run 1 was executed on a fresh, independently labelled dataset of **800 cases** (`125` English, `125` Telugu Script, `125` Telugu Transliteration, `125` Mixed, `100` OOD, `50` Ordinary-Life, `50` Follow-Up, `50` Complex Multi-Sentence, `50` Ambiguous/Implicit) plus a **200-case directional-negation stress dataset**.

Raw output is preserved in `reports/phase4_1_audit_run1_raw.json`.

| Metric | Run 1 Result | Required Gate | Status |
| --- | --- | --- | --- |
| Answerable Coverage (Overall) | `75.83%` (`436/575`) | `>= 95%` | **FAILED** |
| English Coverage | `78.40%` (`98/125`) | `>= 95%` | **FAILED** |
| Telugu Script Coverage | `80.80%` (`101/125`) | `>= 95%` | **FAILED** |
| Telugu Transliteration Coverage | `55.20%` (`69/125`) | `>= 95%` | **FAILED** |
| Mixed Coverage | `77.60%` (`97/125`) | `>= 95%` | **FAILED** |
| OOD Abstention | `89.00%` (`89/100`, 10 false matches + 1 crash) | `100%` | **FAILED** |
| Ordinary-Life Abstention | `100.00%` (`50/50`) | `100%` | PASSED |
| Follow-Up Understanding | `100.00%` (`50/50`) | `>= 95%` | PASSED |
| Directional Negation (200 stress) | `47.00%` (`94/200`) | `>= 98%` | **FAILED** |
| Language Detection | `78.88%` (`631/800`) | `>= 95%` | **FAILED** |
| Intent Extraction | `80.75%` (`646/800`) | `>= 95%` | **FAILED** |
| Emotion Recognition | `39.48%` | `>= 95%` | **FAILED** |
| Situation Extraction | `70.26%` | `>= 95%` | **FAILED** |
| Coreference Resolution | `96.00%` (`48/50`) | `>= 95%` | PASSED |

## 2. Classified Failures & Root Causes

### 2.1 Runtime Crash (Prototype Lookup Error)
- **Example:** `AUD41_OOD011` (`"Which F1 team won the constructors title in 2024?"`)
- **Actual Output:** `TypeError: Spread syntax requires ...iterable[Symbol.iterator] to be a function` at `lib/phase2/relevance-analyzer.ts:108`
- **Root Cause:** `contentTokens()` stems `"constructors"` -> `"constructor"` and looks up `SEMANTIC_SYNONYMS["constructor"]`, which resolves to `Object.prototype.constructor` (a function) rather than an array.
- **Generalized Correction:** Guard `SEMANTIC_SYNONYMS` lookups with `Object.prototype.hasOwnProperty.call(SEMANTIC_SYNONYMS, t)` (or `Object.create(null)` / `Map`).
- **Regression Risk:** None; purely prevents prototype-property crashes.

### 2.2 OOD False Matches & Intent Leakage (`10` false matches)
- **Examples:**
  - Sports: `AUD41_OOD003` (`"How many wickets did Bumrah take in the Perth Test?"` -> `INC_010`), `AUD41_OOD005` (`"Who holds the current men's 100m world record?"` -> `INC_035`), `AUD41_OOD006` (`"2024 ఒలింపిక్స్‌లో భారత్ ఎన్ని పతకాలు గెలుచుకుంది?"` -> `INC_011`).
  - Technical / Software: `AUD41_OOD032` (`PostgreSQL B-tree and GIN indexes`), `AUD41_OOD047` (`TCP and UDP`), `AUD41_OOD055` (`package manager resolve peer dependency conflicts`), `AUD41_OOD080` (`Angular dependency injection hierarchy` with `"manager's responsibility"`).
  - Civics / Media / Gaming: `AUD41_OOD074` (`భారత రాజ్యాంగం`), `AUD41_OOD099` (`Fear Effect PS1 walkthrough`), `AUD41_OOD100` (`Anger Management 2003 movie cast and box office`).
- **Root Cause:** OOD pattern lists in `lib/nlp/question-understanding.ts` lacked general technical/software/database/network/gaming/movie/civics/sports signals, and `HUMAN_LIFE_SIGNAL_REGEX` matched generic words like `manager`, `responsibility`, `fear`, `anger`, `conflict` even in non-human technical/entertainment contexts.
- **Generalized Correction:** Prioritize non-human technical/sports/gaming/movie/civics context detection before `HUMAN_LIFE_SIGNAL_REGEX` override, and expand general domain-exclusion patterns.

### 2.3 Directional Negation & Subject-Object Role Failures (`106/200` failed)
- **Examples:**
  - `NEG41_042`: `"I don't feel confident leading this team."` -> classified as `user_to_other` (`object: "confident"`) instead of `self_state`.
  - `NEG41_043`: `"I am unable to focus on my exam preparation."` -> `isNegated: false`.
  - `NEG41_044`: `"I cannot stop worrying about mounting debt."` -> `isNegated: false`.
  - `NEG41_062`: `"నేను నా సహోద్యోగిని ఇకపై నమ్మను."` -> `isNegated: false`.
  - `NEG41_063`: `"నేను మా తమ్ముడిని ఎప్పుడూ ద్వేషించను."` -> `isNegated: false`.
- **Root Cause:**
  1. English `detectNegationPhase4` treated copular/mental-state verbs (`feel`, `know how`, `able`, `stay`, `stop`, `let go`) as transitive `user_to_other` actions or missed `cannot`/`unable` without `do not`.
  2. Telugu script/transliteration negation relied on a small list of explicit verb stems rather than generalized Telugu negative verbal morphology (`-ను`/`-anu`, `-లేదు`/`-ledu`/`-ledhu`, `-లేకపోతున్నాను`/`-lekapothunnanu`, `-కూడదు`/`-kudadhu`, `రావడం లేదు`/`ravatledhu`).
- **Generalized Correction:** Implement morphological suffix rules for Telugu script & transliteration negative verbs, distinguish mental/emotional `self_state` predicates from interpersonal `user_to_other` / `other_to_user` verbs, and handle `cannot`/`unable`/`not able`/`never` uniformly.

### 2.4 Language Detection Misclassifications (`169/800` failed)
- **Examples:**
  - `AUD41_TT007`: `"Entha prayathninchina job dorakatledu..."` -> `english` instead of `telugu_transliteration`.
  - `AUD41_M001`: `"Tomorrow medical board exam undi, fear valla notes chusthe blank avuthunna."` -> `telugu_transliteration` instead of `mixed`.
- **Root Cause:** `detectLanguage()` in `lib/nlp/question-understanding.ts` used a narrow set of Telugu transliteration particles to trigger `"telugu_transliteration"` and lacked an English-token-ratio check to separate pure `"telugu_transliteration"` from `"mixed"` (Telugu translit + English).
- **Generalized Correction:** Use morphological Telugu transliteration endings (`-tunnanu`, `-thunnanu`, `-ledhu`, `-ledu`, `-poyanu`, `-sanu`, `-valla`, `-gurinchi`, `-lo`, `-ki`, `-ni`, `-tho`, etc.) alongside an English lexical ratio check to cleanly distinguish `english`, `telugu_transliteration`, and `mixed`.

### 2.5 Emotion, Situation Extraction & Cross-Lingual Retrieval Gaps
- **Root Cause:**
  1. `extractFineEmotionsPhase4()` did not infer emotions from common idiomatic/situational phrasing (`chest tightens`, `freeze up`, `defeated`, `zero callbacks`, `never acknowledges`, `took credit`, `backdate`) or from Telugu script/translit emotion stems.
  2. `situationType` patterns and `TELUGU_TRANSLIT_MAP` / `TELUGU_SCRIPT_MAP` missed common natural phrasings across English, Telugu script, and Telugu transliteration, causing queries to fall back to `general_life_confusion` and fail the Phase 3.15 evidence gate (`NO_MATCH` false abstentions).
- **Generalized Correction:** Align `extractFineEmotionsPhase4()` with normalized semantic concepts and situation context, expand Telugu script/translit morphological mappings, and add generalized situation patterns without any question-to-incident hardcoding.
