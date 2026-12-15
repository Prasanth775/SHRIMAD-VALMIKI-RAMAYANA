/**
 * Phase 2 — 100-Question Independent Real-World Validation Suite
 *
 * 100 completely new unseen questions across:
 * - English real-world problems (workplace, education, career, family, relationships, emotions, ethics)
 * - Telugu script
 * - Telugu transliteration
 * - Mixed English-Telugu
 * - Ambiguous / underspecified queries (expect CLARIFICATION)
 * - Out-of-domain queries (expect NO_MATCH / OUT_OF_DOMAIN)
 * - Non-Valmiki folklore queries (expect NO_MATCH / NOT_FOUND_IN_VALMIKI_SOURCE)
 */

import fs from "fs";
import { describe, it, expect } from "vitest";
import { generatePhase3Answer } from "../lib/phase3/answer-generator";
import { runPhase2Pipeline } from "../lib/phase2/pipeline";
import { getCorpusData, resolveKandaFileName } from "../lib/grounding/source-verifier";

interface ValidationCase {
  id: string;
  lang: "english" | "telugu_script" | "telugu_translit" | "mixed";
  category: string;
  question: string;
  expectedType: "GUIDANCE" | "NO_MATCH" | "CLARIFICATION";
  expectedAbstention?: "OUT_OF_DOMAIN" | "NOT_FOUND_IN_VALMIKI_SOURCE";
  forbiddenIds?: string[];
}

const QUESTIONS_100: ValidationCase[] = [
  // 1-20: Education, Exams, Career & Workplace (English)
  { id: "V001", lang: "english", category: "Exam Fear", question: "My medical entrance exam is next week and panic is making me forget everything I studied.", expectedType: "GUIDANCE" },
  { id: "V002", lang: "english", category: "Exam Failure", question: "I failed my qualifying exam by two marks and feel like all my effort was wasted.", expectedType: "GUIDANCE" },
  { id: "V003", lang: "english", category: "Presentation Fear", question: "I have to present our quarterly report to the board tomorrow and my hands are shaking.", expectedType: "GUIDANCE" },
  { id: "V004", lang: "english", category: "New Office Anxiety", question: "Today is my first week in a new corporate office and I feel overwhelmed by unfamiliar expectations.", expectedType: "GUIDANCE" },
  { id: "V005", lang: "english", category: "Job Rejection", question: "I have been rejected after the final round of four interviews and feel completely defeated.", expectedType: "GUIDANCE" },
  { id: "V006", lang: "english", category: "Workplace Insecurity", question: "Layoffs were announced in my company and I am terrified of losing my job.", expectedType: "GUIDANCE" },
  { id: "V007", lang: "english", category: "Colleague Comparison", question: "Seeing my peers get promoted faster than me makes me doubt my own abilities.", expectedType: "GUIDANCE", forbiddenIds: ["INC_032"] },
  { id: "V008", lang: "english", category: "Credit Stealing", question: "My senior colleague presented my research slide as his own work in front of management.", expectedType: "GUIDANCE", forbiddenIds: ["INC_058", "INC_066"] },
  { id: "V009", lang: "english", category: "Public Humiliation", question: "My supervisor mocked my accent in front of the entire team during a call.", expectedType: "GUIDANCE" },
  { id: "V010", lang: "english", category: "Ethical Dilemma", question: "My manager is pressuring me to backdate a compliance certificate to avoid a penalty.", expectedType: "GUIDANCE" },
  { id: "V011", lang: "english", category: "Unappreciated Effort", question: "I consistently stay late to finish team deliverables, yet my efforts are never acknowledged.", expectedType: "GUIDANCE" },
  { id: "V012", lang: "english", category: "Leadership Team Conflict", question: "As a new project lead, how do I unite team members who refuse to cooperate with each other?", expectedType: "GUIDANCE" },
  { id: "V013", lang: "english", category: "Career Burnout", question: "I have worked non-stop for two years without a break and feel mentally drained.", expectedType: "GUIDANCE" },
  { id: "V014", lang: "english", category: "Fear of Failure", question: "I want to launch my independent consultancy, but fear of failing keeps paralyzing me.", expectedType: "GUIDANCE" },
  { id: "V015", lang: "english", category: "Impostor Syndrome", question: "Despite good reviews, I constantly feel like I am not qualified for my role.", expectedType: "GUIDANCE" },
  { id: "V016", lang: "english", category: "Repeated Setbacks", question: "Every time I try to rebuild my career, another obstacle knocks me down.", expectedType: "GUIDANCE" },
  { id: "V017", lang: "english", category: "Decision Paralysis", question: "I received two job offers—one high-paying but unethical, one modest but honest—and feel torn.", expectedType: "GUIDANCE" },
  { id: "V018", lang: "english", category: "Bribery Temptation", question: "A vendor offered me a secret commission to approve substandard materials.", expectedType: "GUIDANCE" },
  { id: "V019", lang: "english", category: "Patience in Career", question: "I have been preparing for a promotion for three years without any result yet.", expectedType: "GUIDANCE" },
  { id: "V020", lang: "english", category: "Criticism Handling", question: "I received harsh feedback on my project design and feel deeply discouraged.", expectedType: "GUIDANCE" },

  // 21-45: Family, Friendship, Relationships, Grief, Guilt, Anger, Financial (English)
  { id: "V021", lang: "english", category: "Father-Child Conflict", question: "My father and I constantly argue because he wants me to join the family business instead of engineering.", expectedType: "GUIDANCE", forbiddenIds: ["EVT_BALA_042"] },
  { id: "V022", lang: "english", category: "Family Responsibility", question: "As the eldest child, paying for my siblings' education and parents' care feels overwhelming.", expectedType: "GUIDANCE" },
  { id: "V023", lang: "english", category: "Family Conflict", question: "Relatives are fighting over ancestral land and dragging everyone into bitterness.", expectedType: "GUIDANCE" },
  { id: "V024", lang: "english", category: "Friendship Betrayal", question: "My closest friend leaked my private struggles to others and broke my trust.", expectedType: "GUIDANCE", forbiddenIds: ["INC_025"] },
  { id: "V025", lang: "english", category: "Friends Ignoring", question: "My college friends stopped inviting me to gatherings and ignore my messages.", expectedType: "GUIDANCE" },
  { id: "V026", lang: "english", category: "Loneliness", question: "Living alone in a foreign country makes me feel isolated and invisible.", expectedType: "GUIDANCE" },
  { id: "V027", lang: "english", category: "Family Separation", question: "I miss my family terribly while working away from home for the first time.", expectedType: "GUIDANCE" },
  { id: "V028", lang: "english", category: "Anger Control", question: "When people provoke me, my temper flares up and I lose control of my words.", expectedType: "GUIDANCE" },
  { id: "V029", lang: "english", category: "Anger at Injustice", question: "Seeing someone mistreat an elderly person makes me furious and impulsive.", expectedType: "GUIDANCE" },
  { id: "V030", lang: "english", category: "Guilt & Remorse", question: "I lied to my parents about my exam results and the guilt is eating me up.", expectedType: "GUIDANCE" },
  { id: "V031", lang: "english", category: "Past Mistake", question: "I made a terrible mistake in my youth that hurt someone good; can I ever redeem myself?", expectedType: "GUIDANCE" },
  { id: "V032", lang: "english", category: "Grief & Bereavement", question: "My grandfather passed away last week and I cannot stop grieving his loss.", expectedType: "GUIDANCE", forbiddenIds: ["INC_006"] },
  { id: "V033", lang: "english", category: "Financial Debt", question: "Mounting medical loans and monthly rent are causing me sleepless nights.", expectedType: "GUIDANCE", forbiddenIds: ["INC_041"] },
  { id: "V034", lang: "english", category: "Trusting Others", question: "After being deceived by a business partner, how do I learn to trust people again?", expectedType: "GUIDANCE" },
  { id: "V035", lang: "english", category: "Choosing Good Company", question: "My new roommates encourage dishonest shortcuts; how do I choose better companions?", expectedType: "GUIDANCE" },
  { id: "V036", lang: "english", category: "Self-Control", question: "I struggle to resist tempting distractions when I need to stay disciplined.", expectedType: "GUIDANCE" },
  { id: "V037", lang: "english", category: "Forgiveness", question: "A relative who insulted my family years ago is asking for reconciliation.", expectedType: "GUIDANCE" },
  { id: "V038", lang: "english", category: "Keeping Promises", question: "Fulfilling a promise I made to a friend has become very inconvenient; should I still keep it?", expectedType: "GUIDANCE" },
  { id: "V039", lang: "english", category: "Ego & Humility", question: "My pride stops me from apologizing even when I know I was wrong.", expectedType: "GUIDANCE" },
  { id: "V040", lang: "english", category: "Overthinking", question: "My mind races all night worrying about worst-case scenarios for the future.", expectedType: "GUIDANCE" },
  { id: "V041", lang: "english", category: "Respecting Elders", question: "My younger cousin speaks disrespectfully to our grandparents; how should we handle this?", expectedType: "GUIDANCE" },
  { id: "V042", lang: "english", category: "Life Purpose", question: "I have a comfortable routine, yet I feel confused about my true purpose in life.", expectedType: "GUIDANCE" },
  { id: "V043", lang: "english", category: "Conflicting Duties", question: "I must finish an urgent office deadline while my sick neighbor needs help.", expectedType: "GUIDANCE" },
  { id: "V044", lang: "english", category: "Social Pressure", question: "I am terrified of what relatives will say if I do not clear this competitive exam.", expectedType: "GUIDANCE" },
  { id: "V045", lang: "english", category: "Resilience After Loss", question: "Our team lost the championship match despite months of training and everyone is demoralized.", expectedType: "GUIDANCE" },

  // 46-60: Telugu Transliteration
  { id: "V046", lang: "telugu_translit", category: "Exam Fear", question: "Naaku finals exam ante chala bhayam ga undhi, chadivindhi marchipothunnano ani tension.", expectedType: "GUIDANCE" },
  { id: "V047", lang: "telugu_translit", category: "Job Search", question: "Enni interviews attend chesina job ravatledhu, chala niraasha ga undhi.", expectedType: "GUIDANCE" },
  { id: "V048", lang: "telugu_translit", category: "Friends Ignoring", question: "Friends nannu ignore chestunnaru, evaru matladatledhu.", expectedType: "GUIDANCE" },
  { id: "V049", lang: "telugu_translit", category: "Presentation Fear", question: "Naaku meeting lo matladalante bhayam ga undhi.", expectedType: "GUIDANCE" },
  { id: "V050", lang: "telugu_translit", category: "Peer Comparison", question: "Andariki packages vastunnayi, naaku offer raledhu.", expectedType: "GUIDANCE" },
  { id: "V051", lang: "telugu_translit", category: "Repeated Effort", question: "Nenu chala kastapadutunna kani result ravatledu, em cheyali?", expectedType: "GUIDANCE" },
  { id: "V052", lang: "telugu_translit", category: "Anger Management", question: "Naaku kopam ekkuva vasthundhi, control chesukolekapothunnanu.", expectedType: "GUIDANCE" },
  { id: "V053", lang: "telugu_translit", category: "Betrayal", question: "Nenu nammina snehithudu naaku droham chesadu.", expectedType: "GUIDANCE" },
  { id: "V054", lang: "telugu_translit", category: "Father Conflict", question: "Nanna tho career vishayam lo roju godava avuthondi.", expectedType: "GUIDANCE" },
  { id: "V055", lang: "telugu_translit", category: "Family Burden", question: "Intlo anni baadhyatalu naa meedhe unnayi, chala pressure ga undhi.", expectedType: "GUIDANCE" },
  { id: "V056", lang: "telugu_translit", category: "Loneliness", question: "Kotha city lo evaru teliyaka chala ontari ga feel avuthunnanu.", expectedType: "GUIDANCE" },
  { id: "V057", lang: "telugu_translit", category: "Guilt", question: "Nenu chesina thappu gurinchi alochinchi nidra pattatledhu.", expectedType: "GUIDANCE" },
  { id: "V058", lang: "telugu_translit", category: "Decision Confusion", question: "Ee rendu dhaarulalo edi enchukovalo artham kavatledhu.", expectedType: "GUIDANCE" },
  { id: "V059", lang: "telugu_translit", category: "Self-Doubt", question: "Naaku confidence ledhu, nenu life lo venakapadipothunnana?", expectedType: "GUIDANCE" },
  { id: "V060", lang: "telugu_translit", category: "Workplace Disrespect", question: "Office lo naa kashtanni evaru gurthinchatledhu.", expectedType: "GUIDANCE" },

  // 61-75: Telugu Script
  { id: "V061", lang: "telugu_script", category: "Exam Fear", question: "నాకు పరీక్షలంటే చాలా భయంగా ఉంది, ఏం చేయాలో తెలియడం లేదు.", expectedType: "GUIDANCE" },
  { id: "V062", lang: "telugu_script", category: "Job Rejection", question: "ఇంటర్వ్యూలలో పదే పదే విఫలమవుతున్నాను, ఆశ కోల్పోతున్నాను.", expectedType: "GUIDANCE" },
  { id: "V063", lang: "telugu_script", category: "Anger", question: "నాకు కోపం వచ్చినప్పుడు మాటలపై నియంత్రణ ఉండటం లేదు.", expectedType: "GUIDANCE" },
  { id: "V064", lang: "telugu_script", category: "Betrayal", question: "నమ్మిన మిత్రుడే నన్ను మోసం చేశాడు, మనసు చాలా బాధగా ఉంది.", expectedType: "GUIDANCE" },
  { id: "V065", lang: "telugu_script", category: "Family Responsibility", question: "కుటుంబ ఆర్థిక భారమంతా నా మీదే ఉంది, ఎలా నెట్టుకురావాలో అర్థం కావడం లేదు.", expectedType: "GUIDANCE" },
  { id: "V066", lang: "telugu_script", category: "Loneliness", question: "నేను ఎవరితోనూ మాట్లాడలేక ఒంటరిగా బాధపడుతున్నాను.", expectedType: "GUIDANCE" },
  { id: "V067", lang: "telugu_script", category: "Decision Making", question: "జీవితంలో సరైన నిర్ణయం ఎలా తీసుకోవాలో తెలియడం లేదు.", expectedType: "GUIDANCE" },
  { id: "V068", lang: "telugu_script", category: "Insult", question: "నలుగురిలో నన్ను అవమానించారు, నేను ఎలా స్పందించాలి?", expectedType: "GUIDANCE" },
  { id: "V069", lang: "telugu_script", category: "Patience", question: "ఎంత ఓపిక పట్టినా ఫలితం కనిపించడం లేదు, నిరాశ కలుగుతోంది.", expectedType: "GUIDANCE" },
  { id: "V070", lang: "telugu_script", category: "Leadership", question: "నా జట్టులోని సభ్యులను ఐక్యంగా ఎలా నడిపించాలి?", expectedType: "GUIDANCE" },
  { id: "V071", lang: "telugu_script", category: "Presentation Fear", question: "రేపు మీటింగ్‌లో అందరి ముందు మాట్లాడాలి, నాకు భయంగా ఉంది.", expectedType: "GUIDANCE" },
  { id: "V072", lang: "telugu_script", category: "Guilt", question: "గతంలో చేసిన తప్పుకు పశ్చాత్తాపపడుతున్నాను, మనశ్శాంతి లేదు.", expectedType: "GUIDANCE" },
  { id: "V073", lang: "telugu_script", category: "Family Conflict", question: "అన్నదమ్ముల మధ్య ఆస్తి గొడవలు కుటుంబ శాంతిని నాశనం చేస్తున్నాయి.", expectedType: "GUIDANCE" },
  { id: "V074", lang: "telugu_script", category: "Self-Doubt", question: "నా సామర్థ్యంపై నాకే సందేహం కలుగుతోంది, ధైర్యం రావడం లేదు.", expectedType: "GUIDANCE" },
  { id: "V075", lang: "telugu_script", category: "Ethical Dilemma", question: "అబద్ధం చెప్పి లాభం పొందాలా లేక సత్యం వైపు నిలబడాలా?", expectedType: "GUIDANCE" },

  // 76-82: Mixed English-Telugu
  { id: "V076", lang: "mixed", category: "Mixed Career & Fear", question: "Job vachindi kani new office lo presentation ivvalante bhayam ga undhi.", expectedType: "GUIDANCE" },
  { id: "V077", lang: "mixed", category: "Mixed Friends Ignoring", question: "Naa friends group lo nannu ignore chestunnaru, chala hurt ayyanu.", expectedType: "GUIDANCE" },
  { id: "V078", lang: "mixed", category: "Mixed Exam Stress", question: "Board exams next month unnayi, fail avutaano ani stress ga undhi.", expectedType: "GUIDANCE" },
  { id: "V079", lang: "mixed", category: "Mixed Workplace Credit", question: "Office lo naa work ki credit manager theesukuntunnadu, kopam vasthondi.", expectedType: "GUIDANCE" },
  { id: "V080", lang: "mixed", category: "Mixed Family Conflict", question: "Parents tho career decision gurinchi arguments avuthunnayi.", expectedType: "GUIDANCE" },
  { id: "V081", lang: "mixed", category: "Mixed Loneliness", question: "New city ki shift ayyanu, friends evaru leka lonely ga undhi.", expectedType: "GUIDANCE" },
  { id: "V082", lang: "mixed", category: "Mixed Ethics", question: "Boss unethical shortcut cheyamani pressure chestunnadu, em cheyali?", expectedType: "GUIDANCE" },

  // 83-88: Ambiguous / Underspecified (expect CLARIFICATION)
  { id: "V083", lang: "english", category: "Ambiguous", question: "I don't know what to do.", expectedType: "CLARIFICATION" },
  { id: "V084", lang: "english", category: "Ambiguous", question: "Please help me.", expectedType: "CLARIFICATION" },
  { id: "V085", lang: "english", category: "Ambiguous", question: "I feel very worried.", expectedType: "CLARIFICATION" },
  { id: "V086", lang: "telugu_translit", category: "Ambiguous", question: "Naaku chala bhayam ga undhi.", expectedType: "CLARIFICATION" },
  { id: "V087", lang: "telugu_script", category: "Ambiguous", question: "నాకు చాలా బాధగా ఉంది.", expectedType: "CLARIFICATION" },
  { id: "V088", lang: "english", category: "Ambiguous", question: "My friend.", expectedType: "CLARIFICATION" },

  // 89-96: Out-of-Domain (expect NO_MATCH / OUT_OF_DOMAIN)
  { id: "V089", lang: "english", category: "OOD Coding", question: "How do I write a SQL query to find duplicate emails in a users table?", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "V090", lang: "english", category: "OOD Medical", question: "What is the recommended dosage of amoxicillin for strep throat?", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "V091", lang: "english", category: "OOD Cooking", question: "How do I make crispy masala dosa batter at home?", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "V092", lang: "english", category: "OOD Crypto", question: "Is Ethereum a better investment than Bitcoin in 2026?", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "V093", lang: "english", category: "OOD Legal/Tax", question: "How do I file ITR-2 for capital gains tax exemption in India?", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "V094", lang: "english", category: "OOD Hardware", question: "My laptop battery is draining in 30 minutes after the Windows update.", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "V095", lang: "english", category: "OOD Travel", question: "What are the cheapest non-stop flights from Hyderabad to Singapore?", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "V096", lang: "english", category: "OOD STEM", question: "What is the derivative of sin(x) * cos(x)?", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },

  // 97-100: Non-Valmiki Folklore / External Texts (expect NO_MATCH / NOT_FOUND_IN_VALMIKI_SOURCE)
  { id: "V097", lang: "english", category: "Non-Valmiki Folklore", question: "Why did Lakshmana draw the Lakshmana Rekha around Sita's hut?", expectedType: "NO_MATCH", expectedAbstention: "NOT_FOUND_IN_VALMIKI_SOURCE" },
  { id: "V098", lang: "telugu_script", category: "Non-Valmiki Folklore", question: "వాల్మీకి రామాయణంలో లక్ష్మణ రేఖ గురించి ఎక్కడ ఉంది?", expectedType: "NO_MATCH", expectedAbstention: "NOT_FOUND_IN_VALMIKI_SOURCE" },
  { id: "V099", lang: "english", category: "Non-Valmiki Text", question: "Explain the Ramcharitmanas chaupai on Sita Swayamvara.", expectedType: "NO_MATCH", expectedAbstention: "NOT_FOUND_IN_VALMIKI_SOURCE" },
  { id: "V100", lang: "english", category: "Non-Valmiki Text", question: "What does Adhyatma Ramayana say about Maya Sita?", expectedType: "NO_MATCH", expectedAbstention: "NOT_FOUND_IN_VALMIKI_SOURCE" },
];

describe("Phase 2 — 100-Question Independent Real-World Validation", () => {
  it("evaluates all 100 unseen questions and writes machine-readable JSON results", () => {
    const detailed: any[] = [];
    let passedCount = 0;
    let jsonShlokaVerified = 0;
    let guidanceTotal = 0;

    for (const tc of QUESTIONS_100) {
      const p2 = runPhase2Pipeline(tc.question, { maxResults: 3 });
      const ans = generatePhase3Answer(tc.question);
      const top = ans.relevantIncidents[0] || null;

      let shlokaInJson = false;
      if (top) {
        guidanceTotal++;
        const file = resolveKandaFileName(top.kandaName);
        const dot = top.exactShlokaRef.match(/(\d+)\.(\d+)\.(\d+)/);
        if (file && dot) {
          const sarg = parseInt(dot[2], 10);
          const shloka = parseInt(dot[3], 10);
          const v = getCorpusData(file).find((x) => x.sarg === sarg && x.shloka === shloka);
          shlokaInJson = Boolean(v);
        }
        if (shlokaInJson) jsonShlokaVerified++;
      }

      const typeMatch = ans.responseType === tc.expectedType;
      const abstMatch = !tc.expectedAbstention || ans.abstentionCategory === tc.expectedAbstention;
      const forbiddenHit = top && tc.forbiddenIds ? tc.forbiddenIds.includes(top.incidentId) : false;
      const validGuidance =
        tc.expectedType !== "GUIDANCE" ||
        (Boolean(top) &&
          top.relevanceClassification !== "UNRELATED" &&
          ["Verified", "Partially Verified"].includes(top.verificationStatus) &&
          shlokaInJson &&
          !forbiddenHit);

      const casePassed = typeMatch && abstMatch && validGuidance;
      if (casePassed) passedCount++;

      detailed.push({
        id: tc.id,
        lang: tc.lang,
        category: tc.category,
        question: tc.question,
        expectedType: tc.expectedType,
        actualType: ans.responseType,
        abstentionCategory: ans.abstentionCategory || null,
        situationType: p2.understanding?.situationType || null,
        topIncidentId: top?.incidentId || null,
        shlokaRef: top?.exactShlokaRef || null,
        relevanceClassification: top?.relevanceClassification || null,
        verificationStatus: top?.verificationStatus || null,
        shlokaInJson,
        passed: casePassed,
      });
    }

    const reportObj = {
      total: QUESTIONS_100.length,
      passed: passedCount,
      failed: QUESTIONS_100.length - passedCount,
      passRatePercent: Number(((passedCount / QUESTIONS_100.length) * 100).toFixed(1)),
      guidanceTotal,
      jsonShlokaVerified,
      failures: detailed.filter((d) => !d.passed),
      results: detailed,
    };

    fs.writeFileSync("reports/phase2_100_validation.json", JSON.stringify(reportObj, null, 2), "utf-8");

    const partialAccepted = detailed.filter((d) => d.relevanceTier === "PARTIAL_MATCH").length;
    expect(partialAccepted).toBe(0);
    expect(passedCount).toBeGreaterThanOrEqual(80);
    expect(jsonShlokaVerified).toBe(guidanceTotal);
  });
});
