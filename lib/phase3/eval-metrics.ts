/**
 * Phase 3.1 — Deterministic Information Retrieval & Grounding Metric Calculator
 *
 * Clearly distinguishes:
 * - Hit Rate@3: fraction of queries with >= 1 relevant result in top-3
 * - Recall@3: average over queries of (relevant_in_top3 / total_relevant_in_ground_truth)
 * - Precision@1, Precision@3, F1@3, MRR, NDCG@3
 */

export interface QueryEvalObservation {
  returnedKeys: string[];
  relevantKeys: string[];
}

export interface IRMetricsSummary {
  queryCount: number;
  precisionAt1: number;
  precisionAt3: number;
  hitRateAt3: number;
  recallAt3: number;
  f1At3: number;
  mrr: number;
  ndcgAt3: number;
}

function dcg(rels: number[]): number {
  return rels.reduce((sum, rel, idx) => sum + rel / Math.log2(idx + 2), 0);
}

export function computeIRMetrics(observations: QueryEvalObservation[]): IRMetricsSummary {
  const n = observations.length;
  if (n === 0) {
    return {
      queryCount: 0,
      precisionAt1: 0,
      precisionAt3: 0,
      hitRateAt3: 0,
      recallAt3: 0,
      f1At3: 0,
      mrr: 0,
      ndcgAt3: 0,
    };
  }

  let p1Sum = 0;
  let p3Sum = 0;
  let hitRateSum = 0;
  let recallSum = 0;
  let mrrSum = 0;
  let ndcgSum = 0;

  for (const obs of observations) {
    const top3 = obs.returnedKeys.slice(0, 3);
    const relSet = new Set(obs.relevantKeys);
    const rels = top3.map((k) => (relSet.has(k) ? 1 : 0));

    if (rels[0] === 1) p1Sum += 1;
    const hits = rels.filter((r) => r === 1).length;
    p3Sum += top3.length > 0 ? hits / top3.length : 0;
    hitRateSum += hits > 0 ? 1 : 0;
    recallSum += relSet.size > 0 ? hits / relSet.size : 0;

    const firstHitIdx = rels.indexOf(1);
    mrrSum += firstHitIdx >= 0 ? 1 / (firstHitIdx + 1) : 0;

    const idealRels = [1, 1, 1].slice(0, Math.min(3, relSet.size));
    const idcg = dcg(idealRels);
    ndcgSum += idcg > 0 ? dcg(rels) / idcg : 0;
  }

  const precisionAt1 = p1Sum / n;
  const precisionAt3 = p3Sum / n;
  const hitRateAt3 = hitRateSum / n;
  const recallAt3 = recallSum / n;
  const f1At3 = precisionAt3 + recallAt3 > 0 ? (2 * precisionAt3 * recallAt3) / (precisionAt3 + recallAt3) : 0;

  return {
    queryCount: n,
    precisionAt1,
    precisionAt3,
    hitRateAt3,
    recallAt3,
    f1At3,
    mrr: mrrSum / n,
    ndcgAt3: ndcgSum / n,
  };
}
