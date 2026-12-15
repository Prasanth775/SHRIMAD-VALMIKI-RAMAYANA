# Phase 2.5 – Final Scriptural Accuracy & Response Quality Audit Report

> [!IMPORTANT]
> **Audit Determination: TARGET NOT MET FOR PHASE 3 GATE.**
> On a completely new, unseen 100-question independent audit (`reports/phase2_5_validation_100.json`), the system achieved **81.1% FULL_PASS (73/90)** on answerable questions and **90.0% (9/10)** appropriate abstention, which is **below the required 95% FULL_PASS target**. Per Phase 2.5 instructions, Phase 3 is **NOT started** and no application source code was modified during this audit.

---

## 1. Executive Metrics Summary (100 New Unseen Questions)

| Acceptance Metric | Observed Result | Target / Notes |
| --- | --- | --- |
| **Answerable `FULL_PASS` %** | **81.1% (73 / 90)** | Target: ≥ 95% (**NOT MET**) |
| **Overall Pass % (Answerable + Abstention)** | **82.0% (82 / 100)** | 73 `FULL_PASS` + 9 `APPROPRIATE_NO_MATCH` |
| **Incident Relevance % (on 90 answerable)** | **81.1% (73 / 90)** | 8 abstained + 9 weak `PARTIAL_MATCH` fallbacks |
| **Shloka Relevance % (on 90 answerable)** | **81.1% (73 / 90)** | — |
| **Translation Accuracy % (on answered)** | **100.0%** | Verified English/Sanskrit parity |
| **Life Lesson Relevance % (on 90 answerable)** | **91.1% (82 / 90)** | 82 answered had grounded lessons; 8 abstained |
| **Appropriate Abstention % (on 10 abstention)** | **90.0% (9 / 10)** | 1 failure: `A098` (Ahalya stone folklore) |
| **Source Integrity % (7-Kanda JSON)** | **100.0%** | 0 fabricated verses or external scriptures |
| **Wrong Incident Count** | **0** | 0 forbidden keyword-trap mismatches |
| **Wrong Shloka Count** | **0** | All cited Shlokas verified in 7-Kanda JSON |
| **Unsupported Story Count** | **1** | `A098` returned `INC_061` (Shabari) for Ahalya stone query |
| **Incorrect Abstention Count** | **8** | `A005`, `A044`, `A049`, `A051`, `A052`, `A055`, `A061`, `A090` |
| **Partial Pass (Weak Thematic Match) Count** | **9** | `A014`, `A017`, `A020`, `A027`, `A065`, `A071`, `A077`, `A079`, `A089` |

---

## 2. Audit of the 10 Remaining `NO_MATCH` Questions from Phase 2.4

All 10 remaining `NO_MATCH` failures in `reports/phase2_4_failure_analysis.json` were inspected end-to-end across `parseQuestion`, `retrieveCandidatesAcrossSevenKandas`, `analyzeMeaningRelevance`, and `classifyAndRankCandidates`:

| ID | Question | Understood Situation | Classification | Root Cause |
| --- | --- | --- | --- | --- |
| `G003` | "Delivering a keynote speech to three hundred people tomorrow makes me freeze." | `general_life_confusion` | **Genuine retrieval false negative** | `"freeze"`, `"keynote"`, `"speech"` not mapped to fear/courage; all 12 retrieved candidates fell below threshold. |
| `G011` | "I work weekends to save our releases, yet nobody acknowledges my contribution." | `general_life_confusion` | **Genuine retrieval false negative** | `"nobody acknowledges"` not mapped to unappreciated effort/selfless duty; candidates rejected below threshold. |
| `G053` | "నేను చేసిన పనిని నా సహోద్యోగి తన పేరుతో చెప్పుకున్నాడు." | `anger_injustice` | **Genuine retrieval false negative** | Correctly understood (`colleague, taking, credit, workplace, injustice`) and retrieved `EVT_AYODHYA_109` / `INC_031`, but scored below relevance threshold. |
| `G100` | "Naaku aatma vishwasam taggipoyindi, dhairyam ela techukovali?" | `self_doubt_impostor` | **Genuine retrieval false negative** | Correctly understood (`courage, strength`) and retrieved `INC_008` / `INC_010` / `INC_005`, but scored below relevance threshold. |
| `G115` | "Naa colleague naa work ki credit kottesthunnadu." | `general_life_confusion` | **Genuine retrieval false negative** | Telugu translit `"kottesthunnadu"` not in `TELUGU_TRANSLIT_MAP`; fell to `general_life_confusion`. |
| `G116` | "Office lo naa kashtanni evaru gurthinchatledhu." | `anger_injustice` | **Genuine retrieval false negative** | Correctly mapped `kashtanni` / `gurthinchatledhu`, retrieved `INC_049` / `INC_036`, rejected below threshold. |
| `G128` | "Moodu sarlu try chesina pass kaledhu." | `general_life_confusion` | **Genuine retrieval false negative** | `"pass kaledhu"` / `"moodu sarlu"` not mapped to repeated failure / perseverance. |
| `G135` | "Office lo colleague నా work ki credit kottesthunnadu." | `general_life_confusion` | **Genuine retrieval false negative** | Same `"kottesthunnadu"` transliteration gap as `G115`. |
| `G138` | "Manager fake report sign cheyamani pressure chesthunnadu." | `general_life_confusion` | **Genuine retrieval false negative** | `"fake report sign"` / `"cheyamani"` not mapped to ethical dilemma / dharma. |
| `G154` | "Office lo hard work recognize cheyyatledu." | `anger_injustice` | **Genuine retrieval false negative** | Understood `anger_injustice` and retrieved `INC_036` / `INC_031` / `INC_013`, rejected below threshold. |

**Conclusion:** All 10/10 are genuine retrieval/NLP false negatives (0 are unanswerable or ambiguous).

---

## 3. Root-Cause Findings from the New 100-Question Audit

1. **Isolated OOD Keyword False Positive (`A090`):**
   - `"My manager treats our team like we are trapped in a python's grip with no autonomy."` triggered `OUT_OF_DOMAIN` because `\bpython\b` in `lib/nlp/question-understanding.ts` matches the word `"python"` without checking programming context (same class of bug fixed for `"react"` and `"database"` in Phase 2.4).
2. **Non-Valmiki Folklore Gap (`A098`):**
   - `"In which Valmiki Ramayana sarga was Ahalya turned into a stone?"` failed to trigger `NOT_FOUND_IN_VALMIKI_SOURCE` and returned `INC_061` (Shabari, `3.74.1`), an unrelated `PARTIAL_MATCH`.
3. **Weak `PARTIAL_MATCH` Fallbacks on `general_life_confusion` & Mixed Queries (9 cases):**
   - `A014` (peer pressure for shady money) → `INC_026` (Valmiki sheltering Sita, `7.49.1`).
   - `A020` (arrogance after award) → `INC_051` (Hanuman bringing Sanjeevani, `6.74.1`).
   - `A027` (speaking truth to director) → `EVT_UTTARA_016` (Ravana lifting Kailash, `7.16.26`).
   - `A071`, `A077`, `A079` (mixed Telugu-English) → all defaulted to `EVT_BALA_042` (Bhagiratha's penance, `1.42.13`).
   - `A089` ("bow down to unfair demands") → `INC_032` (Nala building bridge, `6.22.45`).
4. **Telugu Transliteration / Script Recall Gaps (7 `NO_MATCH` cases):**
   - `A044` (`"ontariga"`), `A049` (`"abaddham"`), `A051` (`"nidra pattatledu"`), `A052` (`"vidagottaru"`), `A055` (`"enni prayatnalu chesina phalitam ravatledu"`), `A061` (`"సామర్థ్యం"`), plus English `A005` (`"exploding"`).

---

## 4. Generalization & Anti-Hardcoding Audit

- **Architecture:** Deterministic non-RAG pipeline combining Phase 1 NLP (`lib/nlp/question-understanding.ts`, `intent-profile.ts`), Phase 2 Seven-Kanda dynamic retrieval (`lib/phase2/dynamic-retrieval.ts`: BM25, TF-IDF, N-gram, Phrase, Levenshtein fuzzy, concept expansion, and Devanagari root mapping across all 7 Kanda JSONs), 12-dimension relevance scoring (`lib/phase2/relevance-analyzer.ts`), 4-tier ranking (`lib/phase2/contextual-ranker.ts`), strict 7-Kanda source verification (`lib/phase2/source-verification.ts`), and Phase 3 answer assembly (`lib/phase3/answer-generator.ts`).
- **Anti-Hardcoding Check:** No hardcoded question-to-incident lookup table or test-ID exceptions exist in `lib/`. Every answer is retrieved dynamically and verified against `data/ValmikiRamayana/*.json`.
- **Actual Architectural Limitations Observed:**
  1. **Lexical/Regex Coverage Bottleneck:** `parseQuestion` relies on handcrafted English/Telugu regexes (`TELUGU_TRANSLIT_MAP`, `TELUGU_SCRIPT_MAP`, `situationType` patterns). Unseen paraphrases or colloquial Telugu transliterations fall back to `general_life_confusion`, which suppresses `STRONG_THEMATIC_MATCH` and either drops to `NO_MATCH` or surfaces generic `PARTIAL_MATCH` incidents (`EVT_BALA_042`, `INC_026`).
  2. **Single-Token OOD Patterns:** Patterns like `\bpython\b` without surrounding technical context cause false `OUT_OF_DOMAIN` abstentions on metaphorical English (`A090`).
  3. **`PARTIAL_MATCH` Permissiveness:** When `situationType` is `general_life_confusion`, `PARTIAL_MATCH` can still return weakly related stories (`A014`, `A020`, `A027`, `A089`).

---

## 5. Recommendations Before Phase 3

1. Context-scope remaining ambiguous OOD tokens (e.g., `\bpython\b` requiring programming terms like code/script/pip/django/pandas) in `lib/nlp/question-understanding.ts`.
2. Add Ahalya-stone folklore detection to `NOT_FOUND_IN_VALMIKI_SOURCE` (clarifying that Valmiki Ramayana describes invisibility/penance, not turning into stone).
3. Tighten `PARTIAL_MATCH` admission when `situationType === "general_life_confusion"` so unrelated incidents like `INC_026`, `INC_032`, `INC_051`, or `EVT_UTTARA_016` are not surfaced on ethical/workplace queries.
4. Expand Telugu transliteration/script vocabulary (`ontari`, `abaddham`, `nidra`, `prayatna`, `సామర్థ్యం`) and English anger/fear cues (`exploding`, `freeze`).
