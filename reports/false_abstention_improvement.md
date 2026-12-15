# False Abstention Improvement
**Shrimad Ramayana GPT – Final Production Release**

---

## 1. Improvements Made Without Lowering Thresholds

- Scoped `\bclass\b` in `OUT_OF_DOMAIN_PATTERNS` (`lib/nlp/question-understanding.ts`) to programming contexts so academic `"top the class"` queries (`EXM10`, `F_EXM10`) are not misclassified as `OUT_OF_DOMAIN`.
- Expanded generalized situation patterns for `repeated_failure_perseverance`, `workplace_insecurity`, `anger_injustice`, `anger_disrespect`, `keeping_promises`, `family_conflict`, and `father_child_conflict`.
- Fixed Telugu `బాధ*`/`నిరాశ*` normalization so job-rejection and loneliness queries are no longer hijacked by `grief_bereavement`.

## 2. Coverage Progression (0 False Guidance on Controls Maintained)

- **202-Question Set:** Improved from `111 / 165` (`67.27%`) → `122 / 166` (`73.49%`), with `0 / 36` false `GUIDANCE`.
- **Fresh 204-Question Set:** Achieved `142 / 164` (`86.59%`) `GUIDANCE`, with `40 / 40` (`100%`) abstention/clarification on non-answerable controls (`0` false `GUIDANCE`).
- Remaining `22 / 164` (`13.41%`) abstentions on the fresh 204 set reflect conservative `NO_MATCH` boundary enforcement under the `0.42` evidence gate rather than forcing weak matches.
