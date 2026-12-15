# Phase 3.11 Root Cause Analysis – Phase 3.10 False Abstentions

## Summary
Phase 3.10 had **49 / 250 (19.6%)** `FALSE_ABSTENTION` (`NO_MATCH`) cases across **8 distinct query templates**:

| Template ID | Language | Category | Root Cause Classification | Underlying Cause |
| --- | --- | --- | --- | --- |
| `E_09` | English | `caregiver_burden` | `INTENT_EXTRACTION_FAILURE` | `PROBLEM_RULES` for `FAMILY_RESPONSIBILITY` did not match caring for aging/sick parents vs turning down an overseas offer, falling back to `GENERAL_DISTRESS`. |
| `TS_03` | Telugu Script | `job_rejection` | `LANGUAGE_NORMALIZATION_FAILURE` | Telugu script normalization missed `ఎన్ని ఇంటర్వ్యూలు` / `ఇచ్చినా` / `రావడం లేదు`, reducing overlap with perseverance/rejection incidents. |
| `TS_07` | Telugu Script | `self_doubt` | `LANGUAGE_NORMALIZATION_FAILURE` + `SITUATION_EXTRACTION_FAILURE` | `సామర్థ్యం` + `నమ్మకం కలగడం లేదు` mapped to `"confused decision clarity"` (`INDECISION_CROSSROADS`) and `\b` failed around Telugu Unicode in `situationType`. |
| `TT_08` | Telugu Translit | `loneliness` | `LANGUAGE_NORMALIZATION_FAILURE` + `CONTEXT_DILUTION` | `evaru matladaru` / `hostel` were not mapped to isolation/alone context terms, and `qContextTokens` dropped `contextSimilarity` to `0.00`. |
| `TT_09` | Telugu Translit | `debt` | `INTENT_EXTRACTION_FAILURE` | `teliyatledhu` injected `"confused purpose direction decision clarity"` and hijacked `INDECISION_CROSSROADS` over `FINANCIAL_STRESS` / `FAMILY_RESPONSIBILITY`. |
| `MX_05` | Mixed | `betrayal` | `SITUATION_EXTRACTION_FAILURE` | `backstab` (without `-ed`) and `trust cheyadam kashtam` were missed in `friendship_betrayal`, falling back to `general_life_confusion`. |
| `MX_06` | Mixed | `anger` | `CONTEXT_DILUTION` | Modern token `office` in `qContextTokens` collapsed `contextSimilarity` to `0.00`, keeping `INC_037` below `0.42`. |
| `MX_10` | Mixed | `overthinking` | `EMOTION_EXTRACTION_FAILURE` + `CONTEXT_DILUTION` | `overthinking` / `nidra pattatledu` did not populate `emotionalState`, and `emoMap` lacked `anxiety`/`overthinking`/`stress`. |
