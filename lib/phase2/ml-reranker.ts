import fs from "fs";
import path from "path";
import { QuestionUnderstanding } from "../nlp/question-understanding";
import { RetrievedCandidate } from "./dynamic-retrieval";
import { TwelveDimensionRelevance } from "./relevance-analyzer";
import { evaluateIncidentEvidenceGate } from "./incident-evidence";

export const ML_FEATURE_NAMES = [
  "situationSimilarity",
  "rootCauseSimilarity",
  "contextSimilarity",
  "emotionalSimilarity",
  "characterActionRelevance",
  "decisionSimilarity",
  "consequenceSimilarity",
  "lifePrincipleRelevance",
  "evidenceSupport",
  "bm25Normalized",
  "denseE5Score",
  "intentProfileScore",
  "compatibilityMatch",
  "contradictionPenalty",
] as const;

export interface TrainedMLPModel {
  type: "mlp_cross_encoder";
  inputDim: number;
  hidden1Dim: number;
  hidden2Dim: number;
  w1: number[][];
  b1: number[];
  w2: number[][];
  b2: number[];
  w3: number[];
  b3: number;
}

export interface TrainedLogisticModel {
  type: "logistic_regression";
  weights: number[];
  bias: number;
}

export interface DecisionStump {
  featureIdx: number;
  threshold: number;
  polarity: 1 | -1;
  alpha: number;
}

export interface TrainedBoostedStumps {
  type: "boosted_stumps";
  stumps: DecisionStump[];
}

export interface SavedMLArtifact {
  version: string;
  trainedAt: string;
  featureNames: string[];
  featureMean: number[];
  featureStd: number[];
  bestModelName: "mlp_cross_encoder" | "logistic_regression" | "boosted_stumps";
  logisticRegression: TrainedLogisticModel;
  mlpCrossEncoder: TrainedMLPModel;
  boostedStumps: TrainedBoostedStumps;
  exactMatchThreshold: number;
}

let cachedArtifact: SavedMLArtifact | null = null;

export function loadSavedMLArtifact(): SavedMLArtifact | null {
  if (cachedArtifact) return cachedArtifact;
  const p = path.join(process.cwd(), "models", "ramayana_ml_models_v1.json");
  if (!fs.existsSync(p)) return null;
  try {
    cachedArtifact = JSON.parse(fs.readFileSync(p, "utf8")) as SavedMLArtifact;
    return cachedArtifact;
  } catch {
    return null;
  }
}

export function extractPairFeatures(
  understanding: QuestionUnderstanding,
  candidate: RetrievedCandidate,
  dim: TwelveDimensionRelevance,
  intentScore: number,
  denseE5Score: number
): number[] {
  const gate = evaluateIncidentEvidenceGate(understanding, candidate.incident, dim, intentScore);
  const compatibilityMatch = gate.allEssentialPass ? 1 : -1;

  return [
    dim.situationSimilarity,
    dim.rootCauseSimilarity,
    dim.contextSimilarity,
    dim.emotionalSimilarity,
    dim.characterActionRelevance,
    dim.decisionSimilarity,
    dim.consequenceSimilarity,
    dim.lifePrincipleRelevance,
    dim.evidenceSupport,
    Math.min(1, candidate.scores.bm25),
    Math.max(0, Math.min(1, denseE5Score)),
    Math.max(0, Math.min(1, intentScore)),
    compatibilityMatch,
    dim.contradictionPenalty,
  ];
}

export function standardizeFeatures(
  x: number[],
  mean: number[],
  std: number[]
): number[] {
  return x.map((v, i) => (v - (mean[i] || 0)) / (std[i] > 1e-6 ? std[i] : 1));
}

export function sigmoid(z: number): number {
  if (z > 30) return 1;
  if (z < -30) return 0;
  return 1 / (1 + Math.exp(-z));
}

export function predictLogistic(model: TrainedLogisticModel, xStd: number[]): number {
  let z = model.bias;
  for (let i = 0; i < xStd.length; i++) {
    z += model.weights[i] * xStd[i];
  }
  return sigmoid(z);
}

export function predictMLP(model: TrainedMLPModel, xStd: number[]): number {
  const h1 = new Array(model.hidden1Dim).fill(0);
  for (let j = 0; j < model.hidden1Dim; j++) {
    let sum = model.b1[j];
    for (let i = 0; i < model.inputDim; i++) sum += model.w1[j][i] * xStd[i];
    h1[j] = sum > 0 ? sum : 0; // ReLU
  }
  const h2 = new Array(model.hidden2Dim).fill(0);
  for (let j = 0; j < model.hidden2Dim; j++) {
    let sum = model.b2[j];
    for (let i = 0; i < model.hidden1Dim; i++) sum += model.w2[j][i] * h1[i];
    h2[j] = sum > 0 ? sum : 0; // ReLU
  }
  let out = model.b3;
  for (let i = 0; i < model.hidden2Dim; i++) out += model.w3[i] * h2[i];
  return sigmoid(out);
}

export function predictBoostedStumps(model: TrainedBoostedStumps, xStd: number[]): number {
  let score = 0;
  let totalAlpha = 0;
  for (const s of model.stumps) {
    const pred = s.polarity * (xStd[s.featureIdx] >= s.threshold ? 1 : -1);
    score += s.alpha * pred;
    totalAlpha += Math.abs(s.alpha);
  }
  const norm = totalAlpha > 0 ? score / totalAlpha : 0; // [-1, 1]
  return sigmoid(3.0 * norm);
}

export function scoreWithMLReranker(
  understanding: QuestionUnderstanding,
  candidate: RetrievedCandidate,
  dim: TwelveDimensionRelevance,
  intentScore: number,
  denseE5Score: number
): { mlScore: number; modelUsed: string; features: number[] } {
  const features = extractPairFeatures(understanding, candidate, dim, intentScore, denseE5Score);
  const artifact = loadSavedMLArtifact();
  if (!artifact) {
    return { mlScore: 0, modelUsed: "none", features };
  }
  const xStd = standardizeFeatures(features, artifact.featureMean, artifact.featureStd);
  let prob = 0;
  if (artifact.bestModelName === "mlp_cross_encoder") {
    prob = predictMLP(artifact.mlpCrossEncoder, xStd);
  } else if (artifact.bestModelName === "boosted_stumps") {
    prob = predictBoostedStumps(artifact.boostedStumps, xStd);
  } else {
    prob = predictLogistic(artifact.logisticRegression, xStd);
  }
  return {
    mlScore: Number(prob.toFixed(4)),
    modelUsed: `${artifact.bestModelName}:${artifact.version}`,
    features,
  };
}
