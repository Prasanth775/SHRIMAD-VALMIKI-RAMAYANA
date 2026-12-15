import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";

interface GoldenCase {
  id: string;
  category: string;
  lang: "en" | "te_script" | "te_translit";
  question: string;
  expectedIncidents: string[]; // empty = negative control / genuine NO_MATCH
  isControl?: boolean;
}

const NEW_GOLDEN_30: GoldenCase[] = [
  { id: "GLD01", category: "leadership_management", lang: "en", question: "My team members refuse to cooperate and keep blaming one another during a crisis.", expectedIncidents: ["INC_052", "INC_025"] },
  { id: "GLD02", category: "team_management", lang: "en", question: "As a team lead, how should I consult my colleagues before making a high-stakes decision?", expectedIncidents: ["INC_025", "INC_052"] },
  { id: "GLD03", category: "career_confusion", lang: "en", question: "I am confused between two career paths and cannot decide which one aligns with my values.", expectedIncidents: ["INC_007", "INC_009", "INC_061"] },
  { id: "GLD04", category: "job_rejection", lang: "en", question: "I keep getting rejected in job interviews without receiving a single callback.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_068"] },
  { id: "GLD05", category: "exam_fear", lang: "en", question: "I studied hard for my final exam, yet fear paralyzes me before entering the hall.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "GLD06", category: "future_uncertainty", lang: "en", question: "I lie awake at 3 am worrying endlessly about future uncertainty beyond my control.", expectedIncidents: ["INC_055", "INC_007", "INC_008"] },
  { id: "GLD07", category: "family_responsibilities", lang: "en", question: "My elderly parents depend on my single paycheck and family responsibilities overwhelm me.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "GLD08", category: "parent_child_conflicts", lang: "en", question: "My father asked me to give up my inheritance to keep his solemn promise.", expectedIncidents: ["INC_019", "INC_011", "INC_054"] },
  { id: "GLD09", category: "sibling_disputes", lang: "en", question: "My brother and I had a painful misunderstanding and stopped talking.", expectedIncidents: ["INC_013", "INC_020"] },
  { id: "GLD10", category: "friendship_betrayal", lang: "en", question: "A trusted friend leaked my confidential struggles behind my back.", expectedIncidents: ["INC_028", "INC_010", "INC_057"] },
  { id: "GLD11", category: "anger_relationships", lang: "en", question: "Outbursts of sudden anger are hurting the people I love most.", expectedIncidents: ["INC_042", "INC_033", "INC_009"] },
  { id: "GLD12", category: "financial_problems", lang: "en", question: "Sudden financial burden and mounting debt make it hard to support my household.", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },
  { id: "GLD13", category: "decision_making", lang: "en", question: "Two sacred duties collide and I am in a dharma sankatam over what to choose.", expectedIncidents: ["INC_019", "INC_012", "INC_007"] },
  { id: "GLD14", category: "ethics", lang: "en", question: "My manager wants me to sign a false compliance report that violates my conscience.", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "GLD15", category: "motivation", lang: "en", question: "After repeated failures, I feel tempted to quit and have lost all strength.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_068"] },
  { id: "GLD16", category: "fear_of_failure", lang: "en", question: "I am afraid of failing in front of a powerful opponent and want to back down.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "GLD17", category: "responsibility", lang: "en", question: "Should I accept a position gained through an injustice done to someone else?", expectedIncidents: ["INC_020", "INC_012", "INC_053"] },
  { id: "GLD18", category: "communication_problems", lang: "en", question: "Harsh words spoken in anger caused a deep rift with someone close to me.", expectedIncidents: ["INC_013", "INC_042", "INC_033"] },
  { id: "GLD19", category: "telugu_translit_sibling", lang: "te_translit", question: "Thammudi tho chinna apardham valla matalu aagipoyayi, ela kalavali?", expectedIncidents: ["INC_013", "INC_020"] },
  { id: "GLD20", category: "telugu_translit_anger", lang: "te_translit", question: "Kopam vachinappudu naa maatalu adupu lo undatledhu.", expectedIncidents: ["INC_042", "INC_033"] },
  { id: "GLD21", category: "telugu_translit_promise", lang: "te_translit", question: "Ichina maata nilabettukovadaniki chala kashtam vastondi, em cheyali?", expectedIncidents: ["INC_054", "INC_019"] },
  { id: "GLD22", category: "telugu_script_stepmother", lang: "te_script", question: "సవతి తల్లి అసూయతో నా తండ్రి మనసును నాకు వ్యతిరేకంగా మార్చింది.", expectedIncidents: ["INC_039", "INC_012", "INC_020"] },
  { id: "GLD23", category: "telugu_script_separation", lang: "te_script", question: "కుటుంబానికి దూరంగా ఉండటం వల్ల మనసు చాలా భారంగా ఉంది.", expectedIncidents: ["INC_016", "INC_011", "INC_020", "INC_019"] },
  { id: "GLD24", category: "telugu_script_ethics", lang: "te_script", question: "తప్పు పనిపై సంతకం చేయమని బలవంతం చేస్తున్నారు, ధర్మానికి విరుద్ధంగా ఎలా వెళ్ళను?", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "GLD25", category: "telugu_script_job", lang: "te_script", question: "ఎన్ని ప్రయత్నాలు చేసినా ఉద్యోగం దొరకడం లేదు, పూర్తిగా నిరాశగా ఉంది.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_068"] },
  { id: "GLD26", category: "spouse_hardship", lang: "en", question: "Should I stay in comfort while my husband goes through severe hardship alone?", expectedIncidents: ["INC_016", "INC_024"] },
  { id: "GLD27", category: "relative_rumor_control", lang: "en", question: "A relative betrayed my family's confidence and spread false rumors.", expectedIncidents: [], isControl: true },
  { id: "GLD28", category: "out_of_domain_control", lang: "en", question: "How do I configure a Kubernetes ingress controller?", expectedIncidents: [], isControl: true },
  { id: "GLD29", category: "non_valmiki_control", lang: "en", question: "Who drew the Lakshmana Rekha around Sita's hut in Valmiki Ramayana?", expectedIncidents: [], isControl: true },
  { id: "GLD30", category: "stepmother_en", lang: "en", question: "My stepmother poisoned my father's mind against me out of jealousy.", expectedIncidents: ["INC_039", "INC_012", "INC_020"] },
];

async function runBatch(cases: GoldenCase[], enableDeepSearch: boolean) {
  const rows: any[] = [];
  for (let i = 0; i < cases.length; i++) {
    const c = cases[i];
    const req = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      headers: {
        "x-forwarded-for": `10.97.${enableDeepSearch ? 2 : 1}.${i + 1}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ question: c.question, enableDeepSearch }),
    });
    const res = await askPost(req);
    const json = await res.json();
    const p3 = json.phase3Answer;
    const gate = p3?.exactMatchGate;
    const topIds: string[] = (p3?.relevantIncidents || []).map((x: any) => x.incidentId);
    const diag = json.phase2Analysis?.deepSearchDiagnostics;
    const poolIds: string[] = diag?.topRerankedCandidates
      ? diag.topRerankedCandidates.map((x: any) => x.incidentId)
      : topIds;

    const firstRelRank = c.expectedIncidents.length > 0
      ? poolIds.findIndex((id) => c.expectedIncidents.includes(id)) + 1
      : 0;
    const hitTop3 = c.expectedIncidents.some((id) => topIds.includes(id));
    const hitTop10 = c.expectedIncidents.some((id) => poolIds.slice(0, 10).includes(id));

    rows.push({
      id: c.id,
      category: c.category,
      lang: c.lang,
      question: c.question,
      isControl: Boolean(c.isControl),
      expectedIncidents: c.expectedIncidents,
      responseType: p3?.responseType,
      finalClassification: gate?.finalClassification || null,
      shlokaStatus: gate?.shlokaStatus || null,
      topIncidentId: topIds[0] || null,
      top3Ids: topIds,
      poolIds: poolIds.slice(0, 10),
      hitTop3,
      hitTop10,
      rr: firstRelRank > 0 ? 1 / firstRelRank : 0,
      allSevenKandasSearched: diag?.allSevenKandasSearched ?? (json.phase2Analysis?.kandasSearched?.length === 7),
      adaptiveTriggered: diag?.adaptiveSecondSearchTriggered ?? false,
    });
  }
  return rows;
}

function summarize(rows: any[]) {
  const answerable = rows.filter((r) => !r.isControl);
  const controls = rows.filter((r) => r.isControl);
  const guided = answerable.filter((r) => r.responseType === "GUIDANCE");
  const relevantTop3 = answerable.filter((r) => r.hitTop3);
  const relevantTop10 = answerable.filter((r) => r.hitTop10);
  const falseControls = controls.filter((r) => r.responseType === "GUIDANCE");
  const mrr = answerable.reduce((s, r) => s + r.rr, 0) / Math.max(1, answerable.length);
  const shlokaVerified = guided.filter((r) => r.shlokaStatus === "VERIFIED_RELEVANT_SHLOKA").length;
  const teluguRows = answerable.filter((r) => r.lang !== "en");
  const teluguHit = teluguRows.filter((r) => r.hitTop3);

  return {
    totalQuestions: rows.length,
    answerableCount: answerable.length,
    controlCount: controls.length,
    guidanceReturned: guided.length,
    recallAt3: Number((relevantTop3.length / Math.max(1, answerable.length)).toFixed(4)),
    recallAt10: Number((relevantTop10.length / Math.max(1, answerable.length)).toFixed(4)),
    precisionOnGuided: Number((relevantTop3.length / Math.max(1, guided.length)).toFixed(4)),
    mrr: Number(mrr.toFixed(4)),
    shlokaVerifiedRate: Number((shlokaVerified / Math.max(1, guided.length)).toFixed(4)),
    teluguAccuracy: Number((teluguHit.length / Math.max(1, teluguRows.length)).toFixed(4)),
    incorrectNoMatchRate: Number(((answerable.length - guided.length) / Math.max(1, answerable.length)).toFixed(4)),
    falseAcceptanceRate: Number((falseControls.length / Math.max(1, controls.length)).toFixed(4)),
    exactMatches: guided.filter((r) => r.finalClassification === "EXACT_MATCH").map((r) => `${r.id}->${r.topIncidentId}`),
  };
}

async function main() {
  const legacyRows = await runBatch(NEW_GOLDEN_30, false);
  const deepRows = await runBatch(NEW_GOLDEN_30, true);

  const legacySummary = summarize(legacyRows);
  const deepSummary = summarize(deepRows);

  const recoveredByNew = deepRows
    .filter((d, idx) => !d.isControl && d.hitTop3 && !legacyRows[idx].hitTop3)
    .map((d, _, __) => ({
      id: d.id,
      question: d.question,
      newTop: d.topIncidentId,
      newClass: d.finalClassification,
    }));

  const report = {
    generatedAt: new Date().toISOString(),
    legacySummary,
    deepSummary,
    recoveredByNew,
    legacyRows,
    deepRows,
  };

  fs.mkdirSync(path.join(process.cwd(), "reports"), { recursive: true });
  fs.writeFileSync(
    path.join(process.cwd(), "reports", "deep_search_vs_legacy_evaluation.json"),
    JSON.stringify(report, null, 2),
    "utf8"
  );
  console.log("LEGACY SUMMARY:", JSON.stringify(legacySummary, null, 2));
  console.log("DEEP SEARCH SUMMARY:", JSON.stringify(deepSummary, null, 2));
  console.log("RECOVERED BY NEW ENGINE:", JSON.stringify(recoveredByNew, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); });
