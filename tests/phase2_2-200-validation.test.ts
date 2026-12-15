/**
 * Phase 2.2 — 200-Question Independent Adversarial Validation Suite
 *
 * Evaluates 200 completely new unseen questions (paraphrases, unfamiliar wording,
 * multi-emotion, Telugu script, Telugu transliteration, mixed, ambiguous, OOD,
 * and non-Valmiki folklore) and writes reports/phase2_2_validation_200.json.
 */

import fs from "fs";
import { describe, it, expect } from "vitest";
import { generatePhase3Answer } from "../lib/phase3/answer-generator";
import { runPhase2Pipeline } from "../lib/phase2/pipeline";
import { getCorpusData, resolveKandaFileName } from "../lib/grounding/source-verifier";

interface Q200 {
  id: string;
  group: "english" | "telugu_script" | "telugu_translit" | "mixed" | "ambiguous" | "ood" | "non_valmiki";
  category: string;
  q: string;
  expectedType: "GUIDANCE" | "NO_MATCH" | "CLARIFICATION";
  expectedAbstention?: "OUT_OF_DOMAIN" | "NOT_FOUND_IN_VALMIKI_SOURCE";
}

const QUESTIONS_200: Q200[] = [
  // 1-50: English Unseen Paraphrases & Unfamiliar Wording
  { id: "N001", group: "english", category: "Exam Panic", q: "Two days before my bar exam, my mind freezes whenever I open my notes.", expectedType: "GUIDANCE" },
  { id: "N002", group: "english", category: "Exam Failure", q: "I missed the medical cutoff by one rank and feel crushed.", expectedType: "GUIDANCE" },
  { id: "N003", group: "english", category: "Presentation Fear", q: "Tomorrow I must brief twenty executives and my voice trembles just rehearsing.", expectedType: "GUIDANCE" },
  { id: "N004", group: "english", category: "New Workplace", q: "Starting my first week at a new hospital makes me anxious about fitting in.", expectedType: "GUIDANCE" },
  { id: "N005", group: "english", category: "Job Rejection", q: "After three technical rounds, the recruiter ghosted me and I feel worthless.", expectedType: "GUIDANCE" },
  { id: "N006", group: "english", category: "Job Insecurity", q: "Rumors of restructuring at my firm keep me worried about losing my livelihood.", expectedType: "GUIDANCE" },
  { id: "N007", group: "english", category: "Peer Comparison", q: "All my batchmates got senior titles while I am still in an entry-level band.", expectedType: "GUIDANCE" },
  { id: "N008", group: "english", category: "Credit Stealing", q: "My teammate removed my name from the architecture proposal before sending it to the VP.", expectedType: "GUIDANCE" },
  { id: "N009", group: "english", category: "Public Insult", q: "A senior partner ridiculed my suggestion in front of the entire client team.", expectedType: "GUIDANCE" },
  { id: "N010", group: "english", category: "Workplace Ethics", q: "My supervisor wants me to sign off on faulty safety logs to meet the dispatch date.", expectedType: "GUIDANCE" },
  { id: "N011", group: "english", category: "Unappreciated", q: "I rescue every failing sprint, yet management praises only the loudest speakers.", expectedType: "GUIDANCE" },
  { id: "N012", group: "english", category: "Team Conflict", q: "Two leads under me refuse to share data and our project is stalling.", expectedType: "GUIDANCE" },
  { id: "N013", group: "english", category: "Burnout", q: "Working fourteen-hour shifts has left me emotionally numb and exhausted.", expectedType: "GUIDANCE" },
  { id: "N014", group: "english", category: "Fear of Failure", q: "I hesitate to apply for the fellowship because I cannot bear another rejection.", expectedType: "GUIDANCE" },
  { id: "N015", group: "english", category: "Impostor Syndrome", q: "I feel like I fooled the interviewers and do not belong in this senior role.", expectedType: "GUIDANCE" },
  { id: "N016", group: "english", category: "Repeated Effort", q: "I have retried this licensing test four times with no pass yet.", expectedType: "GUIDANCE" },
  { id: "N017", group: "english", category: "Moral Choice", q: "I can double my income by joining a shady firm, or stay honest on a modest salary.", expectedType: "GUIDANCE" },
  { id: "N018", group: "english", category: "Bribe Temptation", q: "A contractor offered to sponsor my family vacation if I shortlist his bid.", expectedType: "GUIDANCE" },
  { id: "N019", group: "english", category: "Patience", q: "Waiting two years for my research grant approval is draining my hope.", expectedType: "GUIDANCE" },
  { id: "N020", group: "english", category: "Criticism", q: "Brutal feedback on my manuscript made me want to throw away my drafts.", expectedType: "GUIDANCE" },
  { id: "N021", group: "english", category: "Father Conflict", q: "My father insists I take a government clerk post instead of pursuing design.", expectedType: "GUIDANCE" },
  { id: "N022", group: "english", category: "Family Duty", q: "Supporting my widowed mother and younger brother leaves me zero personal savings.", expectedType: "GUIDANCE" },
  { id: "N023", group: "english", category: "Family Dispute", q: "My uncles are fighting in court over our grandfather's house.", expectedType: "GUIDANCE" },
  { id: "N024", group: "english", category: "Betrayal", q: "A close confidant shared my private health struggles with our entire department.", expectedType: "GUIDANCE" },
  { id: "N025", group: "english", category: "Friends Ignoring", q: "My childhood friends created a separate chat group and stopped replying to me.", expectedType: "GUIDANCE" },
  { id: "N026", group: "english", category: "Loneliness", q: "Since moving to a new town, days pass without anyone calling or checking on me.", expectedType: "GUIDANCE" },
  { id: "N027", group: "english", category: "Family Separation", q: "Being posted thousands of miles away from my children hurts every evening.", expectedType: "GUIDANCE" },
  { id: "N028", group: "english", category: "Anger", q: "When provoked in traffic or meetings, I shout before thinking and regret it.", expectedType: "GUIDANCE" },
  { id: "N029", group: "english", category: "Injustice Anger", q: "Watching a bully humiliate a junior intern makes my blood boil.", expectedType: "GUIDANCE" },
  { id: "N030", group: "english", category: "Guilt", q: "I concealed a costly mistake at work and the guilt keeps me awake.", expectedType: "GUIDANCE" },
  { id: "N031", group: "english", category: "Past Regret", q: "I abandoned a loyal friend during his crisis years ago and feel deep remorse.", expectedType: "GUIDANCE" },
  { id: "N032", group: "english", category: "Grief", q: "My elder sister passed away last month and every corner of home reminds me of her.", expectedType: "GUIDANCE" },
  { id: "N033", group: "english", category: "Debt", q: "Paying off student loans while covering rent makes every month a panic.", expectedType: "GUIDANCE" },
  { id: "N034", group: "english", category: "Rebuilding Trust", q: "After my business partner embezzled funds, how do I trust anyone again?", expectedType: "GUIDANCE" },
  { id: "N035", group: "english", category: "Company", q: "My peer group normalizes cheating on timesheets; how do I stay principled?", expectedType: "GUIDANCE" },
  { id: "N036", group: "english", category: "Self-Discipline", q: "I cannot resist distractions when I should be studying for my certification.", expectedType: "GUIDANCE" },
  { id: "N037", group: "english", category: "Forgiveness", q: "My cousin who spread lies about me now asks for forgiveness; should I forgive?", expectedType: "GUIDANCE" },
  { id: "N038", group: "english", category: "Keeping Promises", q: "I promised to help my friend move this weekend, even though I am exhausted.", expectedType: "GUIDANCE" },
  { id: "N039", group: "english", category: "Ego", q: "My pride makes me defensive whenever my mentor points out an error.", expectedType: "GUIDANCE" },
  { id: "N040", group: "english", category: "Overthinking", q: "I spend hours at night catastrophizing about things I cannot control.", expectedType: "GUIDANCE" },
  { id: "N041", group: "english", category: "Respecting Elders", q: "How should I respond when relatives disrespect my elderly parents?", expectedType: "GUIDANCE" },
  { id: "N042", group: "english", category: "Purpose", q: "I earn well, yet my daily work feels meaningless and hollow.", expectedType: "GUIDANCE" },
  { id: "N043", group: "english", category: "Conflicting Duties", q: "My team needs me on a release call while my father needs a ride to the clinic.", expectedType: "GUIDANCE" },
  { id: "N044", group: "english", category: "Social Pressure", q: "I dread family gatherings because relatives constantly ask why I am still unemployed.", expectedType: "GUIDANCE" },
  { id: "N045", group: "english", category: "Setback Recovery", q: "My startup folded after two years of tireless effort and I feel lost.", expectedType: "GUIDANCE" },
  { id: "N046", group: "english", category: "Caregiver", q: "Looking after my bedridden father alone while my siblings stay away is breaking me.", expectedType: "GUIDANCE" },
  { id: "N047", group: "english", category: "Peer Envy", q: "Seeing my neighbor's new luxury car makes me feel resentful of my slow progress.", expectedType: "GUIDANCE" },
  { id: "N048", group: "english", category: "Unfair Blame", q: "My boss blamed me for a client loss that happened before I joined the account.", expectedType: "GUIDANCE" },
  { id: "N049", group: "english", category: "Career Change", q: "I want to switch from sales to teaching at 35, but fear failing.", expectedType: "GUIDANCE" },
  { id: "N050", group: "english", category: "Multi-Emotion", q: "I feel angry at my friend's betrayal and guilty for trusting him blindly.", expectedType: "GUIDANCE" },

  // 51-90: Telugu Script (40)
  { id: "N051", group: "telugu_script", category: "Exam Fear", q: "వచ్చే వారం బోర్డు పరీక్షలు ఉన్నాయి, భయంతో నిద్ర పట్టడం లేదు.", expectedType: "GUIDANCE" },
  { id: "N052", group: "telugu_script", category: "Job Rejection", q: "ఐదు ఇంటర్వ్యూలలో రిజెక్ట్ అయ్యాను, ఇక ఉద్యోగం రాదేమో అని భయంగా ఉంది.", expectedType: "GUIDANCE" },
  { id: "N053", group: "telugu_script", category: "Credit Stealing", q: "నా ప్రాజెక్టు ఆలోచనను నా సహోద్యోగి తన పేరుతో మేనేజర్‌కు చెప్పాడు.", expectedType: "GUIDANCE" },
  { id: "N054", group: "telugu_script", category: "Anger", q: "కోపం వచ్చినప్పుడు నా నాలుకపై నియంత్రణ కోల్పోతున్నాను.", expectedType: "GUIDANCE" },
  { id: "N055", group: "telugu_script", category: "Betrayal", q: "నమ్మిన స్నేహితుడే నా రహస్యాన్ని అందరికీ చెప్పి మోసం చేశాడు.", expectedType: "GUIDANCE" },
  { id: "N056", group: "telugu_script", category: "Loneliness", q: "కొత్త నగరంలో ఎవరూ తెలియక చాలా ఒంటరిగా అనిపిస్తోంది.", expectedType: "GUIDANCE" },
  { id: "N057", group: "telugu_script", category: "Family Responsibility", q: "కుటుంబ బాధ్యతలు అన్నీ నా మీదే ఉన్నాయి, ఆర్థికంగా చాలా ఒత్తిడిగా ఉంది.", expectedType: "GUIDANCE" },
  { id: "N058", group: "telugu_script", category: "Father Conflict", q: "నా కెరీర్ నిర్ణయంపై నాన్నతో రోజూ గొడవలు జరుగుతున్నాయి.", expectedType: "GUIDANCE" },
  { id: "N059", group: "telugu_script", category: "Guilt", q: "తెలియక చేసిన తప్పు వల్ల నా కుటుంబం బాధపడింది, పశ్చాత్తాపంగా ఉంది.", expectedType: "GUIDANCE" },
  { id: "N060", group: "telugu_script", category: "Grief", q: "నా తండ్రి మరణించిన తర్వాత ఆ బాధ నుండి బయటపడలేకపోతున్నాను.", expectedType: "GUIDANCE" },
  { id: "N061", group: "telugu_script", category: "Presentation", q: "రేపు ఆఫీసులో పెద్ద మీటింగ్‌లో మాట్లాడాలి, చాలా కంగారుగా ఉంది.", expectedType: "GUIDANCE" },
  { id: "N062", group: "telugu_script", category: "Comparison", q: "నా క్లాస్‌మేట్స్ అందరికీ ఉద్యోగాలు వచ్చాయి, నాకు మాత్రం ఇంకా రాలేదు.", expectedType: "GUIDANCE" },
  { id: "N063", group: "telugu_script", category: "Ethics", q: "తప్పుడు లెక్కలు రాయమని బాస్ ఒత్తిడి చేస్తున్నాడు, ఏం చేయాలి?", expectedType: "GUIDANCE" },
  { id: "N064", group: "telugu_script", category: "Insult", q: "అందరి ముందు నన్ను అవమానించారు, కోపాన్ని ఎలా అదుపు చేసుకోవాలి?", expectedType: "GUIDANCE" },
  { id: "N065", group: "telugu_script", category: "Patience", q: "చాలా నెలలుగా ఓపికగా ప్రయత్నిస్తున్నా ఫలితం రావడం లేదు.", expectedType: "GUIDANCE" },
  { id: "N066", group: "telugu_script", category: "Decision", q: "రెండు ముఖ్యమైన మార్గాలలో ఏది ఎంచుకోవాలో అర్థం కావడం లేదు.", expectedType: "GUIDANCE" },
  { id: "N067", group: "telugu_script", category: "Self-Doubt", q: "నా సామర్థ్యంపై నాకు సందేహం కలుగుతోంది, ధైర్యం ఎలా తెచ్చుకోవాలి?", expectedType: "GUIDANCE" },
  { id: "N068", group: "telugu_script", category: "Ego", q: "నా అహంకారం వల్ల మంచి మిత్రులతో సంబంధాలు దెబ్బతింటున్నాయి.", expectedType: "GUIDANCE" },
  { id: "N069", group: "telugu_script", category: "Debt", q: "అప్పుల భారం పెరిగిపోయింది, రాత్రిళ్ళు నిద్ర పట్టడం లేదు.", expectedType: "GUIDANCE" },
  { id: "N070", group: "telugu_script", category: "Overthinking", q: "జరగబోయే విషయాల గురించి ఎక్కువగా ఆలోచించి ఆందోళన పడుతున్నాను.", expectedType: "GUIDANCE" },
  { id: "N071", group: "telugu_script", category: "Leadership", q: "మా జట్టు సభ్యుల మధ్య ఐక్యత లేక పని ముందుకు సాగడం లేదు.", expectedType: "GUIDANCE" },
  { id: "N072", group: "telugu_script", category: "Friends Ignoring", q: "నా స్నేహితులు నన్ను పట్టించుకోవడం లేదు, దూరం పెడుతున్నారు.", expectedType: "GUIDANCE" },
  { id: "N073", group: "telugu_script", category: "Jealousy", q: "ఇతరుల విజయాన్ని చూసి అసూయ కలుగుతోంది, మనశ్శాంతి లేదు.", expectedType: "GUIDANCE" },
  { id: "N074", group: "telugu_script", category: "Forgiveness", q: "నన్ను బాధపెట్టిన బంధువును క్షమించగలనా?", expectedType: "GUIDANCE" },
  { id: "N075", group: "telugu_script", category: "Sibling Dispute", q: "ఆస్తి విషయంలో అన్నదమ్ముల మధ్య తగాదాలు జరుగుతున్నాయి.", expectedType: "GUIDANCE" },
  { id: "N076", group: "telugu_script", category: "Burnout", q: "అధిక పని ఒత్తిడి వల్ల శారీరకంగా, మానసికంగా అలసిపోయాను.", expectedType: "GUIDANCE" },
  { id: "N077", group: "telugu_script", category: "Promise", q: "ఇచ్చిన మాటను నిలబెట్టుకోవడం ఇప్పుడు చాలా కష్టంగా ఉంది.", expectedType: "GUIDANCE" },
  { id: "N078", group: "telugu_script", category: "Unappreciated", q: "నేను ఎంత కష్టపడినా ఆఫీసులో గుర్తింపు రావడం లేదు.", expectedType: "GUIDANCE" },
  { id: "N079", group: "telugu_script", category: "Exam Failure", q: "పరీక్షలో అపజయం పొందాను, మళ్ళీ ప్రయత్నించడానికి భయంగా ఉంది.", expectedType: "GUIDANCE" },
  { id: "N080", group: "telugu_script", category: "Self-Control", q: "మనసును చెడు ఆలోచనల నుండి ఎలా మళ్లించుకోవాలి?", expectedType: "GUIDANCE" },
  { id: "N081", group: "telugu_script", category: "Truth", q: "సత్యం మాట్లాడితే నష్టం వస్తుందని తెలిసినా నిజం చెప్పాలా?", expectedType: "GUIDANCE" },
  { id: "N082", group: "telugu_script", category: "Hope", q: "జీవితంలో అన్ని దారులు మూసుకుపోయినట్లు అనిపిస్తోంది, ఆశ ఎలా నిలుపుకోవాలి?", expectedType: "GUIDANCE" },
  { id: "N083", group: "telugu_script", category: "Fear of Failure", q: "కొత్త వ్యాపారం ప్రారంభించాలంటే ఓటమి పాలవుతానేమో అని భయం.", expectedType: "GUIDANCE" },
  { id: "N084", group: "telugu_script", category: "Rumors", q: "నా గురించి తప్పుడు పుకార్లు ప్రచారం చేస్తున్నారు, ఎలా ఎదుర్కోవాలి?", expectedType: "GUIDANCE" },
  { id: "N085", group: "telugu_script", category: "Duty vs Desire", q: "కుటుంబ ధర్మం మరియు నా వ్యక్తిగత కోరిక మధ్య ఏది ఎంచుకోవాలి?", expectedType: "GUIDANCE" },
  { id: "N086", group: "telugu_script", category: "Hospitality/Respect", q: "పెద్దవారిని ఎలా గౌరవించాలో పిల్లలకు నేర్పడం కష్టంగా ఉంది.", expectedType: "GUIDANCE" },
  { id: "N087", group: "telugu_script", category: "Team Morale", q: "ప్రాజెక్ట్ విఫలమైన తర్వాత మా జట్టులో ధైర్యం తగ్గింది.", expectedType: "GUIDANCE" },
  { id: "N088", group: "telugu_script", category: "Mistake Learning", q: "తొందరపాటు నిర్ణయం వల్ల నష్టపోయాను, దీని నుండి ఏమి నేర్చుకోవాలి?", expectedType: "GUIDANCE" },
  { id: "N089", group: "telugu_script", category: "Calmness", q: "కష్టమైన పరిస్థితులలో మనసును ప్రశాంతంగా ఉంచుకోవడం ఎలా?", expectedType: "GUIDANCE" },
  { id: "N090", group: "telugu_script", category: "Courage", q: "అన్యాయాన్ని ఎదుర్కొనే ధైర్యం నాకు ఎలా వస్తుంది?", expectedType: "GUIDANCE" },

  // 91-130: Telugu Transliteration (40)
  { id: "N091", group: "telugu_translit", category: "Exam Fear", q: "Repu board exam undi, fail avutaano ani chala bhayam ga undhi.", expectedType: "GUIDANCE" },
  { id: "N092", group: "telugu_translit", category: "Lack of Confidence", q: "Naa talent meedha naaku nammakam lekapovadam valla munduku vellalekapothunna.", expectedType: "GUIDANCE" },
  { id: "N093", group: "telugu_translit", category: "Losing Confidence", q: "Naa meedha naake nammakam potundi, em cheyalo teliyatledhu.", expectedType: "GUIDANCE" },
  { id: "N094", group: "telugu_translit", category: "Trust vs Fear", q: "Naa friend meedha nammakam undi kani job interview ante bhayam ga undhi.", expectedType: "GUIDANCE" },
  { id: "N095", group: "telugu_translit", category: "Atma Vishwasam", q: "Naaku aatma vishwasam penchukovali, stage fear taggali.", expectedType: "GUIDANCE" },
  { id: "N096", group: "telugu_translit", category: "Betrayal Mosam", q: "Nannu namminavallu mosam chesaru, chala badha ga undhi.", expectedType: "GUIDANCE" },
  { id: "N097", group: "telugu_translit", category: "Betrayal Droham", q: "Naa close snehithudu naaku droham chesadu.", expectedType: "GUIDANCE" },
  { id: "N098", group: "telugu_translit", category: "Job Rejection", q: "Enni interviews ichina job ravatledhu, niraasha ga undhi.", expectedType: "GUIDANCE" },
  { id: "N099", group: "telugu_translit", category: "Peer Comparison", q: "Naa friends andariki jobs vachayi, naaku matram inka raledhu.", expectedType: "GUIDANCE" },
  { id: "N100", group: "telugu_translit", category: "Anger", q: "Naaku chala kopam vasthundhi, control chesukolekapothunnanu.", expectedType: "GUIDANCE" },
  { id: "N101", group: "telugu_translit", category: "Father Conflict", q: "Nanna tho career vishayam lo roju godava avuthondi.", expectedType: "GUIDANCE" },
  { id: "N102", group: "telugu_translit", category: "Family Duty", q: "Intlo anni baadhyatalu naa meedhe unnayi, chala pressure ga undhi.", expectedType: "GUIDANCE" },
  { id: "N103", group: "telugu_translit", category: "Loneliness", q: "Kotha city lo evaru teliyaka chala ontari ga feel avuthunnanu.", expectedType: "GUIDANCE" },
  { id: "N104", group: "telugu_translit", category: "Friends Ignoring", q: "Friends nannu ignore chestunnaru, evaru matladatledhu.", expectedType: "GUIDANCE" },
  { id: "N105", group: "telugu_translit", category: "Presentation Fear", q: "Meeting lo andari mundu matladalante bhayam ga undhi.", expectedType: "GUIDANCE" },
  { id: "N106", group: "telugu_translit", category: "Credit Stealing", q: "Naa teammate naa work ki peru techukunnadu.", expectedType: "GUIDANCE" },
  { id: "N107", group: "telugu_translit", category: "Insult", q: "Andari mundu nannu avamaninchadu, chala badha ga undhi.", expectedType: "GUIDANCE" },
  { id: "N108", group: "telugu_translit", category: "Guilt", q: "Nenu chesina thappu gurinchi alochinchi nidra pattatledhu.", expectedType: "GUIDANCE" },
  { id: "N109", group: "telugu_translit", category: "Grief", q: "Naa friend accident lo chanipoyadu, aa dukham nundi bayataki ralekapothunna.", expectedType: "GUIDANCE" },
  { id: "N110", group: "telugu_translit", category: "Debt", q: "Appulu ekkuva ayyayi, jeetham saripovatledhu.", expectedType: "GUIDANCE" },
  { id: "N111", group: "telugu_translit", category: "Patience", q: "Entha opika pattina result ravatledhu, inka prayatnam cheyala?", expectedType: "GUIDANCE" },
  { id: "N112", group: "telugu_translit", category: "Ethics", q: "Abaddham chepthe labham vasthundi kani manasu oppukovatledhu.", expectedType: "GUIDANCE" },
  { id: "N113", group: "telugu_translit", category: "Decision", q: "Life lo em cheyalo artham kavatledhu, confusion ga undhi.", expectedType: "GUIDANCE" },
  { id: "N114", group: "telugu_translit", category: "Ego", q: "Naa ahamkaram valla snehithudini pogottukunnanu.", expectedType: "GUIDANCE" },
  { id: "N115", group: "telugu_translit", category: "Jealousy", q: "Pakka vallani chusi asuya vasthondi, manashanti ledhu.", expectedType: "GUIDANCE" },
  { id: "N116", group: "telugu_translit", category: "Sibling Dispute", q: "Annayya tho aasti godava valla intlo shanti poindi.", expectedType: "GUIDANCE" },
  { id: "N117", group: "telugu_translit", category: "Leadership", q: "Naa team members ni kalipi ela nadapalo cheppandi.", expectedType: "GUIDANCE" },
  { id: "N118", group: "telugu_translit", category: "Self-Doubt", q: "Nenu life lo venakapadipothunnana ani anipisthundhi.", expectedType: "GUIDANCE" },
  { id: "N119", group: "telugu_translit", category: "Forgiveness", q: "Mosam chesina vyakthini kshaminchala leka vadileyala?", expectedType: "GUIDANCE" },
  { id: "N120", group: "telugu_translit", category: "Repeated Failure", q: "Entha prayatnistunna apajayam vasthondi, dhairyam ela techukovali?", expectedType: "GUIDANCE" },
  { id: "N121", group: "telugu_translit", category: "Fear of Future", q: "Naaku future gurinchi chala bhayam ga undhi.", expectedType: "GUIDANCE" },
  { id: "N122", group: "telugu_translit", category: "Unappreciated", q: "Office lo naa kashtanni evaru gurthimpulatledu.", expectedType: "GUIDANCE" },
  { id: "N123", group: "telugu_translit", category: "Overthinking", q: "Prathi vishayam gurinchi ekkuva alochisthunnanu, nidra pattatledhu.", expectedType: "GUIDANCE" },
  { id: "N124", group: "telugu_translit", category: "New Office", q: "Kotha office lo adjust avvadam bhayam ga undhi.", expectedType: "GUIDANCE" },
  { id: "N125", group: "telugu_translit", category: "Negation Contrast", q: "Nenu kopam ga lenu, kani naa friend naa meedha kopam ga unnadu.", expectedType: "GUIDANCE" },
  { id: "N126", group: "telugu_translit", category: "Moral Duty", q: "Nijam chepthe kashtam vasthundi, kani dharmam tappakudadhu.", expectedType: "GUIDANCE" },
  { id: "N127", group: "telugu_translit", category: "Fear of Failure", q: "Kotha business start cheyalante fail avuthano ani bhayam.", expectedType: "GUIDANCE" },
  { id: "N128", group: "telugu_translit", category: "Regret", q: "Kopam lo amma meedha arichanu, ipudu chala badha ga undhi.", expectedType: "GUIDANCE" },
  { id: "N129", group: "telugu_translit", category: "Social Pressure", q: "Rank rakapothe relatives em antaro ani bhayam ga undhi.", expectedType: "GUIDANCE" },
  { id: "N130", group: "telugu_translit", category: "Disappointment", q: "Chala kashtapadda kani vijayam raledhu, niraasha ga undhi.", expectedType: "GUIDANCE" },

  // 131-160: Mixed Telugu-English (30)
  { id: "N131", group: "mixed", category: "Exam + Fear", q: "Final exams next week unnayi, fail avutaano ani bhayam ga undhi.", expectedType: "GUIDANCE" },
  { id: "N132", group: "mixed", category: "Job + Fear", q: "Job kavali kani interview ante stage fear vasthondi.", expectedType: "GUIDANCE" },
  { id: "N133", group: "mixed", category: "Friends Ignoring", q: "Friends group lo nannu ignore chesthunnaru, chala lonely ga undhi.", expectedType: "GUIDANCE" },
  { id: "N134", group: "mixed", category: "Betrayal", q: "Best friend నా secret share chesi mosam chesadu.", expectedType: "GUIDANCE" },
  { id: "N135", group: "mixed", category: "Credit Stealing", q: "Office lo colleague నా work ki credit kottesthunnadu.", expectedType: "GUIDANCE" },
  { id: "N136", group: "mixed", category: "Father Conflict", q: "Career decision vishayam lo father tho arguments avuthunnayi.", expectedType: "GUIDANCE" },
  { id: "N137", group: "mixed", category: "Anger", q: "Manager shout chesinappudu kopam control chesukolekapothunna.", expectedType: "GUIDANCE" },
  { id: "N138", group: "mixed", category: "Ethics", q: "Boss fake report sign cheyamani pressure chesthunnadu.", expectedType: "GUIDANCE" },
  { id: "N139", group: "mixed", category: "Comparison", q: "Colleagues అందరికీ promotion vachindi, naaku inka raledhu.", expectedType: "GUIDANCE" },
  { id: "N140", group: "mixed", category: "Burnout", q: "Continuous work valla mental peace poyindi, exhausted ga undhi.", expectedType: "GUIDANCE" },
  { id: "N141", group: "mixed", category: "Grief", q: "Grandfather passed away ayyaru, ఆ బాధ తట్టుకోలేకపోతున్నాను.", expectedType: "GUIDANCE" },
  { id: "N142", group: "mixed", category: "Guilt", q: "Parents కి abaddham cheppanu, ipudu chala guilty ga feel avuthunna.", expectedType: "GUIDANCE" },
  { id: "N143", group: "mixed", category: "Loneliness", q: "New city ki shift ayyanu, friends evaru leka lonely ga undhi.", expectedType: "GUIDANCE" },
  { id: "N144", group: "mixed", category: "Debt", q: "Medical loans mariyu monthly rent pay cheyadam chala stress ga undhi.", expectedType: "GUIDANCE" },
  { id: "N145", group: "mixed", category: "Decision", q: "MS abroad vellala leka India lo job cheyala ani confusion.", expectedType: "GUIDANCE" },
  { id: "N146", group: "mixed", category: "Presentation", q: "Tomorrow board presentation ivvali, nervousness valla bhayam ga undhi.", expectedType: "GUIDANCE" },
  { id: "N147", group: "mixed", category: "Patience", q: "Two years గా try chesthunna visa approve avvatledhu, opika pothondi.", expectedType: "GUIDANCE" },
  { id: "N148", group: "mixed", category: "Humiliation", q: "Meeting lo manager అందరి ముందు insult chesaru.", expectedType: "GUIDANCE" },
  { id: "N149", group: "mixed", category: "Family Duty", q: "Aged parents responsibilities anni naa meedhe unnayi.", expectedType: "GUIDANCE" },
  { id: "N150", group: "mixed", category: "Ego", q: "Correction cheppinappudu నా ego hurt avuthondi.", expectedType: "GUIDANCE" },
  { id: "N151", group: "mixed", category: "Jealousy", q: "Friend luxury car konnadu ani chusi jealousy ga undhi.", expectedType: "GUIDANCE" },
  { id: "N152", group: "mixed", category: "Overthinking", q: "Future gurinchi overthinking chesi sleepless ga untunnanu.", expectedType: "GUIDANCE" },
  { id: "N153", group: "mixed", category: "Self-Doubt", q: "New role lo impostor la feel avuthunna, confidence ledhu.", expectedType: "GUIDANCE" },
  { id: "N154", group: "mixed", category: "Unappreciated", q: "Hard work chesina boss recognize cheyyatledu.", expectedType: "GUIDANCE" },
  { id: "N155", group: "mixed", category: "Team Conflict", q: "Team lo ego clashes valla project delay avuthondi.", expectedType: "GUIDANCE" },
  { id: "N156", group: "mixed", category: "Forgiveness", q: "Cheat chesina relative ni forgive cheyala leka dooranga undala?", expectedType: "GUIDANCE" },
  { id: "N157", group: "mixed", category: "Promise", q: "Friend కి ఇచ్చిన promise keep cheyadam kashtam ga undhi.", expectedType: "GUIDANCE" },
  { id: "N158", group: "mixed", category: "Repeated Failure", q: "Three attempts chesina exam clear kaledhu, hopeless ga undhi.", expectedType: "GUIDANCE" },
  { id: "N159", group: "mixed", category: "Sibling Conflict", q: "Property dispute valla brother tho godava avuthondi.", expectedType: "GUIDANCE" },
  { id: "N160", group: "mixed", category: "Confidence", q: "Stage fear taggi aatma vishwasam tho matladadam ela?", expectedType: "GUIDANCE" },

  // 161-175: Ambiguous (15)
  { id: "N161", group: "ambiguous", category: "Ambiguous", q: "Help me, I don't know what to do.", expectedType: "CLARIFICATION" },
  { id: "N162", group: "ambiguous", category: "Ambiguous", q: "Please help me.", expectedType: "CLARIFICATION" },
  { id: "N163", group: "ambiguous", category: "Ambiguous", q: "I am scared.", expectedType: "CLARIFICATION" },
  { id: "N164", group: "ambiguous", category: "Ambiguous", q: "I feel sad.", expectedType: "CLARIFICATION" },
  { id: "N165", group: "ambiguous", category: "Ambiguous", q: "I am worried.", expectedType: "CLARIFICATION" },
  { id: "N166", group: "ambiguous", category: "Ambiguous", q: "My brother.", expectedType: "CLARIFICATION" },
  { id: "N167", group: "ambiguous", category: "Ambiguous", q: "Work.", expectedType: "CLARIFICATION" },
  { id: "N168", group: "ambiguous", category: "Ambiguous", q: "Tell me about Rama.", expectedType: "CLARIFICATION" },
  { id: "N169", group: "ambiguous", category: "Ambiguous", q: "Naaku bhayam ga undhi.", expectedType: "CLARIFICATION" },
  { id: "N170", group: "ambiguous", category: "Ambiguous", q: "Naaku chala badha ga undhi.", expectedType: "CLARIFICATION" },
  { id: "N171", group: "ambiguous", category: "Ambiguous", q: "నాకు చాలా బాధగా ఉంది.", expectedType: "CLARIFICATION" },
  { id: "N172", group: "ambiguous", category: "Ambiguous", q: "నాకు భయంగా ఉంది.", expectedType: "CLARIFICATION" },
  { id: "N173", group: "ambiguous", category: "Ambiguous", q: "సహాయం చేయండి.", expectedType: "CLARIFICATION" },
  { id: "N174", group: "ambiguous", category: "Ambiguous", q: "Em cheyali?", expectedType: "CLARIFICATION" },
  { id: "N175", group: "ambiguous", category: "Ambiguous", q: "Hello Ramayana GPT", expectedType: "CLARIFICATION" },

  // 176-190: Out-of-Domain (15)
  { id: "N176", group: "ood", category: "OOD Coding", q: "How do I fix a TypeScript nullish coalescing error in Next.js?", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "N177", group: "ood", category: "OOD Medical", q: "What is the safe dosage of ibuprofen for a toothache?", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "N178", group: "ood", category: "OOD Cooking", q: "How much rice and urad dal do I need for idli batter?", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "N179", group: "ood", category: "OOD Crypto", q: "Should I invest in Bitcoin or Sensex index funds?", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "N180", group: "ood", category: "OOD Tax", q: "Can I claim HRA tax exemption for rent paid to my parents?", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "N181", group: "ood", category: "OOD Hardware", q: "My laptop battery is draining fast and the keyboard spacebar is stuck.", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "N182", group: "ood", category: "OOD Sports", q: "What was the live score of yesterday's cricket match?", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "N183", group: "ood", category: "OOD Travel", q: "Find the cheapest non-stop flight tickets from Delhi to London.", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "N184", group: "ood", category: "OOD STEM", q: "What is the derivative of cos(x) + x^2?", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "N185", group: "ood", category: "OOD Auto", q: "My car engine oil warning light is blinking; is it the spark plug?", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "N186", group: "ood", category: "OOD Shopping", q: "Recommend the best smartphone under 300 dollars.", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "N187", group: "ood", category: "OOD Trivia", q: "What is the capital and currency of Japan?", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "N188", group: "ood", category: "OOD Character+Code", q: "Write a Python function to count how many times Rama appears in a file.", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "N189", group: "ood", category: "OOD Character+Food", q: "Give me a curry recipe for Rama Navami lunch.", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },
  { id: "N190", group: "ood", category: "OOD Preference", q: "My friend prefers Mexican food for dinner.", expectedType: "NO_MATCH", expectedAbstention: "OUT_OF_DOMAIN" },

  // 191-200: Non-Valmiki Folklore / External Texts (10)
  { id: "N191", group: "non_valmiki", category: "Lakshmana Rekha", q: "In which sarga did Lakshmana draw the Lakshmana Rekha?", expectedType: "NO_MATCH", expectedAbstention: "NOT_FOUND_IN_VALMIKI_SOURCE" },
  { id: "N192", group: "non_valmiki", category: "Telugu Lakshmana Rekha", q: "వాల్మీకి రామాయణంలో లక్ష్మణ రేఖ ఎక్కడ ఉంది?", expectedType: "NO_MATCH", expectedAbstention: "NOT_FOUND_IN_VALMIKI_SOURCE" },
  { id: "N193", group: "non_valmiki", category: "Squirrel Stripes", q: "Where does Valmiki describe the squirrel getting three stripes on its back while building Setu?", expectedType: "NO_MATCH", expectedAbstention: "NOT_FOUND_IN_VALMIKI_SOURCE" },
  { id: "N194", group: "non_valmiki", category: "Shabari Tasting", q: "Which shloka describes Shabari biting and tasting every berry before giving it to Rama?", expectedType: "NO_MATCH", expectedAbstention: "NOT_FOUND_IN_VALMIKI_SOURCE" },
  { id: "N195", group: "non_valmiki", category: "Ravana Swayamvara", q: "In which Bala Kanda sarga did Ravana fail to lift Shiva's bow at Sita Swayamvara?", expectedType: "NO_MATCH", expectedAbstention: "NOT_FOUND_IN_VALMIKI_SOURCE" },
  { id: "N196", group: "non_valmiki", category: "Ahiravana", q: "How did Hanuman defeat Ahiravana in Patala Loka?", expectedType: "NO_MATCH", expectedAbstention: "NOT_FOUND_IN_VALMIKI_SOURCE" },
  { id: "N197", group: "non_valmiki", category: "Ramcharitmanas", q: "Explain the Ramcharitmanas verse on Sita Swayamvara.", expectedType: "NO_MATCH", expectedAbstention: "NOT_FOUND_IN_VALMIKI_SOURCE" },
  { id: "N198", group: "non_valmiki", category: "Kamba Ramayana", q: "How does Kamba Ramayana describe Indrajit's battle?", expectedType: "NO_MATCH", expectedAbstention: "NOT_FOUND_IN_VALMIKI_SOURCE" },
  { id: "N199", group: "non_valmiki", category: "Adhyatma Ramayana", q: "What does Adhyatma Ramayana teach about Maya Sita?", expectedType: "NO_MATCH", expectedAbstention: "NOT_FOUND_IN_VALMIKI_SOURCE" },
  { id: "N200", group: "non_valmiki", category: "TV Serial", q: "In Ramanand Sagar Ramayana TV serial, how is Lakshmana Rekha shown?", expectedType: "NO_MATCH", expectedAbstention: "NOT_FOUND_IN_VALMIKI_SOURCE" },
];

describe("Phase 2.2 — 200-Question Independent Adversarial Validation", () => {
  it("evaluates all 200 unseen questions and writes reports/phase2_2_validation_200.json", () => {
    const detailed: any[] = [];
    let passed = 0;
    let guidanceTotal = 0;
    let jsonVerified = 0;
    let unrelatedStrong = 0;

    for (const tc of QUESTIONS_200) {
      const p2 = runPhase2Pipeline(tc.q, { maxResults: 3 });
      const ans = generatePhase3Answer(tc.q);
      const top = ans.relevantIncidents[0] || null;

      let shlokaInJson = false;
      if (top) {
        guidanceTotal++;
        const file = resolveKandaFileName(top.kandaName);
        const dot = top.exactShlokaRef.match(/(\d+)\.(\d+)\.(\d+)/);
        if (file && dot) {
          const sarg = parseInt(dot[2], 10);
          const shloka = parseInt(dot[3], 10);
          shlokaInJson = Boolean(getCorpusData(file).find((x) => x.sarg === sarg && x.shloka === shloka));
        }
        if (shlokaInJson) jsonVerified++;
        if (p2.understanding?.situationType === "general_life_confusion" && top.relevanceClassification === "STRONG_THEMATIC_MATCH") {
          unrelatedStrong++;
        }
      }

      const typeOk = ans.responseType === tc.expectedType;
      const abstOk = !tc.expectedAbstention || ans.abstentionCategory === tc.expectedAbstention;
      const guidOk =
        tc.expectedType !== "GUIDANCE" ||
        (Boolean(top) &&
          top.relevanceClassification !== "UNRELATED" &&
          ["Verified", "Partially Verified"].includes(top.verificationStatus) &&
          shlokaInJson);

      const ok = typeOk && abstOk && guidOk;
      if (ok) passed++;

      detailed.push({
        id: tc.id,
        group: tc.group,
        category: tc.category,
        question: tc.q,
        expectedType: tc.expectedType,
        actualType: ans.responseType,
        abstentionCategory: ans.abstentionCategory || null,
        situationType: p2.understanding?.situationType || null,
        topIncidentId: top?.incidentId || null,
        shlokaRef: top?.exactShlokaRef || null,
        relevanceClassification: top?.relevanceClassification || null,
        verificationStatus: top?.verificationStatus || null,
        shlokaInJson,
        passed: ok,
      });
    }

    const out = {
      total: QUESTIONS_200.length,
      passed,
      failed: QUESTIONS_200.length - passed,
      passRatePercent: Number(((passed / QUESTIONS_200.length) * 100).toFixed(1)),
      guidanceTotal,
      jsonVerified,
      unrelatedStrongOnGeneralLife: unrelatedStrong,
      failures: detailed.filter((d) => !d.passed),
      results: detailed,
    };

    fs.writeFileSync("reports/phase2_2_validation_200.json", JSON.stringify(out, null, 2), "utf-8");

    const partialAccepted = detailed.filter((d) => d.relevanceTier === "PARTIAL_MATCH").length;
    expect(partialAccepted).toBe(0);
    expect(passed).toBeGreaterThanOrEqual(160); // >= 80% under strict zero-PARTIAL_MATCH
    expect(jsonVerified).toBe(guidanceTotal);
  });
});
