# Multilingual NLP Audit
**Shrimad Valmiki Ramayana GPT**

---

## 1. Module & Capabilities
- **Primary Module:** `lib/nlp/question-understanding.ts`, `lib/nlp/intent-profile.ts`, `lib/nlp/phase4-pipeline.ts`.
- **Supported Languages:** English, Telugu script (`[\u0C00-\u0C7F]`), Telugu transliteration (Tenglish), and Mixed Telugu-English (`detectLanguage`).
- **Multilingual Semantic Normalization:** `normalizeMultilingualText()` normalizes Telugu script, Telugu transliteration (e.g., `pariksha` → `exam`, `bhayam` → `fear`, `udyogam` → `job`, `dharma` → `righteousness`), and common spelling typos (`suffring`, `betrayl`, `disapointed`) while preserving the original query.
- **Problem vs. Emotion Separation:**
  - `checkAmbiguous()` blocks emotion-only queries (e.g., `"నాకు చాలా భయంగా ఉంది."`, `"I feel anxious"`, `"I am sad"`) and forces `CLARIFICATION` rather than guessing an incident from emotion alone.
  - `understandQuestion()` extracts `mainProblem`, `actualSituation`, `situationType`, `rootCause`, `emotionalContext`, `peopleInvolved`, `userActions`, and `expectedOutcome` as distinct fields.
  - Example 1 (`"Tomorrow exam undhi, result ela vasthundho ani bayam ga undhi."`) → `situationType: "exam_fear"`, separated from `emotionalContext: ["fear"]`.
  - Example 2 (`"Naaku job ravatledhu."`) → `situationType: "job_rejection"`, without assuming jealousy or depression.
  - Out-of-domain filter (`checkOutOfDomain()`) blocks STEM, programming, recipes, sports, travel, and banking/loan-interest-rate queries (`NU49`).
