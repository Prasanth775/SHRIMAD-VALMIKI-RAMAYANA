import fs from "fs";
import path from "path";
import {
  ML_FEATURE_NAMES,
  SavedMLArtifact,
  TrainedBoostedStumps,
  TrainedLogisticModel,
  TrainedMLPModel,
  predictBoostedStumps,
  predictLogistic,
  predictMLP,
  sigmoid,
  standardizeFeatures,
} from "../lib/phase2/ml-reranker";

interface MLRow {
  familyId: string;
  split: "train" | "val" | "test";
  language: string;
  question: string;
  incidentId: string;
  shlokaRefs: string[];
  label: 0 | 1;
  features: number[];
}

function loadSplit(name: string): MLRow[] {
  const p = path.join(process.cwd(), "data", "ml", `${name}.jsonl`);
  return fs
    .readFileSync(p, "utf8")
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l) as MLRow);
}

function computeStats(rows: MLRow[], dim: number) {
  const mean = new Array(dim).fill(0);
  const std = new Array(dim).fill(0);
  for (const r of rows) for (let i = 0; i < dim; i++) mean[i] += r.features[i];
  for (let i = 0; i < dim; i++) mean[i] /= rows.length || 1;
  for (const r of rows) for (let i = 0; i < dim; i++) std[i] += (r.features[i] - mean[i]) ** 2;
  for (let i = 0; i < dim; i++) std[i] = Math.sqrt(std[i] / (rows.length || 1)) || 1;
  return { mean, std };
}

function evaluatePredictions(rows: MLRow[], probs: number[], threshold: number = 0.5) {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  const fpCases: Array<{ question: string; incidentId: string; prob: number }> = [];
  const fnCases: Array<{ question: string; incidentId: string; prob: number }> = [];

  for (let i = 0; i < rows.length; i++) {
    const pred = probs[i] >= threshold ? 1 : 0;
    const y = rows[i].label;
    if (pred === 1 && y === 1) tp++;
    else if (pred === 1 && y === 0) {
      fp++;
      fpCases.push({ question: rows[i].question, incidentId: rows[i].incidentId, prob: Number(probs[i].toFixed(4)) });
    } else if (pred === 0 && y === 0) tn++;
    else {
      fn++;
      fnCases.push({ question: rows[i].question, incidentId: rows[i].incidentId, prob: Number(probs[i].toFixed(4)) });
    }
  }
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const accuracy = rows.length > 0 ? (tp + tn) / rows.length : 0;

  const prCurve = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map((th) => {
    let ctp = 0, cfp = 0, cfn = 0;
    for (let i = 0; i < rows.length; i++) {
      const p = probs[i] >= th ? 1 : 0;
      if (p === 1 && rows[i].label === 1) ctp++;
      else if (p === 1 && rows[i].label === 0) cfp++;
      else if (p === 0 && rows[i].label === 1) cfn++;
    }
    const pr = ctp + cfp > 0 ? ctp / (ctp + cfp) : 1;
    const rc = ctp + cfn > 0 ? ctp / (ctp + cfn) : 0;
    return { threshold: th, precision: Number(pr.toFixed(4)), recall: Number(rc.toFixed(4)) };
  });

  return {
    accuracy: Number(accuracy.toFixed(4)),
    precision: Number(precision.toFixed(4)),
    recall: Number(recall.toFixed(4)),
    f1: Number(f1.toFixed(4)),
    confusionMatrix: { tp, fp, tn, fn },
    prCurve,
    fpCases,
    fnCases,
  };
}

function trainLogisticRegression(trainX: number[][], trainY: number[], epochs = 400, lr = 0.08, l2 = 0.01): TrainedLogisticModel {
  const dim = trainX[0].length;
  const weights = new Array(dim).fill(0);
  let bias = 0;

  for (let ep = 0; ep < epochs; ep++) {
    const gradW = new Array(dim).fill(0);
    let gradB = 0;
    for (let n = 0; n < trainX.length; n++) {
      let z = bias;
      for (let i = 0; i < dim; i++) z += weights[i] * trainX[n][i];
      const err = sigmoid(z) - trainY[n];
      gradB += err;
      for (let i = 0; i < dim; i++) gradW[i] += err * trainX[n][i];
    }
    for (let i = 0; i < dim; i++) {
      weights[i] -= lr * (gradW[i] / trainX.length + l2 * weights[i]);
    }
    bias -= lr * (gradB / trainX.length);
  }
  return { type: "logistic_regression", weights, bias };
}

function seededRand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function trainMLP(trainX: number[][], trainY: number[], epochs = 350, lr = 0.04, l2 = 0.005): TrainedMLPModel {
  const inputDim = trainX[0].length;
  const h1Dim = 16;
  const h2Dim = 8;
  const rnd = seededRand(42);

  const w1 = Array.from({ length: h1Dim }, () => Array.from({ length: inputDim }, () => (rnd() - 0.5) * 0.3));
  const b1 = new Array(h1Dim).fill(0.01);
  const w2 = Array.from({ length: h2Dim }, () => Array.from({ length: h1Dim }, () => (rnd() - 0.5) * 0.3));
  const b2 = new Array(h2Dim).fill(0.01);
  const w3 = Array.from({ length: h2Dim }, () => (rnd() - 0.5) * 0.3);
  let b3 = 0;

  for (let ep = 0; ep < epochs; ep++) {
    for (let n = 0; n < trainX.length; n++) {
      const x = trainX[n];
      const y = trainY[n];

      const z1 = new Array(h1Dim).fill(0);
      const a1 = new Array(h1Dim).fill(0);
      for (let j = 0; j < h1Dim; j++) {
        let s = b1[j];
        for (let i = 0; i < inputDim; i++) s += w1[j][i] * x[i];
        z1[j] = s;
        a1[j] = s > 0 ? s : 0;
      }

      const z2 = new Array(h2Dim).fill(0);
      const a2 = new Array(h2Dim).fill(0);
      for (let j = 0; j < h2Dim; j++) {
        let s = b2[j];
        for (let i = 0; i < h1Dim; i++) s += w2[j][i] * a1[i];
        z2[j] = s;
        a2[j] = s > 0 ? s : 0;
      }

      let out = b3;
      for (let i = 0; i < h2Dim; i++) out += w3[i] * a2[i];
      const pred = sigmoid(out);
      const dOut = pred - y;

      const dA2 = new Array(h2Dim).fill(0);
      for (let i = 0; i < h2Dim; i++) {
        dA2[i] = dOut * w3[i];
        w3[i] -= lr * (dOut * a2[i] + l2 * w3[i]);
      }
      b3 -= lr * dOut;

      const dA1 = new Array(h1Dim).fill(0);
      for (let j = 0; j < h2Dim; j++) {
        const dz2 = z2[j] > 0 ? dA2[j] : 0;
        for (let i = 0; i < h1Dim; i++) {
          dA1[i] += dz2 * w2[j][i];
          w2[j][i] -= lr * (dz2 * a1[i] + l2 * w2[j][i]);
        }
        b2[j] -= lr * dz2;
      }

      for (let j = 0; j < h1Dim; j++) {
        const dz1 = z1[j] > 0 ? dA1[j] : 0;
        for (let i = 0; i < inputDim; i++) {
          w1[j][i] -= lr * (dz1 * x[i] + l2 * w1[j][i]);
        }
        b1[j] -= lr * dz1;
      }
    }
  }

  return { type: "mlp_cross_encoder", inputDim, hidden1Dim: h1Dim, hidden2Dim: h2Dim, w1, b1, w2, b2, w3, b3 };
}

function trainBoostedStumps(trainX: number[][], trainY: number[], rounds = 25): TrainedBoostedStumps {
  const n = trainX.length;
  const dim = trainX[0].length;
  const ySigned = trainY.map((y) => (y === 1 ? 1 : -1));
  let sampleW = new Array(n).fill(1 / n);
  const stumps: TrainedBoostedStumps["stumps"] = [];

  for (let r = 0; r < rounds; r++) {
    let bestErr = Infinity;
    let bestFeature = 0;
    let bestThresh = 0;
    let bestPol: 1 | -1 = 1;

    for (let f = 0; f < dim; f++) {
      const vals = Array.from(new Set(trainX.map((row) => row[f]))).sort((a, b) => a - b);
      for (const th of vals) {
        for (const pol of [1, -1] as const) {
          let err = 0;
          for (let i = 0; i < n; i++) {
            const p = pol * (trainX[i][f] >= th ? 1 : -1);
            if (p !== ySigned[i]) err += sampleW[i];
          }
          if (err < bestErr) {
            bestErr = err;
            bestFeature = f;
            bestThresh = th;
            bestPol = pol;
          }
        }
      }
    }

    const clippedErr = Math.max(1e-6, Math.min(0.4999, bestErr));
    const alpha = 0.5 * Math.log((1 - clippedErr) / clippedErr);
    stumps.push({ featureIdx: bestFeature, threshold: bestThresh, polarity: bestPol, alpha });

    let zSum = 0;
    for (let i = 0; i < n; i++) {
      const p = bestPol * (trainX[i][bestFeature] >= bestThresh ? 1 : -1);
      sampleW[i] *= Math.exp(-alpha * ySigned[i] * p);
      zSum += sampleW[i];
    }
    for (let i = 0; i < n; i++) sampleW[i] /= zSum || 1;
  }

  return { type: "boosted_stumps", stumps };
}

async function main() {
  const tStart = Date.now();
  const trainRows = loadSplit("train");
  const valRows = loadSplit("val");
  const testRows = loadSplit("test");

  const { mean, std } = computeStats(trainRows, ML_FEATURE_NAMES.length);
  const stdRows = (rows: MLRow[]) => rows.map((r) => standardizeFeatures(r.features, mean, std));

  const trainX = stdRows(trainRows);
  const trainY = trainRows.map((r) => r.label);
  const valX = stdRows(valRows);
  const testX = stdRows(testRows);

  const logModel = trainLogisticRegression(trainX, trainY);
  const mlpModel = trainMLP(trainX, trainY);
  const boostModel = trainBoostedStumps(trainX, trainY);

  const models = [
    { name: "logistic_regression" as const, pred: (x: number[]) => predictLogistic(logModel, x) },
    { name: "mlp_cross_encoder" as const, pred: (x: number[]) => predictMLP(mlpModel, x) },
    { name: "boosted_stumps" as const, pred: (x: number[]) => predictBoostedStumps(boostModel, x) },
  ];

  const report: Record<string, any> = {
    timestamp: new Date().toISOString(),
    trainingDurationMs: 0,
    datasetSizes: { train: trainRows.length, val: valRows.length, test: testRows.length },
    models: {},
  };

  let bestName: SavedMLArtifact["bestModelName"] = "mlp_cross_encoder";
  let bestValF1 = -1;

  for (const m of models) {
    const valProbs = valX.map(m.pred);
    const testProbs = testX.map(m.pred);
    const valEval = evaluatePredictions(valRows, valProbs, 0.5);
    const testEval = evaluatePredictions(testRows, testProbs, 0.5);
    report.models[m.name] = { val: valEval, test: testEval };
    if (valEval.f1 > bestValF1) {
      bestValF1 = valEval.f1;
      bestName = m.name;
    }
    console.log(
      `${m.name}: val(P=${valEval.precision}, R=${valEval.recall}, F1=${valEval.f1}) | test(P=${testEval.precision}, R=${testEval.recall}, F1=${testEval.f1})`
    );
  }

  report.bestModelName = bestName;
  report.trainingDurationMs = Date.now() - tStart;

  const artifact: SavedMLArtifact = {
    version: "v1.0.0",
    trainedAt: new Date().toISOString(),
    featureNames: [...ML_FEATURE_NAMES],
    featureMean: mean,
    featureStd: std,
    bestModelName: bestName,
    logisticRegression: logModel,
    mlpCrossEncoder: mlpModel,
    boostedStumps: boostModel,
    exactMatchThreshold: 0.7,
  };

  fs.mkdirSync(path.join(process.cwd(), "models"), { recursive: true });
  fs.writeFileSync(
    path.join(process.cwd(), "models", "ramayana_ml_models_v1.json"),
    JSON.stringify(artifact, null, 2),
    "utf8"
  );
  fs.writeFileSync(
    path.join(process.cwd(), "reports", "ml_training_metrics.json"),
    JSON.stringify(report, null, 2),
    "utf8"
  );
  console.log(`Saved models/ramayana_ml_models_v1.json (best=${bestName}) in ${report.trainingDurationMs}ms.`);
}

main();
