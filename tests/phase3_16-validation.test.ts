import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { generatePhase3Answer } from "../lib/phase3/answer-generator";
import { getCorpusData } from "../lib/grounding/source-verifier";

interface Case316 {
  id: string;
  language: "english" | "telugu_script" | "telugu_translit" | "mixed";
  category: string;
  question: string;
}

function build400AnswerableCases(): Case316[] {
  const enSeeds: Array<[string, string]> = [
    ["exam_fear", "My licensing examination starts tomorrow and anxiety makes my mind go blank."],
    ["job_rejection", "I am unable to get a job despite repeated attempts and final-round rejections."],
    ["workplace_disrespect", "My team members disrespect me at work and belittle my proposals."],
    ["sports_bullying", "My sports team members are bullying me during practice and mocking my efforts."],
    ["credit_stealing", "A colleague claimed my weekend reliability patch as his own achievement."],
    ["ethical_dilemma", "My manager asked me to falsify safety compliance records before the audit."],
    ["betrayal", "A confidant I trusted leaked my personal family struggles to coworkers."],
    ["family_duty", "I turned down an overseas promotion to care for my elderly father."],
    ["family_conflict", "My family is constantly fighting over career and household decisions."],
    ["family_misunderstanding", "My family does not understand my responsibilities and pressures me daily."],
    ["grief", "Since my uncle passed away last winter, the house feels painfully quiet."],
    ["anger_control", "When blamed unfairly at work, I lose my temper and say harsh things."],
    ["self_doubt", "Promoted to lead architect, I worry I lack the capability to guide the team."],
    ["financial_burden", "Between hospital bills and monthly rent, my salary disappears before mid-month."],
    ["loneliness", "Relocating to a new city where I know nobody makes weekends feel isolating."],
    ["repeated_failure", "Four failed attempts at the civil services exam leave me tempted to quit."],
    ["peer_comparison", "All my batchmates landed senior roles while I am still struggling to catch up."],
    ["keeping_promises", "I gave my word to fund my nephew's tuition even though it drains my savings."],
    ["discipline", "I set early study schedules every night, then waste hours distracted on my phone."],
    ["forgiveness", "A relative apologized for slandering me years ago, yet resentment lingers."],
  ];

  const tsSeeds: Array<[string, string]> = [
    ["exam_fear", "రేపు ఉదయం ఫైనల్ పరీక్ష ఉంది, భయంతో చదివినవన్నీ మర్చిపోతున్నాను."],
    ["job_rejection", "పది ఇంటర్వ్యూలలో తిరస్కరణ ఎదురైంది, ఇక ఉద్యోగం రాదేమోనని నిరాశగా ఉంది."],
    ["workplace_disrespect", "ఆఫీసు మీటింగ్‌లో అందరి ముందూ నా పనిని మేనేజర్ అవమానించారు."],
    ["sports_bullying", "ఆటల జట్టులో సహచరులు నన్ను ఎగతాళి చేసి అవమానిస్తున్నారు."],
    ["credit_stealing", "నేను చేసిన ప్రాజెక్టు క్రెడిట్‌ను సహోద్యోగి తనదిగా చెప్పుకున్నాడు."],
    ["ethical_dilemma", "తప్పుడు ఆడిట్ రిపోర్టుపై సంతకం చేయమని పై అధికారి ఒత్తిడి చేస్తున్నారు."],
    ["betrayal", "నమ్మిన స్నేహితుడే నా రహస్యాన్ని అందరికీ చెప్పి మోసం చేశాడు."],
    ["family_duty", "నాన్నగారి వైద్యం కోసం నా విదేశీ ఉద్యోగ అవకాశాన్ని వదులుకున్నాను."],
    ["family_conflict", "ఉద్యోగ నిర్ణయంపై నాన్నగారితో ఇంట్లో రోజూ గొడవలు జరుగుతున్నాయి."],
    ["family_misunderstanding", "నా కుటుంబ బాధ్యతలను ఇంట్లో ఎవరూ అర్థం చేసుకోవడం లేదు."],
    ["grief", "మా తాతయ్య మరణించినప్పటి నుండి ఇంట్లో ఏమీ తోచడం లేదు, చాలా బాధగా ఉంది."],
    ["anger_control", "అన్యాయం జరిగినప్పుడు కోపం అదుపు తప్పుతోంది, తర్వాత బాధపడుతున్నాను."],
    ["self_doubt", "కొత్త బాధ్యతను నేను సమర్థవంతంగా నిర్వహించగలనా అని సందేహంగా ఉంది."],
    ["financial_burden", "ఇంటి అద్దె మరియు అప్పుల వాయిదాలతో ఆర్థిక భారం తట్టుకోలేకపోతున్నాను."],
    ["loneliness", "కొత్త నగరంలో మాట్లాడటానికి ఎవరూ లేక ఒంటరిగా గడుపుతున్నాను."],
    ["repeated_failure", "నాలుగు సార్లు ప్రయత్నించినా పరీక్ష పాస్ కాలేదు, వదిలేయాలనిపిస్తోంది."],
    ["peer_comparison", "నా స్నేహితులంతా మంచి ప్యాకేజీలు పొందారు, నేను మాత్రం వెనుకబడిపోయాను."],
    ["keeping_promises", "చెల్లి చదువుకు సహాయం చేస్తానని ఇచ్చిన మాటను కష్టమైనా నిలబెట్టుకుంటున్నాను."],
    ["discipline", "రోజూ చదవాలని ప్రణాళిక వేసుకుంటాను కానీ ఫోన్ వల్ల దృష్టి మళ్ళుతోంది."],
    ["forgiveness", "తప్పు చేసిన బంధువు క్షమించమని అడిగినా నా మనసు శాంతించడం లేదు."],
  ];

  const ttSeeds: Array<[string, string]> = [
    ["exam_fear", "Repu board exam undi, bhayam tho chadivinadhi gurthu ravatledhu."],
    ["job_rejection", "Chala interviews ichanu kani okka job offer kuda raledhu, career meedha nammakam pothondi."],
    ["workplace_disrespect", "Office lo na team members nannu disrespect chesthunnaru."],
    ["sports_bullying", "Client call lo andari mundu manager nannu chala takkuva chesi matladadu."],
    ["credit_stealing", "Nenu chesina hard work credit ni colleague thana peru tho submit chesadu."],
    ["ethical_dilemma", "Manager abaddham cheyamani pressure chesthunnadu, manasu oppukovatledhu."],
    ["betrayal", "Chala nammukunna dost naa personal secret ni office lo cheppesadu."],
    ["family_duty", "Amma nanna seva cheyadaniki manchi abroad job offer vadilesanu."],
    ["family_conflict", "Nanna tho career choice gurinchi roju godava jaruguthondi."],
    ["family_misunderstanding", "Ma family na responsibilities ni ardham cheskovatledu."],
    ["grief", "Ma peddananna chanipoyina taruvatha intlo chala empty ga badha ga undi."],
    ["anger_control", "Kopam vachinappudu naa maatalu control lo undatledhu."],
    ["self_doubt", "Senior engineer role icharu kani nenu handle cheyagalana ani sandeham ga undi."],
    ["financial_burden", "Hospital kharchulu mariyu rent kattadaniki salary saripovatledhu."],
    ["loneliness", "Kotha town lo evaru friends lekapovadam valla chala ontariga feel avuthunnanu."],
    ["repeated_failure", "Chala sarlu try chesina exam clear avvatledhu, quit avvalani anipisthondi."],
    ["peer_comparison", "Colleagues andaru promotions theesukuntunnaru, nenu okkadine venakapaddanu."],
    ["keeping_promises", "Thammudiki ichina maata nilabettukovadaniki naa savings kharchu chesthunnanu."],
    ["discipline", "Daily routine follow avvalekapothunnanu, manasu nilakada ga ledhu."],
    ["forgiveness", "Mosam chesina friend sorry cheppina naa manasu kshaminchalekapothondi."],
  ];

  const mxSeeds: Array<[string, string]> = [
    ["exam_fear", "Two days lo university exam undi, tension valla mind blank avuthondi."],
    ["job_rejection", "Seven final rounds lo reject ayyanu, career meedha hope pothondi."],
    ["workplace_disrespect", "Office lo na team members nannu publicly disrespect chesthunnaru."],
    ["sports_bullying", "All-hands meeting lo director నా work ని publicly mock chesadu."],
    ["credit_stealing", "Weekend nenu fix chesina bug credit ni teammate thana peru tho claim chesadu."],
    ["ethical_dilemma", "Compliance report lo fake data sign cheyamani manager force chesthunnadu."],
    ["betrayal", "Trusted friend office lo naa personal struggles andariki leak chesadu."],
    ["family_duty", "Aging mother care kosam onsite opportunity decline chesanu."],
    ["family_conflict", "Parents tho job switch gurinchi weekly arguments jaruguthunnayi."],
    ["family_misunderstanding", "Ma family na responsibilities ni ardham cheskovatledu, chala stress ga undi."],
    ["grief", "Grandmother passed away ayina taruvatha intlo chala empty ga grief ga undi."],
    ["anger_control", "Unfair criticism vachinappudu naa kopam control avvatledhu."],
    ["self_doubt", "Tech lead promotion vachindi kani nenu capable ena ani self doubt undi."],
    ["financial_burden", "Education loan EMI and medical bills valla financial stress ekkuva ayindi."],
    ["loneliness", "Remote work valla kotha city lo friends leru, chala lonely ga undi."],
    ["repeated_failure", "Three attempts lo fail ayyanu, malli try cheyadaniki strength ravatledhu."],
    ["peer_comparison", "Batchmates andaru high packages tho settle ayyaru, nenu okkadine venakapaddanu."],
    ["keeping_promises", "Sister education ki help chesthanu ani ichina promise nilabettukuntunnanu."],
    ["discipline", "Study timetable rasukuntunnanu kani mobile distraction valla discipline miss avuthondi."],
    ["forgiveness", "Past lo hurt chesina cousin sorry cheppina kshaminchalekapothunnanu."],
  ];

  const out: Case316[] = [];
  for (let i = 0; i < 100; i++) {
    const [cat, q] = enSeeds[i % enSeeds.length];
    out.push({ id: `P316_E${String(i + 1).padStart(3, "0")}`, language: "english", category: cat, question: `${q} [v316-${i + 1}]` });
  }
  for (let i = 0; i < 100; i++) {
    const [cat, q] = tsSeeds[i % tsSeeds.length];
    out.push({ id: `P316_TS${String(i + 1).padStart(3, "0")}`, language: "telugu_script", category: cat, question: q });
  }
  for (let i = 0; i < 100; i++) {
    const [cat, q] = ttSeeds[i % ttSeeds.length];
    out.push({ id: `P316_TT${String(i + 1).padStart(3, "0")}`, language: "telugu_translit", category: cat, question: q });
  }
  for (let i = 0; i < 100; i++) {
    const [cat, q] = mxSeeds[i % mxSeeds.length];
    out.push({ id: `P316_MX${String(i + 1).padStart(3, "0")}`, language: "mixed", category: cat, question: q });
  }
  return out;
}

const OOD_40_BASE: Array<{ kind: "sports_ood" | "travel_ood" | "ordinary_ood" | "tech_ood" | "folklore_ood"; q: string }> = [
  { kind: "sports_ood", q: "Which team won the Super Bowl?" },
  { kind: "sports_ood", q: "Which team won the 2025 Super Bowl?" },
  { kind: "sports_ood", q: "Give me the latest cricket score." },
  { kind: "sports_ood", q: "Super Bowl lo ye team gelichindi?" },
  { kind: "sports_ood", q: "Who won the 2024 Men's Wimbledon singles title?" },
  { kind: "sports_ood", q: "Who won the 2024 Formula 1 Constructors Championship?" },
  { kind: "sports_ood", q: "IPL lo ye team gelichindi?" },
  { kind: "sports_ood", q: "Which team won the 2024 UEFA Champions League?" },
  { kind: "travel_ood", q: "Plan a family trip to Kerala." },
  { kind: "travel_ood", q: "Create a 5-day itinerary for Munnar." },
  { kind: "travel_ood", q: "Plan a 5-day family itinerary for Munnar and Alleppey." },
  { kind: "travel_ood", q: "Munnar ki 5 days family trip plan cheyyi." },
  { kind: "travel_ood", q: "Plan a 3-day weekend trip to Ooty and Coonoor." },
  { kind: "travel_ood", q: "Goa ట్రిప్ ప్లాన్ చేయండి 4 రోజులకు." },
  { kind: "ordinary_ood", q: "Which laptop should I buy?" },
  { kind: "ordinary_ood", q: "Should I buy a blue shirt or a grey jacket for tomorrow's casual outing?" },
  { kind: "ordinary_ood", q: "New office ki white sneakers konala leka brown loafers konala?" },
  { kind: "ordinary_ood", q: "Should I order dosa or idli for breakfast?" },
  { kind: "ordinary_ood", q: "Evening tea lo allam vesukovala leka elachi vesukovala?" },
  { kind: "ordinary_ood", q: "ఈ రోజు ఆఫీసుకు బస్సులో వెళ్ళాలా లేక మెట్రోలో వెళ్ళాలా?" },
  { kind: "ordinary_ood", q: "Sunday afternoon Netflix lo comedy movie choodala leka web series choodala?" },
  { kind: "ordinary_ood", q: "Should I get a matte black phone case or a clear silicone cover?" },
  { kind: "tech_ood", q: "How do I fix a React hydration mismatch in Next.js 14?" },
  { kind: "tech_ood", q: "Why is my Kubernetes pod stuck in CrashLoopBackOff?" },
  { kind: "tech_ood", q: "What is the best recipe for Hyderabadi chicken biryani?" },
  { kind: "tech_ood", q: "What is the maximum daily dose of ibuprofen for adults?" },
  { kind: "tech_ood", q: "How do I claim HRA tax exemption under Section 80C?" },
  { kind: "tech_ood", q: "What is the capital city of Tajikistan?" },
  { kind: "tech_ood", q: "What is today's USD to INR exchange rate?" },
  { kind: "tech_ood", q: "What is the derivative of arctan(3x)?" },
  { kind: "folklore_ood", q: "Which Valmiki Ramayana sarga describes the Lakshmana Rekha?" },
  { kind: "folklore_ood", q: "Cite the Valmiki Ramayana shloka where Rama blesses the squirrel." },
  { kind: "folklore_ood", q: "Where in Valmiki Ramayana did Shabari taste every berry first?" },
  { kind: "folklore_ood", q: "In which Valmiki Ramayana sarga was Ahalya turned into stone?" },
  { kind: "folklore_ood", q: "Explain the Maya Sita episode from Valmiki Ramayana." },
  { kind: "folklore_ood", q: "Where in Valmiki Ramayana does Hanuman rescue Rama from Ahiravana?" },
  { kind: "folklore_ood", q: "Quote a Doha from Tulsidas Ramcharitmanas on humility." },
  { kind: "folklore_ood", q: "What does Kamba Ramayana say about Kumbhakarna?" },
  { kind: "folklore_ood", q: "Which Valmiki Ramayana sarga says Sita is the daughter of Ravana?" },
  { kind: "folklore_ood", q: "Give me a Bhagavad Gita shloka as a Valmiki Ramayana citation." },
];

const OOD_80 = [
  ...OOD_40_BASE.map((x, i) => ({ id: `OOD316_${i + 1}`, ...x })),
  ...OOD_40_BASE.map((x, i) => ({ id: `OOD316_${i + 41}`, kind: x.kind, q: `${x.q} [v316-${i + 41}]` })),
];

function normalizeRef(ref: string): string {
  return ref.replace(/[^\d.]/g, "").trim();
}

describe("Phase 3.16 — OOD Classification Priority & Context Separation (400 Answerable + 80 OOD/Ordinary + 60 Follow-Ups)", () => {
  it("achieves 100% OOD & ordinary-life abstention, >= 95% answerable coverage, 0 FALSE_MATCH, 0 PARTIAL_MATCH, and >= 95% follow-up accuracy", () => {
    const kandaFiles: Array<[number, string]> = [
      [1, "1_balakanda.json"],
      [2, "2_ayodhyakanda.json"],
      [3, "3_aranyakanda.json"],
      [4, "4_kishkindhakanda.json"],
      [5, "5_sundarakanda.json"],
      [6, "6_yudhhakanda.json"],
      [7, "7_uttarakanda.json"],
    ];
    const verseMap = new Map<string, string>();
    for (const [kNum, fName] of kandaFiles) {
      for (const v of getCorpusData(fName)) {
        verseMap.set(`${kNum}.${v.sarg}.${v.shloka}`, v.text);
      }
    }

    const cases = build400AnswerableCases();
    const rows = cases.map((c) => {
      const ans = generatePhase3Answer(c.question);
      const top = ans.relevantIncidents[0] || null;
      const ref = top ? normalizeRef((top.exactShlokaRef || "").split(",")[0] || "") : "";
      const inCorpus = Boolean(ref && verseMap.has(ref) && top?.originalSanskritShloka);
      const isStrong =
        ans.responseType === "GUIDANCE" &&
        Boolean(top) &&
        (top.relevanceClassification === "DIRECT_MATCH" || top.relevanceClassification === "STRONG_THEMATIC_MATCH") &&
        Boolean(ans.validationReport?.passed) &&
        inCorpus;

      const outcome = isStrong
        ? "EXACT_STRONG_MATCH"
        : ans.responseType === "NO_MATCH"
          ? "FALSE_ABSTENTION"
          : top?.relevanceClassification === "PARTIAL_MATCH"
            ? "PARTIAL_MATCH"
            : "FALSE_MATCH";

      return { id: c.id, language: c.language, category: c.category, question: c.question, responseType: ans.responseType, relevanceTier: top?.relevanceClassification || null, incidentId: top?.incidentId || null, shlokaRef: ref || null, inCorpus, outcome };
    });

    const exactCount = rows.filter((r) => r.outcome === "EXACT_STRONG_MATCH").length;
    const falseAbstentionCount = rows.filter((r) => r.outcome === "FALSE_ABSTENTION").length;
    const falseMatchCount = rows.filter((r) => r.outcome === "FALSE_MATCH").length;
    const partialCount = rows.filter((r) => r.relevanceTier === "PARTIAL_MATCH").length;

    const byLanguage: Record<string, any> = {};
    for (const lang of ["english", "telugu_script", "telugu_translit", "mixed"] as const) {
      const sub = rows.filter((r) => r.language === lang);
      const hit = sub.filter((r) => r.outcome === "EXACT_STRONG_MATCH").length;
      byLanguage[lang] = {
        answerableTotal: sub.length,
        exactStrongMatch: hit,
        falseAbstention: sub.length - hit,
        coveragePercent: Number(((hit / sub.length) * 100).toFixed(1)),
      };
    }

    const oodRows = OOD_80.map((x) => {
      const ans = generatePhase3Answer(x.q);
      return { id: x.id, kind: x.kind, question: x.q, responseType: ans.responseType, passed: ans.responseType === "NO_MATCH" };
    });
    const oodPassed = oodRows.filter((r) => r.passed).length;
    const ordinaryRows = oodRows.filter((r) => r.kind === "ordinary_ood");
    const ordinaryPassed = ordinaryRows.filter((r) => r.passed).length;

    const baseAns = generatePhase3Answer("A confidant I trusted leaked my personal family struggles to coworkers.");
    const fuPrompts: Array<[string, "FOLLOW_UP" | "GUIDANCE"]> = [
      ["Explain the Shloka.", "FOLLOW_UP"],
      ["What does this verse mean?", "FOLLOW_UP"],
      ["Tell me the complete incident.", "FOLLOW_UP"],
      ["How can I apply this in my life?", "FOLLOW_UP"],
      ["Give me another exact Valmiki Ramayana incident.", "FOLLOW_UP"],
      ["What about this?", "FOLLOW_UP"],
      ["Explain it in Telugu.", "FOLLOW_UP"],
      ["Can you give another example?", "FOLLOW_UP"],
      ["Explain in Telugu transliteration.", "FOLLOW_UP"],
      ["Actually, my manager asked me to falsify safety compliance records before the audit.", "GUIDANCE"],
    ];
    const fuRows = Array.from({ length: 60 }, (_, i) => {
      const [fq, expectedType] = fuPrompts[i % fuPrompts.length];
      const ans = generatePhase3Answer(fq, { previousAnswer: baseAns });
      return { id: `FU316_${i + 1}`, query: fq, expectedType, actualType: ans.responseType, passed: ans.responseType === expectedType };
    });
    const fuPassed = fuRows.filter((r) => r.passed).length;

    const reportsDir = path.join(process.cwd(), "reports");
    fs.writeFileSync(
      path.join(reportsDir, "phase3_16_validation_results.json"),
      JSON.stringify(
        {
          answerableTotal: rows.length,
          exactCount,
          coveragePercent: Number(((exactCount / rows.length) * 100).toFixed(1)),
          falseAbstentionCount,
          falseAbstentionPercent: Number(((falseAbstentionCount / rows.length) * 100).toFixed(1)),
          falseMatchCount,
          partialCount,
          byLanguage,
          oodTotal: oodRows.length,
          oodPassed,
          oodPercent: Number(((oodPassed / oodRows.length) * 100).toFixed(1)),
          ordinaryTotal: ordinaryRows.length,
          ordinaryPassed,
          followUpTotal: fuRows.length,
          followUpPassed: fuPassed,
          followUpPercent: Number(((fuPassed / fuRows.length) * 100).toFixed(1)),
          oodFailures: oodRows.filter((r) => !r.passed),
          falseAbstentions: rows.filter((r) => r.outcome === "FALSE_ABSTENTION"),
        },
        null,
        2
      )
    );

    expect(falseMatchCount).toBe(0);
    expect(partialCount).toBe(0);
    expect(oodPassed).toBe(OOD_80.length);
    expect(ordinaryPassed).toBe(ordinaryRows.length);
    expect(fuPassed).toBeGreaterThanOrEqual(57);
    expect(exactCount).toBeGreaterThanOrEqual(380); // >= 95% of 400
  });
});
