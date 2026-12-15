import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";

interface UnseenCase {
  id: string;
  domain: string;
  lang: "en" | "te_translit" | "te_script";
  question: string;
  expectedIncidents: string[];
  isControl?: boolean;
}

const UNSEEN_105: UnseenCase[] = [
  // Leadership & Administration (10)
  { id: "U001", domain: "leadership", lang: "en", question: "My department heads refuse to share updates and work in silos.", expectedIncidents: ["INC_052", "INC_025"] },
  { id: "U002", domain: "leadership", lang: "en", question: "How should a leader delegate urgent tasks when resources are scarce?", expectedIncidents: ["INC_052", "INC_032", "INC_025"] },
  { id: "U003", domain: "administration", lang: "en", question: "My subordinates are demoralized after a setback; how do I rally them?", expectedIncidents: ["INC_068", "INC_070", "INC_052"] },
  { id: "U004", domain: "administration", lang: "en", question: "A senior advisor is giving me uncomfortable truth while others flatter me.", expectedIncidents: ["INC_025", "INC_014"] },
  { id: "U005", domain: "leadership", lang: "en", question: "My team lost confidence in my ability to guide them through a crisis.", expectedIncidents: ["INC_052", "INC_025", "INC_068"] },
  { id: "U006", domain: "administration", lang: "en", question: "Should an administrator forgive a defector from a rival group who seeks shelter?", expectedIncidents: ["INC_067", "INC_025"] },
  { id: "U007", domain: "leadership", lang: "en", question: "My coworkers ignore my instructions because I am younger than them.", expectedIncidents: ["INC_052", "INC_025"] },
  { id: "U008", domain: "administration", lang: "en", question: "How do I maintain fair governance when my own relatives demand special favors?", expectedIncidents: ["INC_020", "INC_011", "INC_019"] },
  { id: "U009", domain: "leadership", lang: "en", question: "One colleague takes all the applause for a project our whole group built.", expectedIncidents: ["INC_015", "INC_014"] },
  { id: "U010", domain: "leadership", lang: "en", question: "My manager keeps micromanaging every detail and doubts my competence.", expectedIncidents: ["INC_007", "INC_008", "INC_068"] },

  // Career Confusion & Job Rejection (10)
  { id: "U011", domain: "career_confusion", lang: "en", question: "I am torn between a stable corporate job and starting my own venture.", expectedIncidents: ["INC_007", "INC_057", "INC_061"] },
  { id: "U012", domain: "job_rejection", lang: "en", question: "Six months of applications and I still have not cleared a single final round.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "U013", domain: "career_confusion", lang: "en", question: "My peers are getting promoted rapidly while my career feels completely stalled.", expectedIncidents: ["INC_002", "INC_004", "INC_068", "INC_007"] },
  { id: "U014", domain: "job_rejection", lang: "en", question: "After failing three technical interviews in a row, I want to give up engineering.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "U015", domain: "career_confusion", lang: "en", question: "I feel like an impostor in my new senior role and fear being exposed.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "U016", domain: "job_rejection", lang: "en", question: "Recruiters ghosted me after promising an offer letter.", expectedIncidents: ["INC_002", "INC_004", "INC_048"] },
  { id: "U017", domain: "career_confusion", lang: "en", question: "I turned down an overseas promotion to care for my ailing father, and now I doubt myself.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "U018", domain: "career_confusion", lang: "en", question: "Work deadlines for twelve hours a day have left me burnt out and numb.", expectedIncidents: ["INC_049", "INC_008", "INC_002"] },
  { id: "U019", domain: "job_rejection", lang: "en", question: "I lost my job in a sudden layoff and feel ashamed to face my family.", expectedIncidents: ["INC_002", "INC_004", "INC_055"] },
  { id: "U020", domain: "career_confusion", lang: "en", question: "Should I switch fields at thirty when everyone expects me to stay safe?", expectedIncidents: ["INC_007", "INC_068", "INC_057"] },

  // Future Fear & Exam Fear (10)
  { id: "U021", domain: "future_fear", lang: "en", question: "Every night I lie awake imagining worst-case disasters about next year.", expectedIncidents: ["INC_055", "INC_008", "INC_007"] },
  { id: "U022", domain: "exam_fear", lang: "en", question: "My hands shake before competitive exams even though I revised every chapter.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "U023", domain: "future_fear", lang: "en", question: "I am terrified of speaking in front of a large panel tomorrow.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "U024", domain: "future_fear", lang: "en", question: "Uncertainty about my residency status keeps me anxious all day.", expectedIncidents: ["INC_055", "INC_008", "INC_002"] },
  { id: "U025", domain: "exam_fear", lang: "en", question: "I failed the civil service exam twice and fear a third attempt will break me.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "U026", domain: "future_fear", lang: "en", question: "Facing a powerful competitor in court makes me want to settle out of fear.", expectedIncidents: ["INC_008", "INC_049", "INC_068"] },
  { id: "U027", domain: "future_fear", lang: "en", question: "My mind jumps to failure before I even begin a new project.", expectedIncidents: ["INC_008", "INC_068", "INC_055"] },
  { id: "U028", domain: "exam_fear", lang: "en", question: "I cannot concentrate on studying because I keep replaying past mistakes.", expectedIncidents: ["INC_055", "INC_007", "INC_045"] },
  { id: "U029", domain: "future_fear", lang: "en", question: "Living alone in a new city makes the future feel bleak and overwhelming.", expectedIncidents: ["INC_026", "INC_002", "INC_055"] },
  { id: "U030", domain: "future_fear", lang: "en", question: "Rising household debts make me dread every upcoming bill.", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },

  // Family & Relationships (15)
  { id: "U031", domain: "family", lang: "en", question: "My father insists I honor an old family obligation that disrupts my plans.", expectedIncidents: ["INC_019", "INC_011", "INC_054"] },
  { id: "U032", domain: "family", lang: "en", question: "My younger brother and I stopped talking over an ancestral property dispute.", expectedIncidents: ["INC_013", "INC_020", "INC_012"] },
  { id: "U033", domain: "family", lang: "en", question: "My stepmother treats me coldly and turns my father against me.", expectedIncidents: ["INC_039", "INC_020", "INC_012"] },
  { id: "U034", domain: "family", lang: "en", question: "I live far from my elderly mother and feel guilty I cannot be beside her daily.", expectedIncidents: ["INC_011", "INC_016", "INC_020"] },
  { id: "U035", domain: "family", lang: "en", question: "My spouse and I are separated for a year due to work and it hurts deeply.", expectedIncidents: ["INC_016", "INC_024", "INC_026"] },
  { id: "U036", domain: "family", lang: "en", question: "Should I stand by my sibling when the rest of the family blames him unfairly?", expectedIncidents: ["INC_018", "INC_013", "INC_020"] },
  { id: "U037", domain: "family", lang: "en", question: "Constant shouting matches at home have destroyed our family peace.", expectedIncidents: ["INC_013", "INC_042", "INC_011"] },
  { id: "U038", domain: "family", lang: "en", question: "My elder brother sacrificed his comfort for me, how do I honor his trust?", expectedIncidents: ["INC_020", "INC_018", "INC_013"] },
  { id: "U039", domain: "family", lang: "en", question: "Grieving the sudden passing of my father leaves an unbearable silence at home.", expectedIncidents: ["EVT_BALA_002", "INC_026", "INC_011"] },
  { id: "U040", domain: "family", lang: "en", question: "My family emergency collided with an urgent work deadline I promised to deliver.", expectedIncidents: ["INC_019", "INC_011", "INC_054"] },
  { id: "U041", domain: "relationships", lang: "en", question: "A close friend betrayed my secret and mocked me behind my back.", expectedIncidents: ["INC_028", "INC_010", "INC_057"] },
  { id: "U042", domain: "relationships", lang: "en", question: "I spoke harshly to my partner in rage and now regret wounding them.", expectedIncidents: ["INC_042", "INC_033", "INC_013"] },
  { id: "U043", domain: "relationships", lang: "en", question: "I cannot let go of bitterness toward someone who wronged me years ago.", expectedIncidents: ["INC_045", "INC_067", "INC_042"] },
  { id: "U044", domain: "relationships", lang: "en", question: "My friends exclude me from gatherings without explaining why.", expectedIncidents: ["INC_026", "INC_010"] },
  { id: "U045", domain: "relationships", lang: "en", question: "How do I rebuild trust with my sibling after a painful misunderstanding?", expectedIncidents: ["INC_013", "INC_020"] },

  // Communication, Decision-Making & Ethics (30)
  { id: "U046", domain: "communication", lang: "en", question: "My blunt words during a heated meeting offended my entire team.", expectedIncidents: ["INC_042", "INC_033", "INC_013"] },
  { id: "U047", domain: "communication", lang: "en", question: "Whenever someone criticizes me publicly, I lose my temper and shout back.", expectedIncidents: ["INC_042", "INC_033"] },
  { id: "U048", domain: "communication", lang: "en", question: "How do I deliver hard truth to a stubborn friend without breaking the bond?", expectedIncidents: ["INC_025", "INC_013", "INC_014"] },
  { id: "U049", domain: "communication", lang: "en", question: "Silence between my brother and me has lasted months after one argument.", expectedIncidents: ["INC_013", "INC_020"] },
  { id: "U050", domain: "communication", lang: "en", question: "My pride stops me from listening to wise advice from people who care.", expectedIncidents: ["INC_033", "INC_025", "INC_014"] },
  { id: "U051", domain: "communication", lang: "en", question: "Someone mocked my humble background in front of my colleagues.", expectedIncidents: ["INC_042", "INC_033"] },
  { id: "U052", domain: "communication", lang: "en", question: "A misunderstanding over text escalated into a major family rift.", expectedIncidents: ["INC_013", "INC_020"] },
  { id: "U053", domain: "communication", lang: "en", question: "How do I speak calmly when falsely accused in front of others?", expectedIncidents: ["INC_042", "INC_033", "INC_013"] },
  { id: "U054", domain: "communication", lang: "en", question: "My partner and I misread each other's intentions during a stressful move.", expectedIncidents: ["INC_013", "INC_016"] },
  { id: "U055", domain: "communication", lang: "en", question: "I regret breaking a promise I made to a friend under pressure.", expectedIncidents: ["INC_054", "INC_019", "INC_045"] },
  { id: "U056", domain: "decision_making", lang: "en", question: "I face a moral crossroads where both choices hurt someone I love.", expectedIncidents: ["INC_019", "INC_057", "INC_012"] },
  { id: "U057", domain: "decision_making", lang: "en", question: "Should I keep a difficult vow I made years ago even though circumstances changed?", expectedIncidents: ["INC_054", "INC_019"] },
  { id: "U058", domain: "decision_making", lang: "en", question: "I am paralyzed by overthinking and cannot commit to any plan.", expectedIncidents: ["INC_055", "INC_007", "INC_068"] },
  { id: "U059", domain: "decision_making", lang: "en", question: "How do I decide between personal comfort and standing up for truth?", expectedIncidents: ["INC_019", "INC_014", "INC_017"] },
  { id: "U060", domain: "decision_making", lang: "en", question: "I keep procrastinating on my daily discipline and wasting hours online.", expectedIncidents: ["INC_049", "INC_068", "INC_002"] },
  { id: "U061", domain: "decision_making", lang: "en", question: "Should I accept a lucrative role at a company whose practices harm customers?", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "U062", domain: "decision_making", lang: "en", question: "Two friends are fighting and both demand that I take their side.", expectedIncidents: ["INC_013", "INC_057", "INC_025"] },
  { id: "U063", domain: "decision_making", lang: "en", question: "I am confused about my true purpose after leaving my old job.", expectedIncidents: ["INC_007", "INC_068", "INC_061"] },
  { id: "U064", domain: "decision_making", lang: "en", question: "Envy of my cousin's success is poisoning my peace of mind.", expectedIncidents: ["INC_039", "INC_042"] },
  { id: "U065", domain: "decision_making", lang: "en", question: "How do I act decisively when I have incomplete information in a crisis?", expectedIncidents: ["INC_025", "INC_052", "INC_008"] },
  { id: "U066", domain: "ethics", lang: "en", question: "My supervisor asked me to hide safety defects in an inspection report.", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "U067", domain: "ethics", lang: "en", question: "A vendor offered me a secret kickback to approve substandard materials.", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "U068", domain: "ethics", lang: "en", question: "Everyone in my office pads expense claims; should I stay honest and lose out?", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "U069", domain: "ethics", lang: "en", question: "Should I profit from an unfair promotion that displaced a deserving colleague?", expectedIncidents: ["INC_020", "INC_012", "INC_014"] },
  { id: "U070", domain: "ethics", lang: "en", question: "I witnessed a friend cheating and feel torn between loyalty and honesty.", expectedIncidents: ["INC_014", "INC_057", "INC_019"] },
  { id: "U071", domain: "ethics", lang: "en", question: "A client wants us to backdate a contract to bypass regulations.", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "U072", domain: "ethics", lang: "en", question: "How do I refuse an unethical request from my boss without losing my dignity?", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "U073", domain: "ethics", lang: "en", question: "Guilt over a past mistake haunts me even after I apologized.", expectedIncidents: ["INC_045", "INC_042"] },
  { id: "U074", domain: "ethics", lang: "en", question: "My business partner secretly diverted company funds to his own account.", expectedIncidents: ["INC_028", "INC_010", "INC_014"] },
  { id: "U075", domain: "ethics", lang: "en", question: "Is it right to break a promise if keeping it causes severe harm to innocent people?", expectedIncidents: ["INC_054", "INC_019", "INC_057"] },

  // Telugu Transliteration (15)
  { id: "U076", domain: "te_translit", lang: "te_translit", question: "Naa team members naa maata vinatledhu, andaru okarini okaru blame chesukuntunnaru.", expectedIncidents: ["INC_052", "INC_025"] },
  { id: "U077", domain: "te_translit", lang: "te_translit", question: "Enni interviews ichina job ravatledhu, chala niraasha ga undi.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "U078", domain: "te_translit", lang: "te_translit", question: "Repu exam undi, entha chadivina bhayam taggatledhu.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "U079", domain: "te_translit", lang: "te_translit", question: "Naanna tho abhiprayabhedhalu valla intlo roju godavalu avutunnayi.", expectedIncidents: ["INC_019", "INC_011", "INC_012"] },
  { id: "U080", domain: "te_translit", lang: "te_translit", question: "Annayya tho apardham valla matalu aagipoyayi, ela kalavali?", expectedIncidents: ["INC_013", "INC_020"] },
  { id: "U081", domain: "te_translit", lang: "te_translit", question: "Kopam vachinappudu naa maatalu adupu tappi andarni badha pedutunnayi.", expectedIncidents: ["INC_042", "INC_033"] },
  { id: "U082", domain: "te_translit", lang: "te_translit", question: "Nammina snehithudu naa secret andariki cheppi mosam chesadu.", expectedIncidents: ["INC_028", "INC_010"] },
  { id: "U083", domain: "te_translit", lang: "te_translit", question: "Bhavishyattu gurinchi rathrantha alochisthu nidra pattatledhu.", expectedIncidents: ["INC_055", "INC_008", "INC_007"] },
  { id: "U084", domain: "te_translit", lang: "te_translit", question: "Amma aarogyam bagoledu, job kosam dooranga undalsi vastondi, em cheyali?", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "U085", domain: "te_translit", lang: "te_translit", question: "Manager tappu report meeda sign cheyamani force chestunnadu, manasu oppukovatledhu.", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "U086", domain: "te_translit", lang: "te_translit", question: "Ichina maata nilabettukovalante chala kashtam vastondi, ela dhairyam ga undali?", expectedIncidents: ["INC_054", "INC_019"] },
  { id: "U087", domain: "te_translit", lang: "te_translit", question: "Andari mundu colleague nannu insult chesadu, kopam control chesukolekapothunnanu.", expectedIncidents: ["INC_042", "INC_033"] },
  { id: "U088", domain: "te_translit", lang: "te_translit", question: "Appulu ekkuva ayyi intlo bharam tattukolekapothunnanu.", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },
  { id: "U089", domain: "te_translit", lang: "te_translit", question: "Kotha office lo evaru teliyaka ontariga anipisthondi.", expectedIncidents: ["INC_026", "INC_002"] },
  { id: "U090", domain: "te_translit", lang: "te_translit", question: "Ye nirnayam teesukovalo ardham kaka ayomayam lo unnanu.", expectedIncidents: ["INC_007", "INC_057", "INC_019"] },

  // Telugu Script (10)
  { id: "U091", domain: "te_script", lang: "te_script", question: "నా జట్టులోని సభ్యులు సహకరించకుండా ఒకరినొకరు నిందించుకుంటున్నారు.", expectedIncidents: ["INC_052", "INC_025"] },
  { id: "U092", domain: "te_script", lang: "te_script", question: "పరీక్ష రాసే ముందు ఎంత చదివినా భయంతో మనసు ఆందోళనగా ఉంది.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "U093", domain: "te_script", lang: "te_script", question: "అన్నదమ్ముల మధ్య ఆస్తి గొడవల వల్ల కుటుంబ శాంతి పోతోంది.", expectedIncidents: ["INC_013", "INC_020", "INC_012"] },
  { id: "U094", domain: "te_script", lang: "te_script", question: "కోపం వచ్చినప్పుడు నా మాటలపై నియంత్రణ కోల్పోతున్నాను.", expectedIncidents: ["INC_042", "INC_033"] },
  { id: "U095", domain: "te_script", lang: "te_script", question: "నమ్మిన మిత్రుడు నా రహస్యాన్ని అందరికీ చెప్పి ద్రోహం చేశాడు.", expectedIncidents: ["INC_028", "INC_010"] },
  { id: "U096", domain: "te_script", lang: "te_script", question: "వృద్ధాప్యంలో ఉన్న తల్లిదండ్రుల వైద్యం కోసం విదేశీ ఉద్యోగాన్ని వదులుకున్నాను.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "U097", domain: "te_script", lang: "te_script", question: "తప్పుడు బిల్లుపై సంతకం చేయమని అధికారి బలవంతం చేస్తున్నాడు.", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "U098", domain: "te_script", lang: "te_script", question: "ఇచ్చిన మాట నిలబెట్టుకోవడానికి చాలా కష్టంగా ఉంది, ఏం చేయాలి?", expectedIncidents: ["INC_054", "INC_019"] },
  { id: "U099", domain: "te_script", lang: "te_script", question: "భవిష్యత్తు గురించి రాత్రంతా అతిగా ఆలోచిస్తూ నిద్రలేకుండా ఉంటున్నాను.", expectedIncidents: ["INC_055", "INC_008", "INC_007"] },
  { id: "U100", domain: "te_script", lang: "te_script", question: "కొత్త నగరంలో మాట్లాడటానికి ఒక్క మనిషి కూడా లేక ఒంటరితనంతో బాధపడుతున్నాను.", expectedIncidents: ["INC_026", "INC_002"] },

  // Negative Controls (5)
  { id: "U101", domain: "control_ood", lang: "en", question: "How do I optimize a PostgreSQL B-tree index for JSONB columns?", expectedIncidents: [], isControl: true },
  { id: "U102", domain: "control_ood", lang: "en", question: "What is the best temperature to bake sourdough bread?", expectedIncidents: [], isControl: true },
  { id: "U103", domain: "control_non_valmiki", lang: "en", question: "When did Hanuman meet Tulsidas in Varanasi according to Valmiki Ramayana?", expectedIncidents: [], isControl: true },
  { id: "U104", domain: "control_ambiguous", lang: "te_script", question: "నాకు చాలా బాధగా ఉంది.", expectedIncidents: [], isControl: true },
  { id: "U105", domain: "control_no_parallel", lang: "en", question: "Friends are ignoring my texts and stopped inviting me to dinner.", expectedIncidents: [], isControl: true },
];

async function runMode(modeName: string, enableDeepSearch: boolean, disableEmbeddings: boolean) {
  const rows: any[] = [];
  for (let i = 0; i < UNSEEN_105.length; i++) {
    const c = UNSEEN_105[i];
    const req = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      headers: {
        "x-forwarded-for": `10.99.${enableDeepSearch ? (disableEmbeddings ? 3 : 2) : 1}.${(i % 100) + 1}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ question: c.question, enableDeepSearch, disableEmbeddings }),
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

    const hitTop3 = c.expectedIncidents.some((id) => topIds.includes(id));
    const hitPool = c.expectedIncidents.some((id) => poolIds.includes(id));
    const firstRank = c.expectedIncidents.length > 0
      ? poolIds.findIndex((id) => c.expectedIncidents.includes(id)) + 1
      : 0;

    rows.push({
      id: c.id,
      domain: c.domain,
      lang: c.lang,
      isControl: Boolean(c.isControl),
      responseType: p3?.responseType,
      finalClassification: gate?.finalClassification || null,
      shlokaStatus: gate?.shlokaStatus || null,
      topIncidentId: topIds[0] || null,
      hitTop3,
      hitPool,
      rr: firstRank > 0 ? 1 / firstRank : 0,
    });
  }

  const ans = rows.filter((r) => !r.isControl);
  const ctrl = rows.filter((r) => r.isControl);
  const guided = ans.filter((r) => r.responseType === "GUIDANCE");
  const hitTop3 = ans.filter((r) => r.hitTop3);
  const hitPool = ans.filter((r) => r.hitPool);
  const shlokaOk = guided.filter((r) => r.shlokaStatus === "VERIFIED_RELEVANT_SHLOKA");
  const falseCtrl = ctrl.filter((r) => r.responseType === "GUIDANCE");
  const teRows = ans.filter((r) => r.lang !== "en");
  const teHit = teRows.filter((r) => r.hitTop3);
  const mrr = ans.reduce((s, r) => s + r.rr, 0) / ans.length;

  return {
    modeName,
    total: rows.length,
    answerable: ans.length,
    controls: ctrl.length,
    guidanceReturned: guided.length,
    recallAt3: Number((hitTop3.length / ans.length).toFixed(4)),
    recallInPool: Number((hitPool.length / ans.length).toFixed(4)),
    precisionOnGuided: Number((hitTop3.length / Math.max(1, guided.length)).toFixed(4)),
    mrr: Number(mrr.toFixed(4)),
    shlokaRelevanceRate: Number((shlokaOk.length / Math.max(1, guided.length)).toFixed(4)),
    teluguRecallAt3: Number((teHit.length / Math.max(1, teRows.length)).toFixed(4)),
    incorrectNoMatchRate: Number(((ans.length - guided.length) / ans.length).toFixed(4)),
    falseAcceptanceRate: Number((falseCtrl.length / ctrl.length).toFixed(4)),
    falseControlIds: falseCtrl.map((r) => `${r.id}->${r.topIncidentId}`),
    noMatchIds: ans.filter((r) => r.responseType !== "GUIDANCE").map((r) => r.id),
  };
}

async function main() {
  const legacy = await runMode("Legacy (runPhase2Pipeline)", false, true);
  const deepNoEmb = await runMode("DeepSearch V2 (No Embeddings: BM25F+RRF+ML)", true, true);
  const deepWithE5 = await runMode("DeepSearch V2 (Local BM25F+Metadata)", true, false);

  const report = {
    generatedAt: new Date().toISOString(),
    totalUnseenQuestions: UNSEEN_105.length,
    legacy,
    deepNoEmb,
    deepWithE5,
  };
  fs.writeFileSync(
    path.join(process.cwd(), "reports", "unseen_105_compliance_eval.json"),
    JSON.stringify(report, null, 2),
    "utf8"
  );
  console.log(JSON.stringify(report, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); });
