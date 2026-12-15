# 09 – Failure & Limitation Analysis
**Shrimad Ramayana GPT – Final Independent Audit**

---

## 1. Discovered Defects & Limitations (Unmodified During Audit)

### Defect 1 (High – Semantic Precision): False & Weak Matches on Fresh Unseen Questions (`15 / 111`)
- **Evidence:** In the 202-question unseen audit, `15 / 111` (`13.51%`) `GUIDANCE` responses were semantically misaligned or weak thematic matches, e.g.:
  - `EXM04` (*"I failed an important exam and I feel worthless..."*) → `EVT_UTTARA_016 (7.16.26)` (Ravana uprooting Mount Kailash).
  - `TE07` (*"పెద్ద బాధ్యతను చూసి నాకు నా శక్తిపై సందేహం..."*) → `EVT_BALA_002 (1.2.15)` (Krauncha bird).
  - `TE12` (*"తప్పు చేస్తున్న అధికారికి నిజం చెప్పాలా..."*) → `INC_060 (7.53.1)` (King Nriga).
  - `FER03` (*"I have to face a powerful opponent alone..."*) → `INC_026 (7.49.1)` (Valmiki sheltering Sita).
  - `TL09` (*"Mundu manalni ibbandi pettina vyakti ipudu sharanu korithe..."*) → `INC_042 (2.22.3)` instead of Vibhishana Sharanagati (`6.18.33`).
- **Root Cause Area:** `lib/phase2/contextual-ranker.ts`, `lib/phase2/incident-evidence.ts`, and `lib/nlp/ranking-pipeline.ts` allow broad emotion/keyword overlap (e.g., `sadness`/`worthless`/`fear`/`shelter`) to pass the `0.42` gate when the incident's core conflict differs from the user's situation.
- **Recommended Correction:** Tighten situation-conflict alignment checks so generic emotion or single-word overlap (`fear`, `sadness`, `truth`, `shelter`) cannot match unrelated incidents like `EVT_UTTARA_016` or `EVT_BALA_002`.

### Defect 2 (Medium – Recall): Low Answerable Coverage on Fresh Unseen Phrasings (`111 / 165 = 67.27%`)
- **Evidence:** `54 / 165` (`32.73%`) genuinely answerable unseen questions returned `NO_MATCH`, especially in `duty` (`3/10`), `friendship` (`4/10`), `ethics` (`4/10`), `job_rejection` (`5/12`), and `family_resp` (`5/10`).
- **Recommended Correction:** Expand synonym/concept mapping in `lib/nlp/question-understanding.ts` and `lib/phase2/incident-understanding.ts` for natural everyday phrasings without lowering the `0.42` evidence threshold.

### Defect 3 (Low – API Ergonomics): `GET /api/shlokas` Parameter Handling
- **File:** `app/api/shlokas/route.ts` lines 16–20.
- **Symptom:** Expects `?kanda=&sarga=&shloka=`. Passing `?ref=9.999.999` silently ignores `ref` and defaults to `kanda=1&sarga=1`, returning HTTP `200`.
- **Recommended Correction:** Either parse `?ref=K.S.V` explicitly or return HTTP `400` on unknown query keys.

### Limitation 4 (Operational – Persistence & Scaling): In-Memory Feedback Store & Rate Limiter
- **Files:** `app/api/feedback/route.ts` line 12 (`feedbackStore`), `lib/security/api-guard.ts` (in-memory `Map`).
- **Impact:** Feedback submissions and rate-limit counters reset on server restart and are not shared across multi-instance deployments.
