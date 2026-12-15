# Semantic Retrieval Before / After Report (1,000-Q Development/Regression Set)

**Dataset:** `reports/hardcore_1000_dataset.json` (`700` answerable + `300` controls, `SHA-256: 750397D9913C40A8E6957FFEB480A96FBA942A5E9EE9A6A23F525D85A7166DC2`)

| Metric | Before | After | Change |
| --- | --- | --- | --- |
| **Candidate Pool Recall** | `301/700 (43.00%)` | **`334/700 (47.71%)`** | `+4.71 pp` |
| **Recall@3** | `300/700 (42.86%)` | **`333/700 (47.57%)`** | `+4.71 pp` |
| **Top-1 Accuracy** | `252/700 (36.00%)` | **`284/700 (40.57%)`** | `+4.57 pp` |
| **Precision@3 (over Guided)** | `300/493 (60.85%)` | **`333/521 (63.92%)`** | `+3.07 pp` |
| **Incorrect NO_MATCH** | `207/700 (29.57%)` | **`179/700 (25.57%)`** | `-4.00 pp` |
| **False Acceptance (300 Controls)** | `15/300 (5.00%)` | **`1/300 (0.33%)`** | `-4.67 pp` |
| **Shloka Semantic Relevance** | `493/493 (100.00%)` | **`521/521 (100.00%)`** | `0.00 pp` |
| **Sanskrit / English / Telugu Verification** | `493/493 (100.00%)` | **`521/521 (100.00%)`** | `0.00 pp` |

### Language-Wise Improvement on 1,000-Q Dev Set

| Language | Recall@3 Before | Recall@3 After | Incorrect NO_MATCH Before | Incorrect NO_MATCH After |
| --- | --- | --- | --- | --- |
| English (`en`, 175) | `53/175 (30.29%)` | **`71/175 (40.57%)`** | `72/175 (41.14%)` | **`59/175 (33.71%)`** |
| Telugu Script (`te_script`, 175) | `90/175 (51.43%)` | **`96/175 (54.86%)`** | `33/175 (18.86%)` | **`27/175 (15.43%)`** |
| Telugu Translit (`te_translit`, 175) | `78/175 (44.57%)` | **`81/175 (46.29%)`** | `44/175 (25.14%)` | **`41/175 (23.43%)`** |
| Mixed (`mixed`, 175) | `79/175 (45.14%)` | **`85/175 (48.57%)`** | `58/175 (33.14%)` | **`52/175 (29.71%)`** |
