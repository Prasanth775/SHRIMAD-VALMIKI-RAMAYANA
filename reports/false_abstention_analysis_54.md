# False Abstention Analysis (54 Cases)
**Shrimad Ramayana GPT – Phase C Remediation**

---

## 1. Root-Cause Classification of the 54 Abstentions

1. **Over-Broad OOD Regex (`EXM10`):**
   - `OUT_OF_DOMAIN_PATTERNS` in `lib/nlp/question-understanding.ts` (line 133) matched bare `\bclass\b` inside `"top the class"`, misclassifying an exam-pressure question as `OUT_OF_DOMAIN`.
2. **Fallback to `general_life_confusion` (`FAM02`, `FAM03`, `FAM08`, `JOB03`, `JOB04`, `JOB08`, `DIS06`, `FRD02`, etc.):**
   - Natural phrasings such as `"repeated failures in my career"`, `"colleagues got promoted while I was overlooked"`, `"gave credit to someone else"`, `"falsely accused"`, `"conflict between my siblings"`, `"keep a promise"`, and `"father asked me to do something difficult"` missed singular/exact regexes and fell back to `general_life_confusion`, which is strictly blocked by `incident-evidence.ts`.
3. **Legitimate Conservative Abstentions (`NO_MATCH` Preserved):**
   - Queries whose phrasing lacks a clear Ramayana situational anchor remain `NO_MATCH` under the `0.42` evidence gate rather than risking weak thematic matches.

---

## 2. Generalized Fixes & Before/After Metrics

- **File Modified:** `lib/nlp/question-understanding.ts`
  - Scoped `\bclass\b` in `OUT_OF_DOMAIN_PATTERNS` to programming contexts only.
  - Expanded generalized English/Telugu patterns for `repeated_failure_perseverance`, `workplace_insecurity`, `anger_injustice`, `anger_disrespect`, `keeping_promises`, `family_conflict`, and `father_child_conflict`.
- **Before vs. After on the 202-Question Set:**
  - Before: `111 / 165` (`67.27%`) `GUIDANCE` (`54` abstained); `0 / 36` false `GUIDANCE` on non-answerables.
  - After: `122 / 166` (`73.49%`) `GUIDANCE` (including `TL03` reconciled); `0 / 36` false `GUIDANCE` on non-answerables.
- **Reproducing Regression Test:** `tests/phase_remediation-semantic-gate.test.ts` verifies `EXM10`, `FAM02`, `FAM03`, `FAM08`, `JOB03`, `JOB04`, and `JOB08` no longer misclassify as `OUT_OF_DOMAIN` or `general_life_confusion`.
