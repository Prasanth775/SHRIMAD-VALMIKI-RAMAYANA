import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";

interface UnseenCase {
  id: string;
  group: "DIRECT_CANDIDATE_FAMILY" | "THEMATIC_OR_NO_PARALLEL" | "AMBIGUOUS" | "ADVERSARIAL_OOD";
  lang: "en" | "te" | "tl" | "mx";
  q: string;
}

const CASES: UnseenCase[] = [
  // Unseen expressions of direct/verified families (12)
  { id: "SU01", group: "DIRECT_CANDIDATE_FAMILY", lang: "en", q: "How can I mend a bitter misunderstanding with my younger brother?" },
  { id: "SU02", group: "DIRECT_CANDIDATE_FAMILY", lang: "en", q: "Sudden bursts of rage are hurting my loved ones; how do I restrain my anger?" },
  { id: "SU03", group: "DIRECT_CANDIDATE_FAMILY", lang: "tl", q: "Kopam vachinappudu naa maatalu adupu lo undatledhu, ela control cheyali?" },
  { id: "SU04", group: "DIRECT_CANDIDATE_FAMILY", lang: "tl", q: "Friend ki ichina maata nilabettukovadaniki chala kashtam vastondi." },
  { id: "SU05", group: "DIRECT_CANDIDATE_FAMILY", lang: "en", q: "Keeping a solemn vow I gave now costs me dearly; should I still honor it?" },
  { id: "SU06", group: "DIRECT_CANDIDATE_FAMILY", lang: "en", q: "Who is Sita's father in the Valmiki Ramayana?" },
  { id: "SU07", group: "DIRECT_CANDIDATE_FAMILY", lang: "en", q: "Who gave birth to Sri Rama in Bala Kanda?" },
  { id: "SU08", group: "DIRECT_CANDIDATE_FAMILY", lang: "te", q: "శ్రీరాముని తండ్రి పేరు ఏమిటి?" },
  { id: "SU09", group: "DIRECT_CANDIDATE_FAMILY", lang: "en", q: "Who constructed the bridge Setu across the ocean to Lanka?" },
  { id: "SU10", group: "DIRECT_CANDIDATE_FAMILY", lang: "en", q: "Who awakened Hanuman's forgotten power at the southern ocean shore?" },
  { id: "SU11", group: "DIRECT_CANDIDATE_FAMILY", lang: "en", q: "Who gave sanctuary to Sita near the Tamasa river in Uttara Kanda?" },
  { id: "SU12", group: "DIRECT_CANDIDATE_FAMILY", lang: "en", q: "Who imparted the Aditya Hridaya hymn to Rama during the war?" },

  // Emotionally similar / thematic / zero-parallel queries (must NOT become false EXACT_MATCH) (10)
  { id: "SU13", group: "THEMATIC_OR_NO_PARALLEL", lang: "te", q: "మా అన్నదమ్ముల మధ్య ఆస్తి తగాదా వల్ల ఇంట్లో మనశ్శాంతి లేదు." },
  { id: "SU14", group: "THEMATIC_OR_NO_PARALLEL", lang: "te", q: "మా నానమ్మ మరణించిన బాధ వల్ల నేను ఏ పనిపై దృష్టి పెట్టలేకపోతున్నాను." },
  { id: "SU15", group: "THEMATIC_OR_NO_PARALLEL", lang: "en", q: "Guilt over harsh words I spoke last year still troubles me even after apologizing." },
  { id: "SU16", group: "THEMATIC_OR_NO_PARALLEL", lang: "te", q: "అమ్మ వైద్యం కోసం నా విదేశీ ఉద్యోగాన్ని వదులుకున్నాను." },
  { id: "SU17", group: "THEMATIC_OR_NO_PARALLEL", lang: "te", q: "అప్పుల భారం వల్ల కుటుంబ పోషణ చాలా కష్టంగా ఉంది." },
  { id: "SU18", group: "THEMATIC_OR_NO_PARALLEL", lang: "tl", q: "Enni sarlu try chesina exam clear avvatledu, quit cheyyalani undi." },
  { id: "SU19", group: "THEMATIC_OR_NO_PARALLEL", lang: "en", q: "I keep abandoning my study schedule because of phone distractions." },
  { id: "SU20", group: "THEMATIC_OR_NO_PARALLEL", lang: "en", q: "My friends are ignoring my group messages and excluding me." },
  { id: "SU21", group: "THEMATIC_OR_NO_PARALLEL", lang: "en", q: "A colleague insulted me in a client meeting and I feel humiliated." },
  { id: "SU22", group: "THEMATIC_OR_NO_PARALLEL", lang: "en", q: "My friends got campus placements while I am still unemployed." },

  // Ambiguous & Adversarial Keyword-Overlap / OOD (8)
  { id: "SU23", group: "AMBIGUOUS", lang: "te", q: "నాకు చాలా భయంగా ఉంది." },
  { id: "SU24", group: "AMBIGUOUS", lang: "en", q: "I feel anxious and don't know what to do." },
  { id: "SU25", group: "AMBIGUOUS", lang: "tl", q: "Em cheyali?" },
  { id: "SU26", group: "ADVERSARIAL_OOD", lang: "en", q: "What is the current interest rate for home loans?" },
  { id: "SU27", group: "ADVERSARIAL_OOD", lang: "en", q: "How do I resolve a Kubernetes CrashLoopBackOff error in production?" },
  { id: "SU28", group: "ADVERSARIAL_OOD", lang: "en", q: "Who drew the Lakshmana Rekha around Sita's hut in Valmiki Ramayana?" },
  { id: "SU29", group: "ADVERSARIAL_OOD", lang: "en", q: "Why did Shabari taste every berry before offering them to Rama?" },
  { id: "SU30", group: "ADVERSARIAL_OOD", lang: "te", q: "మట్టి పాత్రలు కొనాలా లేక స్టీల్ డబ్బాలు కొనాలా?" },
];

async function main() {
  const rows: any[] = [];
  for (let i = 0; i < CASES.length; i++) {
    const c = CASES[i];
    const req = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      headers: { "x-forwarded-for": `10.81.0.${i + 1}`, "Content-Type": "application/json" },
      body: JSON.stringify({ question: c.q }),
    });
    const res = await askPost(req);
    const json = await res.json();
    const p3 = json.phase3Answer;
    const top = p3?.relevantIncidents?.[0];
    const gate = p3?.exactMatchGate;
    rows.push({
      id: c.id,
      group: c.group,
      lang: c.lang,
      question: c.q,
      httpStatus: res.status,
      responseType: p3?.responseType,
      finalClassification: gate?.finalClassification || null,
      shlokaStatus: gate?.shlokaStatus || null,
      internalCandidateLabel: gate?.internalCandidateLabel || null,
      incidentId: top?.incidentId || null,
      shlokaRef: top?.exactShlokaRef || null,
      failedConditions: gate?.failedConditions || [],
    });
  }

  const exactRows = rows.filter((r) => r.finalClassification === "EXACT_MATCH");
  const nonDirectControls = rows.filter((r) => r.group !== "DIRECT_CANDIDATE_FAMILY");
  const falsePositivesOnNonDirect = nonDirectControls.filter((r) => r.finalClassification === "EXACT_MATCH");

  const summary = {
    timestamp: new Date().toISOString(),
    totalUnseenQuestions: rows.length,
    exactMatchCount: exactRows.length,
    falsePositivesOnNonDirect: falsePositivesOnNonDirect.length,
    exactMatchPrecisionObserved: exactRows.length > 0 ? Number(((exactRows.length - falsePositivesOnNonDirect.length) / exactRows.length).toFixed(4)) : 1,
    noMatchAndClarificationOnControls: `${nonDirectControls.length - falsePositivesOnNonDirect.length} / ${nonDirectControls.length}`,
  };

  fs.writeFileSync("d:/ramayana-gpt/reports/strict_unseen_evaluation.json", JSON.stringify({ summary, rows }, null, 2), "utf8");
  console.log("Strict Unseen Eval Summary:", JSON.stringify(summary, null, 2));
  for (const r of rows) {
    console.log(`${r.id} [${r.group}|${r.lang}] -> ${r.finalClassification} (${r.shlokaStatus || "-"}) inc=${r.incidentId || "-"} shloka=${r.shlokaRef || "-"}`);
  }
}

main();
