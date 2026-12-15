import fs from "fs";
import path from "path";
import {
  buildDeepQuestionProfile,
  generateExpandedQueries,
  getSevenKandaDeepIndex,
  searchSevenKandasBM25F,
} from "../lib/search/deep-search-engine";
import { matchProfileToOntology, scoreIncidentOntologyAlignment } from "../lib/search/corpus-ontology";
import { computeProximityScore, LTR_FEATURE_NAMES, LTRModelArtifact, LTRTreeNode } from "../lib/search/ltr-ranker";
import { analyzeMeaningRelevance } from "../lib/phase2/relevance-analyzer";
import { evaluateIncidentEvidenceGate } from "../lib/phase2/incident-evidence";
import { RetrievedCandidate } from "../lib/phase2/dynamic-retrieval";

interface LabeledGroup {
  familyId: string;
  split: "train" | "val";
  question: string;
  relevantIds: string[];
}

// Grouped training & validation queries (strictly disjoint from the 205-Q and 500-Q blind test sets)
const LTR_GROUPS: LabeledGroup[] = [
  { familyId: "F01", split: "train", question: "I am terrified before my university exam even though I prepared well.", relevantIds: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { familyId: "F01", split: "train", question: "Pariksha mundu chala bhayam ga undi.", relevantIds: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { familyId: "F01", split: "train", question: "Repu viva exam undi, chala tension ga feel avuthunna.", relevantIds: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { familyId: "F02", split: "train", question: "I keep failing job interviews and feel like giving up.", relevantIds: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { familyId: "F02", split: "train", question: "Enni sarlu try chesina success ravatledhu.", relevantIds: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { familyId: "F03", split: "train", question: "My boss does not recognize my effort and rewards someone else.", relevantIds: ["INC_031", "INC_036", "INC_057"] },
  { familyId: "F03", split: "train", question: "Nannu evaru appreciate cheyatledu, naa kashtam waste avuthondi.", relevantIds: ["INC_031", "INC_036", "INC_057"] },
  { familyId: "F04", split: "train", question: "My team refuses to coordinate and keeps arguing.", relevantIds: ["INC_032", "INC_031", "INC_036", "INC_067"] },
  { familyId: "F05", split: "train", question: "My sudden anger hurts people close to me.", relevantIds: ["INC_042", "INC_033"] },
  { familyId: "F05", split: "train", question: "Kopam vachinappudu naa maatalu adupu lo undatledhu.", relevantIds: ["INC_042", "INC_033"] },
  { familyId: "F06", split: "train", question: "My father asked me to sacrifice my rights to honor his word.", relevantIds: ["INC_019", "INC_011", "INC_054"] },
  { familyId: "F07", split: "train", question: "My brother and I stopped speaking after a misunderstanding.", relevantIds: ["INC_013", "INC_020"] },
  { familyId: "F08", split: "train", question: "My stepmother poisoned my father against me.", relevantIds: ["INC_039", "INC_012", "INC_020"] },
  { familyId: "F09", split: "train", question: "My spouse and I are separated and I miss them deeply.", relevantIds: ["INC_016", "INC_024", "INC_026"] },
  { familyId: "F10", split: "train", question: "My manager wants me to falsify an audit report.", relevantIds: ["INC_057", "INC_067", "INC_019", "INC_036"] },
  { familyId: "F11", split: "train", question: "A trusted friend leaked my confidential struggles.", relevantIds: ["INC_028", "INC_025", "INC_067"] },
  { familyId: "F12", split: "train", question: "I overthink the future all night and cannot sleep.", relevantIds: ["INC_055", "INC_010", "INC_008", "INC_007"] },
  { familyId: "F13", split: "train", question: "Should a leader shelter a sincere defector from a rival camp?", relevantIds: ["INC_067", "INC_025", "INC_036"] },
  { familyId: "F14", split: "train", question: "My aging parents depend on me for medical care.", relevantIds: ["INC_011", "INC_019", "INC_053"] },
  { familyId: "F15", split: "train", question: "I cannot let go of resentment toward someone who hurt me.", relevantIds: ["INC_042", "INC_067", "INC_033"] },
  // Disjoint validation families
  { familyId: "V01", split: "val", question: "Nervousness before my final exam makes my hands shake.", relevantIds: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { familyId: "V02", split: "val", question: "Multiple rejections left me discouraged about my career.", relevantIds: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { familyId: "V03", split: "val", question: "Someone else took credit for my hard work at the office.", relevantIds: ["INC_031", "INC_036", "INC_057"] },
  { familyId: "V04", split: "val", question: "My coworkers blame one another instead of cooperating.", relevantIds: ["INC_032", "INC_031", "INC_036", "INC_067"] },
  { familyId: "V05", split: "val", question: "Keeping a solemn promise is causing great hardship.", relevantIds: ["INC_054", "INC_019"] },
  { familyId: "V06", split: "val", question: "How do I control my temper when insulted publicly?", relevantIds: ["INC_042", "INC_033"] },
  { familyId: "V07", split: "val", question: "Bhavishyattu gurinchi rathrantha alochisthu nidra pattatledhu.", relevantIds: ["INC_055", "INC_010", "INC_008", "INC_007"] },
];

interface GroupRows {
  split: "train" | "val";
  items: Array<{ features: number[]; label: number }>;
}

function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-Math.max(-20, Math.min(20, z))));
}

function evalGroups(groups: GroupRows[], trees: LTRTreeNode[], lr: number) {
  let ndcgSum = 0;
  let mrrSum = 0;
  for (const g of groups) {
    const scored = g.items.map((it) => {
      let s = 0;
      for (const t of trees) s += lr * (it.features[t.featureIdx] <= t.threshold ? t.leftVal : t.rightVal);
      return { label: it.label, score: s };
    });
    scored.sort((a, b) => b.score - a.score);
    let dcg = 0;
    let idcg = 0;
    let rr = 0;
    for (let i = 0; i < Math.min(3, scored.length); i++) {
      if (scored[i].label > 0) {
        dcg += 1 / Math.log2(i + 2);
        if (rr === 0) rr = 1 / (i + 1);
      }
    }
    const relCount = Math.min(3, scored.filter((x) => x.label > 0).length);
    for (let i = 0; i < relCount; i++) idcg += 1 / Math.log2(i + 2);
    ndcgSum += idcg > 0 ? dcg / idcg : 0;
    mrrSum += rr;
  }
  return {
    ndcgAt3: Number((ndcgSum / Math.max(1, groups.length)).toFixed(4)),
    mrr: Number((mrrSum / Math.max(1, groups.length)).toFixed(4)),
  };
}

async function main() {
  const index = getSevenKandaDeepIndex();
  const groups: GroupRows[] = [];

  for (const qg of LTR_GROUPS) {
    const profile = buildDeepQuestionProfile(qg.question);
    const matchedOnt = matchProfileToOntology(profile);
    const queries = generateExpandedQueries(profile);
    const { hits } = await searchSevenKandasBM25F(queries, index, 12);

    const items: Array<{ features: number[]; label: number }> = [];
    for (const h of Array.from(hits.values())) {
      const synth: RetrievedCandidate = {
        incident: h.incident,
        scores: {
          bm25: h.bm25fScore,
          tfidf: h.tfidfScore,
          ngram: 0,
          phrase: h.phraseScore,
          fuzzy: 0,
          concept: 0,
          contextualFeature: 0,
          combinedRetrievalScore: h.bm25fScore,
        },
        matchedTerms: Array.from(h.queriesMatched),
        matchedNgrams: [],
        sourceOrigin: "incident_layer",
      };
      const dim = analyzeMeaningRelevance(profile.baseUnderstanding, profile.intentProfile, synth);
      const gate = evaluateIncidentEvidenceGate(profile.baseUnderstanding, h.incident, dim, 0.6);
      const prox = computeProximityScore(
        profile.normalizedQuestion.toLowerCase().split(/\s+/),
        `${h.incident.actualSituation} ${h.incident.relevantHumanSituation} ${h.incident.backgroundContext}`
      );
      const ont = scoreIncidentOntologyAlignment(matchedOnt, h.incident, profile);
      const features = [
        h.bm25fScore,
        h.tfidfScore,
        h.phraseScore,
        prox,
        ont,
        dim.situationSimilarity,
        dim.rootCauseSimilarity,
        dim.characterActionRelevance,
        gate.allEssentialPass ? 1 : -1,
        gate.allEssentialPass ? 1 : 0,
        dim.consequenceSimilarity,
        dim.outcomeRelevance,
        Math.min(1, h.queriesMatched.size / 8),
        h.incident.incidentId.startsWith("INC_") ? 1 : 0,
        h.incident.evidenceVerificationStatus === "Verified" ? 1 : 0.5,
      ];
      items.push({
        features,
        label: qg.relevantIds.includes(h.incident.incidentId) ? 1 : 0,
      });
    }
    if (items.some((x) => x.label === 1) && items.some((x) => x.label === 0)) {
      groups.push({ split: qg.split, items });
    }
  }

  const trainGroups = groups.filter((g) => g.split === "train");
  const valGroups = groups.filter((g) => g.split === "val");
  const trees: LTRTreeNode[] = [];
  const lr = 0.25;
  const numTrees = 35;

  const scores = trainGroups.map((g) => g.items.map(() => 0));
  let totalPairs = 0;

  for (let round = 0; round < numTrees; round++) {
    const grads: Array<{ features: number[]; g: number }> = [];
    let pairsThisRound = 0;
    trainGroups.forEach((grp, gIdx) => {
      const itemGrads = grp.items.map(() => 0);
      for (let i = 0; i < grp.items.length; i++) {
        if (grp.items[i].label !== 1) continue;
        for (let j = 0; j < grp.items.length; j++) {
          if (grp.items[j].label !== 0) continue;
          pairsThisRound++;
          const diff = scores[gIdx][i] - scores[gIdx][j];
          const lambda = 1 - sigmoid(diff); // pairwise logistic gradient
          itemGrads[i] += lambda;
          itemGrads[j] -= lambda;
        }
      }
      grp.items.forEach((it, idx) => grads.push({ features: it.features, g: itemGrads[idx] }));
    });
    if (round === 0) totalPairs = pairsThisRound;

    // Fit best decision stump on pairwise gradients
    let bestTree: LTRTreeNode = { featureIdx: 0, threshold: 0.5, leftVal: 0, rightVal: 0 };
    let bestGain = -1;
    const numFeat = LTR_FEATURE_NAMES.length;
    for (let f = 0; f < numFeat; f++) {
      for (const thr of [0.1, 0.25, 0.4, 0.55, 0.7, 0.85]) {
        let lSum = 0, lCnt = 0, rSum = 0, rCnt = 0;
        for (const row of grads) {
          if (row.features[f] <= thr) { lSum += row.g; lCnt++; }
          else { rSum += row.g; rCnt++; }
        }
        if (lCnt === 0 || rCnt === 0) continue;
        const lVal = Math.max(-2, Math.min(2, lSum / lCnt));
        const rVal = Math.max(-2, Math.min(2, rSum / rCnt));
        const gain = (lSum * lSum) / lCnt + (rSum * rSum) / rCnt;
        if (gain > bestGain) {
          bestGain = gain;
          bestTree = {
            featureIdx: f,
            threshold: thr,
            leftVal: Number(lVal.toFixed(4)),
            rightVal: Number(rVal.toFixed(4)),
          };
        }
      }
    }
    trees.push(bestTree);
    trainGroups.forEach((grp, gIdx) => {
      grp.items.forEach((it, i) => {
        scores[gIdx][i] +=
          lr * (it.features[bestTree.featureIdx] <= bestTree.threshold ? bestTree.leftVal : bestTree.rightVal);
      });
    });
  }

  const trainMetrics = evalGroups(trainGroups, trees, lr);
  const valMetrics = evalGroups(valGroups, trees, lr);

  const artifact: LTRModelArtifact = {
    version: "2.0.0",
    algorithm: "pairwise_gbdt_lambdarank",
    trainedAt: new Date().toISOString(),
    featureNames: [...LTR_FEATURE_NAMES],
    learningRate: lr,
    baseScore: 0,
    trees,
    trainMetrics: {
      groupedQueries: trainGroups.length,
      pairsTrained: totalPairs,
      ...trainMetrics,
    },
    valMetrics: {
      groupedQueries: valGroups.length,
      ...valMetrics,
    },
  };

  fs.mkdirSync(path.join(process.cwd(), "models"), { recursive: true });
  fs.writeFileSync(
    path.join(process.cwd(), "models", "ramayana_ltr_ranker_v2.json"),
    JSON.stringify(artifact, null, 2),
    "utf8"
  );
  console.log("LTR ARTIFACT SAVED:", JSON.stringify({ trainMetrics: artifact.trainMetrics, valMetrics: artifact.valMetrics }, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); });
