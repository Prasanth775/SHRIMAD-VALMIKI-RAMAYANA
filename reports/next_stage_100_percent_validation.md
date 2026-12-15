# Next-Stage Semantic Retrieval Quality — Validation Report

**Generated:** 2026-12-03  
**Completion Status:** **INCOMPLETE / TARGET NOT ACHIEVED (100% blind target not met)**  
**Default Search Mode:** Non-embedding Deep Search (`enableDeepSearch: true`, `disableEmbeddings: true`, `useDenseE5: false`)

---

## 1. Architectural & Corpus Integrity Compliance

- **Default Pipeline:** Non-embedding exhaustive 7-Kanda lexical/BM25F/ontology/LTR pipeline (`useDenseE5: false`, `disableEmbeddings: true`). No external LLM APIs, RAG, or vector databases are used in the default production path.
- **Original 7-Kanda Corpus Integrity (SHA-256 verified after all code changes):**

| File | SHA-256 | Status |
| --- | --- | --- |
| `data/ValmikiRamayana/1_balakanda.json` | `802991887DC781979AF03FAE3ED7530AB71BD06EEEB5D29BD7E3E6D6778CA4CE` | Unmodified |
| `data/ValmikiRamayana/2_ayodhyakanda.json` | `E018A3611CD7C3778A02B039C50A38C8AA6B76130A18183B8545B68BB41B2672` | Unmodified |
| `data/ValmikiRamayana/3_aranyakanda.json` | `0D23F209CF9E6FDB26C3FBA283DBCDDA7EA13827C093EB1511F6CF502504A69B` | Unmodified |
| `data/ValmikiRamayana/4_kishkindhakanda.json` | `4B7C1793ED1D2DC279D1EEAF9381B298629B1DFDD4F1187A1AAAA7BE7C3E24E3` | Unmodified |
| `data/ValmikiRamayana/5_sundarakanda.json` | `DA0D824A5E644075DA9EA68A4BF298EAAD4E232A3775DE65FCB69C687017A358` | Unmodified |
| `data/ValmikiRamayana/6_yudhhakanda.json` | `6BB98DC7B6B91A32A9DC155692182FE488A0A797FD34ECFD3289549E58232134` | Unmodified |
| `data/ValmikiRamayana/7_uttarakanda.json` | `47950CF1235507E578AD40291C59DD837CE70C2D58E51F64BAF36875F9F02263` | Unmodified |

---

## 2. Exposed 120-Question Development Set Audit & Fix Impact

`reports/new_locked_blind_120_eval.json` (105 answerable + 15 negative controls) was audited as exposed development data.

- **Control Spot Checks:**
  - `NB116` (`"My stepchild resents me even though I try to treat everyone fairly."`) → `NO_MATCH` (verified).
  - `FAM41` (`"కుటుంబానికి దూరంగా ఉండటం వల్ల మనసు చాలా భారంగా ఉంది."`) → `GUIDANCE`, `SEMANTIC_MATCH`, `INC_020` (verified).
- **Root-Cause NLU Fixes Applied (`lib/nlp/question-understanding.ts`):**
  - Fixed `grief_bereavement` false triggers on `badha`/`credit` and non-bereavement contexts.
  - Fixed `self_doubt_impostor` stealing anger/debt/humiliation queries (`kopam`, `avamanincharu`, `appulu`).
  - Reordered `leadership_conflict` before `personal_discipline` and `family_conflict` before `anger_disrespect` for sibling false-accusation cases.
  - Added general patterns for `workplace_insecurity`, `caregiver_burden`, `relationship_misunderstanding`, `forgiveness_reconciliation`, `repeated_failure_perseverance`, and `exam_fear`.
- **120-Q Dev Set Before vs. After (New System, `enableDeepSearch: true, disableEmbeddings: true`):**
  - **Recall@3:** `77/105 (73.33%)` → **`95/105 (90.48%)`** (Legacy: `71/105 (67.62%)`)
  - **Precision on Guided:** `95/104 (91.35%)`
  - **Incorrect NO_MATCH:** `14/105 (13.33%)` → **`1/105 (0.95%)`** (`NB019` only)
  - **False Acceptance:** `0/15 (0.00%)`
  - **Verified Shloka Relevance:** `103/104 (99.04%)`
  - **Sanskrit Corpus Verification:** `104/104 (100.00%)`

---

## 3. Brand-New 240-Question Locked Blind Evaluation (Untouched)

- **Dataset File:** `reports/final_locked_blind_240_dataset.json`
- **Results File:** `reports/final_locked_blind_240_eval.json`
- **Dataset SHA-256 (recorded prior to evaluation):** `5BDB754C21919B01E3A1D4F6A7A24A7EDE3BD23350A70FFF68380A67EEDBBB88`
- **Composition:** `240` brand-new questions (`210` answerable across 10 semantic families + `30` negative controls across EN, Telugu script, Telugu transliteration, and mixed language). Evaluated **once untouched**.

### Overall Comparison

| Metric | Legacy (`enableDeepSearch: false`) | New System (`enableDeepSearch: true`, Non-Embedding) |
| --- | --- | --- |
| **Top-1 Accuracy** | `45/210 (21.43%)` | **`88/210 (41.90%)`** |
| **Recall@3** | `69/210 (32.86%)` | **`107/210 (50.95%)`** |
| **Precision on Guided** | `69/138 (50.00%)` | **`107/166 (64.46%)`** |
| **Incorrect NO_MATCH** | `72/210 (34.29%)` | **`44/210 (20.95%)`** |
| **False Acceptance (Controls)** | `3/30 (10.00%)` | **`3/30 (10.00%)`** (`FC009`, `FC014`, `FC030`) |
| **Verified Shloka Relevance** | `133/138 (96.38%)` | **`165/166 (99.40%)`** |
| **Sanskrit Verified** | `138/138 (100.00%)` | **`166/166 (100.00%)`** |

### New System Breakdown by Language (210 Answerable)

| Language | Total | Guidance Returned | Recall@3 | Precision on Guided |
| --- | --- | --- | --- | --- |
| English (`en`) | 98 | 70 | `44/98 (44.90%)` | `44/70 (62.86%)` |
| Telugu Transliteration (`te_translit`) | 40 | 36 | `20/40 (50.00%)` | `20/36 (55.56%)` |
| Telugu Script (`te_script`) | 45 | 41 | `29/45 (64.44%)` | `29/41 (70.73%)` |
| Mixed (`mixed`) | 27 | 19 | `14/27 (51.85%)` | `14/19 (73.68%)` |

### New System Breakdown by Semantic Family (210 Answerable)

| Family | Total | Guidance Returned | Recall@3 | Precision on Guided |
| --- | --- | --- | --- | --- |
| `exam_fear` | 20 | 18 | `17/20 (85.00%)` | `17/18 (94.44%)` |
| `fear_self_doubt` | 20 | 15 | `14/20 (70.00%)` | `14/15 (93.33%)` |
| `anger_forgiveness` | 20 | 17 | `13/20 (65.00%)` | `13/17 (76.47%)` |
| `family_duties_conflict` | 25 | 21 | `16/25 (64.00%)` | `16/21 (76.19%)` |
| `perseverance_dharma` | 20 | 15 | `9/20 (45.00%)` | `9/15 (60.00%)` |
| `leadership` | 20 | 16 | `8/20 (40.00%)` | `8/16 (50.00%)` |
| `betrayal_false_blame` | 20 | 15 | `8/20 (40.00%)` | `8/15 (53.33%)` |
| `grief_stress_anxiety` | 25 | 18 | `10/25 (40.00%)` | `10/18 (55.56%)` |
| `career_unemployment` | 20 | 14 | `7/20 (35.00%)` | `7/14 (50.00%)` |
| `marriage_trust_separation` | 20 | 17 | `5/20 (25.00%)` | `5/17 (29.41%)` |

---

## 4. Full Verification Suite Results (Post-Final-Edit)

| Check | Result | Details |
| --- | --- | --- |
| `vitest run` | **43/45 files passed (497/499 tests)** | **2 failures:** `tests/phase3_12-validation.test.ts` (`exactCount = 375` vs `>= 380`), `tests/phase3_13-validation.test.ts` (`exactCount = 360` vs `>= 361`). |
| `tsc --noEmit` | **Passed (`exit 0`)** | Zero TypeScript errors. |
| `next build` | **Passed (`exit 0`)** | Production build succeeded (12/12 static pages + all API routes). |
| 7-Kanda SHA-256 | **Passed** | All 7 corpus JSON files match baseline hashes. |

---

## 5. Honest Assessment & Remaining Gaps

1. **100% Blind Target Not Yet Achieved:** While the New System improved Top-1 Accuracy (`+20.47 pp`) and Recall@3 (`+18.09 pp`) over Legacy on the untouched 240-Q blind set with `100.00%` Sanskrit verification and `99.40%` Shloka relevance, overall Recall@3 is `50.95%` (`107/210`) with `20.95%` (`44/210`) `NO_MATCH`.
2. **Root Cause of Blind Generalization Gap:** Regex-driven `situationType` classification (`lib/nlp/question-understanding.ts`) overfits to known lexical phrasings and falls back to `general_life_confusion` on unseen paraphrases, causing `NO_MATCH` abstention or wrong incident-family routing (especially in `marriage_trust_separation` at `25.00%` and `career_unemployment` at `35.00%`).
3. **Out-of-Domain Leakage on Unseen Controls:** `3/30 (10.00%)` negative controls (`FC009`, `FC014`, `FC030`) received guidance instead of `NO_MATCH`.
4. **Regression Test Gaps:** `phase3_12-validation.test.ts` (`375/400`) and `phase3_13-validation.test.ts` (`360/380`) are 5 and 1 cases below their `95%` exact-match thresholds.
