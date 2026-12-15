# Phase 11 – Security, Performance & Reliability Report
**Shrimad Ramayana GPT**

---

## 1. Security Hardening

1. **Input Sanitization & Bounds (`lib/security/api-guard.ts`)**
   - `sanitizeTextInput(raw, maxLen)`: Strips ASCII control characters (`\u0000-\u001f`, `\u007f`), normalizes whitespace, and enforces maximum input length.
   - Wired into `/api/ask`, `/api/characters`, `/api/incidents`, `/api/shlokas`, and `/api/feedback`.
2. **Rate Limiting (`checkRateLimit`, `getClientKey`)**
   - Sliding-window per-client rate limiter protecting all API endpoints against burst abuse, returning HTTP `429` with `X-Trace-Id` when exceeded (`120 req/min` on `/api/ask`, `60 req/min` on explorer/feedback routes).
3. **Structured Error Handling & Traceability (`createTraceId`)**
   - All API error responses include a correlation `traceId` without leaking stack traces or internal filesystem paths.
4. **React Error Boundary (`app/error.tsx`)**
   - Graceful UI fallback with retry control (`reset()`) when a client-side rendering error occurs, preserving `localStorage` bookmarks and history.

## 2. Performance & Reliability

1. **In-Memory Corpus Indexing**:
   - The 7 Kanda JSONs (22,742 verses) are loaded and indexed in-memory once per server process rather than re-parsing JSON files per request.
   - Static generation (`npm run build`) pre-renders `/`, `/answer`, `/explore`, and `/library` as static HTML/JS bundles while keeping `/api/*` dynamic.
2. **Deterministic Zero-External-Dependency Retrieval**:
   - Core NLP, retrieval, verification, character intelligence, and story intelligence execute deterministically offline with zero external LLM/vector-DB latency or failure modes.

## 3. Verification Results

- `npx vitest run tests/api.test.ts tests/phase10-11-api-security.test.ts`: verified alongside `npm run build`.
