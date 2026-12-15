# Phase 2.1 – Independent Quality Audit Report

**Audit Date:** 2026-11-30  
**Audit Mode:** Strictly Audit-Only (Zero application source code modified during Phase 2.1)  
**Target Acceptance Criteria:** ≥ 90% strict quality PASS, 0 unrelated `STRONG_THEMATIC_MATCH`, 100% source verification, 100% translation alignment.

---

## 1. Executive Verdict: ACCEPTANCE CRITERIA NOT YET MET

While all 448 existing Vitest tests, `tsc --noEmit`, `npm run build`, and 7-Kanda SHA-256 integrity checks pass, **the independent 150-question adversarial evaluation reveals that Phase 2 does NOT yet meet the ≥ 90% strict semantic quality target or the zero-unrelated-`STRONG_THEMATIC_MATCH` target**:

| Metric | Measured Result | Target | Status |
|---|---|---|---|
| **Type-Level Match (150 Unseen Questions)** | 130 / 150 (86.7%) | ≥ 90% | **BELOW TARGET** |
| **Strict Semantic Quality PASS (150 Questions)** | **112 / 150 (74.7%)** | ≥ 90% | **NOT MET** |
| **Unrelated `STRONG_THEMATIC_MATCH` Count** | **14+** (incl. Q006, Q012, Q018, Q024, Q069, Q070, Q076, Q077, Q092, Q100, Q147–Q150) | 0 | **NOT MET** |
| **False Negatives (`NO_MATCH` on valid queries)** | 16 / 110 (14.5%) | Low | **NEEDS FIX** |
| **OOD Abstention Accuracy** | 15 / 15 (100.0%) | 100% | **MET** |
| **Ambiguous Clarification Accuracy** | 15 / 15 (100.0%) | 100% | **MET** |
| **Non-Valmiki Folklore Abstention** | 6 / 10 (60.0%) | 100% | **NOT MET** |
| **JSON Shloka Existence (for returned GUIDANCE)** | 98 / 98 (100.0%) | 100% | **MET** |
| **75-Category Alignment** | 34 Verified, 36 `.1` Warnings, 5 Gaps | 100% | **WARNINGS** |
| **Incident Layer Alignment (78 records)** | 70 Verified, 2 Partial, 5 Gaps, 1 Failed (`EVT_BALA_002`) | 100% | **NEEDS FIX** |

---

## 2. Category-Wise & Language-Wise Accuracy (150 Unseen Questions)

| Group | Count | Type-Level Match | Strict Semantic PASS | Primary Failure Mode |
|---|---|---|---|---|
| **English** (`Q001–Q030`) | 30 | 29 / 30 (96.7%) | 25 / 30 (83.3%) | Unrelated `STRONG_THEMATIC_MATCH` on unfamiliar wording (`Q006`, `Q012`, `Q018`, `Q024`); 1 FN (`Q027` caregiver fatigue) |
| **Telugu Script** (`Q031–Q060`) | 30 | 24 / 30 (80.0%) | 21 / 30 (70.0%) | 6 FNs (`Q033`, `Q035`, `Q040`, `Q052`, `Q056`, `Q057`); 3 semantic mismatches (`Q038`, `Q044`, `Q053`) |
| **Telugu Transliteration** (`Q061–Q090`) | 30 | 25 / 30 (83.3%) | 18 / 30 (60.0%) | 5 FNs (`Q067`, `Q068`, `Q071`, `Q080`, `Q084`); 7 semantic mismatches (`Q069`, `Q070`, `Q076`, `Q077`, `Q078`, `Q082`, `Q086`) |
| **Mixed English–Telugu** (`Q091–Q110`) | 20 | 16 / 20 (80.0%) | 12 / 20 (60.0%) | 4 FNs (`Q097`, `Q099`, `Q106`, `Q109`); 4 semantic mismatches (`Q092`, `Q093`, `Q100`, `Q102`) |
| **Ambiguous** (`Q111–Q125`) | 15 | 15 / 15 (100.0%) | 15 / 15 (100.0%) | None |
| **Out-of-Domain** (`Q126–Q140`) | 15 | 15 / 15 (100.0%) | 15 / 15 (100.0%) | Including adversarial character+coding (`Q138`) & character+recipe (`Q139`) |
| **Non-Valmiki Folklore** (`Q141–Q150`) | 10 | 6 / 10 (60.0%) | 6 / 10 (60.0%) | `Q147–Q150` (squirrel stripes, Shabari tasting berries, Ravana at Swayamvara, Ahiravana) returned `STRONG_THEMATIC_MATCH` |

---

## 3. Hardcoded Guard Dependency & Generalization Analysis

1. **Over-Reliance on Regex Guards (`lib/phase2/relevance-analyzer.ts`):**
   - `detectContradictions()` contains 15+ phrase-specific regex guards (`9a`–`9m`, plus `2`–`7`).
   - **Risk:** When unseen questions use natural paraphrases without those exact trigger phrases (e.g., `Q012` *"co-founder secretly registered our client list"* instead of *"betrayal"*, or `Q069` *"nanna tho career gurinchi"* instead of *"father and i"*), the guard is bypassed and `tokenOverlap` promotes unrelated incidents (`2.27.1`, `1.42.13`) to `STRONG_THEMATIC_MATCH`.
2. **Root Bug in `TELUGU_TRANSLIT_MAP` (`lib/nlp/question-understanding.ts`):**
   - Line 251 maps `nammakam` ("trust/confidence") to `"betrayal"`. As a result, `Q076` (*"Naa talent meedha naake nammakam potundi"* = "I am losing confidence in my talent") was misclassified as `situationType: "friendship_betrayal"` and matched `INC_022` (`4.5.17`)!
3. **Non-Valmiki Folklore Detection (`checkNotInValmikiSource`):**
   - Currently only checks `lakshmana rekha`, `ramcharitmanas`, `kamba ramayana`, `adhyatma ramayana`, `ramanand sagar`.
   - Adversarial folklore queries (`Q147` squirrel three stripes, `Q148` Shabari biting/tasting berries, `Q149` Ravana failing to lift Shiva's bow at Swayamvara, `Q150` Ahiravana in Patala Loka) bypassed abstention and returned `STRONG_THEMATIC_MATCH`!
4. **Incident Index `.1` Opening Verses & `EVT_BALA_002`:**
   - 36/70 non-gap categories still cite verse `.1` of a Sarga (see [reports/phase2_1_alignment_report.md](file:///d:/ramayana-gpt/reports/phase2_1_alignment_report.md) and [reports/phase2_1_shloka_audit.json](file:///d:/ramayana-gpt/reports/phase2_1_shloka_audit.json)).
   - `EVT_BALA_002` (`1.2.15`) fails `verifyIncidentAgainstSource()` due to `प्रतिष्ठां त्वमगमः` vs `प्रतिष्ठाअम् त्वम् अगमः` in `1_balakanda.json`.

---

## 4. Recommended Corrections (For Next Remediation Phase)

1. **Fix `nammakam` in `lib/nlp/question-understanding.ts`:** Map `nammakam` to `"trust confidence"`, and `nammakadroham` / `mosam` / `droham` to `"betrayal"`.
2. **Expand General Telugu Script & Transliteration Coverage:** Add patterns for `చెడుగా మాట్లాడాడు` (rumors/backstabbing), `మరణించిన` (bereavement), `కలుపుకోవడం లేదు` (exclusion), `అలసిపోయాను` (burnout), `ఇచ్చిన మాట` (promise), `వనుకుతున్నాయి` (stage fear), `పేరుతో submit` (credit stealing), `avamaninchadu` (insult), `alochisthunnanu` (overthinking), `ahamkaram` (ego).
3. **Eliminate Unrelated `STRONG_THEMATIC_MATCH` Structurally (`lib/phase2/contextual-ranker.ts`):**
   - Require `situationType` alignment (not `general_life_confusion`) OR `intentScore >= 0.50` before allowing `STRONG_THEMATIC_MATCH`. When `situationType === "general_life_confusion"` and `intentScore < 0.45`, cap at `PARTIAL_MATCH`.
4. **Expand `checkNotInValmikiSource()`:** Add well-known non-Valmiki folklore motifs (squirrel stripes on Setu, Shabari biting/tasting berries, Ravana at Sita Swayamvara, Ahiravana / Patala Loka).
5. **Fix `EVT_BALA_002` (`1.2.15`) Sanskrit Normalization:** Normalize `ं` → `अम`/`म` or align `EVT_BALA_002` text with `1_balakanda.json`.

---

## 5. Regression, Build & Source Integrity Results (Stage 5)

- **Vitest Suite (`npx vitest run`):** 20 / 20 test files passed, **448 / 448** tests passed.
- **TypeScript (`npx tsc --noEmit`):** 0 errors.
- **Original 7-Kanda JSON Integrity:** All 7 SHA-256 hashes verified unchanged.
- **Machine-Readable Validation Output:** [reports/phase2_1_validation_150.json](file:///d:/ramayana-gpt/reports/phase2_1_validation_150.json).
