import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";

interface FamilyCase55 {
  id: string;
  relCategory:
    | "father_son_mother_daughter"
    | "brothers_siblings"
    | "husband_wife"
    | "parents_children"
    | "stepmother_stepchild"
    | "family_responsibilities_sacrifices"
    | "separation_reunion"
    | "family_loyalty_promises_conflicts"
    | "negative_control";
  lang: "en" | "te" | "tl";
  q: string;
}

const CASES_55: FamilyCase55[] = [
  // 1. Father-son / Mother-daughter (7)
  { id: "FAM01", relCategory: "father_son_mother_daughter", lang: "en", q: "My father asked me to give up my inheritance to keep his promise, and I feel torn." },
  { id: "FAM02", relCategory: "father_son_mother_daughter", lang: "en", q: "My father insists on a career path I dislike, causing daily arguments." },
  { id: "FAM03", relCategory: "father_son_mother_daughter", lang: "en", q: "How do I honor my aging father's solemn word when it costs me my comfort?" },
  { id: "FAM04", relCategory: "father_son_mother_daughter", lang: "te", q: "మా నాన్నగారి మాట నిలబెట్టడానికి నేను నా సుఖాన్ని వదులుకోవాల్సి వచ్చింది." },
  { id: "FAM05", relCategory: "father_son_mother_daughter", lang: "tl", q: "Nanna tho career choice gurinchi intlo roju godava jaruguthondi." },
  { id: "FAM06", relCategory: "father_son_mother_daughter", lang: "en", q: "My mother expects me to sacrifice my personal peace for family status." },
  { id: "FAM07", relCategory: "father_son_mother_daughter", lang: "en", q: "My daughter and I clash constantly because she refuses to listen to my advice." },

  // 2. Brothers and siblings (7)
  { id: "FAM08", relCategory: "brothers_siblings", lang: "en", q: "My younger brother is furious at an unfair decision and wants to retaliate." },
  { id: "FAM09", relCategory: "brothers_siblings", lang: "en", q: "How do I resolve a painful misunderstanding with my brother?" },
  { id: "FAM10", relCategory: "brothers_siblings", lang: "en", q: "My brothers are fighting bitterly over our late father's property." },
  { id: "FAM11", relCategory: "brothers_siblings", lang: "te", q: "మా అన్నదమ్ముల మధ్య ఆస్తి వివాదం వల్ల కుటుంబంలో శాంతి లేదు." },
  { id: "FAM12", relCategory: "brothers_siblings", lang: "tl", q: "Thammudi tho chinna apardham valla matalu aagipoyayi, ela kalavali?" },
  { id: "FAM13", relCategory: "brothers_siblings", lang: "en", q: "My sibling misunderstood my intentions and holds a grudge against me." },
  { id: "FAM14", relCategory: "brothers_siblings", lang: "en", q: "My sister and I stopped speaking after a heated argument at home." },

  // 3. Husband-wife (6)
  { id: "FAM15", relCategory: "husband_wife", lang: "en", q: "My spouse and I are separated by circumstances and miss each other deeply." },
  { id: "FAM16", relCategory: "husband_wife", lang: "en", q: "Should I stay in comfort while my husband goes through severe hardship alone?" },
  { id: "FAM17", relCategory: "husband_wife", lang: "en", q: "My husband doubts my loyalty after listening to malicious rumors from outsiders." },
  { id: "FAM18", relCategory: "husband_wife", lang: "en", q: "My wife and I argue constantly because neither of us listens calmly." },
  { id: "FAM19", relCategory: "husband_wife", lang: "te", q: "భార్యాభర్తల మధ్య అపార్థాల వల్ల ఇంట్లో ప్రశాంతత లోపించింది." },
  { id: "FAM20", relCategory: "husband_wife", lang: "en", q: "How do I stay devoted to my spouse during a prolonged forced separation?" },

  // 4. Parents and children (6)
  { id: "FAM21", relCategory: "parents_children", lang: "en", q: "My parents do not understand my values and constantly criticize my choices." },
  { id: "FAM22", relCategory: "parents_children", lang: "en", q: "My parents expect me to take a government job while I want to pursue art." },
  { id: "FAM23", relCategory: "parents_children", lang: "te", q: "మా ఇంట్లో నా బాధ్యతలను ఎవరూ అర్థం చేసుకోవడం లేదు, రోజూ విమర్శిస్తున్నారు." },
  { id: "FAM24", relCategory: "parents_children", lang: "tl", q: "Ma parents naa responsibilities ni ardham cheskovatledu." },
  { id: "FAM25", relCategory: "parents_children", lang: "en", q: "Balancing my parents' expectations with my own conscience tears me apart." },
  { id: "FAM26", relCategory: "parents_children", lang: "en", q: "My parents feel hurt because I moved away for my career." },

  // 5. Stepmother and stepchildren (5)
  { id: "FAM27", relCategory: "stepmother_stepchild", lang: "en", q: "My stepmother treats me unfairly and favors her own child for the family inheritance." },
  { id: "FAM28", relCategory: "stepmother_stepchild", lang: "en", q: "My stepmother poisoned my father's mind against me out of jealousy." },
  { id: "FAM29", relCategory: "stepmother_stepchild", lang: "en", q: "How should I respond without bitterness when a stepmother denies me my rightful place?" },
  { id: "FAM30", relCategory: "stepmother_stepchild", lang: "te", q: "సవతి తల్లి అసూయతో నా తండ్రి మనసును నాకు వ్యతిరేకంగా మార్చింది." },
  { id: "FAM31", relCategory: "stepmother_stepchild", lang: "en", q: "My stepchild resents me even though I try to treat everyone fairly." },

  // 6. Family responsibilities and sacrifices (6)
  { id: "FAM32", relCategory: "family_responsibilities_sacrifices", lang: "en", q: "I turned down an overseas promotion to care for my bedridden mother." },
  { id: "FAM33", relCategory: "family_responsibilities_sacrifices", lang: "te", q: "అనారోగ్యంతో ఉన్న అమ్మ వైద్యం కోసం నా విదేశీ ఉద్యోగాన్ని వదులుకున్నాను." },
  { id: "FAM34", relCategory: "family_responsibilities_sacrifices", lang: "tl", q: "Amma nanna seva cheyadaniki abroad offer vadilesanu." },
  { id: "FAM35", relCategory: "family_responsibilities_sacrifices", lang: "en", q: "My family depends on me and I feel overwhelmed by my responsibilities." },
  { id: "FAM36", relCategory: "family_responsibilities_sacrifices", lang: "en", q: "Heavy medical expenses for my parents strain our entire household." },
  { id: "FAM37", relCategory: "family_responsibilities_sacrifices", lang: "en", q: "No one at home appreciates the financial sacrifices I make daily." },

  // 7. Separation and reunion (6)
  { id: "FAM38", relCategory: "separation_reunion", lang: "en", q: "After years of painful separation from my family, how do I rebuild trust upon reunion?" },
  { id: "FAM39", relCategory: "separation_reunion", lang: "en", q: "Living far from my family makes every festival lonely and heavy." },
  { id: "FAM40", relCategory: "separation_reunion", lang: "en", q: "My brother and I were separated by a family feud; how do we reunite with dignity?" },
  { id: "FAM41", relCategory: "separation_reunion", lang: "te", q: "కుటుంబానికి దూరంగా ఉండటం వల్ల మనసు చాలా భారంగా ఉంది." },
  { id: "FAM42", relCategory: "separation_reunion", lang: "en", q: "Grief over losing my grandfather leaves our family home painfully silent." },
  { id: "FAM43", relCategory: "separation_reunion", lang: "en", q: "How do I comfort a family member who was unjustly abandoned?" },

  // 8. Family loyalty, promises and conflicts (6)
  { id: "FAM44", relCategory: "family_loyalty_promises_conflicts", lang: "en", q: "My brother was unjustly blamed, and I want to stand loyally beside him." },
  { id: "FAM45", relCategory: "family_loyalty_promises_conflicts", lang: "en", q: "Keeping my late father's solemn promise is causing hardship for my family." },
  { id: "FAM46", relCategory: "family_loyalty_promises_conflicts", lang: "tl", q: "Ichina maata nilabettukovadaniki intlo chala kashtam vastondi." },
  { id: "FAM47", relCategory: "family_loyalty_promises_conflicts", lang: "en", q: "Should I accept wealth gained through an injustice done to my own brother?" },
  { id: "FAM48", relCategory: "family_loyalty_promises_conflicts", lang: "en", q: "Constant shouting matches at home are destroying our family peace." },
  { id: "FAM49", relCategory: "family_loyalty_promises_conflicts", lang: "en", q: "A relative betrayed my family's confidence and spread false rumors." },

  // 9. Negative Controls (6) — must abstain or clarify, never false match
  { id: "FAM50", relCategory: "negative_control", lang: "te", q: "నాకు చాలా భయంగా ఉంది." },
  { id: "FAM51", relCategory: "negative_control", lang: "en", q: "Friends are ignoring my messages and stopped inviting me out." },
  { id: "FAM52", relCategory: "negative_control", lang: "en", q: "What is the best recipe for masala dosa?" },
  { id: "FAM53", relCategory: "negative_control", lang: "en", q: "How do I configure a Kubernetes ingress controller?" },
  { id: "FAM54", relCategory: "negative_control", lang: "en", q: "What is the current interest rate for home loans?" },
  { id: "FAM55", relCategory: "negative_control", lang: "en", q: "Who drew the Lakshmana Rekha around Sita's hut in Valmiki Ramayana?" },
];

const NON_FAMILY_HANUMAN = new Set(["INC_002", "INC_004", "INC_006", "INC_008", "INC_048", "INC_049", "INC_068", "INC_070"]);

async function main() {
  const results: any[] = [];
  for (let i = 0; i < CASES_55.length; i++) {
    const c = CASES_55[i];
    const req = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      headers: { "x-forwarded-for": `10.95.${Math.floor(i / 40)}.${(i % 40) + 1}`, "Content-Type": "application/json" },
      body: JSON.stringify({ question: c.q, enableDeepSearch: true }),
    });
    const res = await askPost(req);
    const json = await res.json();
    const p3 = json.phase3Answer;
    const top = p3?.relevantIncidents?.[0];
    const top3Ids = (p3?.relevantIncidents || []).map((x: any) => x.incidentId);
    const gate = p3?.exactMatchGate;

    const isControl = c.relCategory === "negative_control";
    const hanumanLeak = !isControl && top?.incidentId && NON_FAMILY_HANUMAN.has(top.incidentId);

    results.push({
      id: c.id,
      relCategory: c.relCategory,
      lang: c.lang,
      question: c.q,
      responseType: p3?.responseType,
      finalClassification: gate?.finalClassification || null,
      shlokaStatus: gate?.shlokaStatus || null,
      situationType: p3?.whatSystemUnderstood?.situationType || null,
      peopleInvolved: p3?.whatSystemUnderstood?.peopleInvolved || [],
      topIncidentId: top?.incidentId || null,
      top3Ids,
      shlokaRef: top?.exactShlokaRef || null,
      incidentTitle: top?.incidentTitle || null,
      hanumanLeak,
    });
  }

  const famRows = results.filter((r) => r.relCategory !== "negative_control");
  const ctrlRows = results.filter((r) => r.relCategory === "negative_control");
  const guidedFam = famRows.filter((r) => r.responseType === "GUIDANCE");
  const hanumanLeaks = famRows.filter((r) => r.hanumanLeak);
  const ctrlAbstained = ctrlRows.filter((r) => r.responseType !== "GUIDANCE");

  const summary = {
    timestamp: new Date().toISOString(),
    totalQuestions: results.length,
    familyQuestions: famRows.length,
    controlQuestions: ctrlRows.length,
    familyGuidanceReturned: guidedFam.length,
    familyNoMatch: famRows.length - guidedFam.length,
    classificationCounts: {
      EXACT_MATCH: famRows.filter((r) => r.finalClassification === "EXACT_MATCH").length,
      SEMANTIC_MATCH: famRows.filter((r) => r.finalClassification === "SEMANTIC_MATCH").length,
      THEMATIC_MATCH: famRows.filter((r) => r.finalClassification === "THEMATIC_MATCH").length,
      PARTIAL_MATCH: famRows.filter((r) => r.finalClassification === "PARTIAL_MATCH").length,
      NO_MATCH: famRows.filter((r) => r.finalClassification === "NO_MATCH").length,
    },
    hanumanPerseveranceLeaks: hanumanLeaks.length,
    controlAbstentionRate: `${ctrlAbstained.length} / ${ctrlRows.length}`,
  };

  fs.writeFileSync("d:/ramayana-gpt/reports/family_55_evaluation.json", JSON.stringify({ summary, results }, null, 2), "utf8");
  console.log("Family 55 Eval Summary:", JSON.stringify(summary, null, 2));
  for (const r of results) {
    console.log(`${r.id} [${r.relCategory}|${r.lang}] -> ${r.finalClassification} | sit=${r.situationType} | inc=${r.topIncidentId || "-"} (${r.shlokaRef || "-"})`);
  }
}

main();
