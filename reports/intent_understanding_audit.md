# Intent Understanding Audit
**Shrimad Valmiki Ramayana GPT**

---

## 1. Audited Module: `lib/nlp/question-understanding.ts`

Evaluated across 100 real `POST /api/ask` requests (`edu_career`, `struggles`, `emotional`, `family_rel`, `moral_ethics`, `factual`, `control`) in English, Telugu script, Telugu transliteration, and mixed language:
- **Factual Intent (`FACTUAL_QUESTION`):** `10 / 10` (`100%`) after adding `how did <RamayanaCharacter>` pattern on line 840.
- **Ambiguous Controls (`AMBIGUOUS`):** `4 / 4` (`100%`) routed to `CLARIFICATION` (`CT01`–`CT04`).
- **Ordinary-Life & OOD Controls (`ORDINARY`, `OOD`):** `6 / 6` (`100%`) routed to `OUT_OF_DOMAIN` / `NO_MATCH` (`CT05`–`CT10`).
- **Life-Problem Situation Distinctions:**
  - Distinguished `job_rejection` (`EC01`, `EC13`, `EC16`), `exam_fear` (`EC02`, `EC12`, `EC14`, `EC17`), `exam_failure_past` (`EC05`, `EC20`), `workplace_insecurity` (`EC03`, `EC15`), `burnout_exhaustion` (`EC06`), `overthinking_anxiety` (`EM01`, `EM10`, `EM14`), `loneliness_isolation` (`EM04`, `EM11`), `grief_bereavement` (`EM03`, `EM09`), `friendship_betrayal` (`FR11`, `FR15`), `caregiver_burden` (`FR01`, `FR10`, `FR14`), and `ethical_dilemma` (`ME01`, `ME02`, `ME06`, `ME07`, `ME08`, `ME10`).
- **Remaining Edge Case:** `PS08` (*"Sudden financial loss forced me to give up my comfortable lifestyle"*) still extracted `self_doubt_impostor` before `financial_debt`; `PS10`, `PS11`, `FR04`, `FR07` fell back to `general_life_confusion` and safely abstained (`NO_MATCH`).
