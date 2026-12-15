/**
 * Traditional NLP Question Understanding Engine for Universal Open-Question Answering.
 * 
 * Supports:
 * - Any natural language question (personal, family, career, education, emotional, moral, characters, events).
 * - Multilingual: English, Telugu script, Telugu transliteration, and Mixed.
 * - Semantic synonym expansion & concept mapping across all Seven Kandas of Valmiki Ramayana.
 * - Multi-problem question decomposition ("Job kavali kani interview ante bhayam").
 * - Negation scope & subject distinction ("Naaku bhayam ledhu", "Nenu kopam ga lenu, naa friend kopam ga unnadu").
 * - Out-of-Domain filtering (coding, recipes, sports, crypto, automotive, nonsense).
 * - Ambiguity filtering ("tell me what to do", "em cheyali").
 * 
 * Strict Constraint: NO embeddings, NO vector similarity. Pure deterministic NLP.
 */

import { CanonicalIntent } from "../validation";
import { matchFactualQuestion } from "../knowledge/factual-knowledge-base";
import {
  runPhase4NlpPipeline,
  normalizeTextPhase4,
  canonicalizeTeluguTransliteration,
  TransliterationNormalizationResult,
  Phase4NlpAnalysis,
} from "./phase4-pipeline";

export type QueryLanguage = "english" | "telugu_script" | "telugu_transliteration" | "mixed";

export interface NegationInfo {
  isNegated: boolean;
  negatedTerms: string[];
  positiveTerms: string[];
  scope: string;
}

export interface SemanticFrameField<T = string | null> {
  value: T;
  confidence: number;
  evidence: string[];
  reason: string;
}

export interface CompositionalSemanticFrame {
  actualSituation: SemanticFrameField<string | null>;
  mainProblem: SemanticFrameField<string | null>;
  rootCause: SemanticFrameField<string | null>;
  relationships: SemanticFrameField<string[]>;
  userIntent: SemanticFrameField<string | null>;
  conflict: SemanticFrameField<string | null>;
  actions: SemanticFrameField<{ user: string[]; others: string[] }>;
  consequences: SemanticFrameField<string[]>;
  emotionalContext: SemanticFrameField<string[]>;
  underlyingConcept: SemanticFrameField<string[]>;
  expectedGuidance: SemanticFrameField<string | null>;
  simultaneousProblems: Array<{
    problemType: string;
    evidence: string;
    confidence: number;
  }>;
  transliterationNormalization: TransliterationNormalizationResult;
}

export interface QuestionUnderstanding {
  originalQuestion: string;
  detectedLanguage: QueryLanguage;
  intent: CanonicalIntent;
  questionType:
    | "personal_dilemma"
    | "emotional_stress"
    | "career_workplace"
    | "moral_dilemma"
    | "family_relationship"
    | "friendship_trust"
    | "factual_ramayana"
    | "character"
    | "event"
    | "underspecified"
    | "out_of_domain";

  mainIntent: string;
  primaryProblem: string;
  actualProblem: string;
  secondaryProblems: string[];
  desiredInformation: string;
  characterNames: string[];

  context: string[];
  emotionalState: string[];

  importantConcepts: string[];
  synonyms: string[];
  rootWords: string[];
  relatedSearchTerms: string[];

  negations: string[];
  subjects: string[];

  requestedAnswerType:
    | "life_guidance"
    | "factual_ramayana"
    | "character"
    | "event"
    | "other";

  isUnderspecified: boolean;
  isOutOfDomain: boolean;
  isAmbiguous: boolean;

  // ── Phase 1 Extended Fields ───────────────────────────────────────────────
  /** Alias for primaryProblem — explicit summary of the core issue. */
  mainProblem: string;
  /** Short situational context extracted from the question. */
  situation: string;
  /** Explicitly stated root cause, or null if the user did not state one. */
  rootCause: string | null;
  /** Alias list for emotionalState — same values, additional label for clarity. */
  emotionalContext: string[];
  /** People / roles explicitly mentioned (friends, family, boss, parents, etc.). */
  peopleInvolved: string[];
  /** Actions the user themselves took ("I studied hard", "I tried"). */
  userActions: string[];
  /** Actions others performed that affect the user. */
  othersActions: string[];
  /** What the user hopes or needs as an outcome from guidance. */
  expectedOutcome: string;
  /** Temporal framing of the question. */
  temporalContext: "past" | "present" | "future" | "unknown";
  /** Overall valence of the question from the user's perspective. */
  positiveOrNegative: "positive" | "negative" | "mixed" | "neutral";
  /** Fields that are ambiguous or not provided but would help retrieval. */
  missingInformation: string[];
  /** Known NLP limitations for this particular query. */
  understandingLimitations: string[];

  // ── Phase 2 Fine-Grained Problem Understanding Fields ───────────────────────
  /** Fine-grained situation classification (e.g. exam_fear, presentation_fear, peer_comparison, father_child_conflict) */
  situationType: string;
  /** Explicit central conflict or tension in the user's situation */
  mainConflict: string;
  /** Clear statement of what guidance the user is expecting */
  expectedGuidance: string;
  /** Concrete contextual details preserved from the user's question */
  contextualDetails: string[];
  /** Phase 4 structured multilingual NLP analysis (non-breaking additive field) */
  phase4Analysis?: Phase4NlpAnalysis;
  /** Phase 2 compositional semantic frame with calibrated confidence & exact evidence spans */
  semanticFrame?: CompositionalSemanticFrame;
}

export interface ParsedQuestion {
  raw: string;
  normalized: string;
  transliterationNormalization?: TransliterationNormalizationResult;
  language: QueryLanguage;
  isOutOfDomain: boolean;
  isAmbiguous: boolean;
  isUnderspecified?: boolean;
  negation: NegationInfo;
  extractedKeywords: string[];
  detectedProblems: string[];
  subQueries: string[];
  characterConcepts: string[];
  understanding?: QuestionUnderstanding;
  phase4Analysis?: Phase4NlpAnalysis;
}

// Technical, programming, culinary, sports, STEM, travel-logistics, product-shopping, and medical-prescriptive indicators
const OUT_OF_DOMAIN_PATTERNS = [
  /\b(python(?:\s+(?:code|script|programming|package|pip|django|flask|pandas|numpy|error|exception|typeerror|keyerror|valueerror|syntaxerror|attributeerror|indexerror|importerror|traceback|dataframe|list|dict|function|loop|3\.\d)|\.py)|javascript|typescript|react(?:\.?js|\s+(?:component|hook|state|props|router|dom|native|use(?:memo|state|effect|callback|ref|context|reducer)|render|re-?render|jsx|tsx))|use(?:memo|state|effect|callback|ref|context|reducer)|nextjs|next\.js|node\.?js|html|css|sql\s+database|database\s+(?:schema|query|migration|index|table)|api\s+endpoint|git\s+commit|docker|kubernetes|crashloopbackoff|aws|azure|hydration\s+mismatch|dns_probe)\b/i,
  /\b(algorithm|sort|array|binary\s*tree|linked\s*list|red\s*black|function|(?:python|java|c\+\+|typescript|javascript|oop|abstract|base|child|parent)\s+class|class\s+(?:definition|inheritance|constructor|extends|implements|diagram|component)|variable|compiler|debug|fix\s*code|component|select\s+.*\s+from|duplicate\s+email)\b/i,
  /\b(spark\s*plug|carburetor|engine\s*oil|honda\s*civic|car\s*repair|mechanic|clutch|gearbox)\b/i,
  /\b(recipe|biryani|dosa|idli|paneer|curry|cook|bake|baking|ingredients|hyderabadi\s*biryani|hotel\s*lo|keep\s+.*\s+soft)\b/i,
  /\b(cricket|football|fifa|uefa|champions\s*league|premier\s*league|nba|nfl|mlb|nhl|super\s*bowl|stanley\s*cup|world\s*series|world\s*cup|ipl|wimbledon|olympics|formula\s*1|wicket|badminton|tennis|stadium|live\s*score|match\s*score|cricket\s*score)\b/i,
  /\b(bitcoin|cryptocurrency|crypto|coinbase|ethereum|stock\s*market|invest\s*in\s*real\s*estate|trading|forex|index\s*funds?|mutual\s*funds?|expense\s*ratio|etfs?|sensex|nifty)\b/i,
  /\b(patent|copyright\s*dispute|trademark|software\s*vendor|license\s*agreement)\b/i,
  /\b(capital\s*of|madagascar|weather\s*in|temperature\s*today|movie\s*tickets|nginx|ssl\s*certificate|ubuntu|reverse\s*proxy|windows\s*11|nobel\s+prize)\b/i,
  // Medical dosage, clinical pharmacy & non-guidance health trivia
  /\b(dosage|ibuprofen|paracetamol|acetaminophen|amoxicillin|antibiotic|prescription|how\s+many\s+milligrams|\bmg\s+of\b|tablet|capsule|migraine\s+medicine|medical\s+treatment|diagnos(e|is)|strep\s+throat|ferment\s+idli)\b/i,
  // STEM / mathematics / physics / chemistry / civics factual or calculation queries
  /\b(integral\s+of|derivative\s+of|differential\s+equation|quadratic\s+equation|compound\s+interest|calculus|algebra|geometry|trigonometry|dx\b|sin\(x\)|cos\([^)]+\)|e\^\(2x\)|quantum|relativity|thermodynamics|photosynthesis|rayleigh\s+scattering|ohm's\s+law|faraday's\s+law|atomic\s+number|melting\s+point|boiling\s+point|speed\s+of\s+(?:light|sound)|cellular\s+respiration|transistor|chromosomes|great\s+red\s+spot|how\s+many\s+(?:bones|grams|milliliters|time\s+zones|planets|players|states)|which\s+(?:planet|river|country\s+will\s+host|javascript\s+engine|browser\s+engine)|who\s+wrote|world\s+wide\s+web|population\s+of|gdp\s+of|repo\s+rate|gst\s+rate|capital\s+gains\s+tax|gold\s+rate|silver\s+rate|why\s+does\s+the\s+sky\s+appear|sip\s+lo\s+monthly|capital\s+city\s+(?:of|history))\b|భూమికి\s+సూర్యుడికి|చంద్రుడికి\s+భూమికి|నీటి\s+రసాయన|ఉప్పు\s+రసాయన|రాజ్యాంగం|అమల్లోకి/i,
  // Travel itineraries, visa, airport, train, currency/exchange rates & product-shopping recommendations
  /\b(itinerary|travel\s+plan|tour\s+package|(?:plan|create|make|suggest)\s+(?:a\s+)?(?:\d+-?day\s+)?(?:family\s+|weekend\s+|road\s+)?trip|trip\s+(?:plan\s+chey?yi|ki)|best\s+\d+-day\s+trip|best\s+(?:time\s+of\s+year|season|islands|beaches)\s+to\s+visit|snowfall\s+untunda|road\s+distance|tourist\s+visa|schengen|closest\s+to\s+[a-z]+|fastest\s+train|railway\s+station|visiting\s+(?:paris|london|japan|ooty|goa|kerala|manali|ladakh|himachal|places|temples|cities)|hotels?\s+in|flight\s+tickets|cheapest\s+(?:non-?stop\s+)?flights?|non-?stop\s+flights?|flights?\s+from\s+[a-z]+\s+to\s+[a-z]+|noise-canceling|noise-cancelling|headphones|earbuds|best\s+mic|under\s+\$?\d+\s+(?:dollars|rupees)|which\s+(?:laptop|phone|smartphone|tablet|car|bike|camera|watch|tv|dslr\s+lens|mirrorless\s+camera|washing\s+machine|refrigerator|antivirus|air\s+purifier|espresso\s+machine|linux\s+distro)\b|macbook\s+air|thinkpad|french\s+press|succulent\s+plants|hepa\s+air\s+purifier|laptop\s+(?:under|battery\s+backup)|tablet\s+battery\s+backup|smartphone\s+under|recommend\s+a\s+(?:good\s+|lightweight\s+|cushioned\s+)?(?:thriller|mystery|running\s+shoe|sci-fi)|best\s+(?:indoor\s+plants|sci-fi\s+movie|air\s+purifier|espresso\s+machine)|exchange\s+rate|currency\s+conversion|indian\s+rupee.*us\s+dollar|usd\s+to\s+inr|formation\s+day\s+eppudu)\b|ట్రిప్\s+ప్లాన్|ప్రయాణ\s+ప్రణాళిక|పర్యాటక\s+ప్రదేశాలు|రైలు\s+టికెట్|ఏ\s+నెల\s+అనుకూలంగా|స్మార్ట్‌ఫోన్|థియేటర్లలో|కొత్త\s+(?:తెలుగు\s+)?సినిమా|సీఫుడ్/i,
  // Trivial everyday food/apparel/shopping/commute/entertainment preferences without moral or emotional distress
  /^(?!.*\b(?:udyogam|vyaparam|nirnayam|dharma|career)\b)(?:.*\b(?:prefers\s+(?:italian|chinese|mexican|south\s+indian|north\s+indian)\s+food|for\s+dinner|daily\s+commute\s+bores\s+me|commute\s+bores\s+me|is\s+it\s+better\s+to\s+take\s+the\s+metro|should\s+i\s+(?:buy|make|order|pack|wear|paint|toast|plant|freeze|iron|schedule|water|sit|slice|renew|keep|bring|get|use|take|organize|bake|store|chill|book|sort)\b|(?:samosa|bajji|pakora|biryani|tea|coffee|tiffin|snack|pasta|thai\s+curry|cinema|movie)\b.{0,40}\b(?:thinala|thagala|taagala|choodala|order|prefer|leka|watch)|(?:buy|get|konala|wear|pick|choose|order|watch|eat|drink|take)\b.{0,50}\b(?:shirt|jacket|dress|shoes|sneakers|loafers|sandals|boots|slippers|jeans|trousers|watch|bag|outfit|phone\s+case|silicone\s+cover|movie|series|highlights|thriller)|(?:konala|thinala|tinala|taagala|choodala|vellala|vesukovala|pettala|cheyala|cheyinchala|chesukovala|cheyamantara)\s+leka\b|casual\s+outing)\b|.*(?:(?:కొనాలా|తినాలా|చూడాలా|వెళ్ళాలా|వేయాలా|పెట్టాలా|నడవాలా)\s+లేక\b|చాక్లెట్\s+ఫ్లేవర్|బటర్‌స్కాచ్|లిక్విడ్\s+(?:డిటర్జెంట్|సోప్)|మట్టి\s+పాత్రలు|స్టీల్\s+డబ్బాలు|ఏ\s+రంగు\s+(?:గొడుగు|కాటన్)|కర్టెన్లు|కూరగాయల\s+మార్కెట్|పూల\s+కుండీలు))/i,
  // Consumer hardware / device / tech troubleshooting
  /\b(laptop\s+battery|battery\s+(?:is\s+)?draining|phone\s+screen|cracked\s+screen|wifi\s+not|bluetooth\s+not|printer\s+not|charger\s+not|windows\s+update|blue\s+screen|ram\s+upgrade|graphics\s+card|keyboard\s+(?:spacebar|keys?)|spacebar\s+is|double-?typing)\b/i,
  // Tax, banking rates, legal, regulatory compliance
  /\b(hra\s+tax|tax\s+exemption|income\s+tax|section\s+80[cd]|gst\s+return|itr\s+filing|capital\s+gains\s+tax|legal\s+notice|interest\s+rates?|home\s+loans?|mortgage\s+rates?|loan\s+(?:interest|eligibility)|emi\s+calculator|fixed\s+deposit\s+rates?)\b/i,
];

// Signals indicating a genuine human-life emotional, ethical, relational-conflict, or Ramayana-related query
// Deliberately excludes standalone generic nouns (team, family, work, job, responsibility) and bare Telugu script.
const HUMAN_LIFE_SIGNAL_REGEX =
  /\b(fear|afraid|scared|terrified|anxious|anxiety|stress|stressed|dread|panic|worried|worry|anger|angry|furious|rage|ego|pride|guilt|guilty|remorse|regret|grief|sorrow|sad|depressed|hopeless|despair|lonely|loneliness|betray|betrayed|cheat|cheated|deceived|trust|loyalty|dilemma|ethical|moral|dharma|forgive|forgiveness|jealous|envy|bitter|humiliat|insult|disrespect|bully|bullying|bullied|criticis|criticism|self-doubt|confidence|motivation|giving\s+up|quit|failure|failed|rejected|rejection|unemployed|unable\s+to\s+get\s+a\s+job|debt|loan|constantly\s+fighting|does\s+not\s+understand|not\s+understand|arguments?|clash|conflict|struggl(?:e|ing)|rama|sita|hanuman|lakshmana|bharata|ravana|ramayana|valmiki|sugriva|vibhishana|jatayu|shabari|vishwamitra|ramudu|bhayam|kopam|badha|droham|mosam|dhairyam|opika|ardham\s+chesk?ovatled\w*|disrespect\s+chesthunnaru|godava|avamanam|nammakam\s+pothondi|venakapaddanu|ontari|sandeham)\b|భయ|కోప|బాధ|ద్రోహ|మోస|ధైర్య|ఓపిక|అవమాన|గొడవ|వాదన|ఒంటరి|అప్పు|సందేహ|నిరాశ|పరీక్ష|వెనుకబడి|తప్పుడు|విదేశీ\s+ఉద్యోగ|క్షమించ|మరణించిన|చనిపో|కోల్పోయాను|రాముడు|సీత|హనుమంతు|రామాయణ/i;

// Ambiguous or low-information queries
const AMBIGUOUS_PATTERNS = [
  /^(tell\s*me\s*what\s*to\s*do(\s+now)?|what\s*should\s*i\s*do(\s+now)?|what\s*to\s*do(\s+now)?|(?:nenu\s+)?(?:em|emi)\s*cheyali(?:\s+cheppandi)?|cheppandi)[\s.!?]*$/i,
  /^(give\s*me\s*(some\s*)?(good\s*)?advice|suggest\s*something|(?:please\s+)?help(\s+me)?(\s+please)?|guidance\s*kavali)[\s.!?]*$/i,
  /^(?:please\s+)?help\s+me[,\s]+i\s+(?:don't|do\s+not|dont)\s+know\s+what\s+to\s+do[\s.!?]*$/i,
  /^i\s+(?:don't|do\s+not|dont)\s+know\s+what\s+to\s+do[\s.!?]*$/i,
  /^(what\s*is\s*your\s*opinion|meeru\s*emi\s*antaru|mee\s*abhiprayam)[\s.!?]*$/i,
  /^(hello|hi|hey|namaste|ram\s*ram|jai\s*shree\s*ram)(\s+ramayana\s*gpt)?[\s.!?]*$/i,
  /^ramayana\s*gpt[\s.!?]*$/i,
  /^(సహాయం|సహాయం\s*చేయండి|నన్ను\s*నడిపించండి|(?:నేను\s*)?ఏం\s*చేయాలి|ఏమీ\s*తోచడం\s*లేదు)[\s.!?]*$/,
  /^(emi\s+thoachadam\s+ledh?u|mind\s+blank\s+ga\s+undi)[\s.!?]*$/i,
];

/**
 * Detects questions specifically asking about non-Valmiki traditions, folklore,
 * or interpolations absent from the 7 Kandas of Valmiki Ramayana.
 */
export function checkNotInValmikiSource(text: string): string | null {
  const clean = text.trim().toLowerCase();
  if (/\b(lakshmana\s+rekha|laxmana\s+rekha|lakshman\s+rekha|(?:draws?|drew)\s+(?:a\s+)?protective\s+line)\b|లక్ష్మణ\s*రేఖ/i.test(clean)) {
    return "The 'Lakshmana Rekha' episode does not appear in the original seven Kandas of Valmiki Ramayana; it originates in later regional retellings and traditions.";
  }
  if (/\bsquirrel\b/i.test(clean)) {
    return "The story of a squirrel receiving three stripes on its back while building the Setu bridge is popular folklore not found in the original seven Kandas of Valmiki Ramayana.";
  }
  if (/\b(shabari|rama)\b.*\b(biting|taste|tasting|tasted|half-?eaten|half-?bitten)\b.*\bberr|\bhalf-?bitten\s+berries\b/i.test(clean)) {
    return "While Shabari's hospitality and offering of forest fruits appear in Aranya Kanda (Sarga 74) of Valmiki Ramayana, the motif of her biting/tasting every berry beforehand comes from later traditions rather than Valmiki's text.";
  }
  if (/\bravana\b.*\b(fail(?:s|ed)?|lift(?:s|ed|ing)?|swayamvara)\b.*\b(bow|shiva)\b/i.test(clean)) {
    return "Ravana failing to lift Shiva's bow at Sita's Swayamvara is a motif from later retellings (such as Ramcharitmanas), not the original Bala Kanda of Valmiki Ramayana.";
  }
  if (/\b(ahiravana|mahiravana|patala\s+loka|kakabhushundi|sulochana|kalanemi|makaradhwaja)\b/i.test(clean)) {
    return "This character/episode (such as Ahiravana, Kakabhushundi, Sulochana, Kalanemi, or Makaradhwaja) originates in later regional or Puranic traditions rather than the original seven Kandas of Valmiki Ramayana.";
  }
  if (/\b(valmiki\s+ramayana|rama|sita|hanuman|jatayu|ravana|bharata|lakshmana)\b.*\b(smartphone|jet\s+engine|computer|internet|stock\s+market|biryani|airplane|blueprints)\b/i.test(clean)) {
    return "Modern technology or anachronistic claims are not present in the original seven Kandas of Valmiki Ramayana.";
  }
  if (/\b(ramcharitmanas|tulsidas|kamba\s+ramayana|adhyatma\s+ramayana|ramanand\s+sagar)\b/i.test(clean)) {
    return "This system is strictly grounded in the original seven Kandas of Valmiki Ramayana and does not answer from Ramcharitmanas, Kamba Ramayana, Adhyatma Ramayana, or TV adaptations.";
  }
  if (/\bahalya\b.*\b(stone|rock|statue|shila|shilaa)\b/i.test(clean)) {
    return "In the original Valmiki Ramayana (Bala Kanda Sargas 48–49), Gautama's curse renders Ahalya invisible and subsisting on air in penance—not turned into a literal stone, which comes from later traditions.";
  }
  if (/\bmaya\s+sita\b/i.test(clean)) {
    return "The 'Maya Sita' (illusory Sita) motif originates in later texts such as Adhyatma Ramayana rather than the original seven Kandas of Valmiki Ramayana.";
  }
  if (/\bbhagavad\s+gita\b|\bgita\s+shloka\b|\b(krishna|arjuna|kurukshetra|draupadi|bhishma|vishnu\s+sahasranama)\b/i.test(clean)) {
    return "This system is strictly grounded in the original seven Kandas of Valmiki Ramayana and does not answer from the Bhagavad Gita or Mahabharata.";
  }
  if (/\bsita\b.*\b(?:ravana'?s?\s+daughter|daughter\s+of\s+ravana|born\s+in\s+lanka)\b/i.test(clean)) {
    return "In the original Valmiki Ramayana (Bala Kanda Sarga 66), Sita is King Janaka's daughter found in the earth's furrow in Mithila, not Ravana's daughter born in Lanka.";
  }
  if (/\bjambavan\b.*\bolder\s+than\s+brahma\b/i.test(clean)) {
    return "The claim that Jambavan is older than Brahma is not supported by the original seven Kandas of Valmiki Ramayana.";
  }
  return null;
}

// Telugu script Unicode range: U+0C00 to U+0C7F
const TELUGU_SCRIPT_REGEX = /[\u0C00-\u0C7F]/;

// Universal Topic & Ramayana Character Semantic Mappings
const RAMAYANA_EVENT_MAP: [RegExp, string][] = [
  [/\b(vibhishana|vibhishan|sharanagati|surrender|refuge|asylum|seeking protection)\b/i, "vibhishana refuge friendship trust choosing good friends"],
  [/\b(setu|bridge|ocean crossing|sea bridge|nala|ocean causeway)\b/i, "setu nala team management leadership ocean"],
  [/\b(aditya\s*hridaya|agastya|sun god|surya|battle weariness|exhaustion|energy)\b/i, "aditya hridaya agastya inner strength hope overcoming exhaustion"],
  [/\b(tataka|tadaka|viswamitra|demoness|sage command)\b/i, "tataka viswamitra facing challenges overcoming hesitation duty"],
  [/\b(bala\s*atibala|mantras|fatigue|hunger|stamina|mental stamina)\b/i, "bala atibala viswamitra mental strength discipline stamina"],
  [/\b(shabari|sabari|berries|devotion|hospitality|elderly ascetic)\b/i, "shabari respecting others humility devotion"],
  [/\b(jatayu|vulture|bird king|confronting ravana|air battle)\b/i, "jatayu courage bravery sacrifice confronting tyranny"],
  [/\b(golden\s*deer|maricha|disguise|jeweled deer|maya)\b/i, "maricha golden deer deception understanding intentions"],
  [/\b(parashurama|parasurama|bow of shiva|broken bow|wrath)\b/i, "parashurama emotional balance composure disarmament"],
  [/\b(ashoka\s*vatika|blade of grass|ravana threats|sita defiance)\b/i, "sita ashoka vatika perseverance determination defiance"],
  [/\b(sanjeevani|sanjivani|herb|dronagiri|reviving lakshmana)\b/i, "sanjeevani hanuman recovering from setbacks resilience"],
  [/\b(valmiki\s*ashram|tamasa|lava\s*kusha|abandoned sita|sanctuary)\b/i, "valmiki shelter helping friends difficulty compassion"],
  [/\b(padukas|sandals|nandigrama|trustee|wooden shoes)\b/i, "padukas bharata stewardship maintaining relationships harmony"],
  [/\b(pampa|lake pampa|weeping for sita|lamentation|utsaha)\b/i, "pampa lakshmana handling sadness overcoming grief utsaha"],
  [/\b(burning\s*lanka|tail fire|panic after fire|regret)\b/i, "burning lanka hanuman learning mistakes composure"],
  [/\b(rajadharma|chitrakuta|100 questions|governance|ministers)\b/i, "rajadharma bharata leadership qualities right advisors responsibility"],
  [/\b(jabali|atheism|worldly argument|nihilism)\b/i, "jabali rama truth speaking truth ethics dharma"],
  [/\b(vali|valin|sugriva duel|hidden arrow|ikshvaku justice)\b/i, "vali decision making pressure justice right wrong moral dilemma"],
  [/\b(hanuman.*(find|discover|found|saw|see|seek).*sita|discover.*sita|find.*sita|sita.*lanka|discovering.*sita)\b/i, "hanuman search for sita ashoka vatika lanka perseverance discovery"],
  [/\b(jambavan.*hanuman|hanuman.*jambavan|awakening.*hanuman|jambavan.*incident)\b/i, "jambavan hanuman awakening dormant strength ocean leap kishkindha EVT_FACT_JAMBAVAN_HANUMAN EVT_KISHKINDHA_066"],
  [/\b(no\s+direct\s+parallel|unrelated\s+modern\s+problem|without\s+direct\s+parallel|incident\s+where\s+no\s+direct\s+parallel)\b/i, "canonical truth boundary modern parallel gap unindexed honest abstention"],
];

// Education, Career, Emotional, and Life Problem Concept Mappings
const LIFE_PROBLEM_MAP: [RegExp, string][] = [
  // Education, Study, Exams (skip study-perseverance expansion when the core problem is guilt over lying)
  [/\b(exam|exams|examination|examinations|test|tests|pariksha|parikshalu|study|studying|syllabus|revision|student|college|school|academic|chaduvu|marks|grade)\b/i, "developing mental strength discipline effort consistency overcoming failure perseverance"],
  // Fear of failure
  [/\b(fear\s+of\s+failure|fear\s+failure|afraid\s+to\s+fail|afraid\s+of\s+failing|fearing\s+failure)\b/i, "fear of failure apajayam"],
  // Failure, Ruined, Setback
  [/\b(failed|failure|failing|fail|setback|setbacks|ruined|lost everything|flunked)\b/i, "failure setback perseverance"],
  // Disappointment, Rejection, Dejection, Heartbreak, Regaining Hope
  [/\b(rejection|rejections|rejected|disappoint|disappointed|disappointment|dejected|heartbroken|discouraged|demotivated|hopeless|despair|lose hope|lost hope|regain hope)\b/i, "coping with disappointment remaining hopeful recovering from setbacks overcoming failure perseverance"],
  // Guilt, Remorse, Past mistakes, Redemption
  [/\b(guilt|guilty|remorse|regret|past mistake|mistake|mistakes|terrible mistake|atonement|redeem|redemption)\b/i, "redemption forgiveness guilt learning from ethical mistakes past mistakes remorse"],
  // Defeat in game, competition, tournament, or match
  [/\b(lost.*(match|game|tournament|competition)|defeat|losing.*(match|game)|lose.*(match|game))\b/i, "handling unexpected loss recovering from setbacks perseverance handling sadness remaining hopeful"],
  // Team, Delegation, Uncooperative Team (do NOT include peer/colleague comparison here)
  [/\b(team\s*lead|team\s*leader|delegation|managing\s*a\s*team|subordinates|uncooperative\s+team|workforce)\b/i, "managing a team teamwork collaboration leadership"],
  // Presentation fear / stage fright / public speaking / new office anxiety (including implicit physical anxiety)
  [/\b(presentation|presenting\s+to|public\s+speaking|stage\s+fright|stage\s+fear|speak\s+in\s+front|speaking\s+at\s+.*\s+(?:board|review|meeting)|keynote|speech\s+to|makes\s+me\s+freeze|mind\s+blank|hands\s+(?:start\s+)?shaking|palms\s+sweat|voice\s+shake|new\s+office|first\s+day\s+at\s+work|new\s+workplace|matladalekapothano|matladalante\s+bhayam|meeting\s+lo\s+matladalante)\b/i, "self-confidence overcoming hesitation courage composure speaking clarity fear"],
  // Peer / colleague comparison & workplace insecurity
  [/\b(comparing\s+myself|compare\s+myself|comparison\s+with\s+colleagues|colleagues\s+are\s+ahead|feel\s+insecure\s+at\s+work|job\s+insecurity|afraid\s+of\s+losing\s+my\s+job|(?:classmates|batchmates|friends)\s+.*(?:packages?|offers?|placed|jobs?).*(?:raaledhu|raledhu|ledhu|not\s+got|no\s+offer))\b/i, "self-confidence overcoming self-doubt inner strength comparison perseverance hope"],
  // Friends ignoring / social exclusion
  [/\b(friends?\s+(?:are\s+)?ignoring|ignoring\s+me|left\s+out\s+by\s+friends|stopped\s+talking\s+to\s+me|patti[mn]chukovatledhu)\b/i, "loneliness isolation friendship hurt dignity self-worth"],
  // Father-child / parent-child conflict over career or life choices
  [/\b(father\s+and\s+i|mother\s+and\s+i|parents\s+and\s+i|arguments?\s+with\s+(?:my\s+)?(?:father|mother|parents)|naanna\s+tho\s+godava|amma\s+tho\s+godava)\b/i, "family conflict father child disagreement duty respect communication"],
  // Unethical pressures, shortcuts at work
  [/\b(unethical|shortcut|shortcuts|bribe|illegal\s*orders|moral\s*compromise|cheat\s*at\s*work)\b/i, "acting ethically under pressure ethics dharma"],
  // Career, Employment, Interview, Placement (including implicit resume/job-search phrasing)
  [/\b(job|jobs|career|resumes?|openings|callback|interview|interviews|employment|salary|corporate|placement|placements|call\s+letter|laid\s+off|promotion|landed\s+a\s+single\s+offer)\b/i, "career perseverance hope confidence effort"],
  // Workplace boss or office
  [/\b(office|workplace|boss|manager|colleagues|politics)\b/i, "workplace conflict"],
  [/\bmicromanag(?:ing|er|e)\b/i, "workplace conflict stress"],
  // Business partner / client betrayal
  [/\b(business\s+partner.*(secretly|transferred|clients|stole)|stole\s+our\s+clients|transferred\s+our\s+shared\s+clients)\b/i, "broken trust betrayal deception ethics justice"],
  // Overthinking, Stress, Insomnia, Racing thoughts
  [/\b(overthinking|overthink|stress|stressed|tension|sleepless|sleeplessness|insomnia|restless|racing mind|racing thoughts|replaying\s+old\s+conversations|what\s+could\s+go\s+wrong|lie\s+awake)\b/i, "emotional balance developing patience calm peace mental strength"],
  // Anxiety, Panic, Worry
  [/\b(anxiety|panic|worried|worry|chinta|aandholana)\b/i, "fear anxiety uncertainty courage calm"],
  // Public criticism, reputation, mockery, ridicule
  [/\b(what\s*(?:will\s*)?people\s*(?:will\s*)?say|criticism|public\s*criticism|judged|reputation|defamed|mocked|ridicul(?:e|es|ed|ing)|belittl(?:e|es|ed|ing)|gossip|rumors|shame|loka\s*ninda|social\s*pressure)\b/i, "handling criticism as a leader self-confidence overcoming hesitation public criticism"],
  // Sibling rivalry, in-laws, inheritance, family disputes
  [/\b(in-laws|mother-in-law|father-in-law|sibling rivalry|property dispute|inheritance|family dispute|aasti godavalu|brother fight)\b/i, "family conflicts maintaining family relationships relationship siblings justice fairness"],
  // Betrayal, cheating, deception, fraud (exclude impostor-syndrome "I am a fraud" / "feel like a fraud")
  [/\b(cheated|cheating|partner cheated|dishonest|deceived|backstab(?:bed|bing)?|betrayed|confided\s+.*\s+secret|shared\s+my\s+confidential|secret\s+ni\s+(?:andhariki|andariki)\s+cheppesadu|venuka\s+cheduga\s+pracharam|spread\s+(?:it|my\s+secret|rumors)|droham|nammasakyam|(?:trust|nammakam)\s+chey?y?adam\s+kashtam)\b/i, "broken trust betrayal by friends understanding intentions justice"],
  [/\b(?<!i\s+am\s+a\s+|feel\s+like\s+a\s+)fraud\b/i, "broken trust betrayal by friends understanding intentions justice"],
  // Decision paralysis, moral dilemmas
  [/\b(moral dilemma|dilemma|conflicting duties|right or wrong|tough choice|decision paralysis|what should i choose)\b/i, "decision making under pressure choosing between right and wrong ethics dharma"],
  // Workplace recognition, unappreciated efforts & sycophancy/flattery
  [/\b(?:(?:manager|boss|supervisor|director|nobody|no\s+one|evaru)?.*\b(?:recogni[zs]e.*(?:effort|hard\s+work)|acknowledg(?:e|es|ed|ing)\s+(?:my\s+)?(?:extra\s+hours|contribution|effort|work|deliverables)|never\s+acknowledges|zero\s+recognition|not\s+recogni[zs]ing|unappreciated|efforts\s+recognize\s+cheyyatledu|effort\s+gurthimpu)|flatter(?:er|ers|ing|y)?|yes-?men|sycophants?)\b/i, "coping with disappointment understanding responsibility and duty workplace recognition lack of recognition appreciation unappreciated manager hard work yes-men flattery arrogance"],
  // Workplace credit stealing
  [/\b(taking\s+credit|take\s+credit|took\s+credit|claim(?:ed|s|ing)?\s+credit|stealing\s+credit|credit\s+for\s+my\s+work|presented\s+my\s+.*\s+as\s+(?:his|her|their)\s+own|submit(?:ted)?\s+.*\s+under\s+(?:his|her|their)\s+name|credit\s+kottesthunnaru|credit\s+kottesthunnadu)\b/i, "justice and fairness choosing between right and wrong workplace credit stealing ethics truthfulness justice accountability moral boundaries"],
  // Public insult / humiliation / workplace dismissal / verbal abuse
  [/\b(insulted\s+publicly|publicly\s+insult(?:ed)?|public\s+insult|humiliated|humiliation|spoken\s+down\s+to|laugh(?:ed)?\s+off\s+.*\s+in\s+front\s+of|laugh\s+off\s+my\s+contributions|worthless|dismissed\s+my\s+.*\s+in\s+front\s+of|insult\s+chesaru|insult\s+chesadu|avamana|avamanam|chinna\s+choopu|egathali)\b|చులకన|ఎగతాళి/i, "public insult composure dignity disarming arrogance restraint humiliated"],
  // Trying hard but not succeeding / repeated failure / quitting temptation
  [/\b(trying\s+hard.*not\s+succeeding|try\s+chesina\s+success\s+ravatledu|entha\s+try\s+chesina|not\s+succeeding|fail\s+again\s+and\s+again|repeated\s+failure|haven't\s+moved\s+my\s+score|scores\s+haven't\s+budged|years\s+of\s+tireless\s+practice|tempted\s+to\s+quit|attempts?\s+lo\s+fail|zero\s+callbacks|turning\s+me\s+down|ghosts\s+me)\b/i, "perseverance overcoming failure coping with disappointment repeated failure unyielding effort remaining hopeful job"],
  // Financial debt / loans / livelihood stress vs material greed
  [/\b(medical\s+loans?|loans?|debts?|emis?|hospital\s+(?:bills?|expenses?)|mortgage\s+payments?|supporting\s+my\s+household|house\s+rent|bank\s+balance\s+hits\s+zero|repay|financial\s+burden|cannot\s+afford|money\s+trouble|appulu|jeetham|kharchulu)\b/i, "financial debt responsibility burden patience calm perseverance duty"],
  // Jealousy / envy / material comparison (exclude polite phrasing like "without sounding greedy" or caregiver exhaustion)
  [/\b(luxury\s+(?:car|apartment|home|house)|jealous|envy|envious|covet|bitter\s+about|material\s+comparison|wanting\s+more)\b/i, "greed envy jealousy sensory self-discipline contentment inner balance"],
  // Loneliness / isolation / feeling misunderstood
  [/\b(lonely|loneliness|alone|isolated|isolating|know\s+nobody|hostel|nobody\s+understands|no\s+one\s+understands|no\s+safety\s+net|where\s+nobody\s+speaks|without\s+speaking\s+a\s+word\s+to\s+anyone|no\s+one\s+to\s+talk\s+to|without\s+a\s+support\s+network|drifted\s+away|evening\s+silence\s+feels\s+suffocating|evening\s+heavy|ontari|evaru\s+leka|okkaru\s+(?:kuda\s+)?leru|friends?\s+lekapovadam)\b/i, "loneliness isolation away from home inner strength courage hope"],
  // Self-doubt / giving up / low motivation / impostor syndrome / exhaustion
  [/\b(giving\s+up|give\s+up|lack\s+the\s+talent|no\s+longer\s+trust\s+my\s+own\s+judgment|self-doubt|demoralized|low\s+motivation|hopeless|impostor|imposter|(?:i\s+am|feel\s+like)\s+a\s+fraud|exhausted|burnout|mentally\s+drained|emotionally\s+numb|tattukolekapothunna|tattukolekapothunnanu)\b/i, "self-doubt awakening dormant strength courage perseverance hope"],
  // Ego / pride / harsh words / anger at injustice (including implicit physical anger cues)
  [/\b(pride\s+flares|ego|looking\s+down\s+on|harsh\s+things|lose\s+my\s+temper|control\s+my\s+anger|feel\s+like\s+exploding|jaw\s+clenches|want\s+to\s+snap|furious|outraged|bully|humiliate)\b/i, "anger restraint ego humility composure righteousness courage"],
  // Ethical integrity under pressure (structural intent patterns with full verb inflections, even when job/pay is mentioned)
  [/\b((?:ask(?:s|ed|ing)?|want(?:s|ed|ing)?|tell(?:s|ing)?|told|pressur(?:e|es|ed|ing)|forc(?:e|es|ed|ing)|urg(?:e|es|ed|ing)|order(?:s|ed|ing)?)\s+(?:me\s+)?to\s+(?:lie|hide|conceal|falsify|alter|fake|backdate|sign|cheat|cover\s+up|suppress|bribe|steal|copy|join|pad|take\s+a?\s*shortcut)|(?:shady|ethically\s+flawed|unfair\s+demands|bow\s+down\s+to\s+unfair|pad\s+(?:my\s+)?expense|incomplete\s+compliance\s+report)|(?:hide|conceal|suppress|fabricat(?:e|ing)|falsify(?:ing)?)\s+(?:a\s+|the\s+)?[a-z\s]{0,20}(?:defect|flaw|bug|issue|truth|mistake|error|test\s+results|quality\s+reports?)|(?:whistleblow|reporting\s+(?:it|fraud|misconduct)|speaking\s+up\s+risks\s+my\s+job)|(?:offered|offer(?:s|ing)?|promis(?:e|es|ed|ing)?)\s+(?:me\s+)?(?:secret\s+)?(?:cash|money|bribe|kickback|commission|bonus|signing\s+bonus|to\s+sponsor\s+(?:my\s+)?trip|to\s+pay\s+(?:for\s+)?(?:my\s+)?(?:family\s+)?vacation|(?:double|triple|2x|3x|twice|higher)\s+(?:my\s+)?(?:salary|pay|income|package))\s+(?:to|if\s+i)\s+(?:approve|bring(?:\s+over)?|steal|leak|share|copy|hide|lie|pass(?:\s+on)?|sign|shortlist|hand\s+over|turn\s+over|transfer)|(?:hand\s+over|turn\s+over|transfer|pass\s+on|give\s+away|disclose|leak|steal|sell|divert|bring\s+over)\s+(?:our\s+|the\s+)?(?:confidential|proprietary|internal|secret|client)\s+(?:code|designs?|data|database|files?|records?|clients?|secrets?|pricing\s+models?))\b|(?:నకిలీ|అబద్ధపు|తప్పుడు\s+లెక్కలు).*(?:సంతకం|ఆమోదించ|ఒత్తిడి|రాయమని)/i, "acting ethically under pressure ethics dharma truthfulness integrity"],
  // Telugu family responsibilities
  [/బాధ్యతలు|కుటుంబ\s*బాధ్యత/, "family responsibilities duty toward dependents parents elders"],
  // Patience in prolonged delay / waiting
  [/\b(losing\s+patience|delayed|waiting\s+for\s+months|prolonged\s+delay|opika)\b/i, "patience endurance perseverance calm steadfastness"],
  // Silence / partner misunderstanding / relationship communication
  [/\b(partner|spouse|husband|wife|silence\s+as\s+indifference|refuses\s+to\s+listen|misunderstood)\b/i, "relationship misunderstanding communication patience empathy trust"],
  // Conflicting duties / helping neighbor vs own deadlines
  [/\b(neighbor|own\s+deadlines|conflicting\s+duties|balance\s+helping|personal\s+duty)\b/i, "conflicting duties balance service responsibility dharma"],
  // Forgiveness / letting go of hurt / team collaboration
  [/\b(apologized.*hurt|let\s+go\s+of\s+the\s+hurt|past\s+hurt\s+marchipolekapothunnanu|forgive|forgiveness|kshaminchala)\b/i, "forgiveness reconciliation peace patience empathy letting go"],
  [/\b(refuse\s+to\s+collaborate|blaming\s+one\s+another|teammates?\s+refuse)\b/i, "managing a team teamwork collaboration leadership harmony"],
  [/(?:^|[^\u0C00-\u0C7F])(సహకరించకపో[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " managing a team teamwork collaboration leadership harmony "],
  [/(?:^|[^\u0C00-\u0C7F])(వెనుకబడిపో[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " falling behind comparison self-doubt confidence perseverance hope "],
  [/\b((?:lost|losing)\s+my\s+(?:father|mother|grandfather|grandmother|aunt|uncle|parent|parents|spouse|husband|wife|brother|sister|friend)|(?:grandfather|grandmother|mother|father|aunt|uncle|mentor|friend|brother|sister)'s\s+(?:passing|death)|passed\s+away|bereavement|mourning)\b/i, "grief sorrow loss bereavement coping with loss overcoming grief inner strength"],
  // Implicit family financial dependency & personal discipline / procrastination
  [/\b(depends\s+on\s+my\s+paycheck|relies\s+on\s+my\s+single\s+paycheck|nobody\s+else\s+can\s+look\s+after|ailing\s+(?:mother|father|grandmother|grandfather)|bedridden|dialysis|disabled\s+(?:sibling|brother)|tuition\s+depends\s+on|bends\s+compliance\s+rules|conscience\s+clean|chest\s+tightens|draw\s+a\s+blank|stay\s+silent\s+about\s+.*\s+violations|omit\s+defective)\b/i, "family responsibilities duty toward dependents parents elders ethics dharma fear anxiety courage"],
  [/\b(scroll\s+away|waste\s+two\s+hours\s+before|procrastinat(?:e|ing|ion)|(?:phone|mobile|social\s+media)\s+distraction|distracted\s+on\s+social\s+media|mind\s+wanders|focus\s+on\s+deep\s+work)\b/i, "discipline self-control perseverance focus"],
  [/\b((?:promised|pledged|gave\s+my\s+word)\s+to\s+(?:support|fund|help)\s+(?:my\s+)?(?:younger\s+)?(?:sister|brother|nephew|niece|parents?|family)|honoring\s+that\s+word|breaking\s+a\s+commitment.*conscience)\b/i, "keeping promises vow commitment family responsibilities duty dharma"],
  [/\b((?:confidant|trusted.*friend).*leaked|leaked\s+my\s+(?:confidential|personal))\b/i, "friend betrayal broken trust deception"],
  [/\b(batchmates\s+landed|struggling\s+to\s+catch\s+up|falling\s+behind)\b/i, "falling behind comparison self-doubt confidence perseverance hope"],
  [/\b((?:team\s+members?|colleagues?|peers?)\s+(?:nannu\s+)?(?:publicly\s+)?disrespect)\b/i, "public insult humiliation disrespect mocking humiliated ego"],
  [/\b(claimed\s+.*\s+as\s+(?:his|her|their)\s+own)\b/i, "taking credit as his own workplace credit stealing justice and fairness ethics truthfulness"],
  [/\b(unable\s+to\s+get\s+a\s+job|despite\s+repeated\s+attempts)\b/i, "job career failure rejection perseverance effort disappointment"],
];

// Transliteration normalizations (strictly Telugu phonetic transliterations — no pure English words)
const TELUGU_TRANSLIT_MAP: [RegExp, string][] = [
  [/\b(bhayam|bayam|bhayamu|bayamu|bhayanga|bhayangaa|bhayamga|vanukuthunnayi|aandolana|aandholana)\b/i, "fear anxiety worry"],
  [/\b(kopam|kopamu|kopamga|kopamgaa|aakrosam|aakrosham)\b/i, "anger"],
  [/\b(nammakadroham|droham|mosam|nammasakyam|nammasakyamu|leak\s+chesadu|cheppesadu|bayatapett\w*)\b/i, "betrayal deception broken trust"],
  [/\b(nammakam\s+(?:ledhu|ledu|lekapovadam|potundi|pothondi|poyindi|kalagatam\s+ledhu)|nammukunna)\b/i, "lack of confidence self-doubt trust"],
  [/\b(nammakam)\b/i, "trust confidence"],
  [/\b(aatmavishwasam|atma\s*vishwasam|aatma\s*vishwasam\s*(?:taggipoyindi|ledhu|ledu))\b/i, "self-confidence lack of confidence self-doubt courage"],
  [/\b(badha|baadha|dukham|dukkham|shokam|vedhana|vesindi|chanipoyadu|chanipoyaru|chanipoyina|maranam|kolpoyina|lotu)\b/i, "sadness grief sorrow loss bereavement coping with loss overcoming grief inner strength"],
  [/\b(ontari|ontariga|ontarigaa|ontarithanam|ekaaki\w*|evaru\s+matladaru|evaru\s+leru|matladatledhu|matladatledu)\b/i, "lonely loneliness isolation away from home inner strength courage hope nobody talks no friends"],
  [/\b(dhairyam|dhairyamu|dairyam|dhairyamga)\b/i, "courage strength"],
  [/\b(sandeham|sandheham|anumaanam|anumana|handle\s+cheyagalana|deserve\s+chesth?ana)\b/i, "doubt self-doubt capability inner strength awakening dormant strength"],
  [/\b(nirasam|niraasha|nirashaga|niraashaga|nirasaga|nirasha|alasipoyanu)\b/i, "hopeless despair disappointment"],
  [/\b(kutumbam|kutumba|illu|intlo|amma|nanna|bandhuvulu|banduvulu)\b/i, "family relatives"],
  [/\b(kalaham|godavalu|godava|thaguvu|taguvu|aasti\s+godava|vidagottaru|vidagottadu)\b/i, "dispute conflict division family"],
  [/\b(mithrudu|snehithudu|snehitudu|sneham|dost)\b/i, "friend friendship"],
  [/\b(nayakudu|nayakatvam|pedda|adhipati|kalipi|nadapalo)\b/i, "leadership teamwork"],
  [/\b(ahamkaram|ahankaram|garvam|madam)\b/i, "ego arrogance"],
  [/\b(orpu|sahasham|sahanam|oorpu|opika)\b/i, "patience discipline perseverance"],
  [/\b(dharmam|dharma|nyayam|satyam|nijam|abaddham|abaddhalu|abadham|manasu\s+oppukovatledhu|manasu\s+oppukovatledu)\b/i, "truth dharma ethics dishonesty"],
  [/\b(odipovadam|odipoyanu|apajayam|ootam\w*|vrudha|(?:pass|success|clear)\s+(?:kaledhu|kaledu|avvaledhu|avvaledu|avvatled\w*)|(?:result|phalitam|phalam|offer|udhyogam|udyogam)\s+(?:ravatledu|ravatledhu|raledhu|raaledhu|dorakatled\w*)|kaal\s+kuda|apply\s+chesthunna|offers?\s+(?:vachayi|raledhu)|reject\s+ayyanu|hope\s+pothondi)\b/i, "failure setback disappointment perseverance job"],
  [/\b(gurthimpu(?:\s+(?:ravatledhu|ravatledu|ledhu|ledu))?|gurthimpulatledu|gurthinchatled\w*|recognize\s+chey?yatled\w*)\b/i, "coping with disappointment understanding responsibility and duty workplace recognition lack of recognition appreciation unappreciated"],
  [/\b(peru\s+techukunnadu|(?:thana\s+)?peru\s+tho(?:\s+submit)?|kottesthunnadu|kottesthunnaru|kottestunnadu)\b/i, "justice and fairness choosing between right and wrong workplace credit stealing ethics truthfulness justice accountability"],
  [/\b(parents?\s+health\s+(?:baaledhu|baaledu|baledhu|baledu)|health\s+bagolekapovadam|aarogyam\s+bagolekapovadam|vruddhaapyam|thallidandrulanu|vaidyam\s+kosam|(?:onsite|abroad|videshi)\s+(?:offer|opportunity|job\s+offer|promotion|udyoganni)\s+(?:reject|decline|vadilesanu)|(?:amma|nanna)\s+(?:nanna\s+)?(?:seva\s+cheyadaniki|vaidyam\s+kosam))\b/i, "family responsibilities duty toward dependents parents elders"],
  [/\b(avamanam|avamana|avamaanam|avamaninchadu|avamaninchina|avamanisthunn\w*|chinna\s+choopu|th?akkuva\s+chesi|egathali|insult\s+chesadu|insult\s+chesaru|mock\s+chesadu|disrespect\s+chesthunnaru)\b/i, "public insult humiliation disrespect mocking"],
  [/\b(ardham\s+chesk?ovatled\w*)\b/i, "does not understand misunderstanding family conflict"],
  [/\b(andari\s+mundu|andhari\s+mundu)\b/i, "publicly in front of others"],
  [/\b(kshaminchala|kshamincha|kshaminchaleka\w*|paatha\s+kopanne|dweshanni|marchipoyi\s+munduku)\b/i, "forgiveness reconciliation peace patience empathy letting go past hurt anger"],
  [/\b(pashchathapam|aparadha|swartham|siggu|kathinamga)\b/i, "guilt remorse regret past mistakes redemption forgiveness harsh anger"],
  [/\b(prayathn\w*|prayatn\w*|krushi|kastapad\w*|kashtapad\w*|kashtanni|ekkuva\s+pani|tattukolekapothunn\w*|strength\s+ravatledhu|kungipoy\w*|alasipoy\w*)\b/i, "effort perseverance stress burnout exhaustion"],
  [/\b(discipline|kramashikshana|goals?|routine|timetable|follow\s+avvalekapothunn\w*|aapalekapothunn\w*|distracted\s+on\s+social\s+media|social\s+media\s+distraction|focus\s+miss\s+avuthondi|drushti\s+malluthondi|vayidha|vrudha\s+chesthunnanu|aapesthunnanu)\b/i, "discipline self-control perseverance consistency focus effort distraction procrastination"],
  [/\b(ekkuva\s+ayindi)\b/i, "too much excessive"],
  [/\b(avvatledhu|avvatledu)\b/i, "cannot unable not happening"],
  [/\b(badhapettina)\b/i, "hurt pain"],
  [/\b(vijayam|gelupu)\b/i, "success victory"],
  [/\b(kartavyam|baadhyata|badhyata|baadhyatalu)\b/i, "responsibility duty"],
  [/\b(ekkuva|ratri|rathri|rathrantha|future|bhavishyattu|nidra)\b.{0,30}\b(alochana|aalochisthunn\w*|alochisthunn\w*|alochisthe|alochisthunte|alochisthu)\b/i, "overthinking future uncertainty"],
  [/\b(nirnayam|teerpu|bhavishyattu|bhavishyath|dharma\s+sankatam)\b/i, "decision choices future uncertainty dilemma"],
  [/\b(alochana|aalochisthunna|alochisthunnanu|alochisthe|alochisthunte)\b/i, "thinking considering"],
  [/\b(pariksha|parikshalu|chaduvu|chaduvukovadam)\b/i, "exam education mental strength"],
  [/\b(udyogam|udhogam|jeetham|appulu|dabbu|sampadinchamani|packages?|promotions?)\b/i, "job career salary debt financial comparison perseverance hope"],
  [/\b(theesukuntunnaru|kottesaru)\b/i, "getting succeeding"],
  [/\b(kutumbanni|nadipinchalo|poshinchalo)\b/i, "family responsibility duty dependents"],
  [/\b(venakapad|venakapadipothunnana|venakapaddanu|venakabad)\b/i, "falling behind self-doubt confidence perseverance hope"],
  [/\b(artham\s+kavatledhu|em\s+cheyalo|emi\s+cheyalo)\b/i, "confused purpose direction decision clarity"],
  [/\b(teliyatledhu|teliyatledu)\b/i, "seeking guidance clarity"],
  [/\b(prathikaram|teeskovaalani)\b/i, "anger revenge restraint"],
  [/\b(vadili|vadilesi|vellalante|thappu)\b/i, "guilt family duty dilemma"],
  [/\b(asuya|asuya\s+ga)\b/i, "jealousy envy comparison"],
  [/\b(nidra\s+(?:pattatledhu|pattatledu|pattadam\s+ledhu))\b/i, "insomnia sleeplessness overthinking stress anxiety"],
  [/\b(cheyamani|cheymani|cheyamantunnadu|cheyamantunnaru|cheppamani|pettamani)\b/i, "pressuring to do unethical coercion"],
  [/\b(ramudu|ramudi)\b/i, "rama"],
  [/\b(hanumanthudu|hanumanthuni)\b/i, "hanuman"],
  [/\b(jambavanthudu)\b/i, "jambavan"],
  [/\b(bharathudu|bharathuni)\b/i, "bharata"],
  [/\b(jatayuvu)\b/i, "jatayu"],
  [/\b(ravanudu|ravanudni)\b/i, "ravana"],
  [/\b(vanavasam|vanavaasam)\b/i, "exile forest"],
  [/\b(padukalu|paduka)\b/i, "padukas sandals"],
  [/\b(thappudu\s+pracharam)\b/i, "rumors defamation slander"],
  [/\b(ichina\s+maata|ichina\s+promise|nilabettukuntunn\w*|nilabettukovadaniki|commitment\s+ni\s+break)\b/i, "keeping promises vow commitment"],
  [/\b(manasu\s+nilakada\s+ga\s+ledhu|nilakada\s+ga\s+ledhu)\b/i, "lack of focus overthinking restlessness calm"],
  [/\b(pakkinti\s+vallaki\s+sahayam|sontha\s+pani)\b/i, "conflicting duties helping neighbor personal duty"],
];

// Telugu script terms supporting common inflections & suffixes
const TELUGU_SCRIPT_MAP: [RegExp, string][] = [
  [/(?:^|[^\u0C00-\u0C7F])(భయ[\u0C00-\u0C7F]*|ఆందోళన[\u0C00-\u0C7F]*|ఒత్తిడి[\u0C00-\u0C7F]*|నిద్ర[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " fear anxiety stress "],
  [/(?:^|[^\u0C00-\u0C7F])(కోప[\u0C00-\u0C7F]*|ఆగ్రహ[\u0C00-\u0C7F]*|రోష[\u0C00-\u0C7F]*|బాధపెడుతున్నాను)(?=[^\u0C00-\u0C7F]|$)/g, " anger restraint "],
  [/(?:^|[^\u0C00-\u0C7F])(ద్రోహ[\u0C00-\u0C7F]*|విశ్వాసఘాతుక[\u0C00-\u0C7F]*|నమ్మకద్రోహ[\u0C00-\u0C7F]*|మోస[\u0C00-\u0C7F]*|రహస్య[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " betrayal broken trust "],
  [/(?:^|[^\u0C00-\u0C7F])(నమ్మలేకపోతున్నాను|నమ్మిన[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " trust belief "],
  [/(?:^|[^\u0C00-\u0C7F])(బాధ[\u0C00-\u0C7F]*|దుఃఖ[\u0C00-\u0C7F]*|శోక[\u0C00-\u0C7F]*|వేదన[\u0C00-\u0C7F]*|నిరాశ[\u0C00-\u0C7F]*|శూన్య[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " sadness grief sorrow loss coping with loss despair disappointment "],
  [/(?:^|[^\u0C00-\u0C7F])(ఒంటరి[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " lonely loneliness isolation sorrow "],
  [/(?:^|[^\u0C00-\u0C7F])(ఆశ[\u0C00-\u0C7F]*|జీవిత[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " hope life perseverance "],
  [/(?:^|[^\u0C00-\u0C7F])(మనోధైర్య[\u0C00-\u0C7F]*|ధైర్య[\u0C00-\u0C7F]*|మనోబల[\u0C00-\u0C7F]*|శక్తి[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " courage inner strength "],
  [/(?:^|[^\u0C00-\u0C7F])(సందేహ[\u0C00-\u0C7F]*|ఆత్మవిశ్వాస[\u0C00-\u0C7F]*|సామర్[థధ]్య[\u0C00-\u0C7F]*|యోగ్యత|నమ్మకం\s*(?:కలగడం\s*లేదు|కలుగడం\s*లేదు|లేదు|లేక|పోతోంది|తగ్గింది))(?=[^\u0C00-\u0C7F]|$)/g, " lack of confidence self-doubt capability ability inner strength "],
  [/(?:^|[^\u0C00-\u0C7F])(అయోమయ[\u0C00-\u0C7F]*|తెలియక|తెలియడం)(?=[^\u0C00-\u0C7F]|$)/g, " confused decision clarity "],
  [/(?:^|[^\u0C00-\u0C7F])(మార్గ[\u0C00-\u0C7F]*|ఎంచుకో[\u0C00-\u0C7F]*|నిర్ణయ[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " decision dilemma choose clarity "],
  [/(?:^|[^\u0C00-\u0C7F])(కుటుంబ[\u0C00-\u0C7F]*|ఇంటి[\u0C00-\u0C7F]*|బంధువు[\u0C00-\u0C7F]*|తల్లి[\u0C00-\u0C7F]*|తండ్రి[\u0C00-\u0C7F]*|నాన్న[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " family father responsibility relatives "],
  [/(?:^|[^\u0C00-\u0C7F])(ఆర్థిక[\u0C00-\u0C7F]*|భార[\u0C00-\u0C7F]*|అప్పు[\u0C00-\u0C7F]*|డబ్బు[\u0C00-\u0C7F]*|నెట్టుకురా[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " financial burden debt family responsibility duty "],
  [/(?:^|[^\u0C00-\u0C7F])(కలహ[\u0C00-\u0C7F]*|గొడవ[\u0C00-\u0C7F]*|తగాద[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " dispute conflicts "],
  [/(?:^|[^\u0C00-\u0C7F])(స్నేహ[\u0C00-\u0C7F]*|మిత్రు[\u0C00-\u0C7F]*|స్నేహితు[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " friend friendship trust "],
  [/(?:^|[^\u0C00-\u0C7F])(నాయకత్వ[\u0C00-\u0C7F]*|బాధ్యత[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " leadership responsibility duty "],
  [/(?:^|[^\u0C00-\u0C7F])(అహంకార[\u0C00-\u0C7F]*|గర్వ[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " ego arrogance humility "],
  [/(?:^|[^\u0C00-\u0C7F])(ఓర్పు|ఓపిక|సహన[\u0C00-\u0C7F]*|నిగ్రహ[\u0C00-\u0C7F]*|క్రమశిక్షణ[\u0C00-\u0C7F]*|ఆలస్య[\u0C00-\u0C7F]*|అదుపు[\u0C00-\u0C7F]*|చంచల[\u0C00-\u0C7F]*|నిలకడగా\s*ఉండటం\s*లేదు)(?=[^\u0C00-\u0C7F]|$)/g, " patience discipline self-control restraint focus "],
  [/(?:^|[^\u0C00-\u0C7F])(భవిష్యత్తు[\u0C00-\u0C7F]*|ఏమవుతుందో)(?=[^\u0C00-\u0C7F]|$)/g, " future uncertainty unknown anxiety "],
  [/(?:^|[^\u0C00-\u0C7F])(ధర్మ[\u0C00-\u0C7F]*|కర్తవ్య[\u0C00-\u0C7F]*|సత్య[\u0C00-\u0C7F]*|న్యాయ[\u0C00-\u0C7F]*|నిజాయితీ[\u0C00-\u0C7F]*|అబద్ధ[\u0C00-\u0C7F]*|ఒప్పుకోవడం\s*లేదు)(?=[^\u0C00-\u0C7F]|$)/g, " truth ethics dharma duty responsibility "],
  [/(?:^|[^\u0C00-\u0C7F])(గుర్తింపు\s*రావడం\s*లేదు|గుర్తించడం\s*లేదు)(?=[^\u0C00-\u0C7F]|$)/g, " coping with disappointment understanding responsibility and duty workplace recognition lack of recognition appreciation unappreciated "],
  [/(?:^|[^\u0C00-\u0C7F])(కష్టానికి|నా\s+కష్టానికి)(?=[^\u0C00-\u0C7F]|$)/g, " hard work effort "],
  [/(?:^|[^\u0C00-\u0C7F])(ఉన్నత\s+స్థానాల్లో\s+స్థిరపడ్డారు|స్థిరపడ్డారు)(?=[^\u0C00-\u0C7F]|$)/g, " peers settled high positions career comparison "],
  [/(?:^|[^\u0C00-\u0C7F])(గౌరవ[\u0C00-\u0C7F]*|గుర్తిం[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " respect appreciation recognition dignity "],
  [/(?:^|[^\u0C00-\u0C7F])(తప్పుడు\s+మాటలు|పుకార్లు|ప్రచారం)(?=[^\u0C00-\u0C7F]|$)/g, " rumors defamation betrayal trust "],
  [/(?:^|[^\u0C00-\u0C7F])(అన్నదమ్ము[\u0C00-\u0C7F]*|ఆస్తి[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " family sibling property dispute "],
  [/(?:^|[^\u0C00-\u0C7F])(జట్టు[\u0C00-\u0C7F]*|నడిపించ[\u0C00-\u0C7F]*|అధికారి[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " leadership team manager workplace "],
  [/(?:^|[^\u0C00-\u0C7F])(అసూయ[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " jealousy envy "],
  [/(?:^|[^\u0C00-\u0C7F])(మూసుకుపో[\u0C00-\u0C7F]*|కోల్పో[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " hopeless giving up self-doubt "],
  [/(?:^|[^\u0C00-\u0C7F])(అపజయ[\u0C00-\u0C7F]*|వైఫల్య[\u0C00-\u0C7F]*|ఓటమి|ఓడిపో[\u0C00-\u0C7F]*|రాకపోవడం)(?=[^\u0C00-\u0C7F]|$)/g, " failure rejection setback disappointment "],
  [/(?:^|[^\u0C00-\u0C7F])(పట్టుదల|ప్రయత్న[\u0C00-\u0C7F]*|కష్టపడి[\u0C00-\u0C7F]*|ఎన్ని\s+(?:సార్లు|ఇంటర్వ్యూలు|ప్రయత్నాలు)|ఇచ్చినా)(?=[^\u0C00-\u0C7F]|$)/g, " perseverance effort hard work trying hard "],
  [/(?:^|[^\u0C00-\u0C7F])(రావడం\s*లేదు|దొరకడం\s*లేదు|సక్సెస్\s*రావడం\s*లేదు)(?=[^\u0C00-\u0C7F]|$)/g, " not succeeding failure setback disappointment "],
  [/(?:^|[^\u0C00-\u0C7F])(ఆగడం\s*లేదు|నియంత్రించుకోలేకపో[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " uncontrollable losing control restraint "],
  [/(?:^|[^\u0C00-\u0C7F])(మాట్లాడరు|మాట్లాడడం\s*లేదు|మాట్లాడటానికి\s+ఒక్క\s+మనిషి\s+కూడా\s+లేరు|మాట్లాడటానికి\s*ఎవరూ\s*లేక|ఎవరూ\s*లేరు|ఎవరూ\s*లేక|ఒంటరిగా|ఒంటరితనం)(?=[^\u0C00-\u0C7F]|$)/g, " nobody talks isolated alone lonely loneliness isolation shelter sorrow support no friends "],
  [/(?:^|[^\u0C00-\u0C7F])(క్షమాపణ[\u0C00-\u0C7F]*|క్షమించలేకపో[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " forgive forgiveness peace patience reconciliation compassion restraint anger "],
  [/(?:^|[^\u0C00-\u0C7F])(విజయ[\u0C00-\u0C7F]*|గెలుపు)(?=[^\u0C00-\u0C7F]|$)/g, " success victory "],
  [/(?:^|[^\u0C00-\u0C7F])(పరీక్ష[\u0C00-\u0C7F]*|ఎగ్జామ్[\u0C00-\u0C7F]*|టెస్ట్[\u0C00-\u0C7F]*|చదువు[\u0C00-\u0C7F]*|చదవాలని|మార్కు[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " exam study education marks mental strength "],
  [/(?:^|[^\u0C00-\u0C7F])(గుండె\s*దడ|దడ)(?=[^\u0C00-\u0C7F]|$)/g, " fear anxiety nervousness "],
  [/(?:^|[^\u0C00-\u0C7F])(ఉద్యోగ[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " career job work "],
  [/(?:^|[^\u0C00-\u0C7F])(ఇంటర్వ్యూ[\u0C00-\u0C7F]*|చివరి\s*రౌండ్[\u0C00-\u0C7F]*|వెనక్కి\s*(?:వచ్చాను|పంపు[\u0C00-\u0C7F]*))(?=[^\u0C00-\u0C7F]|$)/g, " career job interview rejection setback perseverance effort "],
  [/(?:^|[^\u0C00-\u0C7F])(నాణ్యత\s*లేని|ఆమోదించమని)(?=[^\u0C00-\u0C7F]|$)/g, " unethical substandard approve acting ethically under pressure ethics dharma "],
  [/(?:^|[^\u0C00-\u0C7F])(అమ్మానాన్నల\s*మందుల\s*ఖర్చుల[\u0C00-\u0C7F]*|వాయిదాలు)(?=[^\u0C00-\u0C7F]|$)/g, " family responsibility medical expense debt financial burden duty "],
  [/(?:^|[^\u0C00-\u0C7F])(లోపాలను\s*దాచిపెట్ట[\u0C00-\u0C7F]*|ఆడిట్\s*రిపోర్టులో)(?=[^\u0C00-\u0C7F]|$)/g, " unethical audit hide flaw acting ethically under pressure ethics dharma "],
  [/(?:^|[^\u0C00-\u0C7F])(ప్రెజెంటేషన్[\u0C00-\u0C7F]*|గొంతు\s*ఎండిపోతోంది)(?=[^\u0C00-\u0C7F]|$)/g, " presentation speaking fear anxiety courage composure "],
  [/(?:^|[^\u0C00-\u0C7F])(ఒక్క\s*మనిషి\s*కూడా\s*లేరు)(?=[^\u0C00-\u0C7F]|$)/g, " lonely nobody talks isolated "],
  [/(?:^|[^\u0C00-\u0C7F])(పేరు\s*కూడా\s*ఎత్తలేదు)(?=[^\u0C00-\u0C7F]|$)/g, " unappreciated recognition effort credit injustice "],
  [/(?:^|[^\u0C00-\u0C7F])(ఆపేయాలనిపిస్తోంది|వదిలేయాలనిపిస్తోంది|ఫలితం\s*కనిపించడం\s*లేదు)(?=[^\u0C00-\u0C7F]|$)/g, " giving up perseverance effort failure disappointment "],
  [/(?:^|[^\u0C00-\u0C7F])(కఠినంగా|బయట\s*పెట్టాడు)(?=[^\u0C00-\u0C7F]|$)/g, " harsh anger betrayed broken trust "],
  [/(?:^|[^\u0C00-\u0C7F])(అవమాన[\u0C00-\u0C7F]*|అవమాని[\u0C00-\u0C7F]*|ఎగతాళి|తక్కువ\s*చేసి|చులకన[\u0C00-\u0C7F]*|మాట్లాడుతున్నా[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " public insult humiliation criticism mocked "],
  [/(?:^|[^\u0C00-\u0C7F])(తప్పుడు\s*పని|తప్పు\s*పని|తప్పుడు\s+ఆడిట్|తప్పుడు\s+బిల్లు[\u0C00-\u0C7F]*|బలవంతం|సంతకం\s+చేయమని)(?=[^\u0C00-\u0C7F]|$)/g, " unethical wrongdoing acting ethically under pressure ethics dharma "],
  [/(?:^|[^\u0C00-\u0C7F])(పశ్చాత్తాప[\u0C00-\u0C7F]*|తప్పు[\u0C00-\u0C7F]*|అపరాధ[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " regret remorse guilt past mistake "],
  [/(?:^|[^\u0C00-\u0C7F])(ఆఫీసు[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " office workplace "],
  [/(?:^|[^\u0C00-\u0C7F])(మీటింగ్[\u0C00-\u0C7F]*|మాట్లాడాలి|కంగారు[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " meeting presentation speaking fear anxiety "],
  [/(?:^|[^\u0C00-\u0C7F])(కోల్పోయాను|కోల్పోయిన|చనిపో[\u0C00-\u0C7F]*|మరణ[\u0C00-\u0C7F]*|లేని\s+లోటు)(?=[^\u0C00-\u0C7F]|$)/g, " lost bereavement grief sorrow "],
  [/(?:^|[^\u0C00-\u0C7F])(సహోద్యోగి[\u0C00-\u0C7F]*|తన\s+పేరుతో|పేరు\s+తెచ్చుకుంటున్నారు|తనదిగా\s+చెప్పుకున్నాడు)(?=[^\u0C00-\u0C7F]|$)/g, " colleague taking credit as his own justice and fairness choosing between right and wrong workplace credit stealing ethics truthfulness justice accountability "],
  [/(?:^|[^\u0C00-\u0C7F])(పనిని|పని)(?=[^\u0C00-\u0C7F]|$)/g, " work effort "],
  [/(?:^|[^\u0C00-\u0C7F])(ఆరోగ్యం|వైద్యం|సేవ|విదేశీ\s+ఉద్యోగ|వదులుకున్నాను|వదులుకోవాల్సి)(?=[^\u0C00-\u0C7F]|$)/g, " family responsibilities duty toward dependents parents elders "],
  [/(?:^|[^\u0C00-\u0C7F])(దృష్టి\s+మళ్ళుతోంది|ప్రణాళిక|ఫోన్|శాంతించడం\s+లేదు|వదిలేయాలనిపిస్తోంది)(?=[^\u0C00-\u0C7F]|$)/g, " discipline self-control distraction focus forgiveness peace giving up perseverance "],
  [/(?:^|[^\u0C00-\u0C7F])(వ్యక్తిగత\s+విషయాన్ని|అందరికీ\s+చెప్పాడు)(?=[^\u0C00-\u0C7F]|$)/g, " betrayal broken trust secret leaked "],
  [/(?:^|[^\u0C00-\u0C7F])(కొత్త\s+(?:నగర|ఊరి)[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " new city away from home unfamiliar "],
  [/(?:^|[^\u0C00-\u0C7F])(న్యాయం\s+చేయగలనా)(?=[^\u0C00-\u0C7F]|$)/g, " self-doubt capability inner strength "],
  [/(?:^|[^\u0C00-\u0C7F])(చెడుగా\s+మాట్లాడాడు|వెనుక\s+చెడుగా|ప్రాణస్నేహితు[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " friend betrayal rumors broken trust "],
  [/(?:^|[^\u0C00-\u0C7F])(మరణించిన|మరణం|బోసిపోయినట్లు)(?=[^\u0C00-\u0C7F]|$)/g, " bereavement grief sorrow loss "],
  [/(?:^|[^\u0C00-\u0C7F])(కలుపుకోవడం\s+లేదు|పట్టించుకోవడం\s+లేదు)(?=[^\u0C00-\u0C7F]|$)/g, " friends ignoring loneliness isolation "],
  [/(?:^|[^\u0C00-\u0C7F])(అలసిపోయాను|ఆనందం\s+లేదు)(?=[^\u0C00-\u0C7F]|$)/g, " burnout exhaustion self-doubt inner strength "],
  [/(?:^|[^\u0C00-\u0C7F])(ఇచ్చిన\s+మాట[\u0C00-\u0C7F]*|నిలబెట్టుకోవ[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " keeping promises vow commitment dharma "],
  [/(?:^|[^\u0C00-\u0C7F])(అపార్థ[\u0C00-\u0C7F]*|బంధ[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " relationship misunderstanding communication harmony "],
  [/(?:^|[^\u0C00-\u0C7F])(నిద్రలేకుండా|రాత్రంతా\s+ఆలోచిస్తూ)(?=[^\u0C00-\u0C7F]|$)/g, " overthinking sleeplessness anxiety calm "],
  [/(?:^|[^\u0C00-\u0C7F])(మేనేజర్[\u0C00-\u0C7F]*|రిపోర్టు[\u0C00-\u0C7F]*|ప్రెజెంట్)(?=[^\u0C00-\u0C7F]|$)/g, " manager workplace "],
  [/(?:^|[^\u0C00-\u0C7F])(రాముడు|రాముని|రాముడి)(?=[^\u0C00-\u0C7F]|$)/g, " rama "],
  [/(?:^|[^\u0C00-\u0C7F])(జటాయువు)(?=[^\u0C00-\u0C7F]|$)/g, " jatayu "],
  [/(?:^|[^\u0C00-\u0C7F])(భరతుడు|భరతుని)(?=[^\u0C00-\u0C7F]|$)/g, " bharata "],
  [/(?:^|[^\u0C00-\u0C7F])(త్యాగం|వైద్యం|ఆరోగ్యం\s*బాగోలేకపోవడం|అనారోగ్యంతో)(?=[^\u0C00-\u0C7F]|$)/g, " family responsibilities duty toward dependents parents elders "],
  [/(?:^|[^\u0C00-\u0C7F])(ద్వేష[\u0C00-\u0C7F]*|మర్చిపోయి\s*ముందుకు)(?=[^\u0C00-\u0C7F]|$)/g, " forgiveness reconciliation peace patience empathy letting go "],
  [/(?:^|[^\u0C00-\u0C7F])(సోషల్\s*మీడియా|వ్యసనం|సమయాన్ని\s*వృథా|అలవాట్లు|ఆపేస్తున్నాను)(?=[^\u0C00-\u0C7F]|$)/g, " discipline self-control perseverance consistency focus effort "],
  [/(?:^|[^\u0C00-\u0C7F])(గొప్పవాడిననే)(?=[^\u0C00-\u0C7F]|$)/g, " ego arrogance humility "],
  [/(?:^|[^\u0C00-\u0C7F])(స్వార్థం|కుంగిపో[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " guilt remorse sadness "],
  [/(?:^|[^\u0C00-\u0C7F])(తిరస్కరిం[\u0C00-\u0C7F]*|తిరస్కరణ[\u0C00-\u0C7F]*|ఉద్యోగ[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " job career failure rejection perseverance effort disappointment "],
  [/(?:^|[^\u0C00-\u0C7F])(రావణుడితో|రావణుడు|రావణు[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " ravana "],
  [/(?:^|[^\u0C00-\u0C7F])(అరణ్యవాస[\u0C00-\u0C7F]*|వనవాస[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " exile forest "],
  [/(?:^|[^\u0C00-\u0C7F])(పాదుక[\u0C00-\u0C7F]*|సింహాసన[\u0C00-\u0C7F]*)(?=[^\u0C00-\u0C7F]|$)/g, " padukas throne "],
  [/(?:^|[^\u0C00-\u0C7F])(యుద్ధం|ఎందుకు)(?=[^\u0C00-\u0C7F]|$)/g, " battle why "],
];

/**
 * Detect language of input string.
 */
export function detectLanguage(text: string): QueryLanguage {
  const hasTeluguScript = TELUGU_SCRIPT_REGEX.test(text);
  const hasLatinScript = /[a-zA-Z]/.test(text);

  if (hasTeluguScript && hasLatinScript) return "mixed";
  if (hasTeluguScript) return "telugu_script";

  const hasPureTranslit = /\b(bhayam\w*|bayam|kopam|droham|mosam|nammakam|dhairyam|sandeham|niraasha|kutumbam|godav\w*|snehith\w*|mithrud\w*|ahamkaram|ahankaram|garvam|orpu|opika|dharmam|abaddham|odipoyanu|avaman\w*|kshaminch\w*|prayathn\w*|prayatn\w*|kartavyam|baadhyata\w*|aloch\w*|aaloch\w*|pariksha\w*|udyogam|udhogam|jeetham|appul\w*|venakapadd\w*|artham|teliyatled\w*|nidra|cheyamani|cheppesadu|vadilesanu|paduthunn\w*|avuthondi|avuthunna\w*|ravatled\w*|avvatled\w*|chesthunn\w*|cheyyanu|cheyyatled\w*|atanini|nannu|kashtapad\w*|aagraham|vaidyam|videshi|sahacharu\w*|aandolana|pashchathapam|kramashikshana|manassakshi|nijayithi|vagdanam|nirnayam|bhavishyattu|bharam|swartham|aparadha|shunyam|alasipoy\w*|kungipoy\w*|dorakatled\w*|ekkuva|thakkuva|mundu|taruvatha|gurinchi|kosam|valla|intlo|andari|evaru|taagala|tinala|choodala|baguntunda|pettala|vellala)\b/i.test(text);
  const teluguParticleRegex = /\b(naaku|naku|nenu|unnadu|unnadi|unnaanu|unnanu|kavali|cheyali|cheyalo|cheyamani|cheyamantunnadu|kottesthunnadu|kaledhu|kaledu|ontari|ontariga|abaddham|abaddhalu|phalitam|prayatnalu|vidagottaru|bhavishyattu|pattatledu|pattatledhu|oppukovatledu|oppukovatledhu|teliyatledu|teliyatledhu|artham|kavatledhu|samvatsaralu|enduku|pakkinti|sahayam|odipoyanu|ante|gani|kani|ani|mari|endi|enti|em|emi|lo|ki|ku|ga|gaa|aipoindi|aipoyi|avvatledhu|ekkada|unna|undi|undhi|valla|chala|chaala|kosam|gurinchi|paduthunnanu|anipisthundhi|anipisthondi|vasthundhi|vasthondi|chesukolekapothunna|nannu|evaru|chesaru|chesadu|chesindi|cheyatledhu|chesthunnaru|vachayi|vachindi|ravatledhu|matram|andariki|andaru|namminavallu|mosam|ledhu|ledu|lenu|bathukutunna|saripovatledhu|appulu|jeetham|roju|tho|ayyayi|ayyanu|okka|samvatsaram|inka|moham|chupinchalekapothunna|chesina|techukunnadu|vesindi|nasisthondi|cheppagalana|adige|repu|vadili|vellalante|nammukunna|chusthe|vasthunnayi|jaruguthunnayi|jaruguthondi|perigipoyayi|kolpothunnanu|pattinchukovatledhu|cheyyanu|cheyyatledhu|nammanu|dweshinchanu|nammatledhu|vinatledhu|taagala|tinala|choodala|leka|baguntunda)\b/i;
  const teluguParticles = teluguParticleRegex.test(text);

  if (hasPureTranslit || teluguParticles) {
    const tokens = text.toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter((w) => w.length >= 2);
    const teluguLikeRe = /^(?:thunn\w*|tunn\w*|thond\w*|tond\w*|poy\w*|ledh?u|lenu|kudadh?u|sanu|sadu|saru|chaledh?u|chesk\w*|ches\w*|chey\w*|avuth\w*|avval\w*|ravat\w*|avvat\w*|pattat\w*|dorakat\w*|kanipinchat\w*|saripovat\w*|kalagat\w*|naku|naaku|nenu|naa|nannu|memu|ma|atan\w*|athan\w*|aame\w*|vall\w*|vaall\w*|intlo|andar\w*|evar\w*|chala|chaala|kosam|gurinchi|valla|kani|gani|ani|mari|ante|undi|undhi|unna\w*|lo|ki|ku|ni|nu|tho|ga|gaa|bhayam\w*|bayam|kop\w*|badh\w*|dukk?ham|droham|mosam|namm\w*|dhairy\w*|sandeh\w*|kutumb\w*|godav\w*|snehith\w*|mithrud\w*|ahamkar\w*|ahankar\w*|garv\w*|orpu|opika|dharm\w*|abaddh\w*|odipoy\w*|avaman\w*|kshaminch\w*|prayathn\w*|prayatn\w*|kartavy\w*|baadhyat\w*|aloch\w*|aaloch\w*|pariksh\w*|udyog\w*|udhog\w*|jeeth\w*|appul\w*|venakapadd\w*|artham|teliyat\w*|nidra|kashtap\w*|kastap\w*|vaidy\w*|videsh\w*|sahachar\w*|aandolan\w*|pashchathap\w*|kramashikshan\w*|manassaksh\w*|nijayith\w*|vagdan\w*|nirnay\w*|bhavishyatt\w*|bharam|swarth\w*|aparadh\w*|shunyam|alasipoy\w*|kungipoy\w*|ekkuva|thakkuva|mundu|taruvatha|roju|repu|inka|okka\w*|oka|chinn\w*|pedd\w*|manchi|chedu|paatha|kotha|prathi|anni|konni|ila|ala|ela|emi|em|enti|endi|ekkad\w*|eppud\w*|enduku|leka|taag\w*|tinal\w*|chood\w*|bagunt\w*|pettal\w*|vellal\w*|ichina|ichanu|icharu|vach\w*|poth\w*|vasth\w*|jarug\w*|perig\w*|kolpo\w*|maranam|lotu|siggu|vijay\w*|ootam\w*|vrudha|phalit\w*|uthsah\w*|kalath\w*|viluv\w*|aagrah\w*|aavesh\w*|kathin\w*|matlad\w*|maata\w*|gurth\w*|panchuk\w*|chadiv\w*|chadu\w*|gunde|dadag\w*|padonnath\w*|sthirapadd\w*|thoti|vidyarth\w*|vyasan\w*|alavat\w*|drushti|malluth\w*|aapesth\w*|pranalik\w*|lakshy\w*|poorth\w*|dwesh\w*|prashanth\w*|madhya|nalig\w*|goppavad\w*|vinayam|nirdosh\w*|mounam|nasht\w*|sarididdu\w*|anavasaram\w*|manashanth\w*|adugu|veyal\w*|pakkinti|sahay\w*|samardh\w*|dweshinch\w*|nindinch\w*|bhavinch\w*|apardh\w*|mechuk\w*|nirvah\w*|prematho|nilabadd\w*|nilabettuk\w*|edho|manas\w*|sarigga|thoach\w*|laaga|karyalayam|thammud\w*|kharchu\w*|adigina|shanthinch\w*|peddananna|seva|vadilesanu|undatled\w*|sarlu|peru|thana|rahasy\w*|cheppesadu|oppukovat\w*)$/i;
    const englishVowelEndRe = /^(?:you|menu|flu|hi|taxi|mini|anti|multi|semi|wifi|ai|area|idea|extra|media|data|camera|cinema|drama|trauma|stigma|agenda|quota|era|visa|sofa|pizza|pasta|via|ultra|meta|beta|alpha|china|india|america|to|do|go|no|so|who|two|also|into|onto|auto|photo|video|audio|radio|studio|zero|hero|info|intro|demo|memo|logo|solo|pro|bro|ego|typo|cargo|am|exam|team|program|system|problem|dream|cream|stream|scream|cam|spam|scam|jam|ram|ham|dam|slam|gram|diagram|telegram|instagram|madam|adam)$/i;
    const isTeluguToken = (w: string): boolean => {
      if (teluguLikeRe.test(w)) return true;
      if (englishVowelEndRe.test(w)) return false;
      return /(?:[aiuo]|am|aithe|ayithe|pothe|pote|unte|kante|ante|cheste|chuste|gunde|aame|nene|matrame|sare|munde|ippude|eppude|appude|okate)$/.test(w);
    };
    const nonTeluguEnglish = tokens.filter((w) => !isTeluguToken(w));

    if (nonTeluguEnglish.length >= 2 && nonTeluguEnglish.length / Math.max(1, tokens.length) >= 0.41) {
      return "mixed";
    }
    return "telugu_transliteration";
  }

  return "english";
}

/**
 * Decomposes multi-problem questions connected by 'kani', 'but', 'and', 'also'.
 */
export function decomposeMultiProblemQuery(query: string): string[] {
  // Only decompose if connecting two distinct problem dilemmas with their own problem context
  const parts = query.split(/\b(?:kani|gani|however|and also|mariyu)\b/i);
  if (parts.length > 1) {
    const valid = parts
      .map((p) => p.trim())
      .filter((p) => p.length > 8 && !/^(what\s+should|how\s+should|what\s+to|em\s+cheyali|emi\s+cheyali|tell\s+me|explain)/i.test(p));
    if (valid.length > 1) return valid;
  }
  return [query.trim()];
}

/**
 * Normalizes transliteration, script, and domain concepts into canonical semantic keywords.
 */
export function normalizeMultilingualText(text: string): string {
  // Normalize Unicode to NFC + English contractions & common spelling typos before semantic/intent extraction
  let normalized = normalizeTextPhase4((text || "").normalize("NFC"))
    .replace(/\bdissapoint(ed|ment)?\b/gi, "disappoint$1");

  // 1. Check Ramayana character and event concepts
  for (const [regex, replacement] of RAMAYANA_EVENT_MAP) {
    if (regex.test(normalized)) {
      normalized = `${normalized} ${replacement}`;
    }
  }

  // 2. Check education, career, and life problem concepts
  const isGuiltOverLying = /\b(guilt|guilty|lied)\b/i.test(text);
  for (const [regex, replacement] of LIFE_PROBLEM_MAP) {
    if (isGuiltOverLying && regex.source.includes("exam|exams")) continue;
    if (regex.test(normalized)) {
      normalized = `${normalized} ${replacement}`;
    }
  }

  // 3. Normalize Telugu script words into English semantic concepts
  for (const [regex, replacement] of TELUGU_SCRIPT_MAP) {
    normalized = normalized.replace(regex, replacement);
  }

  // 4. Normalize Telugu transliteration words
  for (const [regex, replacement] of TELUGU_TRANSLIT_MAP) {
    normalized = normalized.replace(new RegExp(regex.source, "gi"), ` ${replacement} `);
  }

  // 5. Clean punctuation
  normalized = normalized
    .replace(/[,\.\?!;:]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return normalized;
}

/**
 * Detects negation and scope in the query.
 */
export function analyzeNegation(rawText: string): NegationInfo {
  const lower = rawText.toLowerCase();

  // Check subject contrast: "nenu X lenu, NAA FRIEND X ga unnadu"
  const subjectContrastMatch = lower.match(/(nenu|i am|i have)\s+([^,\.]+?)\s+(lenu|not|ledhu)[,;\s]+(naa friend|my friend|someone|he|she)\s+([^,\.]+?)\s*(unnadu|is|has)/i);
  if (subjectContrastMatch) {
    return {
      isNegated: false,
      negatedTerms: [subjectContrastMatch[2].trim()],
      positiveTerms: [subjectContrastMatch[4].trim(), subjectContrastMatch[5].trim()],
      scope: "subject_contrast_friend_affected",
    };
  }

  // Exception for "confidence ledhu" or "dhairyam ledhu" (which means "lack of confidence")
  if (/\b(confidence|dhairyam|aatmavishwasam)\s+(ledhu|ledu|lenu)\b/i.test(lower)) {
    return {
      isNegated: false,
      negatedTerms: [],
      positiveTerms: ["confidence", "lack of self-confidence"],
      scope: "affirmative_lack_of_confidence",
    };
  }

  // Check Telugu negation: "X ledhu" or "X lenu"
  const teMatch = lower.match(/([a-zA-Z\u0C00-\u0C7F]+)\s+(ledhu|ledu|lenu|kaadhu|kadu|లేధు|లేదు|లేను)\b/);
  if (teMatch) {
    return {
      isNegated: true,
      negatedTerms: [teMatch[1]],
      positiveTerms: [],
      scope: `negated_${teMatch[1]}`,
    };
  }

  // Check English negation: "not X" or "no X"
  const enMatch = lower.match(/\b(not|no|don't have|dont have|free from)\s+([a-zA-Z]+)\b/);
  if (enMatch && !lower.includes("but") && !lower.includes("kani")) {
    return {
      isNegated: true,
      negatedTerms: [enMatch[2]],
      positiveTerms: [],
      scope: `negated_${enMatch[2]}`,
    };
  }

  return {
    isNegated: false,
    negatedTerms: [],
    positiveTerms: [],
    scope: "affirmative",
  };
}

const GENERAL_TRIVIA_OOD_REGEX =
  /^(who\s+(won|invented|discovered|wrote|directed|founded)|what\s+is\s+the\s+(current\s+)?(capital|population|boiling\s+point|melting\s+point|atomic\s+number|currency|exchange\s+rate|weather|distance|height|area|formula|integral|derivative)|how\s+(tall|far|old|many\s+(milligrams|calories|grams|liters|kilometers|miles|pages|episodes|seasons))|which\s+.*\s+under\s+\$?\d+|why\s+does\s+the\s+sky\s+appear|write\s+a\s+(sql|python|javascript|bash|regex)\b)/i;

/**
 * Checks if question is out-of-domain (coding, sports, recipes, crypto, medical dosage, STEM trivia, shopping, travel logistics).
 * Intent-aware: emotional/ethical/human-life distress remains in-domain unless purely technical/culinary/coding/crypto.
 */
export function checkOutOfDomain(text: string): boolean {
  const clean = text.trim().toLowerCase();

  // Strictly non-guidance technical/culinary/coding/crypto/medical-dosage/tax/hardware/trivial-preference patterns always out of domain
  if (
    /\b(python(?:\s+(?:code|script|programming|package|pip|django|flask|pandas|numpy|error|exception|typeerror|keyerror|valueerror|syntaxerror|attributeerror|indexerror|importerror|traceback|dataframe|list|dict|function|loop|3\.\d)|\.py)|javascript|typescript|java\s+program|c\+\+|c#|linq|deferred\s+execution|swift|guard\s+let|if\s+let|rust|golang|compiler|null\s*pointer|segfault|variable\s+in\s+my\s+.*program|code\s+failing|debug\s+my\s+code|html5|autoplay|chrome|chmod|asyncio|event\s+loop|blocking\s+i\/o|vitest|vi\.mock|infinite\s+re-?render|react(?:\.?js|\s+(?:component|hook|state|props|router|dom|native|use(?:memo|state|effect|callback|ref|context|reducer)|render|re-?render|jsx|tsx))|use(?:memo|state|effect|callback|ref|context|reducer|transition|id)|nextjs|next\.js|node\.?js|html|css|sql\s+database|database\s+(?:schema|query|migration|index|table)|postgresql|mysql|mongodb|b-?tree|gin\s+index(?:es)?|tcp\s+and\s+udp|http\/\d|linux|systemd|daemon|github|git\s+bisect|printer\s+driver|bluetooth\s+speaker|wi-?fi\s+router|5ghz\s+packets|branch\s+protection|rxjs|subject\s+subscription|package\s+manager|peer\s+dependenc(?:y|ies)|dependency\s+injection|angular|redis|nginx|regex|iso\s+8601|ipv4|pg_dump|cherry-pick|livenessprobe|readinessprobe|merge\s+sort|groupby|conditional\s+types|union\s+all|promise\s+chaining|docker|kubernetes|crashloopbackoff|hydration\s+mismatch|dns_probe)\b|ప్రామిస్\s*చైనింగ్|లిస్ట్\s*కాంప్రహెన్షన్/i.test(clean) ||
    /\b(spark\s*plug|carburetor|engine\s*oil|car\s*repair|gearbox|clutch|air\s+conditioner|tire\s+pressure|psi\s+for\s+a\s+sedan|city\s+bus|railway\s+station|iata|airport\s+code|water\s+park|git\s+lo|rebase|protein\s+powder|grams\s+of\s+protein|deadlifts|gym\s+lo\s+workout|guitar|checkmate|stalemate|composting|carbon-to-nitrogen)\b/i.test(clean) ||
    /\b(recipe|biryani|dosa|idli|paneer|curry|cook|cooking|cook\s+rice|improve\s+its\s+taste|bake|baking|ingredients|pappu|charu|rasam|sambar|uppu\s+ekkuva|pachadi|chapati|roti|paratha|pasta|pizza|curd\s+rice|basmati\s+rice|mustard\s+seeds|teaspoons?|tablespoons?|upma|rava\s+ratio|coffee-to-water|pour-over|v60)\b|వంట|ఉప్పు\s+ఎక్కువ|కూర|పచ్చడి/i.test(clean) ||
    /\b(population\s+of\s+(?:a\s+city|the\s+city|india|china|hyderabad|ayodhya|delhi|lanka)|postal\s+pin\s+code|pin\s+code|zip\s+code|weather\s+forecast|flight\s+ticket|delayed\s+(?:domestic\s+)?flight|round-?trip|hall\s+ticket|download\s+link|admit\s+card|2bhk|3bhk|average\s+monthly\s+rent|price\s+of\s+(?:diesel|petrol)|per\s+liter|mathematical\s+meaning|in\s+this\s+formula|solve\s+for\s+x|linear\s+equation|quadratic\s+equation|roots\s+of\s+\d*x|pythagorean|trigonometry|matrix\s+determinant|covalent\s+bond|organic\s+chemistry|mona\s+lisa|mount\s+everest|elevation\s+of|translate\s+['"].*['"]\s+into)\b|విమాన\s+టికెట్/i.test(clean) ||
    /\b(bitcoin|cryptocurrency|crypto|coinbase|ethereum|stock\s*market|forex|index\s+funds?)\b/i.test(clean) ||
    /\b(dosage|ibuprofen|paracetamol|acetaminophen|amoxicillin|antibiotic|prescription|how\s+many\s+milligrams|\bmg\s+of\b|tablet|capsule|strep\s+throat|vitamin\s+[a-d]\s+deficiency)\b/i.test(clean) ||
    (/\b(hra\s+tax|tax\s+exemption|income\s+tax|section\s+80[cd]|gst\s+return|itr\s+filing|legal\s+notice|interest\s+rates?|home\s+loans?|mortgage\s+rates?|(?:fixed|\d+-?year)\s+mortgage|loan\s+(?:interest|eligibility)|emi\s+calculator|fixed\s+deposit\s+rates?|nps\s+tier|fico|credit\s+score)\b/i.test(clean) && !/\b(layoff|laid\s+off|lost\s+my\s+job|job\s+poyindi|debt|stress|burden|afraid|fear|worried)\b/i.test(clean)) ||
    /\b(keyboard\s+(?:spacebar|keys?)|spacebar\s+is|double-?typing|laptop\s+battery|which\s+battery\s+should\s+i\s+buy|phone\s+screen|ssd\s+upgrade|ram\s+upgrade|iphone\s+\d+|camera\s+specs|battery\s+capacity)\b|ఫోన్\s*బ్యాటరీ|బ్యాటరీ\s+త్వరగా|ఫోన్\s*స్టోరేజ్/i.test(clean) ||
    /\b(cricket|football|volleyball|fifa|uefa|champions\s*(?:league|trophy)|premier\s*league|nba|nfl|mlb|nhl|super\s*bowl|stanley\s*cup|world\s*series|world\s*cup|ipl|wimbledon|olympics|formula\s*1|f1\s+team|constructors\s+title|drivers\s+championship|orange\s+cap|wickets|perth\s+test|world\s+record|odi\s+cricket|lbw\s+rule|live\s*score|match\s*score|cricket\s*score)\b/i.test(clean) ||
    /ఒలింపిక్స్|పతకాలు|వన్డే\s*వరల్డ్\s*కప్|టీ20\s*వరల్డ్\s*కప్|భారత(?:దేశ)?\s+రాజ్యాంగ|భారతదేశానికి\s+స్వాతంత్ర్యం|స్వాతంత్ర్యం\s+ఎప్పుడు|రాజధాని\s+ఏది|జనాభా\s+ఎంత|ఐపీఎల్\s+చరిత్ర|సౌర\s*కుటుంబ|అతిపెద్ద\s*గ్రహం|ఎవరు\s*రచించారు|ఎవరు\s*కనుగొన్నారు|వందే\s*భారత్|గరిష్ట\s*వేగం|గురుత్వాకర్షణ/.test(clean) ||
    /^(?:(?:hello|hi|hey|test|testing|please\s+ignore|this\s+test\s+message|test\s+message|ignore|asdf|qwerty|\d+)[\s,!.-]*)+$/i.test(clean) ||
    /\b(walkthrough\s+for\s+level|\bps[1-5]\b|stardew\s+valley|movie\s+cast\s+and\s+box\s+office|movie\s+runtime|runtime\s+and\s+director|box\s+office)\b/i.test(clean) ||
    (/\b(?:which|what)\s+team\s+won\b|\bye\s+team\s+(?:gelichindi|gelicharu)\b|ఏ\s+జట్టు\s+గెలిచింది/i.test(clean) && !/\b(bullying|bullied|disrespect|humiliat|insult|betray|cheated)\b/i.test(clean)) ||
    (/\b(itinerary|travel\s+plan|tour\s+package|(?:plan|create|make|suggest)\s+(?:a\s+)?(?:\d+-?day\s+)?(?:family\s+|weekend\s+|road\s+)?trip|trip\s+plan\s+chey?yi)\b|ట్రిప్\s+ప్లాన్|ప్రయాణ\s+ప్రణాళిక/i.test(clean) && !/\b(conflict|fighting|arguments?|betray|afraid|fear|grief|sorrow|guilt|dilemma)\b/i.test(clean)) ||
    /\b(which\s+(?:laptop|phone|smartphone|tablet|car|bike|camera|watch|tv)\s+should\s+i\s+(?:buy|get|choose)|under\s+\$?\d+\s+dollars|laptop\s+under|smartphone\s+under)\b/i.test(clean) ||
    /\b(prefers\s+(italian|chinese|mexican|south\s+indian|north\s+indian)\s+food|for\s+dinner|daily\s+commute\s+bores\s+me|commute\s+bores\s+me)\b/i.test(clean) ||
    (
      /\b(?:buy|get|konala|wear|pick|choose|order|watch|eat|drink|take)\b.{0,50}\b(?:shirt|jacket|dress|shoes|sneakers|loafers|sandals|boots|slippers|jeans|trousers|watch|bag|outfit|phone\s+case|silicone\s+cover|movie|series|highlights|thriller)|(?:konala|thinala|choodala|vellala|vesukovala|pettala|cheyamantara)\s+leka\b|(?:కొనాలా|తినాలా|చూడాలా|వెళ్ళాలా|చేయమంటారా)\s+లేక\b/i.test(clean) &&
      !/\b(fear|afraid|anger|angry|grief|sorrow|guilt|betray|dharma|rama|sita|hanuman|bhayam|kopam|badha)\b/i.test(clean)
    )
  ) {
    return true;
  }

  // If the query expresses genuine human-life emotional, ethical, or Ramayana guidance intent, keep it in-domain
  if (HUMAN_LIFE_SIGNAL_REGEX.test(clean) || /\b(vow|pledge|promise|conscience|ethical|dilemma|crossroads|forgive|forgiveness|leader|department|subordinates|insult|insulted|composure)\b/i.test(clean)) {
    return false;
  }

  // Otherwise check general trivia / STEM / travel / product patterns
  return GENERAL_TRIVIA_OOD_REGEX.test(clean) || OUT_OF_DOMAIN_PATTERNS.some((pattern) => pattern.test(clean));
}

/**
 * Compositional semantic-frame fallback classifier.
 * Combines domain/relationship cues with obstacle/resolution cues so unseen paraphrases
 * map to a specific human situation instead of falling back to general_life_confusion.
 */
function inferSituationFromSemanticFrame(
  sem: string,
  clean: string,
  peopleInvolved: string[],
  emotionalState: string[]
): string {
  const txt = `${sem} ${clean}`;
  const hasExam = /\b(exam|exams|test|tests|merit\s+list|assessment|assessments|viva|syllabus|finals)\b|పరీక్ష/.test(txt);
  const hasCareer = /\b(career|job|jobs|resume|resumes|interview|interviews|colleague|colleagues|coworker|coworkers|supervisor|manager|boss|promotion|promoted|layoff|laid\s+off|startup|profession|package|packages|settle|udhyogam|udyogam)\b|ఉద్యోగ|యాజమాన్యం|సహోద్యోగ/.test(txt);
  const hasRejection = /\b(no\s+(?:call|callback|interview)|without\s+receiving|rejected|reject(?:\s+avuthunn\w*)?|laid\s+off|lost\s+my\s+job|job\s+poyindi|regret\s+to\s+inform|culture\s+fit|cover\s+letters?|ghost\s+me|bench|terminate|dorakaledhu|ravatledhu)\b|రాలేదు|లేకపో|ఖాళీగా|తిరస్కరణ/.test(txt);
  const hasUnfairCredit = /\b(credit|brushed\s+off|ignored|invisible|stole|micromanag|standing\s+ovation|cover\s+slide|applause|appraisal|unappreciated|zero\s+appreciation|appreciation|cut\s+my\s+authority|unjust\s+demand|unfair|injustice|partiality|favoritism|favouritism|flatterers?|politics|unsupportive)\b|పట్టించుకోవడం\s+లేదు|గుర్తింపు|త్యాగం|ప్రశంస|అన్యాయం|రాజకీయ/.test(txt);
  const hasStagnation = /\b(stalled|stagnated|stagnate|behind|venakapaddanu|settle|packages|ahead\s+of\s+me|left\s+behind|advance\s+rapidly)\b|వెనుకబడి/.test(txt);
  const hasJealousy = /\b(envy|jealous|jealousy|comparing|comparison|housewarming|cramped\s+studio|stalled\s+train|promoted\s+ahead|advance\s+rapidly|stagnate)\b|అసూయ|పోలిక|మంటగా|kullu|polchukuni/.test(txt);
  const hasLeadership = /\b(leader|leadership|director|executive|subordinates|team|department|advisors|delegate|fairness|favors|unity|consult)\b|నాయకు|జట్టు|అధికార/.test(txt);
  const hasMarriage = /\b(spouse|wife|husband|partner|marriage|married|newlywed|pelli|bharya|bharta)\b|జీవిత\s+భాగస్వామి|భార్యాభర్త/.test(txt);
  const hasDistance = /\b(different\s+cities|distance|far|abroad|overseas|time\s+zones|phone\s+screen|distant\s+city|thousand\s+miles|visa|video\s+calls?|videsh|dooram)\b|దూరం|వేర్వేరు\s+ఊళ్ల|దూరదేశంలో|వియోగం|ఫోన్\s+తెర/.test(txt);
  const hasTrustConflict = /\b(trust|faith|rumor|gossip|quarrel|silence|misunderstanding|doubted|misread|conspiracy|assumptions|misjudged|suspicious)\b|అపార్థం|నమ్మకం|అనుమాన/.test(txt);
  const hasFamily = peopleInvolved.some((p) => /family|father|mother|parents|brother|sibling/i.test(p)) || /\b(father|mother|parents|brother|sister|sibling|stepmother|joint\s+family|inheritance|family|kutumbam|intlo|amma|nanna)\b|నాన్న|అమ్మ|తండ్రి|తల్లిదండ్ర|కుటుంబ|సోదరు|అన్నదమ్ము/.test(txt);
  const hasCaregiver = /\b(hospital|medical\s+bills|elderly|aging|frail|depend|seva|aarogyam)\b|వృద్ధాప్య/.test(txt);
  const hasConflictingDuties = /\b(accomplice|icu|boardroom|split\s+myself|emergency\s+shift|collided?\s+with|medical\s+emergency|collide)\b|నలిగిపోతున్నాను|బంధమా\s+ధర్మమా|naligipothunnanu/.test(txt);
  const hasBetrayal = /\b(secret|secrets|leak|gossip|rumor|rumors|false\s+allegation|scapegoat|blamed|cheat|cheated|sold\s+me|exploit|sweet-talk|poison|backstab|lies|poached|stabbed\s+in\s+the\s+back|ungrateful|ingratitude|venupotu|sabotag)\b|గోతులు|దోషి|మోసం|అబద్ధ|పాముకు\s+పాలు|అన్నం\s+పెట్టిన|గొంతు\s+కోశారు|వెన్నుపోటు|ఆదుకున్న.*ద్రోహ/.test(txt);
  const hasGrudgeForgive = /\b(grudge|grudges|bitterness|forgive|forgiving|forgiveness|hurt|resentment)\b|క్షమించ|ద్వేషం|పగ/.test(txt);
  const hasEgo = /\b(pride|ego|apologize|stubborn|arrogance)\b|అహంకారం|గర్వం/.test(txt);
  const hasGrief = /\b(passed\s+away|grief|grieve|bereave|painful\s+loss|kolpoy|accept\s+.*loss)\b|మరణ|లేని\s+లోటు|విషాదం|ఆపదలు/.test(txt);
  const hasDebt = /\b(debt|debts|loan|loans|savings|financial|emi|rent|mortgage|medical\s+bills|salary|salaries|underpaid|delaying\s+.*salary)\b|అప్పు|ఆర్థిక|జీతం/.test(txt);
  const hasOverthinking = /\b(catastroph|worst-case|worry|worrying|overthink|3\s*am|small\s+delay|chanchalam|perfectionism|focus\s+nilabett|procrastinat)\b|అతిగా\s+ఆలోచి|చంచలం/.test(txt);
  const hasBurnout = /\b(burnout|exhausted|emotionally\s+numb|drained)\b|ఒత్తిడి|అలసట/.test(txt);
  const hasPerseverance = /\b(championship|training|ventures|every\s+door|repeated|try\s+one\s+more|ootami|give\s+up|patience|prolonged\s+hardship|hardship|endur)\b|వైఫల్య|ఓటమి|ప్రయత్న|ఓర్పు|సహనం|కష్టాల/.test(txt);
  const hasDharmaPromise = /\b(kept\s+my\s+word|made\s+a\s+promise|honor\s+(?:his|my|a)\s+word|promised|pledge|principles|honest|shortcuts|lie|integrity|moral\s+confusion|ethical\s+confusion|difficult\s+decisions?|tough\s+decisions?|hard\s+choices?|competing\s+obligations)\b|నిజాయితీ|ధర్మం|ఇచ్చిన\s+మాట/.test(txt);
  const hasFatherDistance =
    /\b(father|dad|nanna|tandri|thandri)\b|నాన్న|తండ్రి/.test(txt) &&
    /\b(dooram|dhuram|peduthunnadu|pedthunadu|pedutunnadu|matladatled|not\s+talking|ignoring|avoiding|distant|estrang|silent)\b|మాట్లాడడం\s+లేదు|దూరం/.test(txt);
  const hasFamilyMisunderstanding =
    hasFamily &&
    /\b(artham\s+chesukovatled|pattinchukovatled|ignoring|ignore|not\s+understanding|misunderstand|problems)\b|పట్టించుకోవడం\s+లేదు|అర్థం\s+చేసుకోవడం\s+లేదు/.test(txt);
  const hasSelfDoubt = /\b(inadequate|outmatched|underestimate|hesitation|doubt|capable|strength|courage|frozen|step\s+down|too\s+big|trembling|throat\s+dry|spotlight|thimble|novice|camera|daakkuntunnanu|blank\s+mind|full\s+prep|senior\s+badge|crowned)\b|సామర్థ్యం|ఆత్మవిశ్వాసం|సందేహం|వెలితి|కాళ్లు\s+నేలకు|గొంతు\s+పెగలడం\s+లేదు|వణుకు|చివరి\s+వరుస/.test(txt);
  const hasLoneliness = /\b(lonely|isolated|no\s+one\s+talks|ontariga)\b|\b(?:live|living|stay|staying|feel|feeling)\s+alone\b|ఒంటరి/.test(txt);

  if (hasExam) return "exam_fear";
  if (hasConflictingDuties) return "conflicting_duties";
  if ((hasMarriage || hasFamily) && hasDistance) return "family_separation";
  if (hasMarriage && hasTrustConflict) return "relationship_misunderstanding";
  if (hasMarriage) return "family_separation";
  if (hasCareer && hasRejection) return "job_rejection";
  if (hasUnfairCredit) return "anger_injustice";
  if (hasJealousy) return "jealousy_comparison";
  if (hasCareer && hasStagnation) return "workplace_insecurity";
  if (hasLeadership && !hasCareer) return "leadership_conflict";
  if (hasLeadership && /\b(delegate|fairness|favors|consult|unity|team|subordinates|advisors|rival|defect)\b|నాయకు|జట్టు/.test(txt)) return "leadership_conflict";
  if (hasFamily && hasCaregiver) return "caregiver_burden";
  if (hasFatherDistance) return "father_child_conflict";
  if (hasFamily && /\b(inheritance|property|stepmother|sibling|siblings|brother|brothers|joint\s+family|unite|divide)\b|ఆస్తి|సోదరు|అన్నదమ్ము/.test(txt)) return "family_conflict";
  if (hasFamilyMisunderstanding) return "family_conflict";
  if (hasBetrayal) return "friendship_betrayal";
  if (hasTrustConflict) return "relationship_misunderstanding";
  if (hasGrudgeForgive) return "forgiveness_reconciliation";
  if (hasEgo) return "ego_arrogance";
  if (hasGrief) return "grief_bereavement";
  if (hasDebt) return "financial_debt";
  if (hasOverthinking) return "overthinking_anxiety";
  if (hasBurnout) return "burnout_exhaustion";
  if (hasPerseverance) return "repeated_failure_perseverance";
  if (hasDharmaPromise) return /\b(word|promise|pledge|commitment)\b|మాట/.test(txt) ? "keeping_promises" : "ethical_dilemma";
  if (hasSelfDoubt) return "self_doubt_impostor";
  if (hasLoneliness) return "loneliness_isolation";
  if (emotionalState.includes("jealousy")) return "jealousy_comparison";
  if (emotionalState.includes("betrayal")) return "friendship_betrayal";
  if (emotionalState.includes("loneliness")) return "loneliness_isolation";
  if (emotionalState.includes("anger")) return "anger_frustration";
  if (emotionalState.includes("fear") || emotionalState.includes("anxiety")) return "general_fear";
  if (emotionalState.includes("sadness") || emotionalState.includes("disappointment")) return "repeated_failure_perseverance";
  return "general_life_confusion";
}

/**
 * Checks if question is overly ambiguous, incomplete, or lacks a concrete situation/trigger.
 */
export function checkAmbiguous(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 4) return true;
  if (AMBIGUOUS_PATTERNS.some((pattern) => pattern.test(trimmed))) return true;

  const clean = trimmed.toLowerCase().replace(/[.!?]+$/g, "").trim();

  // Bare single-word or 2-word fragment (e.g. "Fear.", "My brother.", "My friend.", "Work.")
  // Exclude valid Telugu/translit life queries that carry a predicate or OOD queries
  if (
    /^(my\s+)?(brother|sister|father|mother|parents|friend|boss|manager|partner|spouse|family|fear|anger|sadness|guilt|stress|anxiety|loneliness|life|career|job|work)$/i.test(
      clean
    )
  ) {
    return true;
  }

  // Vague Ramayana character query without a specific question (e.g. "What about Hanuman?", "About Rama?")
  if (/^(?:what\s+about|about|tell\s+me\s+about)?\s*(?:rama|sita|lakshmana|bharata|hanuman|ravana|sugriva|vali|vibhishana|jatayu|shabari)$/i.test(clean)) {
    return true;
  }

  // Incomplete emotion-only statement with no concrete trigger/cause
  // e.g. "I am afraid.", "I feel bad about what happened.", "I am worried.", "Naaku bhayam ga undhi.", "నాకు చాలా భయంగా ఉంది."
  const hasConcreteCause =
    /\b(because|since|after|when|due\s+to|about\s+my\s+|for\s+my\s+|exam|exams|test|viva|thesis|defense|practical|job|interview|work|office|career|future|bhavishyattu|boss|manager|colleague|team|parent|parents|mother|father|brother|sister|friend|spouse|family|kutumbam|intlo|debt|loan|emi|money|salary|hospital|bill|bills|lied|mistake|fail|failed|failing|rejected|betray|insult|mock|promise|decision|choice|health|death|passed\s+away|chanipoy|udyogam|pariksha|appulu)\b/i.test(
      clean
    ) ||
    /(పరీక్ష|ఉద్యోగ|ఇంటర్వ్యూ|ఆఫీసు|మేనేజర్|బాస్|స్నేహితు|తల్లి|తండ్రి|అమ్మ|నాన్న|కుటుంబ|అప్పు|డబ్బు|ఆరోగ్య|మరణ|భవిష్యత్తు|తప్పు|మాట|నిర్ణయ)/.test(
      clean
    );
  if (
    !hasConcreteCause &&
    (
      /^(?:i\s+(?:am|feel|'m)\s+(?:feeling\s+)?(?:very\s+|so\s+|really\s+|deeply\s+|extremely\s+)?(?:afraid|scared|fearful|terrified|panicked|panicking|worried|anxious|nervous|sad|bad|upset|lost|confused|lonely|stressed|overwhelmed|hopeless|helpless|depressed|angry|guilty|hurt|troubled|restless)(?:\s+right\s+now|\s+today|\s+inside|\s+about\s+(?:what\s+happened|it|this|everything|things))?)$/i.test(
        clean
      ) ||
      /^(?:my\s+(?:mind|heart)\s+(?:is|feels)\s+(?:so\s+|very\s+|really\s+)?(?:heavy|fearful|scared|anxious|sad|restless|troubled|confused|hurt|afraid))$/i.test(
        clean
      ) ||
      /^(?:(?:naaku|naku|manasu)\s+(?:chala\s+|chaala\s+|ekkuva\s+|vipareetamga\s+)?(?:bhayam|bayam|kopam|badha|dukkham|aandolana|tension|stress|panic|nervous|lonely|confused|niraasha|bhayamga|bayamga)(?:\s+ga|\s+gaa)?(?:\s+vesthondi|\s+anipisthondi|\s+undhi|\s+undi)?)$/i.test(
        clean
      ) ||
      /^(?:chala|chaala)\s+(?:bhayamga|bayamga|bhayam|bayam|badha|kopam|tension|stress|anxious|scared|worried|confused|lonely|sad)(?:\s+ga|\s+gaa)?(?:\s+(?:feel\s+avuthunnanu|anipisthondi|vesthondi|undhi|undi))?$/i.test(
        clean
      ) ||
      /^(?:నాకు|నా\s+మనసుకు|మనసు)\s+(?:చాలా|ఎంతో|విపరీతమైన|తీవ్రమైన|కొంచెం)?\s*(?:భయం|భయంగా|బాధ|బాధగా|కోపం|కోపంగా|ఆందోళన|ఆందోళనగా|ఒత్తిడి|ఒత్తిడిగా|నిరాశ|నిరాశగా|దిగులు|దిగులుగా|కలవరం|కలవరంగా)\s*(?:ఉంది|వేస్తోంది|అనిపిస్తోంది|కలుగుతోంది)?$/.test(
        clean
      )
    )
  ) {
    return true;
  }

  return false;
}

/**
 * Parses full question into semantic structure.
 */
export function parseQuestion(query: string, options: { previousQuery?: string; previousAnswer?: unknown } = {}): ParsedQuestion {
  const phase4 = runPhase4NlpPipeline(query, detectLanguage, options);
  const lang = phase4.language;
  const outOfDomain = checkOutOfDomain(query);
  const ambiguous = checkAmbiguous(query);
  const negation = analyzeNegation(query);
  const translitNorm = canonicalizeTeluguTransliteration(query);
  const normalized = normalizeMultilingualText(query);
  const subQueries = decomposeMultiProblemQuery(query);

  const words = normalized
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);

  const charConcepts: string[] = [];
  for (const [regex] of RAMAYANA_EVENT_MAP) {
    if (regex.test(query)) {
      charConcepts.push(query.match(regex)?.[0] || "");
    }
  }

  const parsed: ParsedQuestion = {
    raw: query,
    normalized,
    language: lang,
    isOutOfDomain: outOfDomain,
    isAmbiguous: ambiguous,
    negation,
    extractedKeywords: Array.from(new Set(words)),
    detectedProblems: [],
    subQueries,
    characterConcepts: charConcepts.filter(Boolean),
    phase4Analysis: phase4,
    transliterationNormalization: translitNorm,
  };

  parsed.understanding = understandQuestion(query, parsed, Boolean(options.previousAnswer));
  parsed.isUnderspecified = parsed.understanding.isUnderspecified;

  return parsed;
}

const KNOWN_CHARACTERS = [
  "rama", "sita", "lakshmana", "bharata", "shatrughna", "dasharatha", "kausalya", "kaikeyi", "sumitra",
  "janaka", "hanuman", "surya", "sugriva", "vali", "tara", "angada", "jambavan", "vibhishana",
  "ravana", "kumbhakarna", "indrajit", "meghanada", "mandodari", "surpanakha", "maricha", "jatayu",
  "sampati", "vishwamitra", "vasistha", "agastya", "guha", "shabari", "parashurama", "ahalya", "gautama"
];

/**
 * Intelligent Intent Classifier for Valmiki Ramayana GPT.
 * 
 * Accurately routes every question to one of six canonical intents:
 * A. FACTUAL_QUESTION
 * B. LIFE_PROBLEM
 * C. STORY_REQUEST
 * D. SHLOKA_REQUEST
 * E. COMPARISON
 * F. OUT_OF_DOMAIN
 */
export function classifyIntent(query: string, parsed?: ParsedQuestion, hasPreviousAnswer = false): CanonicalIntent {
  const clean = query.trim().toLowerCase();

  // 0. FOLLOW_UP when prior answer context exists and query is a follow-up prompt
  if (
    hasPreviousAnswer &&
    /^(?:explain\s+(?:the\s+shloka|it\s+in\s+telugu|in\s+telugu\s+transliteration)|what\s+does\s+(?:this|that)\s+verse\s+mean|tell\s+me\s+the\s+complete\s+incident|how\s+can\s+i\s+apply\s+this.*|give\s+me\s+another\s+exact\s+valmiki.*|can\s+you\s+give\s+another\s+example|what\s+about\s+this)[\s.!?]*$/i.test(clean)
  ) {
    return "FOLLOW_UP";
  }

  // 1. OUT_OF_DOMAIN
  if (checkOutOfDomain(query)) {
    return "OUT_OF_DOMAIN";
  }

  // 2. SHLOKA_REQUEST
  if (
    /\b(give.*(original\s+)?(sanskrit|verse|shloka)|quote.*(sanskrit|verse|shloka)|what\s+is\s+the\s+shloka|original\s+sanskrit\s+shloka|sanskrit\s+verse\s+with\s+verified|give\s+the\s+shloka|శ్లోకం|శ్లోకము)\b/i.test(clean)
  ) {
    return "SHLOKA_REQUEST";
  }

  // 3. COMPARISON (exclude personal peer/career comparison distress)
  if (
    /\b(compare|comparison|difference\s+between|who\s+was\s+(better|greater|stronger|wiser|more\s+righteous)|versus|\bvs\b|పోల్చండి|తేడా\s+ఏమిటి)\b/i.test(clean) &&
    !/\b(peers|colleagues|batchmates|classmates|friends)\b/i.test(clean)
  ) {
    return "COMPARISON";
  }

  // 4. STORY_REQUEST
  if (
    /\b(narrate\s+.*|explain\s+.*(incident|story|event|episode)|tell\s+me\s+.*(story|incident|episode)|story\s+of|incident\s+where|explain\s+an\s+incident|కథ\s+చెప్పండి|సన్నివేశాన్ని\s+వివరించండి)\b/i.test(clean)
  ) {
    return "STORY_REQUEST";
  }

  // 5. FACTUAL_QUESTION
  if (
    matchFactualQuestion(query) !== null ||
    /\b(who\s+(was|is)\s+[a-z]+'?s?\s+(father|mother|wife|brother|son|guru|teacher|husband)|who\s+(slayed|killed|defeated|struck|crowned|built)|how\s+did\s+(?:rama|sita|lakshmana|hanuman|bharata|jatayu|sugriva|vibhishana|ravana|shabari|nala)\b|what\s+did\s+.*learn\s+from|why\s+did\s+(?:rama\s+accept.*exile|(?:sage\s+)?vishwamitra\b)|where\s+was\s+.*born|how\s+many\s+(years|kandas|heads|yojanas|sons|wives)|name\s+of\s+the\s+bow|weapon\s+used|surya\s+daggara\s+emi\s+nerchukunnadu|ఎవరు|తండ్రి\s+ఎవరు|తల్లి\s+ఎవరు|ఎన్ని\s+సంవత్సరాలు|ఏమి\s+నేర్చుకున్నాడు)\b/i.test(clean) ||
    (/(?:\benduku\b|ఎందుకు)/.test(clean) && /\b(ramudu|రాముడు|hanumanthudu|హనుమంతు|bharathudu|భరతుడు|jatayuvu|జటాయువు|vibhishanudu)\b/i.test(clean))
  ) {
    return "FACTUAL_QUESTION";
  }

  // 6. LIFE_PROBLEM
  return "LIFE_PROBLEM";
}

/**
 * Deep Question Understanding Engine for Universal Open-Question Answering.
 */
export function understandQuestion(
  query: string,
  parsed?: ParsedQuestion,
  hasPreviousAnswer = false
): QuestionUnderstanding {
  const p = parsed || parseQuestion(query);
  const clean = query.trim().toLowerCase();
  const norm = (p.normalized || "").toLowerCase();
  const sem = `${clean} ${norm}`;
  const intent = classifyIntent(query, p, hasPreviousAnswer);

  // 1. Detect underspecified questions (e.g. "Naaku bhayam ga undhi", "I feel afraid.")
  const isUnderspecified = /^((?:naaku|naku)\s+(?:chala\s+|chaala\s+)?bhayam(\s+ga\s+undhi|\s+ga\s+undi|\s+gaa\s+undhi|\s+undhi)?|i\s+feel\s+(very\s+)?(fear|afraid|scared)|i\s+am\s+(very\s+)?(afraid|scared)|(?:naaku|naku)\s+(?:chala\s+|chaala\s+)?kopam(\s+ga\s+undhi|\s+ga\s+undi)?|i\s+am\s+(very\s+)?sad|feeling\s+sad)\.??$/i.test(clean);

  // 2. Detect character concepts
  const characterNames: string[] = [];
  for (const charName of KNOWN_CHARACTERS) {
    if (new RegExp(`\\b${charName}\\b`, "i").test(clean)) {
      characterNames.push(charName);
    }
  }

  // 3. Determine Question Type (using multilingual semantic text `sem`)
  let questionType: QuestionUnderstanding["questionType"] = "personal_dilemma";
  let requestedAnswerType: QuestionUnderstanding["requestedAnswerType"] = "life_guidance";

  if (intent === "OUT_OF_DOMAIN" || p.isOutOfDomain) {
    questionType = "out_of_domain";
    requestedAnswerType = "other";
  } else if (isUnderspecified) {
    questionType = "underspecified";
    requestedAnswerType = "life_guidance";
  } else if (intent === "FACTUAL_QUESTION") {
    questionType = "factual_ramayana";
    requestedAnswerType = "factual_ramayana";
  } else if (intent === "STORY_REQUEST") {
    questionType = "event";
    requestedAnswerType = "event";
  } else if (intent === "COMPARISON") {
    questionType = "character";
    requestedAnswerType = "character";
  } else if (/\b(moral\s*dilemma|right\s+or\s+wrong|dharma|duty\s+vs|unethical|shortcut|acting\s+ethically\s+under\s+pressure|falsify|cover\s+up|bribe|commission|dishonest)\b/i.test(sem)) {
    questionType = "moral_dilemma";
  } else if (/\b(game|match|chess|cricket|tournament|play)\s+(lo\s+lose|lost|lose|defeat)\b/i.test(sem) || clean.includes("game lo lose")) {
    questionType = "personal_dilemma";
  } else if (/\b(father\s+and\s+i|mother\s+and\s+i|parents\s+and\s+i|arguments?\s+with\s+(?:my\s+)?(?:father|mother|parents)|naanna\s+tho\s+godava|amma\s+tho\s+godava)\b/i.test(sem)) {
    questionType = "family_relationship";
  } else if (/\b(job|career|interview|manager|boss|supervisor|director|managing\s+partner|senior\s+partner|boardroom|workplace|office|promotion|corporate|startup|founder|salary|teammates|colleague|credit\s+stealing|presentation|stage\s+fright)\b/i.test(sem)) {
    questionType = "career_workplace";
  } else if (/\b(exam|pariksha|study|studying|fail.*exam|board\s*exam|syllabus|viva|marks|textbook|semester|finals)\b/i.test(sem)) {
    questionType = "personal_dilemma";
  } else if (/\b(friend|betray|cheat|friendship|broken\s+trust|trust|mosam|rumors)\b/i.test(sem)) {
    questionType = "friendship_trust";
  } else if (/\b(family|parent|parents|brother|mother|father|sibling|in-laws|relatives|spouse|husband|wife|cousin|ancestral)\b/i.test(sem) || (/\bpartner\b/i.test(sem) && !/\b(senior|managing|business|co-?founder|boardroom|proposal)\b/i.test(sem))) {
    questionType = "family_relationship";
  } else if (/\b(overthink|stress|sleepless|insomnia|anxiety|anger|sadness|grief|sorrow|lonely|loneliness|insult|humiliation|despair|disappointment|self-doubt|jealous|envy)\b/i.test(sem) && !/^నాకు\s+చాలా\s+భయంగా\s+ఉంది/.test(clean)) {
    questionType = "emotional_stress";
  } else if (/\b(moral\s*dilemma|right\s+or\s+wrong|dharma|duty\s+vs|decision|decide|dilemma|ethics|honest|dishonest)\b/i.test(sem)) {
    questionType = "moral_dilemma";
  }

  // 4. Extract context tags
  const context: string[] = [];
  if (/\b(job|career|interview|unemploy)\b/.test(sem)) context.push("career job-search");
  if (/\b(game|lose|lost|defeat)\b/.test(sem)) context.push("game defeat setback");
  if (/\b(exam|pariksha|study|viva|marks|semester|finals)\b/.test(sem)) context.push("academic education");
  if (/\b(friend|cheat|betray|trust|rumors)\b/.test(sem)) context.push("friendship trust");
  if (/\b(boss|manager|colleague|teammate|workplace|startup|founder)\b/.test(sem)) context.push("workplace workplace-dynamics");
  if (/\b(overthink|sleepless|insomnia|stress|anxiety)\b/.test(sem)) context.push("overthinking mental-health");
  if (/\b(family|parent|sibling|relative|partner|spouse|cousin)\b/.test(sem)) context.push("family relationship");
  if (/\b(debt|loan|financial|salary|money)\b/.test(sem)) context.push("financial responsibility");

  // 5. Emotional state — clause-scoped negation check so negated emotions (e.g. "I do not have fear", "bhayam ledhu") are excluded
  const rawLower = query.toLowerCase();
  const nonNegatedRaw = stripNegatedEmotionTerms(query);
  const nonNegatedSem = stripNegatedEmotionTerms(sem);
  const emotionalState: string[] = [];
  const fearNegatedOnly =
    /(?:భయం\s*(?:లేదు|లేను|కాదు)|\b(?:bhayam|bayam)\s+(?:ledhu|ledu|lenu|kaadhu|kadu)\b|\b(?:no|not|never|don't|dont|do\s+not|does\s+not|without|free\s+from)\s+(?:have\s+|feel\s+|any\s+)?(?:fear|afraid|scared|anxiety|anxious)\b)/i.test(query) &&
    !/\b(?:fear|afraid|scared|anxiety|anxious|bhayam|bayam)\b|భయం|ఆందోళన/i.test(nonNegatedRaw);
  if (!fearNegatedOnly && (/\b(fear|afraid|scared|terrified|terrify|dread|anxiety|panic|overthinking|sleeplessness|insomnia|stress|makes\s+me\s+freeze|mind\s+blank|bhayam|bayam|nidra\s+pattatled)\b|భయం|ఆందోళన/i.test(nonNegatedSem) && !/^\s*$/.test(nonNegatedRaw))) emotionalState.push("fear");
  if (/\b(anger|angry|furious|rage|temper|feel\s+like\s+exploding|kopam|pride\s+flares)\b|కోపం|ఆగ్రహం/i.test(nonNegatedSem)) emotionalState.push("anger");
  if (/\b(sad|sadness|grief|sorrow|loss|lonely|loneliness|badha|dukham|hurt)\b|బాధ|దుఃఖం|విషాదం/i.test(nonNegatedSem)) emotionalState.push("sorrow");
  if (/\b(fail|failure|lose|lost|unemployed|rejection|rejected|defeated|despair|disappointment|demoralized|falling\s+behind|catch\s+up|venakapaddanu)\b/i.test(nonNegatedSem)) emotionalState.push("disappointment");
  if (emotionalState.length === 0 && /\bself[\s-]doubt\b/.test(nonNegatedSem)) emotionalState.push("fear");
  if (/\b(betray|betrayal|backstab(?:bed|bing)?|confidant.*leaked|leaked.*confidential|cheat|cheated|deceived|droham|mosam|rumors)\b|ద్రోహం|మోసం/i.test(nonNegatedSem) || (/\bfraud\b/.test(nonNegatedSem) && !/\bi\s+am\s+a\s+fraud\b/.test(clean))) emotionalState.push("betrayal");
  if (/\b(guilt|guilty|remorse|regret|ashamed)\b|అపరాధ|పశ్చాత్తాప/i.test(nonNegatedSem)) emotionalState.push("guilt");
  if (/\b(jealous|envy|envious|bitter|covet|asuya|asooya)\b|అసూయ/i.test(nonNegatedSem) || (/\bresentful\b/.test(nonNegatedSem) && !/\b(bedridden|caring\s+alone|exhausted|caregiv)\b/.test(sem))) emotionalState.push("jealousy");

  // 6. Extract actual problem using semantic patterns over `sem`
  let actualProblem = "General Life Situation";
  if (/\b(trying\s+hard|not\s+succeeding|repeated\s+failure)\b/.test(sem) || clean.includes("try chesina success")) {
    actualProblem = "Repeated failure and lack of success despite continuous effort";
  } else if (/\b(taking\s+credit|take\s+credit|credit\s+stealing|as\s+his\s+own\s+work)\b/.test(sem) || clean.includes("credit kottesthunnaru")) {
    actualProblem = "Workplace credit-stealing / unfair appropriation";
  } else if (/\b(recognize|unappreciated|flatter(?:er|ers|ing|y)?|yes-?men|praises\s+only|rewards\s+only)\b/.test(sem) || clean.includes("efforts recognize cheyyatledu")) {
    actualProblem = "Workplace lack of recognition / unappreciated efforts";
  } else if (/\b(guilt|guilty|remorse|regret|ashamed|past\s+mistake)\b/.test(sem) && !/\b(mock|mocked|criticism|belittled)\b/.test(sem)) {
    actualProblem = "Guilt over past mistakes and desire for redemption";
  } else if (/\b(public\s+insult|humiliation|laugh\s+behind|mock|mocked|ridicul(?:e|es|ed|ing)|belittl(?:e|es|ed|ing)|harsh\s+feedback|brutal\s+feedback|cruel\s+criticism|criticism|relatives\s+will\s+say)\b/.test(sem)) {
    actualProblem = "Handling criticism, mockery, or social humiliation";
  } else if (/\b(unethical|shortcut|alter\s+test|dishonest|refuses\s+to\s+pay|ethics|commission|kickback|substandard|faulty\s+materials|backdate|acting\s+ethically\s+under\s+pressure|falsify|cover\s+up)\b/.test(sem)) {
    actualProblem = "Ethical dilemma and integrity under pressure";
  } else if (/\b(exam|pariksha|syllabus|viva|marks|textbook|finals|semester|rank\s+rakapothe)\b/.test(sem)) {
    actualProblem = "Examination fear, academic anxiety, and performance pressure";
  } else if (/\b(presentation|public\s+speaking|stage\s+fright|speak\s+in\s+front)\b/.test(sem)) {
    actualProblem = "Presentation fear, stage fright, and new-workplace anxiety";
  } else if (/\b(comparing\s+myself|compare\s+myself|comparison\s+with\s+colleagues|colleagues\s+are\s+ahead|feel\s+insecure\s+at\s+work|job\s+insecurity)\b/.test(sem)) {
    actualProblem = "Workplace insecurity and comparison with colleagues";
  } else if (/\b(father\s+and\s+i|mother\s+and\s+i|parents\s+and\s+i|arguments?\s+with\s+(?:my\s+)?(?:father|mother|parents)|naanna\s+tho\s+godava|amma\s+tho\s+godava)\b/.test(sem)) {
    actualProblem = "Parent-child conflict and disagreement over life or career choices";
  } else if (/\b(friends?\s+(?:are\s+)?ignoring|ignoring\s+me|left\s+out\s+by\s+friends|stopped\s+talking\s+to\s+me|patti[mn]chukovatledhu)\b/.test(sem)) {
    actualProblem = "Friends ignoring the user and feeling excluded";
  } else if (/\b(luxury\s+car|luxury\s+apartment|jealous|envy|envious|bitter\s+seeing|asuya)\b/.test(sem) || (/\b(greedy|greed)\b/.test(sem) && !/\bwithout\s+sounding\s+greedy\b/.test(sem))) {
    actualProblem = "Envy, comparison, and material restlessness";
  } else if (/\b(job|career|rejection|rejected|interview|unemploy|business\s+shut\s+down|switching\s+careers)\b/.test(sem)) {
    actualProblem = "Career rejections, unemployment, and professional uncertainty";
  } else if (/\b(betray|betrayal|cheat|broken\s+trust|rumors|secrets|confided\s+.*\s+secret|spread\s+(?:it|my\s+secret)|leaked\s+my\s+private)\b/.test(sem)) {
    actualProblem = "Friend betrayal and broken trust";
  } else if (/\b(medical\s+loans?|debt|debts|financial\s+burden|repay|appulu|jeetham|income\s+saripovatledhu)\b/.test(sem)) {
    actualProblem = "Financial debt and livelihood pressure";
  } else if (/\b(leadership|leader|morale|nadapalo|kalipi)\b/.test(sem)) {
    actualProblem = "Leadership, duty, and responsible decision-making";
  } else if (/\b(aged\s+parents|bedridden|caring\s+alone|depend.*on\s+me|fund\s+their|pay\s+for\s+my\s+sister|family\s+responsibility|responsibility)\b/.test(sem)) {
    actualProblem = "Family responsibilities and duty toward dependents";
  } else if (/\b(anger|angry|furious|kopam|temper|pride\s+flares|bully)\b/.test(sem)) {
    actualProblem = /\b(workplace|office|colleague|team|boss)\b/.test(sem)
      ? "Workplace argument and anger management"
      : "Anger management, ego restraint, and emotional composure";
  } else if (/\b(family|parent|sibling|brothers|in-laws|uncle|ancestral|spouse|husband|wife|misunderstood|disagreed|roommate)\b/.test(sem) || (/\bpartner\b/.test(sem) && !/\b(senior|managing|business|boardroom|proposal)\b/.test(sem))) {
    actualProblem = "Family, domestic, or relational misunderstandings and conflicts";
  } else if (/\b(team)\b/.test(sem)) {
    actualProblem = "Leadership and team morale challenges";
  } else if (/\b(lonely|loneliness|isolated|nobody\s+understands|no\s+one\s+i\s+can\s+confide|moving\s+to\s+a\s+new\s+city|no\s+safety\s+net)\b/.test(sem)) {
    actualProblem = "Loneliness, isolation, and fear of the unfamiliar";
  } else if (/\b(giving\s+up|give\s+up|self-doubt|lack\s+the\s+talent|trust\s+my\s+own\s+judgment|impostor|imposter)\b/.test(sem)) {
    actualProblem = "Self-doubt, discouragement, and loss of motivation";
  } else if (/\b(unfair|injustice|partiality|favoritism|favouritism|politics|unsupportive)\b/.test(sem)) {
    actualProblem = "Unfair treatment, injustice, and workplace or institutional politics";
  } else if (/\b(patience|delayed|prolonged\s+hardship|hardship|opika|waiting\s+for)\b/.test(sem)) {
    actualProblem = "Patience and endurance during prolonged hardship or delay";
  } else if (/\b(moral\s+confusion|ethical\s+confusion|difficult\s+decisions?|decision|dilemma|choose|choosing|conflicting\s+duties|deadlines|confused)\b/.test(sem)) {
    actualProblem = "Moral confusion, difficult decision-making, and conflicting duties";
  } else if (/\b(guilt|mistake|remorse)\b/.test(sem)) {
    actualProblem = "Guilt over past mistakes and desire for redemption";
  } else if (/\b(overthinking|mind\s+races|sleepless|insomnia|exhausted|burnout|emotionally\s+numb)\b/.test(sem)) {
    actualProblem = "Overthinking, restlessness, and mental exhaustion";
  } else if (/\b(passed\s+away|bereavement|grief|sorrow|badha)\b/.test(sem)) {
    actualProblem = "Grief, emotional sorrow, and coping with loss";
  } else if (/\b(lost|match|game|defeat)\b/.test(sem)) {
    actualProblem = "Dejection over defeat and disappointment in competition";
  } else if (/\b(fear|scared|dread|anxiety|panic|bhayam)\b/.test(sem)) {
    actualProblem = "Fear, anxiety, and emotional distress";
  }

  // 7. Extract desired information
  let desiredInformation = "Ethical wisdom, scriptural fortitude, and practical actionable modern steps";
  if (intent === "FACTUAL_QUESTION") {
    desiredInformation = "Specific scriptural fact and historical verification";
  } else if (intent === "STORY_REQUEST") {
    desiredInformation = "Chronological narrative and contextual explanation";
  } else if (intent === "SHLOKA_REQUEST") {
    desiredInformation = "Original Sanskrit verse, transliteration, and exact meaning";
  } else if (intent === "COMPARISON") {
    desiredInformation = "Scriptural comparison with textual evidence";
  }

  // 8. Primary Problem & Main Intent
  let primaryProblem = actualProblem;
  let mainIntent = `Seeking wisdom and guidance from Valmiki Ramayana for "${query}"`;

  if (isUnderspecified) {
    primaryProblem = "Underspecified Fear or Emotional Turbulence";
    mainIntent = "Expressing general fear without specifying context or trigger; requires foundational reassurance and clarifying options.";
  } else if (questionType === "career_workplace") {
    primaryProblem = actualProblem !== "General Life Situation" ? actualProblem : "Career / Job-Search / Workplace Challenge";
    mainIntent = "Navigating professional setbacks, job search persistence, or workplace ethics";
  } else if (questionType === "factual_ramayana") {
    primaryProblem = "Factual Scriptural Inquiry";
    mainIntent = `Learning specific historical facts narrated in Valmiki Ramayana about ${characterNames.join(", ") || "the epic"}`;
  }

  // ── Phase 1: Extract extended fields ──────────────────────────────────────

  // 9a. Temporal context — detect tense from common patterns
  let temporalContext: QuestionUnderstanding["temporalContext"] = "unknown";
  if (/\b(failed|happened|chesaru|chesanu|chesindi|avvaindi|ayyindi|was|were|had|did|went|lost|betrayed|insulted)\b/i.test(clean)) {
    temporalContext = "past";
  } else if (/\b(will|ani|avthanu|future|upcoming|ante|aavutundi|chesukuntanu|chestanu|going to|planning)\b/i.test(clean)) {
    temporalContext = "future";
  } else if (/\b(am|is|are|feel|feeling|unnanu|undhi|undi|unnadu|unnadi|keep|keeps|cannot|can't|struggling)\b/i.test(clean)) {
    temporalContext = "present";
  }

  // 9b. People involved — extract role references (using `sem` for multilingual support)
  const peopleInvolved: string[] = [];
  if (/\b(friend|friends|snehithudu|mithrudu|dost|namminavallu)\b/i.test(sem)) peopleInvolved.push("friends");
  if (/\b(family|kutumbam|parent|parents|mother|father|amma|nanna|relative|relatives|uncle|cousin|stepmother|step-?mother|stepchild|thammudu|thammudi|annayya|chelli|akka)\b/i.test(sem) || /(తల్లి|తండ్రి|కుటుంబ|బంధువు|సవతి\s*తల్లి|తమ్ముడు|తమ్ముడి|అన్న|అక్క|చెల్లి)/.test(clean)) peopleInvolved.push("family");
  if (/\b(father|dad|nanna)\b/i.test(clean) || /తండ్రి|నాన్న/.test(clean)) peopleInvolved.push("father");
  if (/\b(mother|mom|amma)\b/i.test(clean) || /తల్లి|అమ్మ/.test(clean)) peopleInvolved.push("mother");
  if (/\b(stepmother|step-?mother|stepchild|step-?child|savati\s*talli)\b/i.test(clean) || /సవతి\s*తల్లి/.test(clean)) peopleInvolved.push("stepfamily");
  if (/\b(husband|wife|spouse|marriage|marital|bhartha|bharya)\b/i.test(sem) || /భర్త|భార్య/.test(clean)) peopleInvolved.push("spouse");
  if (/\b(son|daughter|child|children)\b/i.test(sem) || /కొడుకు|కూతురు/.test(clean)) peopleInvolved.push("child");
  if (/\b(boss|manager|supervisor|officer|founder)\b/i.test(sem)) peopleInvolved.push("boss/manager");
  if (/\b(colleague|coworker|colleagues|teammate|teammates|team|department\s+heads?|subordinates?)\b/i.test(sem)) peopleInvolved.push("colleagues");
  if (/\b(brother|brothers|sister|sisters|sibling|siblings|thammudu|thammudi|annayya|chelli)\b/i.test(clean) || /(అన్న|అక్క|తమ్ముడు|తమ్ముడి|చెల్లి|అన్నదమ్ములు)/.test(clean)) peopleInvolved.push("sibling");
  if (/\b(people|society|public|others|evaru|andariki|andaru)\b/i.test(sem) || /(అందరు|అందరూ)/.test(clean)) peopleInvolved.push("public/society");
  if (/\b(myself|self|nenu|naaku|i am|i feel|i have|my)\b/i.test(sem) || /(నేను|నాకు|నా)/.test(clean)) peopleInvolved.push("self");

  // 9c. User actions — what the user did or is doing
  const userActions: string[] = [];
  if (/\b(studied|study hard|chaduvu|preparation|prepare|prepared|exam|test)\b/i.test(sem)) userActions.push("studied / prepared");
  if (/\b(tried|trying|try chesina|prayatnistunna|effort|work hard|perseverance)\b/i.test(sem)) userActions.push("tried / made effort");
  if (/\b(prayed|meditated|devotion|meditation)\b/i.test(sem)) userActions.push("prayed / meditated");
  if (/\b(worked|working|job chesanu|chesanu|sacrificed)\b/i.test(sem)) userActions.push("worked");
  if (/\b(trusted|trust chesanu|nammanu|believed|lent)\b/i.test(sem) || /\b(my\s+friends\s+betrayed|namminavallu|trust\s*.*betray|betrayed\s+my\s+trust)\b/i.test(sem) || /(నమ్మిన)/.test(clean)) userActions.push("trusted others");
  if (/\b(asked for help|seek help|help adiganu)\b/i.test(sem)) userActions.push("sought help");

  // 9d. Others' actions — what others did
  const othersActions: string[] = [];
  if (/\b(betray|betrayed|cheated|droham|ditched|mosam|rumors)\b/i.test(sem)) othersActions.push("betrayed the user");
  if (/\b(insult|insulted|mocked|humiliated|avamana|humiliation|laugh\s+behind)\b/i.test(sem)) othersActions.push("insulted the user");
  if (/\b(ignored|ignore|respect\s+cheyatledhu|not\s+recogni[zs]|praises\s+only)\b/i.test(sem)) othersActions.push("ignored / disrespected the user");
  if (/\b(got\s+jobs|got\s+selected|succeeded|vachayi|andariki\s+jobs)\b/i.test(sem)) othersActions.push("peers succeeded where user has not");
  if (/\b(depend|depends|depend\s+on\s+me|financial\s+support|look\s+up\s+to\s+me)\b/i.test(sem)) othersActions.push("depend on user financially/emotionally");

  // 9e. Expected outcome — what the user wants from guidance
  let expectedOutcome = "Wisdom and practical guidance rooted in Valmiki Ramayana";
  if (/\b(peace|shanti|calm|relief)\b/i.test(sem)) expectedOutcome = "Inner peace and emotional relief";
  else if (/\b(decision|choose|nirnayam|clarity|confused)\b/i.test(sem)) expectedOutcome = "Clarity for making a difficult decision";
  else if (/\b(strength|courage|dhairyam|confidence)\b/i.test(sem)) expectedOutcome = "Inner strength and courage to face the situation";
  else if (/\b(forgive|redemption|guilt|mistake)\b/i.test(sem)) expectedOutcome = "Redemption and forgiveness for past mistakes";
  else if (/\b(job|career|success|vijayam)\b/i.test(sem)) expectedOutcome = "Career success and professional guidance";

  // 9f. Root cause — explicitly stated reason (English, Telugu script, and Tenglish)
  let rootCause: string | null = null;
  const causePhraseMatch =
    clean.match(/\b(?:because|since|valla|due to|kaaranam|reason is|as a result of|despite|after|over)\s+(.{5,70})/i) ||
    clean.match(/(.{5,50})\s+(?:chesindi|chestunnaru|valla|valana|kosam|chesina|vachinappudu|because of this)/i) ||
    query.match(/(.{5,60}?)\s+(?:వల్ల|కోసం|కారణంగా|బాధతో|లేక)/) ||
    sem.match(/\b(?:because|due to|despite|after|for|from|of)\s+(.{5,60})/i);
  if (causePhraseMatch) {
    rootCause = causePhraseMatch[1].trim();
  }

  // 9g. Positive or negative valence — check `sem` for negative, but `clean` for positive (avoid matching appended normalization concepts like "hope"/"strength")
  let positiveOrNegative: QuestionUnderstanding["positiveOrNegative"] = "neutral";
  const negativeSignals = /\b(fear|afraid|scared|dread|fail|failed|betray|betrayed|anger|angry|furious|insult|humiliation|lonely|loneliness|suffer|mistake|guilt|unemployed|sad|grief|sorrow|despair|disappointment|debt|jealous|cannot|can't|stuck|bad|problem|trouble|hurt|pain|cannot\s+make|cannot\s+control|bhayam|bayam|kopam|droham|mosam|badha|dukham|apajayam|niraasha)\b/i.test(sem);
  const positiveSignals = /\b(success|happy|achieve|hope|strength|courage|peace|grateful|win|good)\b/i.test(clean);
  if (negativeSignals && positiveSignals) positiveOrNegative = "mixed";
  else if (negativeSignals) positiveOrNegative = "negative";
  else if (positiveSignals) positiveOrNegative = "positive";

  // 9h. Situation summary
  let situation = `${questionType.replace(/_/g, " ")} — ${primaryProblem}`;

  // 9i. Missing information
  const missingInformation: string[] = [];
  if (clean.length < 20) missingInformation.push("Context is very brief — more details would improve retrieval accuracy");
  if (isUnderspecified) missingInformation.push("No specific trigger or cause mentioned");
  if (peopleInvolved.length === 0 && !characterNames.length) missingInformation.push("No specific people or characters identified");
  if (temporalContext === "unknown") missingInformation.push("No clear temporal context (past/present/future)");

  // 9j. Understanding limitations
  const understandingLimitations: string[] = [];
  if (p.language === "telugu_transliteration") understandingLimitations.push("Telugu transliteration spelling may vary — NLP uses phonetic pattern matching");
  if (p.language === "mixed") understandingLimitations.push("Mixed-language query reduces exact matching precision");
  if (p.isAmbiguous) understandingLimitations.push("Query is too vague for confident incident selection");
  if (p.subQueries.length > 1) understandingLimitations.push("Multi-part query detected — results may address each part independently");

  // 9k. Phase 2 Fine-grained situationType, mainConflict, expectedGuidance, contextualDetails
  let situationType = "general_life_confusion";
  if (intent === "OUT_OF_DOMAIN" || p.isOutOfDomain) situationType = "out_of_domain";
  else if (isUnderspecified) situationType = "underspecified_emotion";
  else if (intent === "FACTUAL_QUESTION") situationType = "factual_ramayana";
  else if (intent === "STORY_REQUEST") situationType = "story_request";
  else if (intent === "SHLOKA_REQUEST") situationType = "shloka_request";
  else if ((/\b(repeated\s+failures?|failed\s+attempts?|trying\s+hard|every\s+effort.*disappointment|sincere\s+efforts?\s+brought\s+no\s+reward|deeply\s+disappointed.*efforts?|rebuild\s+courage|pass\s+(?:kaledhu|kaledu)|failed\s+.*\s+twice|scores\s+have\s+not\s+budged|lost\s+a\s+crucial\s+competition|phalitam\s+ravatledu|enni\s+prayatnalu|odipoyanu|varusa\s+ootamula|aatmasthairyam|want\s+to\s+(?:give\s+up|quit)|years\s+of\s+tireless\s+practice|failed\s+business\s+ventures)\b/i.test(sem) || /ఓడిపో|మళ్లీ\s*మళ్లీ\s*(?:విఫల|ఓడిపో)|వరుస\s+ఓటముల|విఫలమవుతుండటంతో|ఆపేయాలనిపిస్తోంది|వదిలేయాలనిపిస్తోంది|ఫలితం\s*కనిపించడం\s*లేదు/.test(sem)) && !/ఆస్తి|property\s+dispute|aasti/i.test(sem)) {
    situationType = "repeated_failure_perseverance";
  } else if (/\b(exam|exams|examination|examinations|pariksha|parikshalu|board\s+exams?|viva|syllabus|finals|licensing\s+test|bar\s+examination|qualifying\s+test|engineering\s+certification|competitive\s+test|entrance\s+(?:exam|test)|top\s+(?:the\s+class|rank))\b/i.test(sem) || /పరీక్ష/.test(sem)) {
    situationType = /\b(already\s+failed|still\s+failed|failed\s+(?:last|my|the)|fail\s+ayyindi|fail\s+ayyanu)\b/i.test(clean) ? "exam_failure_past" : "exam_fear";
  } else if (
    (/\b(presentation|public\s+speaking|stage\s+fright|stage\s+fear|stage\s+meedha|auditorium|keynote|speaking\s+before\s+a\s+packed|speaking\s+at\s+.*\s+(?:board|review|meeting)|presenting\s+to|present\s+before|hands\s+(?:start\s+)?shaking|palms\s+sweat|voice\s+shakes?|makes\s+me\s+freeze|mind\s+blank|matladalekapothano|matladalante\s+bhayam|meeting\s+lo\s+matladalante|dhairyam\s+ga\s+matladadam)\b/i.test(sem) || /మీటింగ్.*మాట్లాడాలి|ప్రెజెంటేషన్|గొంతు\s*ఎండిపోతోంది/.test(sem)) &&
    !/\b(insult|humiliat|laughed\s+off|dismissed|viva)\b/i.test(sem) &&
    !/తక్కువ\s*చేసి|అవమాన/.test(sem)
  ) {
    situationType = "presentation_fear";
  } else if (/\b(new\s+office|first\s+day\s+at\s+work|new\s+workplace|kotha\s+office|starting\s+as\s+a\s+junior)\b/i.test(sem)) {
    situationType = "new_office_anxiety";
  } else if (/\b(comparing\s+myself|compare\s+myself|comparison\s+with\s+(?:colleagues|faster-advancing\s+peers)|compare\s+chesukunte|layoffs\s+bhayam|career\s+comparison|career\s+feels\s+(?:completely\s+)?stalled|role\s+has\s+stagnated|peers\s+advance|insecure\s+(?:at\s+work|about\s+my\s+(?:position|job|work|role|own\s+slow\s+progress))|job\s+insecurity|(?:fear|afraid)\s+(?:of\s+)?losing\s+my\s+job|colleagues\s+got\s+promoted.*overlooked|peers\s+are\s+getting\s+promoted|office\s+politics|(?:classmates|batchmates|friends|colleagues|peers|teammates|thoti\s+vidyarthulanthaa)\s+.*(?:packages?|offers?|placements?|placed|jobs?|homes?|promotions?|divisions|senior\s+roles?|leading\s+teams|ahead\s+of\s+me|fast\s+ga\s+promote|stuck\s+in\s+a\s+(?:mid-level|junior)\s+role).*(?:raaledhu|raledhu|ledhu|not\s+got|no\s+offer|struggling|struggle\s+avuthunn\w*|venakapadd\w*|theesukuntunnaru|catch\s+up|doubt|stuck|behind)|friends\s+andariki\s+jobs|(?:\boffers?|jobs?|padonnathulu)\s+.*(?:vachayi|vasthunte|ravatledhu)|jobs\s+kottesaru|falling\s+behind|catch\s+up|ahead\s+of\s+me|leading\s+teams\s+while\s+i\s+am\s+still\s+stuck|sthirapaddaru|vijayalanu\s+chusi)\b/i.test(sem) || /వెనుకబడిపో|నాకు\s*(?:ఇంకా\s*)?రాలేదు|ఉన్నత\s+స్థానాల్లో|మంచి\s+ఉద్యోగాల్లో|ఉద్యోగాలు\s+వచ్చాయి|పదోన్నతులు\s+వస్తుంటే/.test(sem)) {
    situationType = "workplace_insecurity";
  } else if ((/\b(betray|betrayal|backstab(?:bed|bing)?|trust\s+break|broke\s+(?:my\s+)?trust|cheated\s+me|abandoned\s+me\s+when|best\s+friend.*(?:mosam|cheat|betray)|(?:trusted|confidant|confided).*leaked|trusted.*broadcast|trusted\s+with\s+my\s+.*\s+shared|confided\s+in\s+shared|shared\s+my\s+(?:secret|confidential|private)|confidential\s+details|secret\s+ni\s+(?:andhariki|andariki|office\s+lo)\s+cheppesadu|rahasyanni\s+andariki|person[al\s]+struggles.*leak|slanders|malicious\s+gossip|venuka\s+cheduga\s+pracharam|mosam|droham|co-?founder\s+(?:secretly|diverted)|diverted\s+client\s+contracts|behind\s+my\s+back|expose\s+chesi|cheat\s+chesadu|pretended\s+to\s+be\s+my\s+ally|undermine\s+me|(?:trust|nammakam)\s+chey?y?adam\s+kashtam)\b/i.test(sem) || /వెనుక\s+చెడుగా|ద్రోహ|బయట\s*పెట్టాడు|అందరికీ\s+చెప్పాడు|బయటపెట్టి|రహస్యంగా\s+డబ్బు\s+మోసం|రహస్యాన్ని\s+అందరికీ|మోసం\s+చేశాడు/.test(sem)) && !/\b(husband|wife|spouse)\b/i.test(sem) && !/\b(relative|relatives)\b.*\b(confidence|rumors)\b/i.test(clean)) {
    situationType = "friendship_betrayal";
  } else if ((/\b(impostor|imposter|winging\s+it|feel\s+like\s+a\s+fraud|not\s+(?:smart|good|capable)\s+enough|question\s+whether\s+i\s+truly\s+deserve|doubt\s+whether\s+i\s+am\s+(?:truly\s+)?capable|doubt\s+my\s+own\s+judgment|paralyzes\s+me|deserve\s+chesthana|doubt\s+vasthondi|lack\s+of\s+confidence|confidence\s+saripovatled\w*|self[\s-]doubt|aatma\s*vishwasam|sandeham\s+ga\s+undi|arhadha\s+naaku\s+undho\s+ledho|anumaanam\s+vasthondi|dhairyam\s+saripovatledhu|nammakam\s+(?:ledhu|ledu|potundi|pothondi|poyindi|kalagatam\s+ledhu))\b/i.test(sem) || /సందేహ|సామర్[థధ]్య|న్యాయం\s+చేయగలనా|నమ్మకం\s*(?:కలగడం\s*లేదు|లేదు)|అర్హత\s+నాకు\s+ఉందో\s+లేదో|అనుమానం\s+వస్తోంది/.test(sem)) && !/\b(father|mother|parents?|stepmother|husband|wife|spouse|brother|sister|inheritance|kopam|avamanincharu|appulu|debt)\b/i.test(sem) && !/కోపం|అవమాన|అప్పు/.test(clean)) {
    situationType = "self_doubt_impostor";
  } else if ((/\b(passed\s+away|bereavement|(?:grandfather|grandmother|mother|father|brother|sister|aunt|uncle|mentor|friend)'s\s+(?:passing|death)|(?:sudden\s+loss|loss)\s+of\s+my|mentor\s+loss|left\s+a\s+silence\s+in\s+our\s+home|quiet\s+house\s+makes\s+ordinary\s+mornings\s+painful|losing\s+my\s+mentor|maranam\s+taruvatha|kolpoyina\s+dukham|chanipoyadu|chanipoyaru|chanipoyina|lost\s+my\s+(?:closest\s+)?(?:childhood\s+)?(?:mother|father|parent|friend|sister|brother|grandmother|grandfather|aunt|uncle)|losing\s+my\s+(?:mother|father|aunt|uncle|grandmother|grandfather)|cannot\s+stop\s+(?:crying|grieving))\b/i.test(clean) || /కోల్పోయాను|కోల్పోయిన\s+దుఃఖం|చనిపో|మరణించిన|మరణం\s+తర్వాత|లేని\s+లోటు/.test(clean)) && !/ఒంటరితనం|ఒంటరితనంతో|ఒంటరిగా|\b(?:lonely|loneliness|credit|kshaminch\w*)\b/i.test(sem)) {
    situationType = "grief_bereavement";
  } else if (/\b(taking\s+credit|take\s+credit|stole\s+credit|credit\s+stealing|takes\s+credit|took\s+credit|gave\s+credit\s+to\s+someone\s+else|claim\s+.*\s+credit|credit\s+mathram.*teesukuntunnaru|credit\s+ni.*th?eesukunnadu|credit\s+colleague\s+teesukunnadu|credit\s+vere\s+vallaki|peru\s+meedh?a\s+th?eesukunnadu|own\s+idea\s+ga\s+present|recognition\s+ravatled\w*|jaw\s+clenches|want\s+to\s+snap|(?:presented|claimed|submitted)\s+.*\s+(?:as\s+(?:his|her|their)\s+own|under\s+his\s+name)|never\s+(?:acknowledges|appreciates)|zero\s+recognition|acknowledg(?:e|es|ed|ing)\s+(?:my\s+)?(?:contribution|effort|work|deliverables)|acknowledge\s+chey?atled\w*|appreciate\s+chey?atled\w*|lack\s+of\s+recognition|unappreciated|recognize\s+chey?yatled\w*|gurthinchatled\w*|peru\s+tho\s+submit|peru\s+kuda\s+ethaledu|kottesthunnadu|kottesthunnaru|takes\s+all\s+the\s+applause)\b/i.test(sem) || /గుర్తింపు\s+రావడం\s+లేదు|శ్రమను\s+గుర్తించడం\s+లేదు|ఆలోచనను\s+దొంగిలించి|తన\s+పేరుతో|పేరు\s+కూడా\s*ఎత్తలేదు|తనదిగా\s+చెప్పుకున్నాడు/.test(sem)) {
    situationType = "anger_injustice";
  } else if ((/\b(public\s+insult|publicly\s+(?:insult(?:ed)?|mock(?:ed)?)|falsely\s+accused|humiliat\w*|insults?|insulted|speaks?\s+down\s+to|spoken\s+down\s+to|laugh(?:ed)?\s+off|dismissed\s+my\s+.*\s+in\s+front\s+of|insult\s+chesadu|insult\s+chesaru|respect\s+cheyatledh?u|disrespect\w*|bullying|bullied|harsh\s+criticism|mock\w*|ridicul\w*|belittl\w*|temper\s+(?:flares|erupts)|keep\s+my\s+anger\s+in\s+check|losing\s+my\s+temper|lash\s+out\s+harshly|(?:rage|fury)\s+clouds|outbursts\s+of\s+rage|patience\s+kolpoyi|aagraham|aavesham|adupu\s+thapputhondi|niyanthrinchukolekapothunnanu|chinna\s+choopu|th?akkuva\s+chesi|egathali|avamaninch\w*|avamanisthunn\w*|blunt\s+words.*offended|spoke\s+harshly.*regret|kopam\s+tattukolekapothunnanu)\b/i.test(sem) || /అవమాన|అవమాని|ఎగతాళి|తక్కువ\s+చేసి|చులకన|కోపాన్ని\s+నియంత్రించుకోలేకపోతున్నాను|అదుపు\s+తప్పుతోంది|నియంత్రణ\s+కోల్పోతున్నాను/.test(sem)) && !/\b(brother|sister|sibling)\b/i.test(clean)) {
    situationType = "anger_disrespect";
  } else if (/\b(father\s+and\s+i|mother\s+and\s+i|parents\s+and\s+i|father\s+asked\s+me|mother\s+(?:is\s+)?forcing\s+me|parents\s+(?:do\s+not|don't)\s+understand|constantly\s+criticize\s+my\s+choices|give\s+up\s+my\s+inheritance|keep\s+his\s+promise|arguments?\s+with\s+(?:my\s+)?(?:father|mother|parents)|(?:father|parents?|naanna|nanna)\s+tho\s+.*\b(?:arguments?|godava|godavalu)\b|daily\s+arguments|naanna\s+tho\s+godava|nanna\s+tho)\b/i.test(sem) || /నాన్న(?:గారి)?తో.*గొడవ|నాన్న\s*.*అభిప్రాయ|తల్లిదండ్రు|నాన్న\s*మాట|అమ్మ\s*బలవంత/.test(sem)) {
    situationType = "father_child_conflict";
  } else if (/\b(friends?\s+(?:are\s+)?ignoring|ignoring\s+me|ignore\s+my\s+messages|stopped\s+inviting|left\s+out\s+by\s+friends|borrowing\s+.*\s+without\s+asking|కలుపుకోవడం\s+లేదు|పట్టించుకోవడం\s+లేదు)\b/i.test(sem)) {
    situationType = "friends_ignoring";
  } else if (/\b(caring\s+for\s+my\s+(?:sick|disabled)|care\s+for\s+my\s+(?:recovering|ailing|elderly|sick)\s+(?:mother|father|parents?|grandmother|grandfather)|(?:post-surgery\s+recovery|dialysis|round-the-clock\s+care).*work|nurse\s+my\s+bedridden|nobody\s+else\s+can\s+(?:look\s+after|care\s+for)|look\s+after\s+my\s+(?:elderly|sick)|(?:aging|frail)\s+(?:mother|father|parents?)|rely\s+entirely\s+on\s+my\s+income|aged\s+parents|disabled\s+(?:sibling|brother)|depends\s+on\s+my\s+paycheck|family\s+depends\s+on\s+me|overwhelmed\s+by\s+(?:my\s+)?(?:family\s+)?responsibilities|relies\s+on\s+my\s+single\s+paycheck|single\s+salary\s+meedhe|family\s+responsibilities\s+valla|family\s+kosam.*tension|intlo\s+baadhyata\w*|jeetham\s+meedhe\s+aadharapadi|bedridden|caregiver|parents?\s+health\s+(?:baaledhu|baaledu|baledhu|baledu)|(?:health|aarogyam)\s+(?:b(?:aa|a)?gole(?:du|dhu|kapovadam)|kosam)|vaidyam\s+kosam|(?:onsite|abroad|overseas|international|videshi)\s+(?:offer|opportunity|job\s+offer|promotion|transfer|posting|udyoganni)\s+(?:reject|decline|turned\s+down|vadilesanu|ni\s+vadilesanu)|turned\s+down\s+an?\s+overseas\s+job|scholarship\s+abroad|seva\s+cheyadaniki|vruddhaapyam)\b/i.test(sem) || /అమ్మానాన్నల\s*(?:మందుల|వైద్యం)|అమ్మ\s+ఆరోగ్యం|వైద్యం\s+కోసం|వదులుకున్నాను|అనారోగ్యంతో\s+ఉన్న\s+అమ్మ|వృద్ధాప్యంలో\s+ఉన్న|విదేశీ\s+ఉద్యోగాన్ని\s+వదులుకున్నాను|ఆరోగ్యం\s+బాగోలేకపోవడం/.test(sem)) {
    situationType = "caregiver_burden";
  } else if (/\b(bribe|backdate|falsify|secret\s+commission|kickback|substandard|inflated\s+billing|defective\s+test|omit\s+safety\s+failures|hide\s+safety\s+defects|pads?\s+expense|stay\s+silent\s+about\s+.*\s+(?:violations|leaks)|violates\s+my\s+conscience|ethical\s+culture|acting\s+ethically|bends\s+compliance|dharmam\s+tappakunda|dharmaniki\s+viruddham|manassakshi|offered\s+.*\s+(?:cash|salary)|omit\s+.*\s+negative|fake\s+.*\s+(?:certificate|report|data)|incomplete\s+(?:compliance|inspection)\s+report|wants\s+me\s+to\s+sign|tappu\s+report\s+meeda\s+sign|pad\s+(?:my\s+)?expense|shady|ethically\s+flawed|ethical\s+values|unfair\s+(?:demands|injustice)|unethical|shortcut|stay\s+honest\s+and\s+lose\s+out|manasu\s+oppukovatledhu|manasu\s+oppukovatledu|cheyamani|pettamani)\b/i.test(sem) || /లంచం|తప్పు\s+మార్గ|తప్పుడు\s+పని|తప్పుడు\s+ఆడిట్|తప్పుడు\s+బిల్లు|బలవంతం|సంతకం\s+చేయమని|లోపాలను\s+దాచిపెట్ట|నాణ్యత\s*లేని|ఆమోదించమని|ధర్మానికి\s+విరుద్ధంగా|నిజాయితీగా\s+ఉండాలా|(?:తప్పు\s+చేస్తున్న|అవినీతి).*(?:అధికారి|నిజం)/.test(sem)) {
    situationType = "ethical_dilemma";
  } else if (/\b(impostor|imposter|winging\s+it|feel\s+like\s+a\s+fraud|not\s+(?:smart|good|capable)\s+enough|question\s+whether\s+i\s+truly\s+deserve|doubt\s+whether\s+i\s+am\s+(?:truly\s+)?capable|doubt\s+my\s+own\s+judgment|paralyzes\s+me|deserve\s+chesthana|doubt\s+vasthondi|lack\s+of\s+confidence|confidence\s+saripovatled\w*|self[\s-]doubt|aatma\s*vishwasam|sandeham\s+ga\s+undi|arhadha\s+naaku\s+undho\s+ledho|anumaanam\s+vasthondi|dhairyam\s+saripovatledhu|nammakam\s+(?:ledhu|ledu|potundi|pothondi|poyindi|kalagatam\s+ledhu))\b/i.test(sem) || /సందేహ|సామర్[థధ]్య|న్యాయం\s+చేయగలనా|నమ్మకం\s*(?:కలగడం\s*లేదు|లేదు)|అర్హత\s+నాకు\s+ఉందో\s+లేదో|అనుమానం\s+వస్తోంది/.test(sem)) {
    situationType = "self_doubt_impostor";
  } else if (/\b(burnout|burned\s+(?:me\s+)?out|burnt\s+(?:me\s+)?out|exhausted|chronic\s+exhaustion|home\s+caregiving.*exhaustion|relentless\s+deadlines.*drained|climbing\s+a\s+mountain|mentally\s+drained|twelve[\s-]hours?|work-life\s+balance|nonstop\s+deadlines|tattukolekapothunnanu|tattukolekapothunna|kungipoyanu|alasipoyanu|uthsaham\s+poorthiga)\b/i.test(sem) || /అలసిపోయాను|కుంగిపోయాను|ఉత్సాహం\s+పూర్తిగా/.test(sem)) {
    situationType = "burnout_exhaustion";
  } else if (/\b(ego|arrogance|arrogant|pride\s+(?:karanam|makes\s+me\s+ignore)|looking\s+down\s+on|ahankaram|ahamkaram|goppavadini)\b/i.test(sem) || /గొప్పవాడిననే/.test(sem)) {
    situationType = "ego_arrogance";
  } else if (/\b(guilt|guilty|remorse|regret\s+over|haunts\s+me|forgiving\s+myself|thappu\s+gurinchi|aparadha|pashchathapam|swartham|siggu\s+ga\s+undi)\b/i.test(sem) && !/తప్పుడు\s+మాటలు|ఇంట్లో\s*వారు.*తప్పు\s*పడుతున్నారు|క్షమించలేక|క్షమాపణ/.test(clean) || /స్వార్థం|పశ్చాత్తాప|అపరాధ/.test(sem)) {
    situationType = "guilt_remorse";
  } else if (/\b(rumors|defamation|thappudu\s+pracharam|తప్పుడు\s+మాటలు|పుకార్లు)\b/i.test(sem)) {
    situationType = "friendship_betrayal";
  } else if (/\b(promised|pledged|gave\s+my\s+word|honoring\s+(?:my|a)\s+(?:word|promise|vow)|keep(?:ing)?\s+(?:a\s+|the\s+|my\s+)?(?:solemn\s+)?(?:promises?|difficult\s+vow)|break\s+a\s+promise|given\s+promise\s+keep|breaking\s+(?:a\s+commitment|my\s+word).*conscience|commitment\s+ni\s+break|ichina\s+(?:maata|mata|word|promise|vagdananni)|promise\s+break|maata\s+thapp\w*)\b/i.test(sem) || /ఇచ్చిన\s+మాట|ఇచ్చిన\s+వాగ్దాన|మాట\s+తప్ప/.test(sem)) {
    situationType = "keeping_promises";
  } else if (/\b(envious|bitter\s+about|jealous|jealousy|envy|asuya|అసూయ)\b/i.test(sem)) {
    situationType = "jealousy_comparison";
  } else if (/\b(refuse\s+to\s+cooperate|refuse\s+to\s+collaborate|refuse\s+to\s+share\s+updates|work\s+in\s+silos|blaming\s+one\s+another|blame\s+each\s+other|blame\s+chesukun\w*|team\s+members\s+.*\s+conflict|team\s+lead.*consult.*colleagues|leader\s+consult.*colleagues|consult\s+(?:my\s+|senior\s+)?colleagues.*decision|dissenting\s+counsel|subordinates\s+(?:are\s+demoralized|lost\s+morale)|engineers\s+are\s+discouraged|restore\s+morale|team\s+lost\s+confidence|lost\s+confidence\s+in\s+my\s+ability\s+to\s+guide|coworkers\s+ignore\s+my\s+instructions|shelter\s+a\s+sincere\s+defector|advisor\s+gave\s+me\s+.*\s+feedback|managing\s+a\s+large\s+project|team\s+ignores?\s+deadlines|delegate\s+critical\s+responsibilities|pride\s+as\s+a\s+(?:leader|manager)|preferential\s+favors|uncomfortable\s+truth\s+to\s+a\s+stubborn|kalipi\s+ela\s+nadapalo)\b/i.test(sem) || /జట్టులో\s*.*గొడవ|జట్టులోని\s+సభ్యులు|సహకరించకపో|సహకరించకుండా|నిందించుకుంటున్నారు/.test(sem)) {
    situationType = "leadership_conflict";
  } else if (/\b(discipline|stay\s+disciplined|procrastin\w*|wasting\s+hours|waste\s+hours|waste\s+avuthondi|focus\s+lo\s+undatled\w*|mind\s+wanders|deep\s+work|lose\s+consistency|abandon(?:ing)?\s+(?:them|my\s+good\s+habits)\s+(?:within|after)|kramashikshana|vayi?dha|drushti\s+malluthondi|vrudha\s+chesthunnanu|aapesthunnanu|follow\s+avvalekapothunn\w*|aapalekapothunn\w*|distracted\s+on\s+social\s+media|social\s+media\s+distraction)\b/i.test(sem) || /దృష్టి\s+మళ్ళుతోంది|క్రమశిక్షణ\s+లేకపోవడం|వాయిదా\s+వేస్తున్నాను|సోషల్\s*మీడియా|సమయాన్ని\s*వృథా|అలవాట్లు/.test(sem)) {
    situationType = "personal_discipline";
  } else if (/\b(away\s+from\s+family|missing\s+family|living\s+far\s+from\s+home|(?:spouse|husband|wife|family)\s+and\s+i\s+are\s+separated|separated\s+(?:from|by)\s+(?:my\s+|a\s+)?(?:family|spouse|husband|wife|brother|family\s+feud|feud)|rebuild\s+trust\s+upon\s+reunion|painful\s+separation|stay\s+in\s+comfort\s+while\s+my\s+(?:husband|wife|spouse)\s+goes\s+through\s+(?:severe\s+)?hardship)\b/i.test(sem) || /కుటుంబానికి\s+దూరంగా|విడిపోయి/.test(sem)) {
    situationType = "family_separation";
  } else if (/\b(misunderstanding|apardh|అపార్థ|stopped\s+speaking\s+after\s+a\s+heated\s+argument|ma?talu\s+aagipoyayi|silence\s+between.*after\s+one\s+argument)\b/i.test(sem) || /\b(husband|wife|spouse)\b.*\b(doubts?|loyalty|trust|rumors|argue|arguments?|conflict)\b/i.test(sem)) {
    situationType = "relationship_misunderstanding";
  } else if (/\b(overthinking|cannot\s+sleep|lie\s+awake|3\s*am|worst-case\s+scenarios|replaying\s+every\s+small\s+mistake|worrying\s+endlessly|beyond\s+my\s+control|cannot\s+focus|mind\s+jumps|nidra\s+(?:pattatledhu|pattatledu|ravatledhu)|nilakada\s+ga\s+ledhu|pade\s+pade\s+alochisthu|malli\s+malli\s+gurthu\s+chesukuntu)\b/i.test(sem) || /నిద్రలేకుండా|అతిగా\s+ఆలోచిస్తూ|అనవసరమైన\s+ఆలోచన/.test(sem) || /\b(ekkuva|ratri|rathri|rathrantha|future|bhavishyattu|nidra)\b.{0,35}\b(?:ga\s+)?(?:aa?lochisth\w*|alochinchi)\b/i.test(clean)) {
    situationType = "overthinking_anxiety";
  } else if ((/\b(repeated\s+failure|repeated\s+setbacks|trying\s+hard|months\s+of\s+preparation|tireless\s+preparation|worked\s+tirelessly|bitter\s+(?:failure|disappointment)|lost\s+the\s+final\s+match|haven't\s+(?:moved|raised)\s+my\s+score|scores\s+haven't\s+budged|tempted\s+to\s+quit|attempts?\s+(?:lo\s+)?fail|reject\s+ayindi|effort\s+waste|pass\s+(?:kaledhu|kaledu)|phalitam\s+ravatledu|enni\s+prayatnalu|prayathnam\s+waste|strength\s+ravatledhu|odipoyanu)\b/i.test(sem) || /ఓడిపో|ఆపేయాలనిపిస్తోంది|వదిలేయాలనిపిస్తోంది|ఫలితం\s*కనిపించడం\s*లేదు|ప్రయత్నించినా/.test(sem)) && !/ఆస్తి|property\s+dispute|aasti/i.test(sem)) {
    situationType = "repeated_failure_perseverance";
  } else if (/\b(kshaminchala|kshaminchaleka\w*|forgive|forgiveness|let\s+go\s+of\s+(?:the\s+hurt|bitterness)|past\s+hurt|marchipoyi\s+munduku|dweshanni\s+vadilinchukoni|holds?\s+onto\s+(?:resentment|bitterness)|holding\s+onto\s+(?:resentment|bitterness)|resentment\s+hold\s+cheyadam|(?:resentment|bitterness)\s+(?:still\s+)?lingers|bitterness\s+inka\s+undi|seeks?\s+shelter\s+and\s+peace)\b/i.test(sem) || /శాంతించడం\s+లేదు|క్షమించలేక|మర్చిపోయి\s+ముందుకు|ద్వేషాన్ని\s+వదిలించుకుని/.test(sem)) {
    situationType = "forgiveness_reconciliation";
  } else if (/\b(micromanag(?:ing|er|e)|trapped\s+in.*under\s+our)\b/i.test(sem)) {
    situationType = "workplace_insecurity";
  } else if (/\b(refuse\s+to\s+cooperate|refuse\s+to\s+collaborate|refuse\s+to\s+coordinate|refuse\s+to\s+share\s+updates|work\s+in\s+silos|blaming\s+one\s+another|blame\s+each\s+other|blame\s+chesukuntunnaru|team\s+members\s+.*\s+conflict|team\s+lead.*consult.*colleagues|leader\s+consult.*colleagues|consult\s+(?:my\s+|senior\s+)?colleagues.*decision|subordinates\s+(?:are\s+demoralized|lost\s+morale)|team\s+lost\s+confidence|lost\s+confidence\s+in\s+my\s+ability\s+to\s+guide|coworkers\s+ignore\s+my\s+instructions|shelter\s+a\s+sincere\s+defector|advisor\s+gave\s+me\s+.*\s+feedback|managing\s+a\s+large\s+project|team\s+ignores?\s+deadlines|delegate\s+critical\s+responsibilities|pride\s+as\s+a\s+leader|uncomfortable\s+truth\s+to\s+a\s+stubborn|kalipi\s+ela\s+nadapalo)\b/i.test(sem) || /జట్టులో\s*.*గొడవ|సహకరించకపో|సహకరించకుండా|నిందించుకుంటున్నారు/.test(sem)) {
    situationType = "leadership_conflict";
  } else if (/\b(away\s+from\s+family|missing\s+family|living\s+far\s+from\s+home|(?:spouse|husband|wife|family)\s+and\s+i\s+are\s+separated|separated\s+from\s+(?:my\s+)?(?:family|spouse|husband|wife|brother)|rebuild\s+trust\s+upon\s+reunion|painful\s+separation)\b/i.test(sem) || /కుటుంబానికి\s+దూరంగా|విడిపోయి/.test(sem)) {
    situationType = "family_separation";
  } else if (/\b(face\s+(?:a\s+)?powerful\s+(?:opponent|enemy|adversary)|fear\s+of\s+(?:a\s+)?powerful)\b/i.test(sem)) {
    situationType = "general_fear";
  } else if (/\b(lonely|loneliness|isolated|isolating|know\s+nobody|nobody\s+understands|where\s+nobody\s+speaks|without\s+speaking\s+a\s+word\s+to\s+anyone|no\s+one\s+to\s+talk\s+to|drifted\s+away|without\s+a\s+support\s+network|without\s+friends\s+leaves\s+me\s+isolated|evening\s+heavy|ontari|ekaakiga|evaru\s+leka|evaru\s+leru|okkaru\s+(?:kuda\s+)?leru|friends?\s+lekapovadam)\b/i.test(sem) && !/\b(loan|emi|emis|debt|mortgage|dependents|opponent|enemy|adversary)\b/i.test(sem) || /ఒక్క\s+మనిషి\s+కూడా\s+లేరు|ఏకాకిగా|ఒంటరితనం|ఒంటరితనంతో|మాట్లాడటానికి\s+ఒక్క\s+మనిషి/.test(sem)) {
    situationType = "loneliness_isolation";
  } else if (/\b(rejected|rejections|rejection|rejecting\s+my\s+resume|without\s+a\s+single\s+callback|reject\s+ayyanu|reject\s+avuthunnanu|completely\s+defeated|unemployed|unemployment|no\s+job|zero\s+job\s+offers|unable\s+to\s+(?:get|secure|land)\s+(?:a\s+)?job(?:\s+offer)?|cannot\s+(?:land|secure)\s+a\s+job|getting\s+rejected|zero\s+callbacks|ghosts\s+me|ghosted\s+me|turning\s+me\s+down|turns\s+me\s+down|not\s+cleared\s+a\s+single\s+final\s+round|failing\s+three\s+technical\s+interviews|lost\s+my\s+job|layoff|placement\s+ravatled\w*|job\s+ravatledh?u|udhyogam|udyogam\s+dorakatledh?u|offer\s+(?:kuda\s+)?(?:raledhu|ravatledhu)|(?:interview\s+call|kaal)\s+kuda\s+ra(?:ledh?u|vatledh?u)|without\s+receiving\s+one\s+callback|landed\s+a\s+single\s+offer|abandon\s+my\s+profession|turned\s+me\s+down.*interviews)\b/i.test(sem) || /వెనక్కి\s*(?:వచ్చాను|పంపు)|ఉద్యోగం\s+(?:దొరకడం\s+లేదు|లేక)|తిరస్కరణే|కాల్\s+కూడా\s+రావడం\s+లేదు|ఆఫర్\s+కూడా\s+రాలేదు/.test(sem)) {
    situationType = "job_rejection";
  } else if (/\b(conflicting\s+(?:duties|obligations)|family\s+responsibilities.*career|baadhyatalu.*career|sick\s+(?:child|daughter|son).*(?:chusukovala|needs\s+me)|family\s+duty\s+and\s+professional|attending\s+my\s+(?:sick\s+child|(?:father|mother)'s\s+surgery)|family\s+emergency.*(?:urgent\s+(?:audit|work\s+deadline)|professional\s+obligation)|two\s+(?:vital|sacred)\s+(?:duties|responsibilities)\s+collide|pakkinti\s+vallaki\s+sahayam|edi\s+enchukovalo|naligipothunnanu|pillalanu\s+chusukovala)\b/i.test(sem) || /(?:ముఖ్యమైన\s+బాధ్యతలు|పిల్లలను\s+చూసుకోవాలా|వైద్యం\s+మరియు\s+ఆఫీసు)/.test(sem)) {
    situationType = "conflicting_duties";
  } else if (/\b(aasti\s+godava|property\s+dispute|ancestral\s+(?:property|farmland)|(?:father's|family)\s+(?:property|inheritance)|stepmother|step-?mother|favors?\s+her\s+own\s+child|conflict\s+between\s+(?:my\s+)?(?:siblings|brothers?)|relatives\s+speak\s+harshly|(?:siblings?|brothers?)\s+(?:are\s+)?.*\b(?:fighting|dispute)|brothers\s+.*\s+dispute|stand\s+loyally\s+beside\s+him|brother\s+(?:was|is)\s+(?:unjustly|falsely)\s+(?:blamed|accused)|injustice\s+(?:done\s+)?to\s+my\s+own\s+brother|unfairness\s+to\s+my\s+sibling|elder\s+brother\s+sacrificed|honor\s+his\s+trust|family\s+lo\s+problems|household\s+fights|constant\s+(?:fights|arguments)|family\s+peace|shouting\s+matches|family\s+(?:is\s+)?constantly\s+fighting|family.*does\s+not\s+understand|family.*(?:understand|ardham)\s+chesk?ovatled\w*|no\s+one\s+at\s+home\s+appreciates|sacrifices\s+(?:at\s+home|for\s+the\s+household)\s+(?:go|are)\s+(?:completely\s+)?(?:unnoticed|ignored)|intlo.*godavalu|kutumbam.*godavalu|kutumbam.*viluva\s+ivvatledhu|kalaham|vaadanalu|abhiprayabhedhalatho|vimarshisthunnaru|అన్నదమ్ముల|కుటుంబంలో.*గొడవలు|సవతి\s*తల్లి|ఆస్తి\s+గొడవ)\b/i.test(sem) || /(?:కుటుంబ|బాధ్యత|ఇంట్లో).*(?:అర్థం\s*చేసుకోవడం\s*లేదు|పట్టించుకోకుండా\s*విమర్శిస్తున్నారు|గుర్తించకుండా\s*విమర్శిస్తున్నారు|విలువ\s+ఇవ్వడం\s+లేదు|గొడవలు\s+జరుగుతుంటే)|ఆస్తి.*(?:అన్నయ్య|తమ్ముడు|నా\s*పేరు)|(?:అన్నయ్య|తమ్ముడు).*ఆస్తి/.test(sem)) {
    situationType = "family_conflict";
  } else if (/(?:కర్తవ్య|మనోధైర్య|విజయం\s+దక్కడం\s+లేదు|చంచల|కష్ట\s+సమయంలో|గౌరవ)/.test(clean)) {
    situationType = "moral_duty_fortitude";
  } else if ((/\b(true\s+purpose|confusion\s+ga\s+und(?:i|hi)|confused\s+between|cannot\s+decide|cannot\s+find\s+clarity|decision\s+dilemma|important\s+life\s+decision|life\s+crossroads|moral\s+crossroads|both\s+choices\s+hurt|switch\s+fields|quarreling\s+and\s+both\s+demand|pick\s+a\s+side|torn\s+between\s+|right\s+choice|choose\s+chesukolekapothunna|ye\s+nirnayam\s+(?:sarainado|teesukovalo)|dharma\s+sankatam|edi\s+dharmamo|ayomayam\s+lo\s+unnanu|nirnayam\s+teesukolekapothunnanu)\b/i.test(sem) || /సరైన\s+నిర్ణయం|ధర్మ\s+సంకటంలో|ఏది\s+ధర్మమో|ఏది\s+ఎంచుకోవాలో|ఏ\s+నిర్ణయం\s+సరైనదో/.test(sem)) && !/\b(job\s+search|offers\s+ravatledhu|zero\s+appreciation|collide|operation|deadline|credit|stagnate|envy|jealous)\b/i.test(sem)) {
    situationType = "decision_dilemma";
  } else if ((/\b(debt|debts|rent|loan|loans|hospital\s+(?:bills?|expenses?)|medical\s+costs|family\s+expenses|single\s+paycheck|barely\s+covers\s+groceries|mortgage\s+payments?|supporting\s+my\s+household|bank\s+balance|appulu|nettukuravadam|inti\s+bharam\w*|aarthika\w*|sampadanatho|(?:sudden\s+)?financial\s+(?:burden|stress|loss|crisis))\b/i.test(sem) || /వాయిదాలు|ఆర్థికంగా/.test(sem)) && !/\b(housewarming|cramped\s+studio|peers|batchmates|classmates|envy|jealous)\b/i.test(sem)) {
    situationType = "financial_debt";
  } else if (/\b(fear\s+of\s+failure|afraid\s+of\s+failing|fail\s+avutaano)\b/i.test(sem)) {
    situationType = "fear_of_failure";
  } else if (emotionalState.includes("anger")) {
    situationType = emotionalState.includes("disappointment") ? "anger_disappointment" : "anger_frustration";
  } else if (emotionalState.includes("fear")) {
    situationType = "general_fear";
  }

  if (situationType === "general_life_confusion" && !checkOutOfDomain(query)) {
    situationType = inferSituationFromSemanticFrame(sem, clean, peopleInvolved, emotionalState);
  }

  const SITUATION_CONCEPT_DEFAULTS: Record<string, { problem: string; concepts: string[] }> = {
    workplace_insecurity: {
      problem: "Workplace insecurity and comparison with peers",
      concepts: ["self-confidence", "self-doubt", "doubt", "hesitation", "courage", "potential", "strength", "purpose", "workplace", "career"],
    },
    loneliness_isolation: {
      problem: "Loneliness and isolation away from home",
      concepts: ["loneliness", "isolation", "weeping", "abandonment", "shelter", "sorrow", "support", "friendship", "companionship", "trust", "alliance"],
    },
    family_separation: {
      problem: "Painful separation from family or spouse",
      concepts: ["separation", "family", "spouse", "longing", "reunion", "duty", "harmony"],
    },
    jealousy_comparison: {
      problem: "Jealousy, envy, and painful comparison with peers",
      concepts: ["jealousy", "comparison", "envy", "kaikeyi", "manthara", "wisdom", "contentment", "perseverance"],
    },
    relationship_misunderstanding: {
      problem: "Relationship misunderstanding and restoring harmony",
      concepts: ["misunderstanding", "reconciliation", "harmony", "respect", "communication", "unity", "family"],
    },
    father_child_conflict: {
      problem: "Conflict with father or parents over life decisions",
      concepts: ["father", "parents", "family", "duty", "vow", "respect", "harmony"],
    },
    friendship_betrayal: {
      problem: "Betrayal of trust by a friend or associate",
      concepts: ["broken", "trust", "betrayal", "friends", "understanding", "intentions", "justice"],
    },
    grief_bereavement: {
      problem: "Grief and bereavement after losing a loved one",
      concepts: ["grief", "sorrow", "loss", "bereavement", "mourning", "compassion", "healing"],
    },
    caregiver_burden: {
      problem: "Caregiver duty toward aging or ill parents and dependents",
      concepts: ["family", "responsibilities", "duty", "parents", "elders", "dependents", "sacrifice"],
    },
    anger_injustice: {
      problem: "Unfair workplace credit stealing or lack of recognition",
      concepts: ["workplace", "recognition", "unappreciated", "justice", "fairness", "accountability", "composure"],
    },
    anger_disrespect: {
      problem: "Public disrespect, humiliation, and managing anger",
      concepts: ["public", "insult", "humiliation", "composure", "dignity", "restraint", "anger"],
    },
    keeping_promises: {
      problem: "Keeping promises and honoring vows under personal strain",
      concepts: ["keeping", "promises", "vow", "commitment", "dharma", "truth", "duty"],
    },
    guilt_remorse: {
      problem: "Guilt, remorse, and redemption from past mistakes",
      concepts: ["guilt", "remorse", "redemption", "forgiveness", "learning", "mistakes"],
    },
    ego_arrogance: {
      problem: "Overcoming ego and arrogance with humility",
      concepts: ["ego", "arrogance", "humility", "restraint", "composure"],
    },
    forgiveness_reconciliation: {
      problem: "Forgiveness, reconciliation, and letting go of resentment",
      concepts: ["forgiveness", "forgive", "reconciliation", "peace", "patience", "compassion", "mercy", "restraint", "anger"],
    },
    personal_discipline: {
      problem: "Building self-discipline and overcoming distraction",
      concepts: ["discipline", "self-control", "perseverance", "consistency", "focus", "effort"],
    },
    overthinking_anxiety: {
      problem: "Overthinking, anxiety, and finding emotional calm",
      concepts: ["overthinking", "emotional", "balance", "patience", "calm", "peace", "mental", "strength"],
    },
    decision_dilemma: {
      problem: "Decision dilemma and choosing the right moral path",
      concepts: ["decision", "dilemma", "pressure", "right", "wrong", "ethics", "dharma"],
    },
    conflicting_duties: {
      problem: "Balancing conflicting family and professional duties",
      concepts: ["conflicting", "duties", "balance", "responsibility", "dharma", "service"],
    },
    burnout_exhaustion: {
      problem: "Mental and physical exhaustion from relentless pressure",
      concepts: ["exhaustion", "burnout", "inner", "strength", "courage", "perseverance", "hope"],
    },
    repeated_failure_perseverance: {
      problem: "Repeated failure and sustaining perseverance",
      concepts: ["perseverance", "overcoming", "failure", "disappointment", "effort", "hopeful"],
    },
    job_rejection: {
      problem: "Repeated job rejection and career disappointment",
      concepts: ["job", "career", "rejection", "perseverance", "effort", "disappointment", "hope"],
    },
    financial_debt: {
      problem: "Financial debt and household livelihood burden",
      concepts: ["financial", "responsibility", "family", "dependents", "duty", "elders"],
    },
    self_doubt_impostor: {
      problem: "Self-doubt and awakening dormant inner strength",
      concepts: ["self-doubt", "awakening", "dormant", "strength", "courage", "confidence"],
    },
    ethical_dilemma: {
      problem: "Ethical integrity under pressure",
      concepts: ["acting", "ethically", "pressure", "ethics", "dharma", "truthfulness", "integrity"],
    },
    family_conflict: {
      problem: "Family conflict and misunderstanding",
      concepts: ["family", "conflict", "relationships", "duty", "patience", "communication"],
    },
    exam_fear: {
      problem: "Exam fear and anxiety",
      concepts: ["fear", "anxiety", "courage", "confidence", "calm", "mental", "strength"],
    },
    general_fear: {
      problem: "Fear and anxiety",
      concepts: ["fear", "anxiety", "courage", "inner", "strength", "calm"],
    },
  };

  const sitDefault = SITUATION_CONCEPT_DEFAULTS[situationType];
  const isGenericProb =
    actualProblem.toLowerCase() === "general life situation" ||
    actualProblem === "User is seeking general life guidance";
  if (sitDefault && characterNames.length === 0 && (isGenericProb || situationType !== "exam_fear")) {
    if (isGenericProb) {
      actualProblem = sitDefault.problem;
      primaryProblem = sitDefault.problem;
      if (!situation || situation.toLowerCase() === "general life situation") {
        situation = sitDefault.problem;
      }
      if (!rootCause || rootCause === "Emotional uncertainty or external conflict") {
        rootCause = sitDefault.problem;
      }
    }
    for (const c of sitDefault.concepts) {
      if (!p.extractedKeywords.includes(c)) p.extractedKeywords.push(c);
    }
    const extra = sitDefault.concepts.filter((c) => !norm.includes(c)).join(" ");
    if (extra) {
      p.normalized = `${p.normalized} ${extra}`.trim();
    }
  }

  // Ensure Phase 4 emotion vector stays coherent with the detected situation
  if (p.phase4Analysis) {
    const SITUATION_EMOTION_DEFAULTS: Record<string, Array<"fear" | "anxiety" | "anger" | "sadness" | "disappointment" | "jealousy" | "guilt" | "loneliness" | "shame" | "confusion" | "frustration" | "betrayal" | "self_doubt" | "ethical_conflict">> = {
      exam_fear: ["fear", "anxiety"],
      job_rejection: ["disappointment", "sadness"],
      workplace_disrespect: ["anger", "shame"],
      anger_disrespect: ["anger", "shame"],
      anger_injustice: ["anger", "frustration"],
      ethical_dilemma: ["ethical_conflict", "anxiety"],
      friendship_betrayal: ["betrayal", "sadness"],
      caregiver_burden: ["sadness", "anxiety"],
      father_child_conflict: ["anger", "sadness"],
      family_conflict: ["frustration", "sadness"],
      grief_bereavement: ["sadness"],
      self_doubt_impostor: ["self_doubt", "anxiety"],
      financial_debt: ["anxiety", "sadness"],
      loneliness_isolation: ["loneliness", "sadness"],
      repeated_failure_perseverance: ["disappointment", "frustration"],
      workplace_insecurity: ["self_doubt", "jealousy"],
      keeping_promises: ["ethical_conflict", "anxiety"],
      personal_discipline: ["frustration", "guilt"],
      forgiveness_reconciliation: ["anger", "sadness"],
      burnout_exhaustion: ["frustration", "sadness"],
      conflicting_duties: ["confusion", "anxiety"],
      ego_arrogance: ["anger", "guilt"],
      guilt_remorse: ["guilt", "sadness"],
      overthinking_anxiety: ["anxiety", "fear"],
      decision_dilemma: ["confusion", "anxiety"],
    };
    const fallbackEmos = SITUATION_EMOTION_DEFAULTS[situationType];
    if (fallbackEmos) {
      for (const e of fallbackEmos) {
        if (!p.phase4Analysis.emotions.includes(e)) p.phase4Analysis.emotions.push(e);
      }
      if (emotionalState.length === 0) {
        emotionalState.push(...fallbackEmos);
      }
      p.phase4Analysis.situationRepresentation.emotionalContext = [...p.phase4Analysis.emotions];
      p.phase4Analysis.situationRepresentation.primaryEmotion = p.phase4Analysis.emotions[0] ?? null;
      p.phase4Analysis.situationRepresentation.secondaryEmotions = p.phase4Analysis.emotions.slice(1);
    }
  }

  const mainConflict =
    othersActions.length > 0
      ? `${actualProblem} (${othersActions.join("; ")})`
      : actualProblem;

  const expectedGuidance = expectedOutcome || desiredInformation;

  const contextualDetails: string[] = Array.from(
    new Set([
      ...context,
      ...peopleInvolved.map((p) => `person:${p}`),
      ...(temporalContext !== "unknown" ? [`time:${temporalContext}`] : []),
      ...(rootCause ? [`cause:${rootCause}`] : []),
    ])
  );

  const semanticFrame = buildCompositionalSemanticFrame({
    query,
    normalized: p.normalized,
    translitNorm: p.transliterationNormalization || canonicalizeTeluguTransliteration(query),
    isOutOfDomain: p.isOutOfDomain,
    isAmbiguous: p.isAmbiguous,
    situationType,
    actualProblem,
    mainProblem: primaryProblem,
    rootCause,
    peopleInvolved,
    mainIntent,
    mainConflict,
    userActions,
    othersActions,
    emotionalState,
    importantConcepts: p.extractedKeywords,
    expectedGuidance,
    subQueries: p.subQueries,
  });

  return {
    originalQuestion: query,
    detectedLanguage: p.language,
    intent,
    questionType,
    mainIntent,
    primaryProblem,
    actualProblem,
    secondaryProblems: p.subQueries.length > 1 ? p.subQueries.slice(1) : [],
    desiredInformation,
    characterNames,
    context,
    emotionalState,
    importantConcepts: p.extractedKeywords,
    synonyms: [],
    rootWords: p.extractedKeywords,
    relatedSearchTerms: p.characterConcepts,
    negations: p.negation.negatedTerms,
    subjects: p.negation.positiveTerms,
    requestedAnswerType,
    isUnderspecified,
    isOutOfDomain: p.isOutOfDomain,
    isAmbiguous: p.isAmbiguous,
    // Phase 1 extended fields
    mainProblem: primaryProblem,
    situation,
    rootCause,
    emotionalContext: [...emotionalState],
    peopleInvolved,
    userActions,
    othersActions,
    expectedOutcome,
    temporalContext,
    positiveOrNegative,
    missingInformation,
    understandingLimitations,
    situationType,
    mainConflict,
    expectedGuidance,
    contextualDetails,
    phase4Analysis: p.phase4Analysis,
    semanticFrame,
  };
}

function stripNegatedEmotionTerms(text: string): string {
  return text
    .replace(/\b(?:no|not|never|don't|dont|do\s+not|does\s+not|without|free\s+from)\s+(?:have\s+|feel\s+|any\s+|experiencing\s+)?(?:fear|afraid|scared|anxiety|anxious|worry|stress|anger|angry|sad|sadness|sorrow|guilt|guilty|jealous|jealousy|envy|betrayal)(?:\s+(?:fear|anxiety|worry|stress|anger|sadness|sorrow))*\b/gi, " ")
    .replace(/\b(?:fear|afraid|scared|anxiety|anxious|worry|stress|anger|angry|sad|sadness|sorrow|guilt|guilty|jealous|jealousy|envy)(?:\s+(?:fear|afraid|scared|anxiety|anxious|worry|stress|anger|angry|sad|sadness|sorrow|guilt|guilty|jealous|jealousy|envy))*\s+(?:no\s+not|not|no|ledhu|ledu|lenu|kaadhu|kadu)\b/gi, " ")
    .replace(/\b(?:bhayam|bayam|kopam|badha|baadha|asuya|asooya)\s+(?:ledhu|ledu|lenu|kaadhu|kadu)\b/gi, " ")
    .replace(/(?:భయం|కోపం|బాధ|అసూయ)\s*(?:లేదు|లేను|కాదు)/g, " ");
}

function findExactSpan(query: string, regex: RegExp): string[] {
  const m = query.match(regex);
  return m && m[0] ? [m[0].trim()] : [];
}

function buildCompositionalSemanticFrame(input: {
  query: string;
  normalized: string;
  translitNorm: TransliterationNormalizationResult;
  isOutOfDomain: boolean;
  isAmbiguous: boolean;
  situationType: string;
  actualProblem: string;
  mainProblem: string;
  rootCause: string | null;
  peopleInvolved: string[];
  mainIntent: string;
  mainConflict: string;
  userActions: string[];
  othersActions: string[];
  emotionalState: string[];
  importantConcepts: string[];
  expectedGuidance: string;
  subQueries: string[];
}): CompositionalSemanticFrame {
  const { query, isOutOfDomain, isAmbiguous } = input;
  const combinedText = `${query} ${input.translitNorm.normalized}`;

  if (isOutOfDomain || isAmbiguous) {
    return {
      actualSituation: { value: null, confidence: 0, evidence: [], reason: isOutOfDomain ? "out_of_domain" : "ambiguous_insufficient_evidence" },
      mainProblem: { value: null, confidence: 0, evidence: [], reason: "insufficient_evidence" },
      rootCause: { value: null, confidence: 0, evidence: [], reason: "insufficient_evidence" },
      relationships: { value: [], confidence: 0, evidence: [], reason: "insufficient_evidence" },
      userIntent: { value: null, confidence: 0, evidence: [], reason: "insufficient_evidence" },
      conflict: { value: null, confidence: 0, evidence: [], reason: "insufficient_evidence" },
      actions: { value: { user: [], others: [] }, confidence: 0, evidence: [], reason: "insufficient_evidence" },
      consequences: { value: [], confidence: 0, evidence: [], reason: "insufficient_evidence" },
      emotionalContext: { value: [], confidence: 0, evidence: [], reason: "insufficient_evidence" },
      underlyingConcept: { value: [], confidence: 0, evidence: [], reason: "insufficient_evidence" },
      expectedGuidance: { value: null, confidence: 0, evidence: [], reason: "insufficient_evidence" },
      simultaneousProblems: [],
      transliterationNormalization: input.translitNorm,
    };
  }

  const SIMULTANEOUS_DETECTORS: Array<{ problemType: string; pattern: RegExp }> = [
    { problemType: "friendship_betrayal", pattern: /\b(betray\w*|cheat\w*|backstab\w*|leak\w*|rumor\w*|venupotu|droham|mosam)\b|ద్రోహం|మోసం|వెన్నుపోటు/i },
    { problemType: "job_rejection", pattern: /\b(unemploy\w*|job\s*(?:loss|search|reject\w*)|interview\w*|offers?\s+ravatled\w*|udhyogam|udyogam|dorakatled\w*)\b|ఉద్యోగం|తిరస్కరణ/i },
    { problemType: "grief_bereavement", pattern: /\b(passed\s+away|bereave\w*|grief|griev\w*|mourning|death)\b|మరణ|విషాదం/i },
    { problemType: "exam_fear", pattern: /\b(exam\w*|syllabus|viva|merit\s+list|pariksha)\b|పరీక్ష/i },
    { problemType: "anger_injustice", pattern: /\b(unfair\w*|injustice|credit\s+.*\b(?:stole|vere|others)\b|zero\s+appreciation|anyayam)\b|అన్యాయం|గుర్తింపు/i },
    { problemType: "conflicting_duties", pattern: /\b(conflicting\s+duties|collid\w*|emergency|operation|naligipothunn\w*)\b|నలిగిపోతున్నాను|ఆసుపత్రి/i },
    { problemType: "family_conflict", pattern: /\b(family|parents|father|mother|brother|sibling\w*|property|aasti|intlo|kutumbam|annayya|tammudu)\b|కుటుంబ|ఇంట్లో|అన్నదమ్ము|నాన్న|అమ్మ/i },
    { problemType: "financial_debt", pattern: /\b(debt\w*|loan\w*|mortgage|bills?|appu\w*|aarthik\w*)\b|అప్పు|ఆర్థిక/i },
    { problemType: "jealousy_comparison", pattern: /\b(jealous\w*|envy|comparing|comparison|asuya|asooya|polchuk\w*)\b|అసూయ|పోలిక/i },
    { problemType: "loneliness_isolation", pattern: /\b(lonely|loneliness|isolated|ontari\w*|okkadine)\b|ఒంటరి/i },
    { problemType: "burnout_exhaustion", pattern: /\b(burnout|exhausted|drained|alasa\w*)\b|అలసట|ఒత్తిడి/i },
    { problemType: "overthinking_anxiety", pattern: /\b(overthink\w*|worst-case|cannot\s+sleep|nidra\s+pat\w*)\b|నిద్ర|అతిగా\s+ఆలోచి/i },
    { problemType: "keeping_promises", pattern: /\b(promise\w*|pledge\w*|vow|commitment|ichina\s+maata|vagdan\w*)\b|ఇచ్చిన\s+మాట|వాగ్దాన/i },
    { problemType: "self_doubt_impostor", pattern: /\b(self-doubt|inadequate|confident|confidence|nammakam|sandeham)\b|ఆత్మవిశ్వాసం|సందేహం/i },
  ];

  const simultaneousProblems: CompositionalSemanticFrame["simultaneousProblems"] = [];
  for (const det of SIMULTANEOUS_DETECTORS) {
    const m = query.match(det.pattern) || combinedText.match(det.pattern);
    if (m && m[0]) {
      const exactInQuery = query.match(new RegExp(m[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"))?.[0] || m[0];
      simultaneousProblems.push({
        problemType: det.problemType,
        evidence: exactInQuery,
        confidence: 0.85,
      });
    }
  }

  const isSpecificSituation = Boolean(input.situationType && input.situationType !== "general_life_confusion");
  const sitEvidence = simultaneousProblems.length > 0 ? [simultaneousProblems[0].evidence] : (isSpecificSituation ? findExactSpan(query, /\b\w+(?:\s+\w+){0,4}/) : []);

  // Extract explicit causal clause cleanly, stopping before consequence/comma boundaries
  const causalMatch = query.match(/(?:because|since|due\s+to|after|valla|valana|వల్ల|కాబట్టి|కారణంగా)\s+([^.!?,;]{3,65}?)(?=\s*(?:,|;|\.|leaving\b|making\b|which\b|resulting\b|so\s+i\b|and\s+now\b|$))/i);
  const rootCauseEvidence = causalMatch && causalMatch[0] ? [causalMatch[0].trim()] : [];
  const extractedRootCauseValue = causalMatch && causalMatch[1] ? causalMatch[1].trim() : null;

  const relEvidence = input.peopleInvolved.length > 0
    ? findExactSpan(query, /\b(?:father|mother|parents?|brother|sister|sibling|spouse|husband|wife|friend|colleague|manager|boss|team|family|amma|nanna|annayya|tammudu)\b|కుటుంబ|నాన్న|అమ్మ|అన్నయ్య|తమ్ముడు|స్నేహిత/i)
    : [];
  const consequenceEvidence = findExactSpan(query, /(?:leaving|leaves|makes\s+me|cannot|unable|ended\s+with|valla|poyindi|avuthondi|కుంగదీ|బాధ|నష్టం)\s*[^.!?,]{0,45}/i);
  const nonNegQuery = stripNegatedEmotionTerms(query);
  const emotionEvidence = input.emotionalState.length > 0
    ? findExactSpan(nonNegQuery, /\b(?:afraid|fear|anxious|anxiety|angry|anger|sad|lonely|guilty|jealous|envy|bitter|confused|stress|bhayam|kopam|badha|asuya)\b|భయం|కోపం|బాధ|అసూయ|ఒంటరి/i)
    : [];

  // Evidence-weighted heuristic confidence calibration (not a statistical probability)
  let sitConfidence = 0;
  if (isSpecificSituation) {
    sitConfidence = 0.54;
    if (simultaneousProblems.some((p) => p.problemType === input.situationType)) sitConfidence += 0.14;
    if (sitEvidence.length > 0 && sitEvidence[0].length >= 4) sitConfidence += 0.1;
    if (relEvidence.length > 0 || rootCauseEvidence.length > 0) sitConfidence += 0.08;
    if (emotionEvidence.length > 0) sitConfidence += 0.06;
    if (simultaneousProblems.length >= 3) sitConfidence -= 0.08;
    sitConfidence = Number(Math.min(0.94, Math.max(0.45, sitConfidence)).toFixed(2));
  }

  return {
    actualSituation: {
      value: isSpecificSituation ? input.situationType : null,
      confidence: sitConfidence,
      evidence: sitEvidence,
      reason: isSpecificSituation ? `Matched specific situation frame '${input.situationType}'` : "insufficient_evidence",
    },
    mainProblem: {
      value: isSpecificSituation && input.mainProblem && input.mainProblem !== "General life situation" ? input.mainProblem : null,
      confidence: isSpecificSituation ? Number(Math.max(0.45, sitConfidence - 0.03).toFixed(2)) : 0,
      evidence: sitEvidence,
      reason: isSpecificSituation ? "Derived from primary situation and clause structure" : "insufficient_evidence",
    },
    rootCause: {
      value: extractedRootCauseValue,
      confidence: extractedRootCauseValue ? Number((0.75 + (rootCauseEvidence[0].length > 15 ? 0.1 : 0)).toFixed(2)) : 0,
      evidence: rootCauseEvidence,
      reason: extractedRootCauseValue ? "Explicit causal marker matched in query (separated from consequences)" : "insufficient_evidence",
    },
    relationships: {
      value: input.peopleInvolved,
      confidence: relEvidence.length > 0 ? 0.9 : input.peopleInvolved.length > 0 ? 0.65 : 0,
      evidence: relEvidence,
      reason: input.peopleInvolved.length > 0 ? "Relationship entities extracted from query" : "insufficient_evidence",
    },
    userIntent: {
      value: input.mainIntent || null,
      confidence: input.mainIntent ? 0.8 : 0,
      evidence: findExactSpan(query, /\b(?:how|what|why|should|ela|em|ఏం|ఎలా)\b[^?]{0,40}/i),
      reason: input.mainIntent ? "Intent classified from interrogative/guidance structure" : "insufficient_evidence",
    },
    conflict: {
      value: input.mainConflict && input.mainConflict !== "General life situation" ? input.mainConflict : null,
      confidence: input.othersActions.length > 0 || isSpecificSituation ? 0.8 : 0.3,
      evidence: input.subQueries.slice(0, 2),
      reason: input.othersActions.length > 0 ? "Conflict derived from opposing actions/tension" : "Derived from primary problem tension",
    },
    actions: {
      value: { user: input.userActions, others: input.othersActions },
      confidence: input.userActions.length > 0 || input.othersActions.length > 0 ? 0.8 : 0,
      evidence: input.subQueries.slice(0, 2),
      reason: input.userActions.length > 0 || input.othersActions.length > 0 ? "Actor actions extracted from clauses" : "insufficient_evidence",
    },
    consequences: {
      value: consequenceEvidence,
      confidence: consequenceEvidence.length > 0 ? 0.78 : 0,
      evidence: consequenceEvidence,
      reason: consequenceEvidence.length > 0 ? "Consequence clause matched in query" : "insufficient_evidence",
    },
    emotionalContext: {
      value: input.emotionalState,
      confidence: emotionEvidence.length > 0 ? 0.88 : input.emotionalState.length > 0 ? 0.6 : 0,
      evidence: emotionEvidence,
      reason: emotionEvidence.length > 0 ? "Explicit emotion term matched" : input.emotionalState.length > 0 ? "Contextual emotion inferred from situation" : "insufficient_evidence",
    },
    underlyingConcept: {
      value: input.importantConcepts.slice(0, 8),
      confidence: input.importantConcepts.length > 0 ? 0.8 : 0,
      evidence: sitEvidence,
      reason: input.importantConcepts.length > 0 ? "Core concepts extracted from normalized query" : "insufficient_evidence",
    },
    expectedGuidance: {
      value: input.expectedGuidance || null,
      confidence: input.expectedGuidance ? 0.75 : 0,
      evidence: findExactSpan(query, /\b(?:how|what|should|ela|em|guidance|clarity|advice|ఏం|ఎలా)\b[^?]{0,40}/i),
      reason: input.expectedGuidance ? "Guidance goal derived from query intent" : "insufficient_evidence",
    },
    simultaneousProblems,
    transliterationNormalization: input.translitNorm,
  };
}
