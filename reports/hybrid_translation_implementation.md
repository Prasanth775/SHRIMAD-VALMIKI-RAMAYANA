# 100% Local On-Demand Sanskrit-to-English & Telugu Translation Audit

## 1. External API Removal Verification
- `lib/translation/online-provider.ts` has been **completely deleted**.
- Zero references to `GOOGLE_TRANSLATE_API_KEY`, `translation.googleapis.com`, or `GoogleCloudTranslateProvider` exist in application or test code.
- Zero external translation endpoints, LLMs, cloud services, or model downloads are used.

## 2. Local On-Demand Architecture
1. **Approved Local Corpus:** Reuses the `56` verified local English/Telugu shloka translations immediately (`status: approved`).
2. **Persistent Local Cache:** `data/shloka-translations/ondemand-cache.json` caches EN and TE independently per `coordinate::sourceHash::targetLang::providerVersion`.
3. **Local Refrain Similarity:** Matches identical or near-identical (`>= 0.92` Jaccard) Sanskrit refrains against verified local verses (`status: pending_review`).
4. **Local Sanskrit NLP:** Tokenizes, normalizes Devanagari, splits common particles and conservative *vibhakti* endings, maps `SANSKRIT_VOCABULARY` (`109` words) + curated Telugu equivalents, and reports unresolved words explicitly (`status: partial` or `unavailable`).

## 3. Honest Capabilities & Limitations
- Approved full-verse translations exist locally for `56 / 22,681` unique coordinates (`0.247%`).
- Remaining shlokas receive honest partial word-level glosses (`partial`) where known Sanskrit words appear, or `unavailable` when local lexicon coverage is zero — never fabricated sentence translations.
