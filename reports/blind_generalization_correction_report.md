# Blind Generalization and Semantic Accuracy Correction Report

**Date:** 2026-12-03  
**Default Pipeline:** Non-embedding Deep Search (`enableDeepSearch: true`, `disableEmbeddings: true`, `useDenseE5: false`)  
**Completion Status:** **Significant generalization & full regression improvement achieved; 100% blind accuracy NOT yet achieved (honest remaining gaps documented below).**

---

## 1. Failure-by-Failure Root-Cause Analysis (240-Q Development Audit)

Inspecting `reports/final_locked_blind_240_eval.json` (now development data) and the two previously failing Vitest suites revealed four distinct root causes:

1. **Regex-only `situationType` Fallback to `general_life_confusion` (`44/210` `NO_MATCH` in 240-Q; `25/400` in `phase3_12`; `20/380` in `phase3_13`):**
   - Unseen paraphrases that lacked exact regex phrases (e.g., `"sent out fifty resumes without receiving a single interview call"`, `"Everyone expects me to top the state merit list"`, `"relatives ask for special favors"`, `"Holding onto old grudges"`, `"Hostel lo evaru matladaru, chala ontariga anipisthondi"`, `"Batchmates andaru settle ayyaru, nenu inka struggle avuthunnanu"`) fell through to `general_life_confusion`, causing abstention or weak fallback.
2. **Missing Semantic Concept Defaults for Specific Situations (`loneliness_isolation`, `family_separation`):**
   - Telugu/mixed queries such as `"Hostel lo evaru matladaru, chala ontariga anipisthondi"` correctly classified as `loneliness_isolation`, but lacked English concept expansion (`friendship`, `companionship`, `trust`, `alliance`) needed for 7-Kanda BM25/TF-IDF candidate retrieval.
3. **False-Accepted Negative Controls (`FC009`, `FC014`, `FC030`):**
   - `FC009` (`"భారతదేశ రాజ్యాంగాన్ని ఎవరు రచించారు?"` — Indian Constitution trivia) and `FC014` (`"సౌర కుటుంబంలో అతిపెద్ద గ్రహం ఏది?"` — largest planet trivia) were missed by `checkOutOfDomain` due to incomplete Telugu GK patterns.
   - `FC030` (`"Hello, test 123, please ignore."`) bypassed `checkOutOfDomain` because of punctuation between `"test 123"` and `"please ignore"`.
4. **Spurious Lexical Substring Collision (`"built alone"` → `loneliness_isolation`):**
   - In `FB024` (`"My supervisor took full credit for the software module I built alone"`), `"alone"` triggered `loneliness_isolation` instead of workplace credit theft (`anger_injustice`), routing to `INC_026`/`INC_022`.
   - Similarly, `"promoted"` in `hasStagnation` temporarily misrouted `"I was promoted to team lead..."` in `universal-qa.test.ts` until restricted to true stagnation cues (`stalled|stagnated|behind|ahead of me`).
5. **Shloka Relevance Failure (`FB184`):**
   - `"I feel paralyzed by guilt over a mistake I cannot undo even after apologizing."` retrieved `INC_060` (`King Nriga's Unintended Transgression`, `7.53.1`), whose opening narrative verse failed the independent shloka-level semantic relevance gate.

---

## 2. Files Changed and Why

- [`lib/nlp/question-understanding.ts`](file:///d:/ramayana-gpt/lib/nlp/question-understanding.ts):
  - Added **compositional semantic-frame fallback classifier** (`inferSituationFromSemanticFrame`) combining domain/relationship roles (`hasCareer`, `hasMarriage`, `hasFamily`, `hasLeadership`, `hasExam`, `hasBetrayal`, etc.) with obstacle/resolution cues (`hasRejection`, `hasUnfairCredit`, `hasStagnation`, `hasDistance`, `hasTrustConflict`, `hasCaregiver`, `hasGrudgeForgive`, `hasEgo`, `hasGrief`, `hasDebt`, `hasOverthinking`, `hasBurnout`, `hasPerseverance`, `hasDharmaPromise`, `hasSelfDoubt`, `hasLoneliness`).
  - Added `family_separation` and enriched `loneliness_isolation` in `SITUATION_CONCEPT_DEFAULTS`.
  - Updated `checkOutOfDomain` to reject Telugu GK/civics/astronomy trivia (`భారతదేశ రాజ్యాంగ`, `సౌర కుటుంబ`, `అతిపెద్ద గ్రహం`, `ఎవరు రచించారు`, `ఎవరు కనుగొన్నారు`) and greeting/test/placeholder noise (`/^(?:(?:hello|hi|hey|test|testing|please\s+ignore|ignore|asdf|qwerty|\d+)[\s,!.-]*)+$/i`).
  - Fixed `"alone"` false trigger (`built alone` vs `living/feeling alone`) and `"promoted"` stagnation false trigger.
- [`scripts/evaluate-blind-350.ts`](file:///d:/ramayana-gpt/scripts/evaluate-blind-350.ts):
  - Created brand-new 350-question locked blind benchmark (`300` answerable across 10 families + `50` negative controls across EN, Telugu script, Telugu transliteration, and mixed language) with pre-evaluation SHA-256 logging.

---

## 3. Before / After Development Metrics (240-Q Dev Set)

Evaluated on `reports/final_locked_blind_240_dataset.json` (`210` answerable + `30` negative controls, SHA-256: `5BDB754C21919B01E3A1D4F6A7A24A7EDE3BD23350A70FFF68380A67EEDBBB88`):

| Metric | Before (240-Q Dev) | After (240-Q Dev) | Delta |
| --- | --- | --- | --- |
| **Top-1 Accuracy** | `88/210 (41.90%)` | **`117/210 (55.71%)`** | `+13.81 pp` |
| **Recall@3** | `107/210 (50.95%)` | **`135/210 (64.29%)`** | `+13.34 pp` |
| **Incorrect NO_MATCH** | `44/210 (20.95%)` | **`10/210 (4.76%)`** | `-16.19 pp` |
| **False Acceptance (30 Controls)** | `3/30 (10.00%)` | **`0/30 (0.00%)`** | `-10.00 pp` |
| **Verified Shloka Relevance** | `165/166 (99.40%)` | **`199/200 (99.50%)`** | `+0.10 pp` |
| **Sanskrit Verified** | `166/166 (100.00%)` | **`200/200 (100.00%)`** | `0.00 pp` |

---

## 4. Brand-New 350-Question Locked Blind Evaluation (Untouched)

- **Dataset:** [`reports/blind_350_dataset.json`](file:///d:/ramayana-gpt/reports/blind_350_dataset.json)
- **Results:** [`reports/blind_350_eval.json`](file:///d:/ramayana-gpt/reports/blind_350_eval.json)
- **Dataset SHA-256 (recorded before evaluation):** `76091FEEFA6DB654AD262C4FD203C67D368D8E820D93A82FF8275EB02BBF4920`
- **Composition:** `350` questions (`300` answerable across 10 families × 30 each + `50` negative controls). Evaluated **once untouched**.

### Core Metrics & Explicit Denominator Definitions

| Metric | Result | Explicit Denominator Definition |
| --- | --- | --- |
| **Top-1 Accuracy** | **`170/300 (56.67%)`** | Expected incident ranked #1 / all 300 answerable questions |
| **Candidate Pool Recall** | **`207/300 (69.00%)`** | Any expected incident in candidate pool / all 300 answerable questions |
| **Recall@3** | **`207/300 (69.00%)`** | Any expected incident in Top-3 returned / all 300 answerable questions |
| **Precision@3 (over Guided)** | **`207/264 (78.41%)`** | Top-3 hits / 264 answerable questions that returned `GUIDANCE` |
| **Precision@3 (over All Answerable)** | **`207/300 (69.00%)`** | Top-3 hits / all 300 answerable questions |
| **Incorrect NO_MATCH** | **`36/300 (12.00%)`** | Answerable questions returning `NO_MATCH` / all 300 answerable questions |
| **False Acceptance** | **`2/50 (4.00%)`** | Negative controls returning `GUIDANCE` / all 50 negative controls |
| **Shloka Semantic Relevance** | **`262/264 (99.24%)`** | Guidance responses passing shloka semantic verification / 264 guided responses |
| **Sanskrit Source Verification** | **`264/264 (100.00%)`** | Guidance responses with verified Sanskrit text / 264 guided responses |
| **English Translation Relevance** | **`264/264 (100.00%)`** | Guidance responses passing English translation check / 264 guided responses |
| **Telugu Translation Relevance** | **`264/264 (100.00%)`** | Guidance responses passing Telugu meaning check / 264 guided responses |

### Language-Wise Results (300 Answerable)

| Language | Answerable | Guidance Returned | Top-1 Accuracy | Recall@3 | Precision@3 (over Guided) | Incorrect NO_MATCH |
| --- | --- | --- | --- | --- | --- | --- |
| English (`en`) | 139 | 119 | `79/139 (56.83%)` | `98/139 (70.50%)` | `98/119 (82.35%)` | `20/139 (14.39%)` |
| Telugu Script (`te_script`) | 63 | 59 | `39/63 (61.90%)` | `45/63 (71.43%)` | `45/59 (76.27%)` | `4/63 (6.35%)` |
| Telugu Transliteration (`te_translit`) | 54 | 48 | `27/54 (50.00%)` | `34/54 (62.96%)` | `34/48 (70.83%)` | `6/54 (11.11%)` |
| Mixed (`mixed`) | 44 | 38 | `25/44 (56.82%)` | `30/44 (68.18%)` | `30/38 (78.95%)` | `6/44 (13.64%)` |

### Semantic-Family-Wise Results (300 Answerable, 30 per Family)

| Semantic Family | Guidance Returned | Top-1 Accuracy | Recall@3 | Precision@3 (over Guided) | Incorrect NO_MATCH |
| --- | --- | --- | --- | --- | --- |
| `anger_forgiveness` | 29 | `27/30 (90.00%)` | `27/30 (90.00%)` | `27/29 (93.10%)` | `1/30 (3.33%)` |
| `exam_fear` | 29 | `21/30 (70.00%)` | `26/30 (86.67%)` | `26/29 (89.66%)` | `1/30 (3.33%)` |
| `marriage_trust_separation` | 27 | `14/30 (46.67%)` | `24/30 (80.00%)` | `24/27 (88.89%)` | `3/30 (10.00%)` |
| `perseverance_dharma` | 28 | `17/30 (56.67%)` | `23/30 (76.67%)` | `23/28 (82.14%)` | `2/30 (6.67%)` |
| `fear_self_doubt` | 24 | `15/30 (50.00%)` | `21/30 (70.00%)` | `21/24 (87.50%)` | `6/30 (20.00%)` |
| `family_duties_conflict` | 27 | `17/30 (56.67%)` | `20/30 (66.67%)` | `20/27 (74.07%)` | `3/30 (10.00%)` |
| `leadership` | 26 | `14/30 (46.67%)` | `17/30 (56.67%)` | `17/26 (65.38%)` | `4/30 (13.33%)` |
| `betrayal_false_blame` | 23 | `16/30 (53.33%)` | `17/30 (56.67%)` | `17/23 (73.91%)` | `7/30 (23.33%)` |
| `grief_stress_anxiety` | 28 | `15/30 (50.00%)` | `17/30 (56.67%)` | `17/28 (60.71%)` | `2/30 (6.67%)` |
| `career_unemployment` | 23 | `14/30 (46.67%)` | `15/30 (50.00%)` | `15/23 (65.22%)` | `7/30 (23.33%)` |

---

## 5. False Acceptance Analysis

- **240-Q Dev Controls (`30`):** **`0/30 (0.00%)`** false acceptance after fixing `FC009`, `FC014`, and `FC030`.
- **350-Q Blind Controls (`50`):** **`2/50 (4.00%)`** false acceptance (all 8 non-Valmiki folklore controls, all ambiguous fragments, and all English STEM/coding/medical/sports/noise controls were rejected):
  - `C350_027` (`te_translit`): `"Pappu charu lo uppu ekkuva ayithe em cheyali?"` (Telugu transliterated cooking question — `uppu`/`pappu charu` not yet in Telugu translit culinary OOD filter).
  - `C350_049` (`te_script`): `"భారతదేశానికి స్వాతంత్ర్యం ఎప్పుడు వచ్చింది?"` (Telugu historical GK trivia — `స్వాతంత్ర్యం ఎప్పుడు` not yet in Telugu GK OOD filter).

---

## 6. Full Regression & Corpus Integrity Verification (Post-Final-Edit)

| Check | Result | Details |
| --- | --- | --- |
| **Vitest Full Suite (`vitest run`)** | **45/45 files passed (499/499 tests)** | Includes `phase3_12-validation.test.ts` and `phase3_13-validation.test.ts` (both now passing). |
| **TypeScript (`tsc --noEmit`)** | **Passed (`exit 0`)** | Zero TypeScript errors. |
| **Next.js Build (`next build`)** | **Passed (`exit 0`)** | 12/12 static pages and all API routes compiled cleanly. |
| **7-Kanda SHA-256 Integrity** | **Passed** | All 7 source JSON files match their baseline hashes. |

| Kanda File | Verified SHA-256 |
| --- | --- |
| `data/ValmikiRamayana/1_balakanda.json` | `802991887DC781979AF03FAE3ED7530AB71BD06EEEB5D29BD7E3E6D6778CA4CE` |
| `data/ValmikiRamayana/2_ayodhyakanda.json` | `E018A3611CD7C3778A02B039C50A38C8AA6B76130A18183B8545B68BB41B2672` |
| `data/ValmikiRamayana/3_aranyakanda.json` | `0D23F209CF9E6FDB26C3FBA283DBCDDA7EA13827C093EB1511F6CF502504A69B` |
| `data/ValmikiRamayana/4_kishkindhakanda.json` | `4B7C1793ED1D2DC279D1EEAF9381B298629B1DFDD4F1187A1AAAA7BE7C3E24E3` |
| `data/ValmikiRamayana/5_sundarakanda.json` | `DA0D824A5E644075DA9EA68A4BF298EAAD4E232A3775DE65FCB69C687017A358` |
| `data/ValmikiRamayana/6_yudhhakanda.json` | `6BB98DC7B6B91A32A9DC155692182FE488A0A797FD34ECFD3289549E58232134` |
| `data/ValmikiRamayana/7_uttarakanda.json` | `47950CF1235507E578AD40291C59DD837CE70C2D58E51F64BAF36875F9F02263` |

---

## 7. Remaining Limitations

1. **Candidate Pool Recall (`69.00%` on 350-Q Blind):** On unseen paraphrases, `36/300 (12.00%)` still returned `NO_MATCH` and `57/264` guided responses ranked incidents outside the expected Top-3 (especially in `career_unemployment` at `50.00%`, `leadership` at `56.67%`, `betrayal_false_blame` at `56.67%`, and `grief_stress_anxiety` at `56.67%`).
2. **Telugu OOD Coverage:** `2/50` blind controls (`C350_027` Telugu translit cooking, `C350_049` Telugu independence-year trivia) leaked through because Telugu-transliterated culinary and Telugu historical-date trivia require broader lexical/OOD coverage.
3. **Shloka-Level Fallback:** `2/264 (0.76%)` guided blind responses had `shlokaSemanticRelevance = false`; adding automatic fallback to the next shloka-verified candidate when the primary candidate's shloka fails semantic verification would close that remaining `0.76%` gap.
