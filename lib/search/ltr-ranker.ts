import fs from "fs";
import path from "path";

export const LTR_FEATURE_NAMES = [
  "bm25fScore",
  "tfidfScore",
  "phraseScore",
  "proximityScore",
  "ontologyAlignment",
  "situationSimilarity",
  "rootCauseSimilarity",
  "actionSimilarity",
  "relationshipCompatibility",
  "conflictCompatibility",
  "consequenceCompatibility",
  "resolutionCompatibility",
  "queryExpansionProvenance",
  "metadataCompatibility",
  "sourceVerificationScore",
] as const;

export interface LTRTreeNode {
  featureIdx: number;
  threshold: number;
  leftVal: number;
  rightVal: number;
}

export interface LTRModelArtifact {
  version: string;
  algorithm: "pairwise_gbdt_lambdarank";
  trainedAt: string;
  featureNames: string[];
  learningRate: number;
  baseScore: number;
  trees: LTRTreeNode[];
  trainMetrics: {
    groupedQueries: number;
    pairsTrained: number;
    ndcgAt3: number;
    mrr: number;
  };
  valMetrics: {
    groupedQueries: number;
    ndcgAt3: number;
    mrr: number;
  };
}

let cachedLTR: LTRModelArtifact | null = null;

export function loadLTRModelArtifact(): LTRModelArtifact | null {
  if (cachedLTR) return cachedLTR;
  const p = path.join(process.cwd(), "models", "ramayana_ltr_ranker_v2.json");
  if (!fs.existsSync(p)) return null;
  try {
    cachedLTR = JSON.parse(fs.readFileSync(p, "utf8")) as LTRModelArtifact;
    return cachedLTR;
  } catch {
    return null;
  }
}

export function clearLTRModelCache(): void {
  cachedLTR = null;
}

export function predictLTRScore(features: number[], artifact?: LTRModelArtifact | null): number {
  const model = artifact ?? loadLTRModelArtifact();
  if (!model || !model.trees || model.trees.length === 0) {
    // Deterministic linear fallback if model file is absent
    return Number(
      (
        0.22 * (features[4] || 0) +
        0.20 * (features[5] || 0) +
        0.15 * (features[0] || 0) +
        0.15 * (features[9] || 0) +
        0.12 * (features[13] || 0) +
        0.08 * (features[3] || 0) +
        0.08 * (features[14] || 0)
      ).toFixed(4)
    );
  }

  let raw = model.baseScore || 0;
  for (const t of model.trees) {
    const val = features[t.featureIdx] ?? 0;
    raw += model.learningRate * (val <= t.threshold ? t.leftVal : t.rightVal);
  }
  const prob = 1 / (1 + Math.exp(-Math.max(-20, Math.min(20, raw))));
  return Number(prob.toFixed(4));
}

/**
 * Computes token-proximity score: rewards candidates where query terms appear
 * close together within a sliding window in the incident's situation & context text.
 */
export function computeProximityScore(queryTokens: string[], targetText: string): number {
  if (queryTokens.length < 2) return 0;
  const qSet = new Set(queryTokens.map((t) => t.toLowerCase()));
  const docTokens = targetText
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1);

  if (docTokens.length === 0) return 0;
  const windowSize = 8;
  let bestCluster = 0;

  for (let i = 0; i < docTokens.length; i++) {
    if (!qSet.has(docTokens[i])) continue;
    const seenInWindow = new Set<string>([docTokens[i]]);
    const end = Math.min(docTokens.length, i + windowSize);
    for (let j = i + 1; j < end; j++) {
      if (qSet.has(docTokens[j])) seenInWindow.add(docTokens[j]);
    }
    if (seenInWindow.size > bestCluster) bestCluster = seenInWindow.size;
  }

  return Number(Math.min(1, bestCluster / Math.min(4, qSet.size)).toFixed(4));
}
