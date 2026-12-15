# Phase 4.1 – Directional Negation Stress Report (200 Cases)
## SHRIMAD RAMAYANA GPT

## 1. Overview

A separate 200-case directional-negation stress dataset was independently constructed and labelled across four languages (`50` English, `50` Telugu Script, `50` Telugu Transliteration, `50` Mixed Telugu-English), covering:
- Affirmative / positive baselines (`direction: "none"`, `isNegated: false`)
- `user_to_other` negation (`direction: "user_to_other"`)
- `other_to_user` negation (`direction: "other_to_user"`)
- `lack_of_receipt` negation (`direction: "lack_of_receipt"`)
- `self_state` negation (`direction: "self_state"`)
- Subject-object reversal, double-negation scope (`"It is not that I don't respect my boss, I just disagree."`), varied Telugu verbal suffixes (`-ను`, `-లేను`, `-లేకపోతున్నాను`, `-డం లేదు`, `-atledhu`), and informal spoken Telugu-English mixed phrasing.

## 2. Progression Across Audit Cycles

| Audit Run | Overall (200 cases) | English (50) | Telugu Script (50) | Telugu Translit (50) | Mixed (50) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Run 1 (Initial Baseline) | `47.0%` (`94/200`) | `25/50` | `22/50` | `19/50` | `28/50` |
| Run 2 (After Cycle 1-11 Fixes) | `99.0%` (`198/200`) | `50/50` | `50/50` | `50/50` | `48/50` |
| **Run 4 (Final Fresh Stress Set)** | **100.0% (`200/200`)** | **50/50 (`100%`)** | **50/50 (`100%`)** | **50/50 (`100%`)** | **50/50 (`100%`)** |

## 3. Generalized Corrections Applied in `lib/nlp/phase4-pipeline.ts`
- Generalized English `lack_of_receipt` (`not getting/receiving/finding`, `have/has/can not get/got/receive/received/find/found`), `self_state` (`do/did not feel/know`, `unable to`, `cannot + self-verb`), `other_to_user` (`does/is/will/never + verb + me/us/my <noun>`, excluding `that i`/`that we` double-negation clauses), and `user_to_other`.
- Generalized Telugu script (`-ంచను`, `-ట్టను`, `-మ్మను`, `-ల్లను`, `-య్యను`, `-వ్వను`, `-లేకపోతున్నాను`, `-డం లేదు`) and Telugu transliteration (`-inchanu`, `-mmanu`, `-ttanu`, `-lekapothunn*`, `-atled*`, `-kudadhu`) morphological negation detectors with accusative vs. nominative SOV role disambiguation and noun-plural `-talanu` exclusion.
- `0` false positives on affirmative sentences and `0` subject-object direction reversals on Run 4.
