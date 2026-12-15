# Phase 4 – Existing NLP Architecture Audit

## 1. Inspected Modules
- `lib/nlp/question-understanding.ts`
- `lib/nlp/intent-profile.ts`
- `lib/nlp/context-manager.ts`
- `lib/phase2/pipeline.ts`
- `lib/phase2/contextual-ranker.ts`
- `lib/phase2/incident-evidence.ts`
- `lib/phase3/response-validator.ts`

## 2. Capability-by-Capability Audit Classification

| Capability | Status | Findings in Existing Code |
|---|---|---|
| **A. Language Detection** | **Partially implemented** | `detectLanguage()` detects `english`, `telugu_script`, `telugu_transliteration`, and `mixed` at the full-query level, but lacks sentence-level language segmentation for multi-sentence mixed queries. |
| **B. Text Normalization** | **Partially implemented** | `normalizeMultilingualText()` normalizes Telugu script, Telugu transliteration, and life-problem synonyms while preserving raw input, but lacks dedicated English contraction expansion (`don't`, `can't`, `won't`, `i'm`, `i've`) and systematic typo normalization (`suffring`, `betrayl`, `freind`, `disapointed`). |
| **C. Tokenization** | **Partially implemented** | Basic whitespace/punctuation splitting exists inside `parseQuestion()`, but there is no dedicated sentence segmenter, Telugu-aware word tokenizer, or compound-keyphrase preserver. |
| **D. Lemmatization & Morphological Analysis** | **Missing** | No generalized stemmer/lemmatizer or morphological analyzer exists for English inflections (`-ing`, `-ed`, `-ies`, `-s`, `-ly`) or Telugu verb/noun suffixes (`-unnaru`, `-unnanu`, `-ledhu`, `-వల్ల`, `-లో`, `-కి`, `-ని`). |
| **E. Part-of-Speech (POS) Analysis** | **Missing** | No POS tagging (`NOUN`, `VERB`, `ADJ`, `ADV`, `PRON`, `CONJ`, `NEG`) exists. |
| **F. Named Entity Recognition (NER)** | **Partially implemented** | `KNOWN_CHARACTERS` detects Valmiki Ramayana characters and regexes detect some `peopleInvolved` roles, but there is no unified NER separating user roles/relationships/organizations/locations/professions from scriptural characters. |
| **G. Dependency & Relationship Analysis** | **Partially implemented** | `userActions`, `othersActions`, `rootCause`, and `mainConflict` capture fragments, but there is no structured dependency frame (`actor`, `experiencer`, `conflictSource`, `action`, `reason`, `expectedGuidance`). |
| **H. Coreference Resolution** | **Missing** | Pronouns and references (`he`, `she`, `they`, `my friend`, `that person`, `vaadu`, `aame`, `vallu`) are not resolved intra-sententially or against prior conversation turns. |
| **I. Negation Detection** | **Requires improvement** | `analyzeNegation()` handles basic `"X ledhu"` and `"not X"` patterns and subject contrast, but misses directional distinctions such as `"I respect him"` vs `"I do not respect him"` vs `"He does not respect me"` vs `"I am not getting respect"`. |
| **J. N-grams & Keyphrase Extraction** | **Partially implemented** | `dynamic-retrieval.ts` computes n-grams for BM25, but `question-understanding.ts` does not extract structured linguistic keyphrases (`repeated job rejection`, `family responsibility`, `workplace humiliation`, etc.) before retrieval. |
| **Human Situation Representation** | **Partially implemented** | `QuestionUnderstanding` extracts `primaryProblem`, `actualProblem`, `situationType`, `mainConflict`, and `expectedGuidance`, but lacks a unified `HumanSituationRepresentation` (`primarySituation`, `emotionalContext[]`, `trigger`, `conflict`, `userDifficulty`, `expectedAssistance`). |
| **Emotion & Intent Understanding** | **Requires improvement** | `emotionalState` covers 7 coarse buckets (`fear`, `anger`, `sorrow`, `disappointment`, `guilt`, `betrayal`, `jealousy`), missing finer emotions (`anxiety`, `confusion`, `frustration`, `loneliness`, `shame`, `self-doubt`, `ethical_conflict`) and implicit emotional inference. |
| **Multilingual Understanding** | **Fully implemented (baseline) / Requires improvement (semantic parity)** | Phase 3.16 achieves 95–100% across English, Telugu script, Telugu transliteration, and mixed queries, but unified cross-lingual situation representation needs structured normalization without blind literal translation. |
| **OOD, Evidence Gate & Validation** | **Fully implemented** | Phase 3.15 six-dimension evidence gate (`0.42` threshold) and Phase 3.16 context-aware OOD classifier (`checkOutOfDomain`, `checkNotInValmikiSource`) are fully implemented and must be preserved unchanged. |
