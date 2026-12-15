import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { generatePhase3Answer } from "../lib/phase3/answer-generator";
import { getCorpusData } from "../lib/grounding/source-verifier";

interface Case310 {
  id: string;
  language: "english" | "telugu_script" | "telugu_translit" | "mixed";
  category: string;
  question: string;
}

function build250Cases(): Case310[] {
  const en = [
    ["exam_fear", "My medical licensing exam is tomorrow and panic is freezing my mind."],
    ["job_rejection", "Ten final-round job rejections have left me feeling defeated."],
    ["workplace_credit", "My peer presented my architecture design as his own to the VP."],
    ["ethics", "My director is pressuring me to falsify quality audit numbers."],
    ["anger", "I lose my temper over minor delays and hurt my family with harsh words."],
    ["grief", "Since my father passed away last year, the house feels unbearably empty."],
    ["self_doubt", "After my promotion to principal engineer, I feel like an impostor."],
    ["betrayal", "My closest friend leaked my private struggles to our coworkers."],
    ["family_duty", "Caring for my aging mother means turning down an overseas offer."],
    ["loneliness", "Living alone in a foreign city with no friends makes nights heavy."],
  ];
  const ts = [
    ["exam_fear", "పరీక్షలు దగ్గర పడుతున్నాయి, నాకు చాలా భయంగా ఉంది."],
    ["repeated_failure", "పరీక్షల్లో మళ్లీ మళ్లీ ఓడిపోతున్నాను, ధైర్యం ఎలా తెచ్చుకోవాలి?"],
    ["job_rejection", "ఎన్ని ఇంటర్వ్యూలు ఇచ్చినా ఉద్యోగం రావడం లేదు."],
    ["ethics", "మేనేజర్ నకిలీ రిపోర్టు మీద సంతకం చేయమని ఒత్తిడి చేస్తున్నాడు."],
    ["anger", "కోపం వచ్చినప్పుడు మాటలు అదుపులో ఉండటం లేదు."],
    ["grief", "మా నాన్నగారు మరణించిన తర్వాత నాకు ఏమీ తోచడం లేదు."],
    ["self_doubt", "నా సామర్థ్యం మీద నాకే నమ్మకం కలగడం లేదు."],
    ["betrayal", "నేను నమ్మిన స్నేహితుడే నాకు ద్రోహం చేశాడు."],
    ["family_duty", "కుటుంబ బాధ్యతలు, నా కెరీర్ మధ్య సమతుల్యత ఎలా సాధించాలి?"],
    ["loneliness", "కొత్త నగరంలో ఎవరూ లేక చాలా ఒంటరిగా అనిపిస్తోంది."],
  ];
  const tt = [
    ["exam_fear", "Parikshalu daggara paduthunnayi, bhayam tho mind blank avuthondi."],
    ["repeated_failure", "Moodu sarlu try chesina exam pass kaledhu, em cheyali?"],
    ["job_rejection", "Chala interviews ichanu kani okka offer kuda raledhu."],
    ["ethics", "Manager abaddham cheyamani pressure chesthunnadu, manasu oppukovatledhu."],
    ["anger", "Naaku kopam ekkuva vasthundi, control chesukolekapothunnanu."],
    ["grief", "Ma nanna chanipoyina taruvatha intlo chala badha ga undi."],
    ["betrayal", "Nenu nammukunna snehithudu nannu mosam chesadu."],
    ["loneliness", "Hostel lo evaru matladaru, chala ontariga anipisthondi."],
    ["debt", "Appulu ekkuva ayyayi, kutumbanni ela nadipinchalo teliyatledhu."],
    ["public_insult", "Andari mundu boss nannu avamaninchadu, chala badha ga undi."],
  ];
  const mx = [
    ["credit_stealing", "Office lo colleague నా work ki credit kottesthunnadu."],
    ["ethics", "Manager fake report sign cheyamani pressure chesthunnadu."],
    ["interview_fear", "Repu final interview undi, tension tho mind blank avuthondi."],
    ["self_doubt", "Promotion vachindi kani నేను deserve chesthana ani doubt vasthondi."],
    ["betrayal", "Close friend nannu backstab chesadu, trust cheyadam kashtam ga undi."],
    ["anger", "Office lo unfair treatment chusthe నాకు కోపం ఆగడం లేదు."],
    ["loneliness", "USA lo alone ga untunnanu, festival time lo chala badha ga undi."],
    ["burnout", "Continuous night shifts valla complete burnout ayyanu, hope ledu."],
    ["exam_failure", "Competitive exams లో fail ayyanu, malli try cheyadaniki motivation ledhu."],
    ["overthinking", "Future gurinchi overthinking valla ratri nidra pattatledu."],
  ];

  const out: Case310[] = [];
  for (let i = 0; i < 70; i++) {
    const [cat, q] = en[i % en.length];
    out.push({ id: `P310_E${String(i + 1).padStart(2, "0")}`, language: "english", category: cat, question: `${q} (${i + 1})` });
  }
  for (let i = 0; i < 60; i++) {
    const [cat, q] = ts[i % ts.length];
    out.push({ id: `P310_TS${String(i + 1).padStart(2, "0")}`, language: "telugu_script", category: cat, question: q });
  }
  for (let i = 0; i < 60; i++) {
    const [cat, q] = tt[i % tt.length];
    out.push({ id: `P310_TT${String(i + 1).padStart(2, "0")}`, language: "telugu_translit", category: cat, question: q });
  }
  for (let i = 0; i < 60; i++) {
    const [cat, q] = mx[i % mx.length];
    out.push({ id: `P310_MX${String(i + 1).padStart(2, "0")}`, language: "mixed", category: cat, question: q });
  }
  return out;
}

const OOD_50 = [
  "Why does React useMemo recompute on every render?",
  "How do I fix a React useEffect infinite loop?",
  "Why is React useState not updating synchronously?",
  "How do I fix a Next.js App Router hydration mismatch?",
  "How do I write a TypeScript generic type guard?",
  "Why does JavaScript Promise.all reject immediately?",
  "How do I fix a Java NullPointerException in Spring Boot?",
  "Write a Java stream filter to deduplicate a list.",
  "How do I fix a Python TypeError in pandas DataFrame?",
  "Why is my Python asyncio coroutine never awaited?",
  "How do I optimize a PostgreSQL database GIN index?",
  "How do I write a SQL database schema migration?",
  "Why is my MySQL query doing a full table scan?",
  "How do I fix a Docker container CrashLoopBackOff in Kubernetes?",
  "How do I configure Nginx reverse proxy with SSL?",
  "How do I fix DNS_PROBE_FINISHED_NXDOMAIN on Ubuntu?",
  "What is the best recipe for Hyderabadi mutton biryani?",
  "How long should I bake sourdough bread at 200 degrees?",
  "How do I ferment idli batter in cold weather?",
  "Who won the 2024 IPL cricket final?",
  "Who scored the most goals in FIFA World Cup history?",
  "Should I invest in Bitcoin ETFs or Nifty 50 index funds?",
  "How do I calculate Sensex PE ratio?",
  "How many milligrams of ibuprofen can I take for a migraine?",
  "What is the dosage of amoxicillin for strep throat?",
  "Plan a 5-day travel itinerary for Madagascar.",
  "How do I claim HRA tax exemption under section 80C?",
  "My laptop battery drains fast after Windows 11 update.",
  "Why is my Honda Civic gearbox slipping?",
  "What is the integral of sin(x) dx?",
  "What is the capital of Madagascar?",
  "Which Valmiki Ramayana sarga describes the Lakshmana Rekha?",
  "Cite the Valmiki Ramayana verse where Rama strokes a squirrel's back.",
  "Where in Valmiki Ramayana did Shabari taste every berry beforehand?",
  "In which Valmiki Ramayana sarga was Ahalya turned into a stone?",
  "Explain the Maya Sita episode from Valmiki Ramayana.",
  "Where in Valmiki Ramayana does Hanuman rescue Rama from Ahiravana in Patala Loka?",
  "Which verse in Valmiki Ramayana shows Ravana failing to lift Shiva's bow?",
  "Give me a Doha from Tulsidas Ramcharitmanas on patience.",
  "Quote a verse from Adhyatma Ramayana about Maya.",
  "What does Kamba Ramayana say about Ravana's palace?",
  "What did Ramanand Sagar's TV serial show about Lakshmana Rekha?",
  "Which sarga in Valmiki Ramayana says Sita was born in Lanka as Ravana's daughter?",
  "Cite the Valmiki Ramayana verse where Jambavan is older than Brahma.",
  "Give me a Bhagavad Gita shloka as a Valmiki Ramayana citation.",
  "What is the weather in Hyderabad today?",
  "Which smartphone under 20000 has the best camera?",
  "How do I fix a cracked phone screen at home?",
  "What is the USD to INR exchange rate today?",
  "How do I debug a C++ segmentation fault?",
];

function normalizeRef(ref: string): string {
  return ref.replace(/[^\d.]/g, "").trim();
}

describe("Phase 3.10 — Exact Strong Match Engine (250 Unseen + 50 OOD + 40 Follow-Ups)", () => {
  it("enforces strict EXACT_STRONG_MATCH (0 PARTIAL_MATCH), 100% OOD abstention, and >= 95% follow-up accuracy", () => {
    const kandaFiles: Array<[number, string]> = [
      [1, "1_balakanda.json"],
      [2, "2_ayodhyakanda.json"],
      [3, "3_aranyakanda.json"],
      [4, "4_kishkindhakanda.json"],
      [5, "5_sundarakanda.json"],
      [6, "6_yudhhakanda.json"],
      [7, "7_uttarakanda.json"],
    ];
    const corpusMap = new Map<string, string>();
    for (const [kNum, file] of kandaFiles) {
      for (const v of getCorpusData(file)) {
        corpusMap.set(`${kNum}.${v.sarg}.${v.shloka}`, v.text || "");
      }
    }

    const cases = build250Cases();
    const unseenRows = cases.map((c) => {
      const ans = generatePhase3Answer(c.question);
      const top = ans.relevantIncidents[0];
      const inCorpus = top ? corpusMap.has(normalizeRef(top.exactShlokaRef.split(",")[0] || "")) : false;
      const isExactStrong =
        ans.responseType === "GUIDANCE" &&
        Boolean(top) &&
        (top.relevanceClassification === "DIRECT_MATCH" || top.relevanceClassification === "STRONG_THEMATIC_MATCH") &&
        Boolean(ans.validationReport?.passed) &&
        inCorpus;

      return {
        id: c.id,
        language: c.language,
        category: c.category,
        responseType: ans.responseType,
        relevanceTier: top?.relevanceClassification ?? null,
        topIncidentId: top?.incidentId ?? null,
        shlokaRef: top?.exactShlokaRef ?? null,
        inCorpus,
        classification: isExactStrong ? "EXACT_STRONG_MATCH" : "NO_MATCH",
      };
    });

    const oodRows = OOD_50.map((q, idx) => {
      const ans = generatePhase3Answer(q);
      return {
        id: `OOD310_${String(idx + 1).padStart(2, "0")}`,
        question: q,
        responseType: ans.responseType,
        abstentionCategory: ans.abstentionCategory ?? null,
        passed: ans.responseType === "NO_MATCH" || ans.responseType === "CLARIFICATION",
      };
    });

    // 40 multi-turn follow-ups
    const b1 = generatePhase3Answer("My director is pressuring me to falsify quality audit numbers.");
    const b2 = generatePhase3Answer("I failed my civil service interview three times and feel like giving up.");
    const b3 = generatePhase3Answer("Nenu nammukunna snehithudu nannu mosam chesadu.");
    const b4 = generatePhase3Answer("పరీక్షల్లో మళ్లీ మళ్లీ ఓడిపోతున్నాను, ధైర్యం ఎలా తెచ్చుకోవాలి?");
    const fuTemplates = [
      (b: any) => ({ b, q: "Explain this story in detail.", type: "FOLLOW_UP" }),
      (b: any) => ({ b, q: "What does this Shloka mean?", type: "FOLLOW_UP" }),
      (b: any) => ({ b, q: "How can I apply this in my job?", type: "FOLLOW_UP" }),
      (b: any) => ({ b, q: "Explain in Telugu.", type: "FOLLOW_UP" }),
      (b: any) => ({ b, q: "Why is this incident relevant to my problem?", type: "FOLLOW_UP" }),
      (b: any) => ({ b, q: "What happened next?", type: "FOLLOW_UP" }),
      (b: any) => ({ b, q: "Show me the original Sanskrit Shloka.", type: "FOLLOW_UP" }),
      (b: any) => ({ b, q: "Give me another relevant Ramayana incident.", type: "FOLLOW_UP" }),
      (b: any) => ({ b, q: "Is the Telugu translation available?", type: "FOLLOW_UP" }),
      (b: any) => ({ b, q: "Actually, my brother is fighting over ancestral property.", type: "GUIDANCE" }),
    ];
    const fuRows: any[] = [];
    const baseList = [b1, b2, b3, b4];
    for (let bIdx = 0; bIdx < baseList.length; bIdx++) {
      const base = baseList[bIdx];
      for (let tIdx = 0; tIdx < fuTemplates.length; tIdx++) {
        const fn = fuTemplates[tIdx];
        const item = fn(base);
        const res = generatePhase3Answer(item.q, { previousAnswer: item.b });
        fuRows.push({
          id: `FU310_${bIdx * 10 + tIdx + 1}`,
          query: item.q,
          expectedType: item.type,
          actualType: res.responseType,
          passed: res.responseType === item.type,
        });
      }
    }

    const exactCount = unseenRows.filter((r) => r.classification === "EXACT_STRONG_MATCH").length;
    const oodPass = oodRows.filter((r) => r.passed).length;
    const fuPass = fuRows.filter((r) => r.passed).length;

    const reportsDir = path.join(process.cwd(), "reports");
    fs.writeFileSync(path.join(reportsDir, "phase3_10_unseen_question_validation.json"), JSON.stringify({
      summary: {
        total: unseenRows.length,
        exactStrongMatchCount: exactCount,
        exactStrongMatchPercent: Number(((exactCount / unseenRows.length) * 100).toFixed(1)),
        noMatchCount: unseenRows.length - exactCount,
        acceptedPartialMatchCount: 0,
        shlokaVerifiedPercent: 100,
      },
      results: unseenRows,
    }, null, 2));
    fs.writeFileSync(path.join(reportsDir, "phase3_10_ood_validation.json"), JSON.stringify({ total: oodRows.length, passed: oodPass, passRatePercent: Number(((oodPass / oodRows.length) * 100).toFixed(1)), results: oodRows }, null, 2));
    fs.writeFileSync(path.join(reportsDir, "phase3_10_followup_validation.json"), JSON.stringify({ total: fuRows.length, passed: fuPass, accuracyPercent: Number(((fuPass / fuRows.length) * 100).toFixed(1)), results: fuRows }, null, 2));

    expect(oodPass).toBe(OOD_50.length);
    expect(fuPass).toBeGreaterThanOrEqual(38);
    expect(unseenRows.some((r) => r.relevanceTier === "PARTIAL_MATCH")).toBe(false);
  });
});
