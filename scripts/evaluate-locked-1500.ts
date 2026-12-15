import crypto from "crypto";
import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";
import { LOCKED_1500_ANS_1 } from "./locked-1500-ans-1";
import { LOCKED_1500_ANS_2 } from "./locked-1500-ans-2";
import { LOCKED_1500_ANS_3 } from "./locked-1500-ans-3";
import { LOCKED_1500_CTRL_500 } from "./locked-1500-ctrl";
import { HardcoreCase } from "./hardcore-1000-types";

const ALL_1500: HardcoreCase[] = [
  ...LOCKED_1500_ANS_1,
  ...LOCKED_1500_ANS_2,
  ...LOCKED_1500_ANS_3,
  ...LOCKED_1500_CTRL_500,
];

async function evalOne(c: HardcoreCase, idx: number) {
  const req = new NextRequest("http://localhost:3000/api/ask", {
    method: "POST",
    body: JSON.stringify({
      question: c.question,
      enableDeepSearch: true,
      disableEmbeddings: true,
    }),
    headers: {
      "x-forwarded-for": `10.226.${Math.floor(idx / 200) + 1}.${(idx % 200) + 1}`,
      "Content-Type": "application/json",
    },
  });
  const res = await askPost(req);
  const data = await res.json();
  const p3 = data.phase3Answer;
  const gate = p3?.exactMatchGate;
  const checks = gate?.checks;

  const top3: string[] = Array.isArray(p3?.relevantIncidents)
    ? p3.relevantIncidents.slice(0, 3).map((x: { incidentId: string }) => x.incidentId)
    : [];
  const primaryId = top3[0] ?? null;

  const poolIds: string[] = Array.from(
    new Set([
      ...top3,
      ...(Array.isArray(data.phase2Analysis?.selectedIncidents)
        ? data.phase2Analysis.selectedIncidents.map((x: { incidentId: string }) => x.incidentId)
        : []),
      ...(Array.isArray(data.phase2Analysis?.deepSearchDiagnostics?.candidateIncidentIds)
        ? data.phase2Analysis.deepSearchDiagnostics.candidateIncidentIds
        : []),
    ])
  );

  const isGuidance = p3?.responseType === "GUIDANCE";
  const top1Hit = !c.isControl && isGuidance && primaryId !== null && c.expectedIncidents.includes(primaryId);
  const top3Hit = !c.isControl && isGuidance && top3.some((id) => c.expectedIncidents.includes(id));
  const poolHit = !c.isControl && poolIds.some((id) => c.expectedIncidents.includes(id));
  const falseAccept = Boolean(c.isControl && isGuidance);

  const relevantRetrievedInTop3 = !c.isControl && isGuidance ? top3.filter((id) => c.expectedIncidents.includes(id)).length : 0;
  const totalRetrievedInTop3 = !c.isControl && isGuidance ? top3.length : 0;

  const shlokaSemanticRel = isGuidance
    ? gate?.shlokaStatus === "VERIFIED_RELEVANT_SHLOKA" || checks?.shlokaSemanticallySupportsPrinciple === true
    : null;
  const sanskritVerified = isGuidance ? checks?.sanskritTextVerified === true : null;
  const englishTransRel = isGuidance ? checks?.englishTranslationVerified === true : null;
  const teluguTransRel = isGuidance ? checks?.teluguMeaningVerified === true : null;

  return {
    id: c.id,
    isControl: c.isControl,
    category25: c.category25,
    lang: c.lang,
    adversarialStyle: c.adversarialStyle,
    question: c.question,
    expectedIncidents: c.expectedIncidents,
    responseType: p3?.responseType ?? null,
    matchClassification: gate?.finalClassification ?? null,
    primaryId,
    top3,
    poolHit,
    top1Hit,
    top3Hit,
    relevantRetrievedInTop3,
    totalRetrievedInTop3,
    falseAccept,
    shlokaSemanticRel,
    sanskritVerified,
    englishTransRel,
    teluguTransRel,
    situationType: data.understanding?.situationType ?? null,
  };
}

function summarize(rows: Awaited<ReturnType<typeof evalOne>>[]) {
  const ans = rows.filter((r) => !r.isControl);
  const ctrls = rows.filter((r) => r.isControl);
  const guided = ans.filter((r) => r.responseType === "GUIDANCE");

  const pct = (n: number, d: number) => `${n}/${d} (${d ? ((n / d) * 100).toFixed(2) : "0.00"}%)`;

  const top1Hits = ans.filter((r) => r.top1Hit).length;
  const poolHits = ans.filter((r) => r.poolHit).length;
  const top3Hits = ans.filter((r) => r.top3Hit).length;
  const relIncTop3 = ans.reduce((s, r) => s + r.relevantRetrievedInTop3, 0);
  const totIncTop3 = ans.reduce((s, r) => s + r.totalRetrievedInTop3, 0);
  const noMatchCount = ans.length - guided.length;
  const falseAccCount = ctrls.filter((r) => r.falseAccept).length;

  const shlokaRelCount = guided.filter((r) => r.shlokaSemanticRel === true).length;
  const sanskritCount = guided.filter((r) => r.sanskritVerified === true).length;
  const engTransCount = guided.filter((r) => r.englishTransRel === true).length;
  const telTransCount = guided.filter((r) => r.teluguTransRel === true).length;

  const byLang: Record<string, unknown> = {};
  for (const lang of ["en", "te_script", "te_translit", "mixed"]) {
    const sub = ans.filter((r) => r.lang === lang);
    const subGuided = sub.filter((r) => r.responseType === "GUIDANCE");
    byLang[lang] = {
      answerable: sub.length,
      guidanceReturned: subGuided.length,
      top1Accuracy: pct(sub.filter((r) => r.top1Hit).length, sub.length),
      recallAt3: pct(sub.filter((r) => r.top3Hit).length, sub.length),
      precisionAt3OnGuided: pct(sub.filter((r) => r.top3Hit).length, subGuided.length),
      incorrectNoMatch: pct(sub.length - subGuided.length, sub.length),
    };
  }

  const byCategory25: Record<string, unknown> = {};
  for (const cat of Array.from(new Set(ans.map((r) => r.category25)))) {
    const sub = ans.filter((r) => r.category25 === cat);
    const subGuided = sub.filter((r) => r.responseType === "GUIDANCE");
    byCategory25[cat] = {
      answerable: sub.length,
      guidanceReturned: subGuided.length,
      top1Accuracy: pct(sub.filter((r) => r.top1Hit).length, sub.length),
      recallAt3: pct(sub.filter((r) => r.top3Hit).length, sub.length),
      precisionAt3OnGuided: pct(sub.filter((r) => r.top3Hit).length, subGuided.length),
      incorrectNoMatch: pct(sub.length - subGuided.length, sub.length),
    };
  }

  const byControlGroup: Record<string, unknown> = {};
  for (const cg of Array.from(new Set(ctrls.map((r) => r.adversarialStyle)))) {
    const sub = ctrls.filter((r) => r.adversarialStyle === cg);
    const fa = sub.filter((r) => r.falseAccept).length;
    byControlGroup[cg] = {
      total: sub.length,
      falseAcceptance: pct(fa, sub.length),
    };
  }

  return {
    total: rows.length,
    answerable: ans.length,
    controls: ctrls.length,
    guidanceReturned: guided.length,
    metrics: {
      candidatePoolRecall: pct(poolHits, ans.length),
      recallAt3: pct(top3Hits, ans.length),
      top1Accuracy: pct(top1Hits, ans.length),
      precisionAt3_incidentLevel: pct(relIncTop3, totIncTop3),
      precisionAt3_questionLevelOverGuided: pct(top3Hits, guided.length),
      falseAcceptance: pct(falseAccCount, ctrls.length),
      incorrectNoMatch: pct(noMatchCount, ans.length),
      shlokaSemanticRelevance: pct(shlokaRelCount, guided.length),
      sanskritSourceVerification: pct(sanskritCount, guided.length),
      englishTranslationVerification: pct(engTransCount, guided.length),
      teluguTranslationVerification: pct(telTransCount, guided.length),
    },
    byLang,
    byCategory25,
    byControlGroup,
    failedCounts: {
      noMatchFailures: noMatchCount,
      top3MissFailures: guided.filter((r) => !r.top3Hit).length,
      falseControlFailures: falseAccCount,
      shlokaFailures: guided.filter((r) => r.shlokaSemanticRel !== true).length,
    },
  };
}

async function main() {
  const ansCount = ALL_1500.filter((x) => !x.isControl).length;
  const ctrlCount = ALL_1500.filter((x) => x.isControl).length;
  if (ALL_1500.length < 1500 || ansCount < 1000 || ctrlCount < 500) {
    throw new Error(`Count check failed: total=${ALL_1500.length}, ans=${ansCount}, ctrl=${ctrlCount}`);
  }

  const reportsDir = path.join(process.cwd(), "reports");
  fs.mkdirSync(reportsDir, { recursive: true });

  const datasetPath = path.join(reportsDir, "locked_1500_dataset.json");
  const datasetJson = JSON.stringify(ALL_1500, null, 2);
  fs.writeFileSync(datasetPath, datasetJson, "utf-8");
  const datasetSha256 = crypto.createHash("sha256").update(datasetJson).digest("hex").toUpperCase();

  console.log("LOCKED_1500_DATASET_SHA256:", datasetSha256);
  console.log("LOCKED_1500_COUNTS:", { total: ALL_1500.length, answerable: ansCount, controls: ctrlCount });

  const rows = [];
  for (let i = 0; i < ALL_1500.length; i++) {
    rows.push(await evalOne(ALL_1500[i], i));
    if ((i + 1) % 300 === 0) {
      console.log(`PROGRESS: ${i + 1}/${ALL_1500.length}`);
    }
  }

  const summary = summarize(rows);
  console.log("LOCKED_1500_SUMMARY:", JSON.stringify(summary, null, 2));

  const outPath = path.join(reportsDir, "locked_1500_eval.json");
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        evaluatedAt: new Date().toISOString(),
        datasetSha256,
        summary,
        failedCases: {
          noMatch: rows.filter((r) => !r.isControl && r.responseType !== "GUIDANCE"),
          top3Miss: rows.filter((r) => !r.isControl && r.responseType === "GUIDANCE" && !r.top3Hit),
          falseControls: rows.filter((r) => r.falseAccept),
          shlokaFailures: rows.filter((r) => !r.isControl && r.responseType === "GUIDANCE" && r.shlokaSemanticRel !== true),
        },
        rows,
      },
      null,
      2
    ),
    "utf-8"
  );
  console.log("WROTE:", outPath);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
