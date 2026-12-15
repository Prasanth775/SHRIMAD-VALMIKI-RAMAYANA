# Phase 3.5 – Independent Real-World Quality Audit Report

## Verdict: **REJECTED** (Do Not Start Phase 4)

> [!CAUTION]
> **Audit Verdict: REJECTED for Phase 4 authorization.**
> While source integrity (**100%** verified Shlokas), abstention (**100%** on 20 OOD/folklore/clarification tests), and existing automated regressions (**24/24 Vitest files, 452/452 tests**) all pass, the independent 105-question real-world evaluation achieved only **71.4% `FULL_PASS` (75 / 105)** (target: ≥ 95%) with **20 `FALSE_MATCH`es** and **10 `FALSE_ABSTENTION`s**, and follow-up accuracy was **90.0% (18 / 20)** (target: ≥ 95%).

---

## 1. Summary Counts (105 Answerable + 20 Abstention + 20 Follow-Ups)

| Metric | Count / Rate | Target | Status |
| --- | --- | --- | --- |
| **Total Questions Tested** | 105 answerable + 20 abstention + 20 follow-up = **145** | ≥ 100 answerable, ≥ 20 follow-up | Met |
| **`FULL_PASS` (Answerable)** | **75 / 105 (71.4%)** | ≥ 95% | **FAILED** |
| **`PARTIAL_PASS`** | **0** | — | — |
| **`FAIL`** (bad source/story/translation) | **0** | 0 | Met |
| **`FALSE_MATCH`** (unrelated incident returned) | **20 / 105 (19.0%)** | 0 | **FAILED** |
| **`FALSE_ABSTENTION`** (missed answerable) | **10 / 105 (9.5%)** | ≤ 5% | **FAILED** |
| **`CORRECT_ABSTENTION` (20 negative tests)** | **20 / 20 (100.0%)** | 100% | Met |
| **Follow-Up Accuracy (20 multi-turn)** | **18 / 20 (90.0%)** | ≥ 95% | **FAILED** |

---

## 2. Dimension-by-Dimension Scores

| Dimension | Accuracy % | Notes |
| --- | --- | --- |
| **Intent Understanding** | **100.0%** | 105/105 in-domain; no false OOD on real-world queries |
| **Incident Relevance** | **71.4%** | 20 `FALSE_MATCH` + 10 `FALSE_ABSTENTION` |
| **Story Accuracy** | **100.0%** | All 95 answered cases grounded in 7-Kanda narratives |
| **Shloka Existence** | **100.0%** | 95/95 exact Kanda-Sarga-Shloka verified in JSON |
| **Shloka-Story Alignment** | **78.9%** | 75/95 answered cases aligned with user problem |
| **Translation Accuracy** | **100.0%** | Verified English translations matched corpus |
| **Life Lesson Relevance** | **100.0%** | Grounded with explicit `separationNotice` |
| **Language Quality & IAST** | **100.0%** | Telugu summaries + deterministic IAST present |
| **Follow-Up Accuracy** | **90.0%** | 18/20 passed (`FU04`, `FU12` failed) |
| **Abstention Accuracy** | **100.0%** | 20/20 OOD, folklore, and clarification handled |

---

## 3. Failed Question IDs & Exact Reasons (`reports/phase3_5_answer_evaluation.json`)

### A. 20 `FALSE_MATCH` Cases (Unrelated Incident Returned)
- `Q015` (roommate mocked struggles) → `INC_035` (`3.37.2`, Maricha warning Ravana)
- `Q020` (co-founder diverted clients) → `INC_006` (`4.66.7`, Hanuman self-doubt)
- `Q033` (mixed: education loan EMI stress) → `INC_004` (`5.13.58`, Hanuman searching for Sita)
- `Q035` (telugu_translit: money troubles / peace) → `EVT_YUDDHA_074` (`6.74.32`, Indrajit's Brahmastra)
- `Q045` (telugu_translit: responsibility doubt) → `INC_011` (`2.100.15`, Rama's Rajadharma questions to Bharata)
- `Q048` (feel like a fraud vs colleagues) → `INC_024` (`3.46.32`, Sita in Ravana's custody)
- `Q049` (telugu_translit: lack courage for new role) → `INC_011` (`2.100.15`, Rajadharma)
- `Q051` (relatives taunting salary) → `INC_016` (`2.27.1`, Sita persuading Rama to share exile)
- `Q059` (telugu_translit: partner misunderstanding) → `INC_016` (`2.27.1`, Sita persuading Rama)
- `Q062` (partner apologized, hurt remains) → `INC_022` (`4.5.17`, Rama-Sugriva alliance)
- `Q064` (govt job vs ethical startup) → `EVT_BALA_042` (`1.42.13`, Bhagiratha's penance)
- `Q066` (telugu_translit: two hard paths) → `INC_006` (`4.66.7`, Hanuman self-doubt)
- `Q072` (undeserving colleague promoted) → `EVT_BALA_042` (`1.42.13`, Bhagiratha)
- `Q075` (mixed: social media jealousy) → `INC_026` (`7.49.1`, Valmiki sheltering Sita)
- `Q076` (salary comparison) → `INC_049` (`5.13.52`, Hanuman searching Lanka)
- `Q078` (60-hr burnout) → `EVT_BALA_042` (`1.42.13`, Bhagiratha)
- `Q081` (telugu_script: credit stealing) → `INC_009` (`1.26.25`, Rama fighting Tataka)
- `Q093` (worst-case family anxiety) → `INC_016` (`2.27.1`, Sita persuading Rama)
- `Q103` (mixed: procrastination) → `INC_019` (`2.19.22`, Rama accepting exile)
- `Q104` (arrogance after success) → `INC_009` (`1.26.25`, Rama fighting Tataka)

### B. 10 `FALSE_ABSTENTION` Cases (`NO_MATCH` on Answerable Questions)
- `Q021` (telugu_translit: friends looking down on me)
- `Q054` (mixed: client call harsh insult)
- `Q060` (telugu_script: clearing misunderstandings)
- `Q065` (sign incomplete compliance report)
- `Q071` (English: cousin's luxury home bitterness)
- `Q080` (telugu_translit: manager overwork pressure)
- `Q087` (telugu_translit: nobody to talk to / lonely)
- `Q100` (English: kept word on community project)
- `Q101` (telugu_translit: daily goal discipline)
- `Q102` (telugu_script: keeping one's word)

---

## 4. Phase 3 Implementation Audit Findings (Section 3)

1. **`lib/phase3/response-validator.ts` (Structural vs Semantic):** `validatePhase3Response()` validates **structural and source-existence invariants** (`relevanceClassification !== "UNRELATED"`, `verificationStatus`, `verifyShlokaInSevenKandas`, non-empty `englishMeaning` / `completeRelevantStory` / `finalGuidance`, and `teluguSummary`). It **does NOT independently verify semantic alignment** between `whatSystemUnderstood` and `relevantIncidents`, which is why the 20 `FALSE_MATCH` cases above passed `validationReport.passed = true`!
2. **IAST (`lib/phase3/iast.ts`):** `devanagariToIAST()` accurately converts Devanagari vowels, consonants, matras, virama conjuncts, anusvara (`ṃ`), visarga (`ḥ`), and dandas (`|`, `||`) across all 95 answered cases (**100%**).
3. **Hardcoding Inspection:** **Zero** hardcoded question-to-incident mappings or test-ID exceptions exist in `lib/phase3/`.
4. **Follow-Up Audit (`reports/phase3_5_followup_audit.json`):** **18 / 20 (90.0%)** passed.
   - `FU04` (`"Give me another relevant Ramayana incident."`): **FAILED** — `detectFollowUpIntent()` missed `"another relevant Ramayana incident"` because `"ramayana"` appeared between `"relevant"` and `"incident"`, causing it to fall through to `NO_MATCH`.
   - `FU12` (`"Is there another example?"`): Returned `another_incident_unavailable` because `baseB` only had 1 incident above threshold (honest abstention, though counted against `"another_incident"`).

---

## 5. Regression & SHA-256 Integrity (`reports/phase3_5_regression_report.json`)

- **`npx vitest run`:** **24 / 24 test files passed**, **452 / 452 tests passed**.
- **`npx tsc --noEmit`:** **0 errors**.
- **`npm run build`:** **Succeeded** (`✓ Compiled successfully`, `✓ Generating static pages (6/6)`).
- **Seven-Kanda JSON SHA-256 Hashes:** All 7 files in `data/ValmikiRamayana/` match the original baseline unchanged.

---

## 6. Remaining Risks & Why Phase 4 Must Wait

1. **Structural-only validation in `response-validator.ts`:** Needs genuine semantic-alignment checks between `whatSystemUnderstood` / `situationType` and the selected incident's theme before display so `FALSE_MATCH`es like `Q015`, `Q020`, `Q075`, `Q081`, `Q104` are rejected.
2. **Lexical/transliteration gaps causing `10 FALSE_ABSTENTION`s** and **`PARTIAL_MATCH` fallbacks** on novel real-world paraphrases (`EVT_BALA_042`, `INC_016`, `INC_009`, `INC_011`).
3. **Follow-up regex gap (`FU04`)** allowing `"ramayana"` between `"relevant"` and `"incident"`.
