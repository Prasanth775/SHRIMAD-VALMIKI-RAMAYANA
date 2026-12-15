/**
 * IntentProfile — Fine-grained intent representation for Valmiki Ramayana GPT.
 *
 * Problem: The previous system collapsed distinct human problems into generic
 * emotion labels ("sadness", "difficulties"). This caused the retrieval engine
 * to match any incident tagged with "perseverance" or "courage" for every
 * negative-emotion query.
 *
 * Solution: Extract a structured IntentProfile that retains the user's actual
 * specific problem, distinguishing between:
 *   - Fear of FUTURE failure (anticipatory anxiety)
 *   - Actual past failure (disappointment/regret)
 *   - Comparison with peers (social comparison / jealousy)
 *   - Betrayal by a specific person
 *   - Anger (directed at whom / in what context)
 *   - Exam anxiety vs general fear
 *   - Unemployment vs career failure
 *   … and so on.
 *
 * Rules:
 * - Zero embeddings, zero RAG.
 * - Pure deterministic pattern matching + concept taxonomy.
 * - Preserves negations and subject distinctions.
 * - Multilingual: English, Telugu script, Telugu transliteration, mixed.
 */

// ===================================================================
// FINE-GRAINED PROBLEM TAXONOMY
// ===================================================================

export type FineProblemId =
  | "ANTICIPATORY_FEAR_FAILURE"     // "afraid I will fail" — fear before the event
  | "ACTUAL_PAST_FAILURE"           // "I failed my exam" — it already happened
  | "REPEATED_FAILURE_EFFORT"       // "I keep trying but never succeed"
  | "SOCIAL_COMPARISON_PEERS"       // "my friends got jobs, I didn't"
  | "UNEMPLOYMENT_JOB_SEARCH"       // "I can't find a job"
  | "CAREER_REJECTION"              // "got rejected in interview"
  | "CAREER_DISAPPOINTMENT"         // broader career frustration
  | "BETRAYAL_FRIEND"               // "my friend betrayed me"
  | "BETRAYAL_FAMILY"               // family member betrayed trust
  | "BROKEN_TRUST"                  // trust broken, actor unspecified
  | "ANGER_INSULT"                  // "people insult me and I get angry"
  | "ANGER_WORKPLACE"               // anger at boss/colleague
  | "ANGER_GENERAL"                 // anger without specific trigger
  | "REGRET_PAST_MISTAKE"           // "I keep thinking about past mistakes"
  | "GUILT_HARM_OTHERS"             // "I hurt someone and feel guilty"
  | "OVERTHINKING_RUMINATION"       // repetitive negative thoughts
  | "INDECISION_CROSSROADS"         // "I cannot make an important decision"
  | "LOSS_HOPE_DESPAIR"             // "I'm losing hope" — passive hopelessness
  | "GRIEF_LOSS_PERSON"             // loss of loved one
  | "LONELINESS_ISOLATION"          // social isolation
  | "EXAM_ANXIETY"                  // fear about upcoming exam
  | "EXAM_FAILURE_PAST"             // already failed an exam
  | "FAMILY_CONFLICT"               // conflict within family
  | "FAMILY_RESPONSIBILITY"         // burdened by family financial duty
  | "FINANCIAL_STRESS"              // money problems, debt
  | "RELATIONSHIP_BROKEN"           // romantic relationship ended
  | "JEALOUSY_ENVY"                 // feeling jealous of others' success
  | "LACK_CONFIDENCE_SELF"          // general self-doubt
  | "FEAR_UNKNOWN_FUTURE"           // uncertain about what comes next
  | "PATIENCE_WAIT"                 // having to wait without results
  | "FORGIVENESS_DIFFICULT"         // cannot forgive someone
  | "LEADERSHIP_DILEMMA"            // how to lead / governance decision
  | "MORAL_DILEMMA_DUTY"            // dharma vs desire conflict
  | "PERSECUTION_INJUSTICE"         // suffering despite being good/right
  | "SELF_CONTROL_TEMPTATION"       // inability to control impulses
  | "LOSS_GAME_COMPETITION"         // lost a game or contest
  | "PUBLIC_HUMILIATION"            // insulted in front of others
  | "WORKPLACE_CONFLICT"            // argument with colleague/boss
  | "WORKPLACE_UNETHICAL"           // asked to do something wrong at work
  | "GENERAL_DISTRESS"              // unspecified emotional distress
  | "FACTUAL_RAMAYANA"              // who/what/where/when factual
  | "STORY_REQUEST"                 // tell me the story of X
  | "SHLOKA_REQUEST"                // give me the shloka for X
  | "CHARACTER_INQUIRY"             // who is Vibhishana / tell me about Lakshmana
  | "OUT_OF_DOMAIN"                 // not Ramayana / life related
  | "AMBIGUOUS";                    // cannot determine

// ===================================================================
// INCIDENT THEMATIC PROFILE (what the incident is ACTUALLY about)
// ===================================================================

export interface IncidentThematicProfile {
  incidentId: string;
  primaryProblem: FineProblemId;
  secondaryProblems: FineProblemId[];
  // What the CHARACTER in the incident actually faces
  characterActualSituation: string;
  // The direct bridge: how does this incident answer the user's problem?
  relevanceBridge: Record<FineProblemId, string>;
  // Problems this incident should NOT be used for (hard negatives)
  hardNegativeFor: FineProblemId[];
}

// ===================================================================
// INTENT PROFILE — user's actual parsed intent
// ===================================================================

export interface IntentProfile {
  fineProblemId: FineProblemId;
  confidence: number;             // 0–1 confidence in this classification
  primaryEmotion: string;
  specificSituation: string;      // e.g. "failed exam", "friend took credit for my work"
  personInvolved?: string;        // "friend", "boss", "parent", "self"
  timeframe: "past" | "present" | "future" | "unknown";
  intensityLevel: "mild" | "moderate" | "severe";
  askedFor: "guidance" | "story" | "shloka" | "factual" | "emotional_support";
  characterNames: string[];
  locationContext?: string;       // "workplace", "home", "exam hall", etc.
  isMultiProblem: boolean;
  secondaryFineProblemIds: FineProblemId[];
}

// ===================================================================
// PATTERN RULES — deterministic, ordered, specific-first
// ===================================================================

interface ProblemRule {
  id: FineProblemId;
  patterns: RegExp[];
  requiredAbsence?: RegExp[]; // patterns that must NOT match for this rule to fire
  score: number;              // weight (higher = more specific)
}

const PROBLEM_RULES: ProblemRule[] = [
  // --- EXAM specific ---
  {
    id: "EXAM_FAILURE_PAST",
    patterns: [
      /\b(failed|flunked)\b.*\b(exam|test|pariksha|examination|board)\b/i,
      /\b(exam|test|pariksha)\b.*\b(failed|flunked)\b/i,
      /exam\s+(lo\s+)?fail\s*(chesaanu|chesanu|ayyindi|ayindi|అయింది)/i,
      /pariksha\s+(lo\s+)?fail\s*(chesaanu|chesanu|ayyindi|ayindi)/i,
    ],
    // Must NOT match if the user is expressing future-tense anxiety (avutaano = "will I fail?")
    requiredAbsence: [/avutaano|avutaana|avtaano|will\s+i\s+fail|going\s+to\s+fail\?/i],
    score: 10,
  },
  {
    id: "EXAM_ANXIETY",
    patterns: [
      /\b(fear|afraid|nervous|anxious|scared|bhayam)\b.*\b(exam|test|pariksha)\b/i,
      /\b(exam|test|pariksha)\b.*\b(fear|afraid|nervous|anxious|scared|bhayam)\b/i,
      /\b(upcoming|tomorrow|next\s+week)\b.*\b(exam|test)\b/i,
      /exam\s+(ante|ki|gurinchi)\s+(bhayam|fear|nervous)/i,
      /pariksha\s+ante\s+bhayam/i,
      // Telugu future-tense fear: "fail avutaano" = "will I fail?" (anxiety, not past failure)
      /\b(exam|pariksha)\b.*\bfail\s*(avutaano|avutaana|avtaano)\b/i,
      /bhayam\s*(ga\s*)?undhi.*\b(exam|pariksha)\b/i,
      /\b(exam|pariksha)\b.*\bfail\s+avutaano\b/i,
    ],
    requiredAbsence: [/\b(already\s+failed|failed\s+last|yesterday|last\s+(week|month|year))\b/i],
    score: 10,
  },

  // --- CAREER / JOB ---
  {
    id: "SOCIAL_COMPARISON_PEERS",
    patterns: [
      /\b(friends?|colleagues?|classmates?|snehithudu|snehitulu)\b.{0,60}\b(got\s+jobs?|placed|selected|job\s+milindi|got\s+promoted)\b/i,
      /\b(got\s+jobs?|placed|selected)\b.{0,60}\b(but\s+i|i\s+did\s+not|nenu\s+ledhu|naaku\s+ledhu)\b/i,
      /everyone\s+.{0,30}\b(job|career|placed)\b.{0,30}\b(except\s+me|not\s+me|but\s+not\s+me)\b/i,
      /naa\s+friends\s+(ki|కు).{0,40}(jobs|job\s+milindi)/i,
      // "my friends got jobs but I did not" — plural jobs variant
      /\b(friends?|peers?|classmates?|batchmates?)\b.{0,80}\b(jobs?|packages?|offers?|settle)\b.{0,40}\b(i\s+(did\s+not|didn.t|could\s+not)|not\s+me|except\s+me|venakapaddanu|falling\s+behind|struggl)/i,
    ],
    score: 12,
  },
  {
    id: "CAREER_REJECTION",
    patterns: [
      /\b(rejected|rejection|not\s+selected|didn.t\s+get)\b.{0,40}\b(job|interview|position|role)\b/i,
      /interview\s+(lo\s+)?(fail|reject|select\s+avvaledhu|select\s+kaledu)/i,
      /job\s+(lo\s+)?(reject|not\s+selected|select\s+avvaledhu)/i,
    ],
    score: 11,
  },
  {
    id: "UNEMPLOYMENT_JOB_SEARCH",
    patterns: [
      /\b(no\s+job|jobless|unemployed|job\s+dorakaledu|job\s+dorakaledhu|job\s+raavataledhu|job\s+raavadam\s+ledu)\b/i,
      /\b(looking\s+for\s+job|searching\s+for\s+job|job\s+search|job\s+vethukutunnanu)\b/i,
      /\b(months?|years?)\b.{0,30}\b(no\s+job|unemployed|jobless)\b/i,
      // "cannot find a job", "can't find a job", "unable to get a job"
      /\b(cannot|can.t|unable\s+to|could\s+not)\b.{0,30}\b(find|get|land|secure)\b.{0,20}\b(job|employment|position|work)\b/i,
      /\b(find|get|land)\b.{0,30}\b(job|employment|work)\b.{0,30}\b(despite|even\s+though|after\s+trying|trying)\b/i,
      // Telugu: "job raaledu" (job didn't come), "kashtapadda kaani job raaledu"
      /job\s+(raaledu|raale|dorakaledhu|dorukoledu|raaledhu)\b/i,
      /(kashtapadda|kashtapadi|try\s+chesanu|kashtapadutunnanu).{0,40}(job|work|employment)\b/i,
    ],
    score: 10,
  },

  // --- BETRAYAL / TRUST ---
  {
    id: "BETRAYAL_FRIEND",
    patterns: [
      /\b(friend|snehitudu|snehithudu)\b.{0,80}(betray\w*|cheat\w*|backstab\w*|ditch\w*|deceiv\w*|droham|vishwasaghaatam)/i,
      /(betray\w*|cheat\w*|backstab\w*|droham).{0,80}\b(friend|snehitudu)\b/i,
      /naa\s+friend\s+(naaku\s+)?droham/i,
      // Colleague/co-worker betrayal (workplace trust betrayal, not just anger)
      /\b(colleague|co.?worker|partner|teammate|coworker)\b.{0,60}(cheat\w*|betray\w*|backstab\w*|deceiv\w*|steal\s+credit|lie\w*\s+to\s+me)/i,
      /(cheat\w*|betray\w*|backstab\w*).{0,60}\b(colleague|co.?worker|at\s+work|workplace)\b/i,
      // Trusted person cheating
      /\b(trusted)\b.{0,30}(person|someone|colleague|friend|partner).{0,30}(cheat\w*|betray\w*|deceiv\w*)\b/i,
    ],
    score: 12,
  },
  {
    id: "BROKEN_TRUST",
    patterns: [
      /\b(trust|vishwasam|nammakam)\b.{0,40}\b(broken|betrayed|violated|cheated|droham)\b/i,
      /\b(broken|betrayed)\b.{0,40}\b(trust|vishwasam)\b/i,
      /nammakam\s+(pedda|pedda\s+)?(drohamu|vishwasaghaatam|anipistundi)/i,
    ],
    score: 11,
  },
  {
    id: "BETRAYAL_FAMILY",
    patterns: [
      /\b(family|parent|sibling|brother|sister|mother|father|amma|nanna|akka|anna)\b.{0,60}\b(betray|cheat|deceive|droham)\b/i,
    ],
    score: 12,
  },

  // --- ANGER ---
  {
    id: "ANGER_INSULT",
    patterns: [
      /\b(insult|avamana|humiliate|disrespect|mock|ridicule|apahasya)\b.{0,60}\b(angry|anger|kopam|control\s+cheyyaledu)\b/i,
      /\b(people|others|vaallu)\b.{0,40}\b(insult|avamana|disrespect|mock)\b.{0,40}\b(angry|anger|kopam)\b/i,
      /(insult|avamana).+(cannot\s+control|control\s+kaledu|control\s+cheyyaledu)/i,
    ],
    score: 11,
  },
  {
    id: "ANGER_WORKPLACE",
    patterns: [
      /\b(boss|manager|colleague|office|workplace)\b.{0,60}\b(angry|anger|kopam|argument|fight|quarrel)\b/i,
      /\b(argument|fight|quarrel)\b.{0,60}\b(boss|manager|colleague|office|workplace)\b/i,
    ],
    score: 11,
  },
  {
    id: "ANGER_GENERAL",
    patterns: [
      /\b(cannot|can.t|control\s+cheyyaledu|aapukolaledhu)\b.{0,40}\b(anger|kopam|rage|temper)\b/i,
      /\b(anger|kopam|rage)\b.{0,40}\b(cannot|can.t|control\s+cheyyaledu)\b/i,
      /kopam\s+(ni\s+)?(control|aapukolaledhu|manage)/i,
      // "get angry quickly / very quickly", "short temper", "quick temper"
      /\b(get\s+angry|becomes?\s+angry|anger\s+quickly|quick\s+to\s+anger|short\s+temper|quick\s+temper)\b/i,
      /\b(angry\s+(very\s+)?quickly|temper\s+quickly|lose\s+my\s+temper\s+quickly|hot.headed)\b/i,
      // anger then regret
      /\b(angry|anger)\b.{0,60}\b(regret|sorry|feel\s+bad)\b/i,
    ],
    score: 9,
  },

  // --- REGRET / OVERTHINKING ---
  {
    id: "REGRET_PAST_MISTAKE",
    patterns: [
      /\b(regret|remorse|guilt|feel\s+bad)\b.{0,50}\b(past|mistake|wrong|error|before)\b/i,
      /\b(past\s+mistake|past\s+error|past\s+wrong|past\s+action)\b/i,
      /\b(cannot\s+forget|keep\s+thinking|can.t\s+stop\s+thinking)\b.{0,40}\b(mistake|wrong|error|past)\b/i,
      /pata\s+tappu\s+(gurinchi|ni)\s+(aalochistunnanu|alochistunnanu|alochistunnau)/i,
    ],
    score: 11,
  },
  {
    id: "OVERTHINKING_RUMINATION",
    patterns: [
      /\b(overthink|overthinking|cannot\s+stop\s+thinking|keep\s+thinking\s+about|ruminate|replaying\s+old\s+conversations)\b/i,
      /\b(mind\s+won.t\s+stop|thoughts\s+keep|sleepless|insomnia|lie\s+awake|nidra\s+pattatled)\b.{0,40}\b(thinking|thoughts|worry|worrying|future|overthinking|anxiety)\b/i,
      /(aalochinchi|alochinchi)\s+(aapukolaledhu|aapukolaledhu|control\s+cheyyal)/i,
    ],
    score: 10,
  },

  // --- DECISION / HOPE ---
  {
    id: "INDECISION_CROSSROADS",
    patterns: [
      /\b(cannot\s+decide|can.t\s+decide|important\s+decision|major\s+decision)\b/i,
      /\b(confused|torn\s+between|don.t\s+know\s+what\s+to\s+do)\b.{0,40}\b(decision|choose|choice)\b/i,
      /important\s+nirnayam\s+(theesukolekedhu|theesukolekedhu|cheyyal)/i,
    ],
    score: 10,
  },
  {
    id: "LOSS_HOPE_DESPAIR",
    patterns: [
      /\b(losing\s+hope|lost\s+hope|no\s+hope|hopeless|give\s+up|giving\s+up)\b/i,
      /\b(repeated\s+failure|again\s+and\s+again|multiple\s+times|so\s+many\s+times)\b.{0,40}\b(fail|loss|losing)\b/i,
      /(aasha|aasa)\s+(ledu|ledhu|poindi|povataledhu|chachindi)/i,
    ],
    score: 10,
  },

  // --- ANTICIPATORY FEAR (must come AFTER exam/job specific rules) ---
  {
    id: "ANTICIPATORY_FEAR_FAILURE",
    patterns: [
      /\b(afraid|fear|scared|nervous|bhayam|bayam)\b.{0,50}\b(fail|failing|failure|lose|losing)\b/i,
      /\b(fail|failing|failure)\b.{0,30}\b(scared|afraid|fear|bhayam|bayam)\b/i,
      /fear\s+of\s+(failing|failure)/i,
      /bhayam.*fail/i,
    ],
    requiredAbsence: [
      /\b(exam|test|pariksha|job|interview|game|match|tournament)\b/i, // those have more specific rules
    ],
    score: 8,
  },

  // --- ACTUAL PAST FAILURE (generic) ---
  {
    id: "ACTUAL_PAST_FAILURE",
    patterns: [
      /\b(i\s+failed|i\s+have\s+failed|already\s+failed|tried\s+and\s+failed|nenu\s+fail\s+ayyanu)\b/i,
      /\b(studied\s+hard\s+but\s+failed|worked\s+hard\s+but\s+failed)\b/i,
    ],
    requiredAbsence: [/\b(exam|test|pariksha)\b/i], // exam failures covered above
    score: 8,
  },

  // --- REPEATED EFFORT ---
  {
    id: "REPEATED_FAILURE_EFFORT",
    patterns: [
      /\b(try\s+again\s+and\s+again|keep\s+trying|tried\s+multiple|repeated\s+attempt|again\s+and\s+again\s+fail)\b/i,
      /\b(no\s+matter\s+how\s+hard|despite\s+effort|despite\s+trying|chala\s+try\s+chesanu)\b.{0,40}\b(fail|succeed|result)\b/i,
      /(chala\s+)?(try\s+chestanu|try\s+chesanu|kashtapadutunnanu).{0,40}(result|success)\s+(raatledhu|raatledu|ravadam\s+ledu)/i,
    ],
    score: 10,
  },

  // --- COMPETITION / GAME ---
  {
    id: "LOSS_GAME_COMPETITION",
    patterns: [
      /\b(game|match|tournament|competition|contest|cricket|chess|sport)\b.{0,40}\b(lost|lose|defeat|won.t|fail)\b/i,
      /\b(lost|lose)\b.{0,40}\b(game|match|tournament|competition)\b/i,
      /game\s+lo\s+(kalisi|lose|lost|defeat)\b/i,
    ],
    score: 11,
  },

  // --- FAMILY ---
  {
    id: "FAMILY_RESPONSIBILITY",
    patterns: [
      /\b(family\s+depends|depend\s+on\s+me|financially\s+responsible|bread\s+winner|main\s+earner)\b/i,
      /\b(family|kutumbam|kutumbanni)\b.{0,40}\b(financial|money|income|earning|burden|depend|nadipinch|poshinch|responsibility|duty)\b/i,
      /\b(caring\s+for|looking\s+after)\b.{0,40}\b(aging|elderly|sick|bedridden)?\s*(mother|father|parents?|elders?)\b/i,
      /\b(parents?\s+health)\b.{0,40}\b(baaledhu|baaledu|baledhu|baledu|onsite|offer|opportunity|reject)\b/i,
      /\b(aging|elderly|sick)\s+(mother|father|parents?)\b.{0,40}\b(duty|offer|career|sacrifice|turning\s+down|caring)\b/i,
      /kutumbam\s+(naapai\s+)?(aadharpadindi|depend\s+chestundi|aadharpadutundi)/i,
    ],
    score: 11,
  },
  {
    id: "FINANCIAL_STRESS",
    patterns: [
      /\b(appulu|debts?|loans?|emis?|hospital\s+bills?|house\s+rent|bank\s+balance|financial\s+burden|financial\s+pressure|money\s+trouble|repay\s+loans?)\b/i,
      /వాయిదాలు/,
    ],
    score: 11,
  },
  {
    id: "FAMILY_CONFLICT",
    patterns: [
      /\b(family\s+conflict|family\s+fight|family\s+argument|intlo\s+godava|intlo\s+problems)\b/i,
      /\b(parent|mother|father|sibling|brother|sister|amma|nanna|akka|anna)\b.{0,40}\b(fight|argument|conflict|misunderstand|disagree)\b/i,
      // pressure / force from family
      /\b(family|parent|mother|father|spouse|husband|wife)\b.{0,50}\b(pressur\w*|forc\w*|insist\w*|demand\w*|want\s+me\s+to|asking\s+me\s+to|telling\s+me\s+to)\b/i,
      /\b(pressur\w*|forc\w*)\b.{0,30}\b(family|home|intlo|inti)\b/i,
    ],
    score: 10,
  },

  // --- PUBLIC HUMILIATION ---
  {
    id: "PUBLIC_HUMILIATION",
    patterns: [
      /\b(publicly\s+humiliat\w*|public\s+insult|embarrassed\s+in\s+public|insulted\s+in\s+front)\b/i,
      /\b(avamana|humiliat\w*|insult\w*)\b.{0,40}\b(public|sabha|front\s+of|before\s+everyone|everyone|team|colleagues)\b/i,
      // "boss/manager humiliated me in front of"
      /\b(boss|manager|teacher|senior)\b.{0,50}\b(humiliat\w*|insult\w*|embarrass\w*|scold\w*)\b.{0,30}\b(front|team|everyone|public|others)\b/i,
      /\b(humiliat\w*|embarrass\w*)\b.{0,30}\b(in\s+front|before\s+my|before\s+everyone)\b/i,
    ],
    score: 12,
  },

  // --- WORKPLACE ---
  {
    id: "WORKPLACE_CONFLICT",
    patterns: [
      /\b(boss|manager|colleague|office\s+mate|co-worker)\b.{0,60}\b(argument|fight|quarrel|dispute|conflict)\b/i,
      /\b(workplace|office)\b.{0,40}\b(argument|conflict|dispute|fight)\b/i,
    ],
    score: 10,
  },

  // --- FORGIVENESS ---
  {
    id: "FORGIVENESS_DIFFICULT",
    patterns: [
      /\b(cannot\s+forgive|can.t\s+forgive|unable\s+to\s+forgive|refuse\s+to\s+forgive)\b/i,
      /\b(forgiv\w*)\b.{0,30}\b(difficult|hard|impossible|struggling)\b/i,
      /\b(hard\s+to\s+forgive|difficult\s+to\s+forgive|struggling\s+to\s+forgive)\b/i,
      /\b(kshaminchadam|kshamimchadam)\b.{0,20}\b(kashtam|cheyyal|cheyya)\b/i,
    ],
    score: 11,
  },

  // --- GRIEF ---
  {
    id: "GRIEF_LOSS_PERSON",
    patterns: [
      /\b(died|passed\s+away|death|lost\s+my\s+(mother|father|friend|spouse|child|parent|husband|wife))\b/i,
      /\b(death|loss\s+of)\b.{0,30}\b(loved\s+one|dear\s+one|close\s+person|family)\b/i,
    ],
    score: 12,
  },

  // --- PERSECUTION ---
  {
    id: "PERSECUTION_INJUSTICE",
    patterns: [
      /\b(why\s+do\s+good\s+people\s+suffer|innocent\s+people\s+suffer|righteous\s+suffering)\b/i,
      /\b(did\s+nothing\s+wrong|innocent|honest)\b.{0,50}\b(still\s+suffer|still\s+punished|still\s+suffer|unfair)\b/i,
      /manchivaallu\s+enta\s+kashtapadutaaru/i,
    ],
    score: 12,
  },

  // --- LONELINESS ---
  {
    id: "LONELINESS_ISOLATION",
    patterns: [
      /\b(lonely|alone|isolated|no\s+one\s+understands|nobody\s+cares|without\s+speaking\s+a\s+word|ekakiga)\b/i,
      /\b(no\s+friends|lost\s+all\s+friends|nobody\s+to\s+talk)\b/i,
    ],
    score: 10,
  },

  // --- GENERAL LACK OF CONFIDENCE ---
  {
    id: "LACK_CONFIDENCE_SELF",
    patterns: [
      /\b(no\s+confidence|lack\s+(of\s+)?confidence|self.doubt|no\s+self.confidence|vishwasam\s+ledu)\b/i,
      /\b(don.t\s+believe\s+in\s+myself|don.t\s+trust\s+myself|deserve\s+chesthana|handle\s+cheyagalana)\b/i,
      // "lack self-confidence", "feel like a failure", "not confident"
      /\black\s+(self.?confidence|self\s+confidence|self.worth)\b/i,
      /\b(feel\s+like\s+a\s+failure|feel\s+worthless|feel\s+useless|feel\s+inadequate|not\s+capable)\b/i,
      /\b(not\s+confident|so\s+unsure\s+of\s+myself|always\s+doubt\s+myself)\b/i,
    ],
    score: 9,
  },

  // --- MORAL DILEMMA ---
  {
    id: "WORKPLACE_UNETHICAL",
    patterns: [
      /\b(unethical|fake\s+(?:report|audit)|falsify|bribe|wrongdoing)\b/i,
      /తప్పుడు\s*పని|నాణ్యత\s*లేని|ఆమోదించమని/,
    ],
    score: 11,
  },
  {
    id: "PATIENCE_WAIT",
    patterns: [
      /\b(discipline|self.?control|follow\s+avvalekapothunnanu|routine\s+maintain|distracted)\b/i,
      /క్రమశిక్షణ|నిలకడగా\s*ఉండటం\s*లేదు/,
    ],
    score: 10,
  },
  {
    id: "FORGIVENESS_DIFFICULT",
    patterns: [
      /\b(cannot\s+forgive|forgive|forgiveness|let\s+go\s+of\s+the\s+hurt|past\s+hurt|kshaminchala)\b/i,
    ],
    score: 10,
  },
  {
    id: "LEADERSHIP_DILEMMA",
    patterns: [
      /\b(refuse\s+to\s+collaborate|blaming\s+one\s+another|teammates?\s+refuse|managing\s+a\s+team|kalipi\s+ela\s+nadapalo)\b/i,
      /సహకరించకపో/,
    ],
    score: 10,
  },
  {
    id: "MORAL_DILEMMA_DUTY",
    patterns: [
      /\b(dharma|duty\s+vs|right\s+vs\s+wrong|moral\s+dilemma|ethical\s+dilemma|ethical\s+values)\b/i,
      /తప్పుడు\s+పని/,
      /\b(should\s+i|right\s+thing\s+to\s+do|torn\s+between\s+(my\s+)?duty)\b/i,
      // "torn between duty and desires", "duty vs personal wishes"
      /\b(torn\s+between)\b.{0,30}\b(duty|dharma|obligation|responsibility)\b/i,
      /\b(duty|dharma)\b.{0,40}\b(personal\s+(desire|wish|want)|self.interest|passion)\b/i,
      /\b(personal\s+(desire|wish|want)|passion)\b.{0,40}\b(duty|dharma|obligation|responsibility)\b/i,
    ],
    score: 9,
  },

  // --- Ramayana-specific request types ---
  {
    id: "STORY_REQUEST",
    patterns: [
      /\b(story\s+of|tell\s+me\s+about|narrate|explain\s+the\s+(story|incident|episode)|what\s+happened\s+(to|when|after|during))\b/i,
      /\b(tell\s+me\s+the\s+complete\s+story|full\s+story\s+of)\b/i,
    ],
    score: 8,
  },
  {
    id: "SHLOKA_REQUEST",
    patterns: [
      /\b(shloka|verse|slokam|original\s+sanskrit|give\s+the\s+shloka|quote\s+the\s+verse)\b/i,
      /\b(word\s+by\s+word|anvaya|pada\s+artha)\b/i,
    ],
    score: 8,
  },
  {
    id: "FACTUAL_RAMAYANA",
    patterns: [
      /\b(who\s+was|who\s+is|what\s+did|where\s+was|when\s+did|how\s+many|name\s+of)\b.{0,30}\b(rama|sita|hanuman|ravana|lakshmana|vibhishana|sugriva)\b/i,
      /\b(how\s+did\s+hanuman|why\s+did\s+rama|what\s+did\s+sita|who\s+killed)\b/i,
    ],
    score: 8,
  },
];

// ===================================================================
// EXTRACT INTENT PROFILE
// ===================================================================

function detectPersonInvolved(query: string): string | undefined {
  const q = query.toLowerCase();
  if (/\b(friend|snehitudu|snehithudu|snehitulu)\b/i.test(q)) return "friend";
  if (/\b(boss|manager)\b/i.test(q)) return "boss";
  if (/\b(colleague|co-?worker|office\s+mate)\b/i.test(q)) return "colleague";
  if (/\b(parent|mother|father|amma|nanna)\b/i.test(q)) return "parent";
  if (/\b(sibling|brother|sister|akka|anna|tammudu|chellelu)\b/i.test(q)) return "sibling";
  if (/\b(spouse|husband|wife|partner)\b/i.test(q)) return "spouse";
  return undefined;
}

function detectTimeframe(query: string): "past" | "present" | "future" | "unknown" {
  const q = query.toLowerCase();
  if (/\b(yesterday|last\s+week|last\s+month|last\s+year|already|happened|failed|lost|betrayed)\b/i.test(q)) return "past";
  if (/\b(now|currently|at\s+the\s+moment|these\s+days|today)\b/i.test(q)) return "present";
  if (/\b(tomorrow|next\s+week|upcoming|will|going\s+to|afraid\s+that|fear\s+that)\b/i.test(q)) return "future";
  return "unknown";
}

function detectIntensity(query: string): "mild" | "moderate" | "severe" {
  const q = query.toLowerCase();
  const severePatterns = /\b(extremely|unbearable|cannot\s+live|suicidal|destroy|devastated|shattered|completely\s+lost)\b/i;
  const mildPatterns = /\b(little|slightly|somewhat|kind\s+of|a\s+bit|minor)\b/i;
  if (severePatterns.test(q)) return "severe";
  if (mildPatterns.test(q)) return "mild";
  return "moderate";
}

function detectLocationContext(query: string): string | undefined {
  const q = query.toLowerCase();
  if (/\b(workplace|office|work|boss|manager|colleague)\b/i.test(q)) return "workplace";
  if (/\b(home|family|intlo|family)\b/i.test(q)) return "home";
  if (/\b(exam|test|school|college|university)\b/i.test(q)) return "academic";
  if (/\b(game|match|tournament|competition)\b/i.test(q)) return "competition";
  return undefined;
}

function detectAskedFor(query: string): "guidance" | "story" | "shloka" | "factual" | "emotional_support" {
  const q = query.toLowerCase();
  if (/\b(shloka|verse|slokam|word\s+by\s+word|original\s+sanskrit)\b/i.test(q)) return "shloka";
  if (/\b(story|narrate|explain\s+the\s+incident|full\s+story)\b/i.test(q)) return "story";
  if (/\b(who\s+was|what\s+did|when\s+did|how\s+many|where\s+was)\b/i.test(q)) return "factual";
  if (/\b(feeling|feel|sad|hurt|depressed|help\s+me|i\s+am\s+going\s+through)\b/i.test(q)) return "emotional_support";
  return "guidance";
}

const KNOWN_CHARACTERS_IP = [
  "rama", "sita", "hanuman", "lakshmana", "bharata", "shatrughna",
  "ravana", "vibhishana", "sugriva", "vali", "jatayu", "dasharatha",
  "kaikeyi", "kausalya", "vishwamitra", "jambavan", "agastya",
  "indrajit", "mandodari", "angada", "sampati", "nala", "shabari",
];

function extractCharacters(query: string): string[] {
  const q = query.toLowerCase();
  return KNOWN_CHARACTERS_IP.filter((c) => new RegExp(`\\b${c}\\b`, "i").test(q));
}

export function extractIntentProfile(query: string): IntentProfile {
  const q = query.trim();

  // Run all rules, collect scores
  const scores: Array<{ id: FineProblemId; score: number }> = [];

  for (const rule of PROBLEM_RULES) {
    const matches = rule.patterns.some((p) => p.test(q));
    if (!matches) continue;

    // Check required absence
    if (rule.requiredAbsence && rule.requiredAbsence.some((p) => p.test(q))) continue;

    scores.push({ id: rule.id, score: rule.score });
  }

  // Sort by score descending
  scores.sort((a, b) => b.score - a.score);

  const primary = scores[0] ?? { id: "GENERAL_DISTRESS" as FineProblemId, score: 0 };
  const secondary = scores.slice(1, 4).map((s) => s.id);

  // Confidence: how much better is primary vs second
  const totalScore = scores.reduce((s, x) => s + x.score, 0) || 1;
  const confidence = primary.score / totalScore;

  // Determine primary emotion
  let primaryEmotion = "distress";
  if (/\b(fear|afraid|bhayam|scared|nervous)\b/i.test(q)) primaryEmotion = "fear";
  else if (/\b(angry|anger|kopam|rage)\b/i.test(q)) primaryEmotion = "anger";
  else if (/\b(sad|grief|cry|loss|badha)\b/i.test(q)) primaryEmotion = "grief";
  else if (/\b(guilt|regret|remorse|shame)\b/i.test(q)) primaryEmotion = "guilt";
  else if (/\b(frustrated|frustration|irritated)\b/i.test(q)) primaryEmotion = "frustration";
  else if (/\b(lonely|alone|isolated)\b/i.test(q)) primaryEmotion = "loneliness";
  else if (/\b(hopeless|despair|giving\s+up)\b/i.test(q)) primaryEmotion = "despair";
  else if (/\b(jealous|envy|compare)\b/i.test(q)) primaryEmotion = "jealousy";

  // Specific situation (shortened version of query trimmed to key facts)
  const specificSituation = q.length > 120 ? q.slice(0, 117) + "..." : q;

  return {
    fineProblemId: primary.id,
    confidence: Math.min(1, confidence * 2), // amplify when clear winner
    primaryEmotion,
    specificSituation,
    personInvolved: detectPersonInvolved(q),
    timeframe: detectTimeframe(q),
    intensityLevel: detectIntensity(q),
    askedFor: detectAskedFor(q),
    characterNames: extractCharacters(q),
    locationContext: detectLocationContext(q),
    isMultiProblem: scores.length >= 2,
    secondaryFineProblemIds: secondary,
  };
}

// ===================================================================
// INCIDENT THEMATIC REGISTRY — maps incident IDs to their actual
// fine-grained problem profiles. Used for hard-negative filtering.
// ===================================================================

export const INCIDENT_THEMATIC_REGISTRY: Record<string, IncidentThematicProfile> = {

  // ── CONFIDENCE & COURAGE (CAT_001–010) ──────────────────────────────────
  "CAT_001": {
    incidentId: "CAT_001",
    primaryProblem: "LACK_CONFIDENCE_SELF",
    secondaryProblems: ["ANTICIPATORY_FEAR_FAILURE", "LOSS_HOPE_DESPAIR"],
    characterActualSituation: "Hanuman is CAPABLE but unaware of his strength; Jambavan's words unlock latent potential.",
    relevanceBridge: {
      LACK_CONFIDENCE_SELF: "Direct: not knowing your own capability.",
      ANTICIPATORY_FEAR_FAILURE: "Fear before attempting the leap.",
      EXAM_ANXIETY: "Fear before attempting a known challenge.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "ACTUAL_PAST_FAILURE", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "UNEMPLOYMENT_JOB_SEARCH", "ANGER_INSULT", "REGRET_PAST_MISTAKE", "GRIEF_LOSS_PERSON"],
  },

  "CAT_002": {
    incidentId: "CAT_002",
    primaryProblem: "ANTICIPATORY_FEAR_FAILURE",
    secondaryProblems: ["LACK_CONFIDENCE_SELF", "EXAM_ANXIETY"],
    characterActualSituation: "Hanuman, mid-mission in Lanka, faces the terrifying possibility of failing Rama and Sita.",
    relevanceBridge: {
      ANTICIPATORY_FEAR_FAILURE: "Direct: fear of failing a critical task before the outcome is known.",
      EXAM_ANXIETY: "Direct parallel: exam anxiety before the test.",
      LACK_CONFIDENCE_SELF: "Overlaps: self-doubt before high-stakes moment.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "ACTUAL_PAST_FAILURE", "BETRAYAL_FRIEND", "REGRET_PAST_MISTAKE", "GRIEF_LOSS_PERSON", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_003": {
    incidentId: "CAT_003",
    primaryProblem: "INDECISION_CROSSROADS",
    secondaryProblems: ["ANTICIPATORY_FEAR_FAILURE", "MORAL_DILEMMA_DUTY"],
    characterActualSituation: "Hanuman wrestles with how to deliver devastating news to Rama without destroying hope.",
    relevanceBridge: {
      INDECISION_CROSSROADS: "Direct: how to handle an extremely difficult communication.",
      MORAL_DILEMMA_DUTY: "Duty vs compassion dilemma.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_004": {
    incidentId: "CAT_004",
    primaryProblem: "FEAR_UNKNOWN_FUTURE",
    secondaryProblems: ["PATIENCE_WAIT", "LOSS_HOPE_DESPAIR"],
    characterActualSituation: "Hanuman persists through deep uncertainty about whether Sita will be found.",
    relevanceBridge: {
      FEAR_UNKNOWN_FUTURE: "Direct: pressing forward despite not knowing the outcome.",
      PATIENCE_WAIT: "Related: enduring prolonged uncertainty.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "ACTUAL_PAST_FAILURE", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_005": {
    incidentId: "CAT_005",
    primaryProblem: "LACK_CONFIDENCE_SELF",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "PERSECUTION_INJUSTICE"],
    characterActualSituation: "Aged Jatayu — physically inferior — fights Ravana with supreme moral courage despite near-certain defeat.",
    relevanceBridge: {
      LACK_CONFIDENCE_SELF: "Direct: acting despite being outmatched.",
      PERSECUTION_INJUSTICE: "Witnessing injustice and standing up against it.",
      MORAL_DILEMMA_DUTY: "Fulfilling duty at personal cost.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "UNEMPLOYMENT_JOB_SEARCH", "ANGER_INSULT"],
  },

  "CAT_006": {
    incidentId: "CAT_006",
    primaryProblem: "LACK_CONFIDENCE_SELF",
    secondaryProblems: ["ANTICIPATORY_FEAR_FAILURE", "LOSS_HOPE_DESPAIR"],
    characterActualSituation: "Hanuman doubts his own worthiness; overcomes self-doubt through truth and encouragement.",
    relevanceBridge: {
      LACK_CONFIDENCE_SELF: "Direct: self-doubt requiring external reminder of capability.",
      ANTICIPATORY_FEAR_FAILURE: "Pre-event fear of being inadequate.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "ACTUAL_PAST_FAILURE", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "GRIEF_LOSS_PERSON"],
  },

  "CAT_007": {
    incidentId: "CAT_007",
    primaryProblem: "INDECISION_CROSSROADS",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "ANTICIPATORY_FEAR_FAILURE"],
    characterActualSituation: "Rama hesitates to slay Tataka (a woman), then overcomes hesitation through dharmic duty.",
    relevanceBridge: {
      INDECISION_CROSSROADS: "Direct: overcoming hesitation about a difficult but necessary action.",
      MORAL_DILEMMA_DUTY: "Duty vs social convention dilemma.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "GRIEF_LOSS_PERSON", "UNEMPLOYMENT_JOB_SEARCH"],
  },

  "CAT_008": {
    incidentId: "CAT_008",
    primaryProblem: "LOSS_HOPE_DESPAIR",
    secondaryProblems: ["REPEATED_FAILURE_EFFORT", "ANTICIPATORY_FEAR_FAILURE"],
    characterActualSituation: "Agastya imparts Aditya Hridaya to Rama when he is exhausted and hopeless before Ravana.",
    relevanceBridge: {
      LOSS_HOPE_DESPAIR: "Direct: reviving inner strength when hope is lost.",
      REPEATED_FAILURE_EFFORT: "After exhausting effort, finding new energy.",
    } as any,
    hardNegativeFor: ["BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT", "REGRET_PAST_MISTAKE"],
  },

  "CAT_009": {
    incidentId: "CAT_009",
    primaryProblem: "ANTICIPATORY_FEAR_FAILURE",
    secondaryProblems: ["LACK_CONFIDENCE_SELF", "MORAL_DILEMMA_DUTY"],
    characterActualSituation: "Rama confronts the fearsome Tataka — facing a daunting challenge for the first time.",
    relevanceBridge: {
      ANTICIPATORY_FEAR_FAILURE: "Direct: facing a fearsome challenge for the first time.",
      LACK_CONFIDENCE_SELF: "First-time challenge requiring self-trust.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "ACTUAL_PAST_FAILURE", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "GRIEF_LOSS_PERSON"],
  },

  "CAT_010": {
    incidentId: "CAT_010",
    primaryProblem: "LACK_CONFIDENCE_SELF",
    secondaryProblems: ["ANTICIPATORY_FEAR_FAILURE", "PATIENCE_WAIT", "OVERTHINKING_RUMINATION"],
    characterActualSituation: "Viswamitra initiates Rama and Lakshmana into mantras — systematic mental conditioning for future challenges.",
    relevanceBridge: {
      LACK_CONFIDENCE_SELF: "Building capacity through preparation.",
      ANTICIPATORY_FEAR_FAILURE: "Preparing before facing feared situations.",
      OVERTHINKING_RUMINATION: "Steadying the mind through disciplined focus before challenges.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "GRIEF_LOSS_PERSON", "ANGER_INSULT"],
  },

  // ── FAMILY (CAT_011–020) ─────────────────────────────────────────────────
  "CAT_011": {
    incidentId: "CAT_011",
    primaryProblem: "FAMILY_RESPONSIBILITY",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "FAMILY_CONFLICT"],
    characterActualSituation: "Rama inquires about family welfare as his first priority even during crisis.",
    relevanceBridge: {
      FAMILY_RESPONSIBILITY: "Direct: prioritizing family welfare.",
      MORAL_DILEMMA_DUTY: "Balancing personal and family duty.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "UNEMPLOYMENT_JOB_SEARCH", "ANGER_INSULT"],
  },

  "CAT_012": {
    incidentId: "CAT_012",
    primaryProblem: "MORAL_DILEMMA_DUTY",
    secondaryProblems: ["FAMILY_RESPONSIBILITY", "FAMILY_CONFLICT"],
    characterActualSituation: "Rama accepts 14-year exile calmly to preserve his father's vow and honor.",
    relevanceBridge: {
      MORAL_DILEMMA_DUTY: "Direct: fulfilling duty to parents over personal comfort.",
      FAMILY_RESPONSIBILITY: "Prioritizing parent's honor.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "UNEMPLOYMENT_JOB_SEARCH", "ANGER_INSULT"],
  },

  "CAT_013": {
    incidentId: "CAT_013",
    primaryProblem: "FAMILY_CONFLICT",
    secondaryProblems: ["ANGER_GENERAL", "MORAL_DILEMMA_DUTY"],
    characterActualSituation: "Rama channels Lakshmana's protective fury into calm fraternal strength.",
    relevanceBridge: {
      FAMILY_CONFLICT: "Direct: managing conflict between siblings.",
      ANGER_GENERAL: "Redirecting anger constructively.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "UNEMPLOYMENT_JOB_SEARCH"],
  },

  "CAT_014": {
    incidentId: "CAT_014",
    primaryProblem: "FAMILY_CONFLICT",
    secondaryProblems: ["BROKEN_TRUST", "REGRET_PAST_MISTAKE"],
    characterActualSituation: "Vali and Sugriva's tragic misunderstanding destroys a sibling bond permanently.",
    relevanceBridge: {
      FAMILY_CONFLICT: "Direct: sibling conflict from misunderstanding.",
      BROKEN_TRUST: "Trust destroyed by misunderstanding.",
      REGRET_PAST_MISTAKE: "Consequences of acting on incomplete information.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_015": {
    incidentId: "CAT_015",
    primaryProblem: "FAMILY_CONFLICT",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "BROKEN_TRUST"],
    characterActualSituation: "Bharata rebukes Kaikeyi fiercely and refuses the throne won through her intrigue.",
    relevanceBridge: {
      FAMILY_CONFLICT: "Direct: confronting a family member's wrongdoing.",
      MORAL_DILEMMA_DUTY: "Refusing unjust gains from family.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_016": {
    incidentId: "CAT_016",
    primaryProblem: "MORAL_DILEMMA_DUTY",
    secondaryProblems: ["FAMILY_RESPONSIBILITY", "INDECISION_CROSSROADS"],
    characterActualSituation: "Sita articulates her personal devotion and conjugal duty as inseparable.",
    relevanceBridge: {
      MORAL_DILEMMA_DUTY: "Direct: balancing personal wish and duty.",
      FAMILY_RESPONSIBILITY: "Fulfilling relationship duties over comfort.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "UNEMPLOYMENT_JOB_SEARCH", "ANGER_INSULT"],
  },

  "CAT_018": {
    incidentId: "CAT_018",
    primaryProblem: "FAMILY_RESPONSIBILITY",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "LACK_CONFIDENCE_SELF", "FINANCIAL_STRESS"],
    characterActualSituation: "Lakshmana abandons comfort and follows Rama into forest exile out of unshakable loyalty.",
    relevanceBridge: {
      FAMILY_RESPONSIBILITY: "Direct: standing by family despite personal cost.",
      MORAL_DILEMMA_DUTY: "Choosing family duty over comfort.",
      FINANCIAL_STRESS: "Bearing hardship and livelihood responsibility with steadiness.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_019": {
    incidentId: "CAT_019",
    primaryProblem: "MORAL_DILEMMA_DUTY",
    secondaryProblems: ["FAMILY_RESPONSIBILITY", "INDECISION_CROSSROADS"],
    characterActualSituation: "Rama chooses duty and his father's honor over personal comfort and royal power.",
    relevanceBridge: {
      MORAL_DILEMMA_DUTY: "Direct: choosing duty over personal interest.",
      FAMILY_RESPONSIBILITY: "Putting family honor above self.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "UNEMPLOYMENT_JOB_SEARCH", "ANGER_INSULT", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_020": {
    incidentId: "CAT_020",
    primaryProblem: "FAMILY_RESPONSIBILITY",
    secondaryProblems: ["PATIENCE_WAIT", "MORAL_DILEMMA_DUTY"],
    characterActualSituation: "Bharata takes Rama's padukas to Nandigrama and rules as regent to preserve dynasty harmony.",
    relevanceBridge: {
      FAMILY_RESPONSIBILITY: "Direct: maintaining family relationships through symbolic presence.",
      PATIENCE_WAIT: "Waiting with dignity and responsibility.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "UNEMPLOYMENT_JOB_SEARCH", "ANGER_INSULT"],
  },

  // ── FRIENDSHIP & TRUST (CAT_021–030) ────────────────────────────────────
  "CAT_021": {
    incidentId: "CAT_021",
    primaryProblem: "BROKEN_TRUST",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "INDECISION_CROSSROADS"],
    characterActualSituation: "Rama welcomes Vibhishana with discernment, judging character not family origin.",
    relevanceBridge: {
      BROKEN_TRUST: "Rebuilding trust with someone from an enemy camp.",
      MORAL_DILEMMA_DUTY: "Extending refuge based on intent not lineage.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_022": {
    incidentId: "CAT_022",
    primaryProblem: "BROKEN_TRUST",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "FAMILY_RESPONSIBILITY"],
    characterActualSituation: "Rama and Sugriva establish sacred trust before consecrated fire after initial mistrust.",
    relevanceBridge: {
      BROKEN_TRUST: "Direct: building trust through formal commitment.",
      BETRAYAL_FRIEND: "Reconnecting after trust damage.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_023": {
    incidentId: "CAT_023",
    primaryProblem: "BETRAYAL_FRIEND",
    secondaryProblems: ["BROKEN_TRUST", "PERSECUTION_INJUSTICE"],
    characterActualSituation: "Ravana exploits sacred trust of hospitality to abduct Sita — supreme betrayal of dharma.",
    relevanceBridge: {
      BETRAYAL_FRIEND: "Direct: trust exploited by someone posing as a friend.",
      BROKEN_TRUST: "Fundamental violation of trust.",
      PERSECUTION_INJUSTICE: "Innocent person suffers from treachery.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "EXAM_ANXIETY", "UNEMPLOYMENT_JOB_SEARCH", "ANGER_INSULT"],
  },

  "CAT_024": {
    incidentId: "CAT_024",
    primaryProblem: "BETRAYAL_FRIEND",
    secondaryProblems: ["BROKEN_TRUST", "REGRET_PAST_MISTAKE"],
    characterActualSituation: "Dealing with treachery and recovering inner dignity after being betrayed.",
    relevanceBridge: {
      BETRAYAL_FRIEND: "Direct: processing betrayal and recovering dignity.",
      BROKEN_TRUST: "Trust destroyed by a close ally.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "EXAM_ANXIETY", "UNEMPLOYMENT_JOB_SEARCH", "ANGER_INSULT", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_025": {
    incidentId: "CAT_025",
    primaryProblem: "BROKEN_TRUST",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "FAMILY_RESPONSIBILITY"],
    characterActualSituation: "Rama pledges his might to restore Sugriva's honor — model of loyal friendship.",
    relevanceBridge: {
      BROKEN_TRUST: "Demonstrating trustworthy friendship through action.",
      BETRAYAL_FRIEND: "Contrast: what genuine loyalty looks like.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_026": {
    incidentId: "CAT_026",
    primaryProblem: "LONELINESS_ISOLATION",
    secondaryProblems: ["GRIEF_LOSS_PERSON", "PERSECUTION_INJUSTICE"],
    characterActualSituation: "Sage Valmiki provides fatherly sanctuary to abandoned Sita — comfort in desolation.",
    relevanceBridge: {
      LONELINESS_ISOLATION: "Direct: finding refuge and care when abandoned.",
      GRIEF_LOSS_PERSON: "Processing abandonment and loss.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "ANGER_INSULT", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_027": {
    incidentId: "CAT_027",
    primaryProblem: "BROKEN_TRUST",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "FAMILY_RESPONSIBILITY"],
    characterActualSituation: "Rama reminds Sugriva of sacred obligations of mutual friendship when Sugriva neglects them.",
    relevanceBridge: {
      BROKEN_TRUST: "Direct: holding friends accountable to commitments.",
      BETRAYAL_FRIEND: "Friend who forgot responsibility.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "ANGER_INSULT", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_028": {
    incidentId: "CAT_028",
    primaryProblem: "BROKEN_TRUST",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "INDECISION_CROSSROADS"],
    characterActualSituation: "Lakshmana correctly identifies the golden deer as deception — discerning false appearances.",
    relevanceBridge: {
      BROKEN_TRUST: "Detecting deception before trusting.",
      INDECISION_CROSSROADS: "When to trust vs when to be cautious.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS"],
  },

  // ── CAREER & ACHIEVEMENT (CAT_029–040) ───────────────────────────────────
  "CAT_029": {
    incidentId: "CAT_029",
    primaryProblem: "REPEATED_FAILURE_EFFORT",
    secondaryProblems: ["LOSS_HOPE_DESPAIR", "PATIENCE_WAIT"],
    characterActualSituation: "Bhagiratha performs extraordinary tapas for generations to bring Ganga to earth — the ultimate perseverance story.",
    relevanceBridge: {
      REPEATED_FAILURE_EFFORT: "Direct: generations of effort without early results.",
      UNEMPLOYMENT_JOB_SEARCH: "Years of effort without getting the desired result.",
      LOSS_HOPE_DESPAIR: "Persisting when hope seems gone.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "ANGER_INSULT", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_030": {
    incidentId: "CAT_030",
    primaryProblem: "LEADERSHIP_DILEMMA",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "INDECISION_CROSSROADS"],
    characterActualSituation: "Rama navigates the complex obligations of kingship and righteous governance.",
    relevanceBridge: {
      LEADERSHIP_DILEMMA: "Direct: righteous leadership under pressure.",
      MORAL_DILEMMA_DUTY: "Duty of a leader to justice.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_031": {
    incidentId: "CAT_031",
    primaryProblem: "LEADERSHIP_DILEMMA",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "INDECISION_CROSSROADS"],
    characterActualSituation: "Rama demonstrates how a noble leader earns allegiance through character rather than command.",
    relevanceBridge: {
      LEADERSHIP_DILEMMA: "Direct: earning respect as a leader.",
      MORAL_DILEMMA_DUTY: "Leading through dharma.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS", "BETRAYAL_FRIEND"],
  },

  "CAT_032": {
    incidentId: "CAT_032",
    primaryProblem: "MORAL_DILEMMA_DUTY",
    secondaryProblems: ["LEADERSHIP_DILEMMA", "INDECISION_CROSSROADS"],
    characterActualSituation: "Wise counsel overrides impulsive decisions in critical strategic moments.",
    relevanceBridge: {
      MORAL_DILEMMA_DUTY: "Direct: seeking wise counsel in difficult situations.",
      LEADERSHIP_DILEMMA: "Leadership requiring advisors.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_033": {
    incidentId: "CAT_033",
    primaryProblem: "MORAL_DILEMMA_DUTY",
    secondaryProblems: ["INDECISION_CROSSROADS", "PATIENCE_WAIT"],
    characterActualSituation: "Waiting for the right strategic opportunity rather than acting impulsively.",
    relevanceBridge: {
      MORAL_DILEMMA_DUTY: "Timing of action as dharma.",
      PATIENCE_WAIT: "Direct: strategic patience vs impulsive action.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_034": {
    incidentId: "CAT_034",
    primaryProblem: "LEADERSHIP_DILEMMA",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "FAMILY_RESPONSIBILITY"],
    characterActualSituation: "Vali's tragic end reveals consequences of power used without righteousness.",
    relevanceBridge: {
      LEADERSHIP_DILEMMA: "Power used unethically has consequences.",
      PERSECUTION_INJUSTICE: "Victim of unrighteous power.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_035": {
    incidentId: "CAT_035",
    primaryProblem: "REGRET_PAST_MISTAKE",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "GRIEF_LOSS_PERSON"],
    characterActualSituation: "Dasharatha's past vow to Kaikeyi triggers catastrophic regret — consequences of unthought promises.",
    relevanceBridge: {
      REGRET_PAST_MISTAKE: "Direct: living with the consequences of past decisions.",
      MORAL_DILEMMA_DUTY: "Past commitment creating impossible present duty.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_036": {
    incidentId: "CAT_036",
    primaryProblem: "PERSECUTION_INJUSTICE",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "PATIENCE_WAIT"],
    characterActualSituation: "Sita endures unjust suffering with dignified composure in captivity.",
    relevanceBridge: {
      PERSECUTION_INJUSTICE: "Direct: suffering despite being innocent and righteous.",
      PATIENCE_WAIT: "Enduring injustice with patience.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "ANGER_INSULT", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_037": {
    incidentId: "CAT_037",
    primaryProblem: "ANGER_GENERAL",
    secondaryProblems: ["SELF_CONTROL_TEMPTATION", "MORAL_DILEMMA_DUTY"],
    characterActualSituation: "Rama controls grief-triggered anger and channels it into productive focused action.",
    relevanceBridge: {
      ANGER_GENERAL: "Direct: transforming anger into focused action.",
      SELF_CONTROL_TEMPTATION: "Self-regulation when emotions peak.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "UNEMPLOYMENT_JOB_SEARCH"],
  },

  "CAT_038": {
    incidentId: "CAT_038",
    primaryProblem: "ANGER_INSULT",
    secondaryProblems: ["SELF_CONTROL_TEMPTATION", "PUBLIC_HUMILIATION"],
    characterActualSituation: "Lakshmana faces intense provocation but Rama teaches graceful restraint.",
    relevanceBridge: {
      ANGER_INSULT: "Direct: handling provocation and insult without retaliating.",
      SELF_CONTROL_TEMPTATION: "Controlling the impulse to retaliate.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_039": {
    incidentId: "CAT_039",
    primaryProblem: "ANGER_GENERAL",
    secondaryProblems: ["SELF_CONTROL_TEMPTATION", "MORAL_DILEMMA_DUTY"],
    characterActualSituation: "Transforming emotional turbulence into productive energy through dharmic discipline.",
    relevanceBridge: {
      ANGER_GENERAL: "Direct: channeling anger into righteous action.",
      SELF_CONTROL_TEMPTATION: "Self-mastery over negative emotions.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_040": {
    incidentId: "CAT_040",
    primaryProblem: "PERSECUTION_INJUSTICE",
    secondaryProblems: ["ANGER_GENERAL", "MORAL_DILEMMA_DUTY"],
    characterActualSituation: "Dealing with false accusation requires calm truth rather than defensive anger.",
    relevanceBridge: {
      PERSECUTION_INJUSTICE: "Direct: responding to false accusations.",
      ANGER_INSULT: "Insult requiring measured response.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS"],
  },

  // ── GRIEF & LOSS (CAT_041–050) ────────────────────────────────────────────
  "CAT_041": {
    incidentId: "CAT_041",
    primaryProblem: "GRIEF_LOSS_PERSON",
    secondaryProblems: ["LOSS_HOPE_DESPAIR", "REGRET_PAST_MISTAKE"],
    characterActualSituation: "Dasharatha dies of grief after Rama's exile — supreme grief story.",
    relevanceBridge: {
      GRIEF_LOSS_PERSON: "Direct: dying of grief after loss of a loved one.",
      LOSS_HOPE_DESPAIR: "Overwhelming loss destroying the will to live.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_042": {
    incidentId: "CAT_042",
    primaryProblem: "GRIEF_LOSS_PERSON",
    secondaryProblems: ["LOSS_HOPE_DESPAIR", "PERSECUTION_INJUSTICE"],
    characterActualSituation: "Rama expresses profound grief for Sita's loss while maintaining purposeful action.",
    relevanceBridge: {
      GRIEF_LOSS_PERSON: "Direct: processing loss of a loved one while remaining functional.",
      LOSS_HOPE_DESPAIR: "Finding purpose despite overwhelming grief.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_043": {
    incidentId: "CAT_043",
    primaryProblem: "GRIEF_LOSS_PERSON",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "REGRET_PAST_MISTAKE"],
    characterActualSituation: "Lakshmana tenderly consoles an inconsolable Rama — the art of grief support.",
    relevanceBridge: {
      GRIEF_LOSS_PERSON: "Direct: how to support someone in profound grief.",
      LONELINESS_ISOLATION: "Companion in grief.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_044": {
    incidentId: "CAT_044",
    primaryProblem: "LOSS_HOPE_DESPAIR",
    secondaryProblems: ["GRIEF_LOSS_PERSON", "LONELINESS_ISOLATION"],
    characterActualSituation: "Sita's dark night of the soul in Ashoka Vatika — ultimate despair before rescue.",
    relevanceBridge: {
      LOSS_HOPE_DESPAIR: "Direct: finding inner resolve in complete hopelessness.",
      PERSECUTION_INJUSTICE: "Innocent person at the edge of despair.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_045": {
    incidentId: "CAT_045",
    primaryProblem: "LONELINESS_ISOLATION",
    secondaryProblems: ["GRIEF_LOSS_PERSON", "LOSS_HOPE_DESPAIR"],
    characterActualSituation: "Rama in the forest alone after Sita's abduction — profound isolation in crisis.",
    relevanceBridge: {
      LONELINESS_ISOLATION: "Direct: navigating profound loneliness.",
      GRIEF_LOSS_PERSON: "Processing loss while isolated.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_046": {
    incidentId: "CAT_046",
    primaryProblem: "GRIEF_LOSS_PERSON",
    secondaryProblems: ["LOSS_HOPE_DESPAIR", "REPEATED_FAILURE_EFFORT"],
    characterActualSituation: "Rama overcomes heartbreaking loss of Sita by transforming grief into purposeful action.",
    relevanceBridge: {
      GRIEF_LOSS_PERSON: "Direct: converting grief into purposeful action.",
      LOSS_HOPE_DESPAIR: "Rising from despair.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_047": {
    incidentId: "CAT_047",
    primaryProblem: "REPEATED_FAILURE_EFFORT",
    secondaryProblems: ["PATIENCE_WAIT", "LOSS_HOPE_DESPAIR"],
    characterActualSituation: "Rama builds the Panchavati hermitage with discipline amidst forest hardship.",
    relevanceBridge: {
      REPEATED_FAILURE_EFFORT: "Building purposefully despite difficult circumstances.",
      PATIENCE_WAIT: "Patient systematic effort.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_048": {
    incidentId: "CAT_048",
    primaryProblem: "LOSS_HOPE_DESPAIR",
    secondaryProblems: ["REPEATED_FAILURE_EFFORT", "ANTICIPATORY_FEAR_FAILURE"],
    characterActualSituation: "Aditya Hridaya dispels weariness and inspires unshakable hope at darkest moment.",
    relevanceBridge: {
      LOSS_HOPE_DESPAIR: "Direct: reviving hope at the lowest point.",
      REPEATED_FAILURE_EFFORT: "Renewed energy after exhaustion.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_049": {
    incidentId: "CAT_049",
    primaryProblem: "REPEATED_FAILURE_EFFORT",
    secondaryProblems: ["PATIENCE_WAIT", "UNEMPLOYMENT_JOB_SEARCH", "FINANCIAL_STRESS"],
    characterActualSituation: "Hanuman exhaustively searches all of Lanka before finally finding Sita — ultimate perseverance.",
    relevanceBridge: {
      REPEATED_FAILURE_EFFORT: "Direct: exhaustive search through repeated efforts without early success.",
      UNEMPLOYMENT_JOB_SEARCH: "Parallel: systematic search when results are elusive.",
      PATIENCE_WAIT: "Disciplined perseverance.",
      FINANCIAL_STRESS: "Enduring livelihood and financial strain with steady perseverance.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "ANGER_INSULT", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_050": {
    incidentId: "CAT_050",
    primaryProblem: "REGRET_PAST_MISTAKE",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "PATIENCE_WAIT"],
    characterActualSituation: "Sugriva corrects his delay, acknowledges failure, and refocuses on solemn purpose.",
    relevanceBridge: {
      REGRET_PAST_MISTAKE: "Direct: acknowledging a mistake and correcting course.",
      ACTUAL_PAST_FAILURE: "Recovering from a failure of commitment.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  // ── ETHICS & DHARMA (CAT_051–060) ────────────────────────────────────────
  "CAT_051": {
    incidentId: "CAT_051",
    primaryProblem: "REPEATED_FAILURE_EFFORT",
    secondaryProblems: ["LOSS_HOPE_DESPAIR", "PATIENCE_WAIT"],
    characterActualSituation: "Hanuman brings Sanjeevani to recover from lethal setback — recovery from catastrophic failure.",
    relevanceBridge: {
      REPEATED_FAILURE_EFFORT: "Direct: recovery from a devastating setback through decisive action.",
      ACTUAL_PAST_FAILURE: "Rising after catastrophic failure.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_052": {
    incidentId: "CAT_052",
    primaryProblem: "PERSECUTION_INJUSTICE",
    secondaryProblems: ["PATIENCE_WAIT", "MORAL_DILEMMA_DUTY"],
    characterActualSituation: "Sita maintains unflinching determination while facing Ravana's tyrannical threats.",
    relevanceBridge: {
      PERSECUTION_INJUSTICE: "Direct: maintaining dignity while facing coercion.",
      PATIENCE_WAIT: "Enduring oppression with resolve.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_053": {
    incidentId: "CAT_053",
    primaryProblem: "MORAL_DILEMMA_DUTY",
    secondaryProblems: ["WORKPLACE_UNETHICAL", "INDECISION_CROSSROADS"],
    characterActualSituation: "Rama defends truth over worldly opportunism at great personal cost.",
    relevanceBridge: {
      MORAL_DILEMMA_DUTY: "Direct: choosing truth even when it is costly.",
      WORKPLACE_UNETHICAL: "Being honest when dishonesty would be convenient.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_054": {
    incidentId: "CAT_054",
    primaryProblem: "MORAL_DILEMMA_DUTY",
    secondaryProblems: ["BROKEN_TRUST", "FAMILY_RESPONSIBILITY"],
    characterActualSituation: "Rama's uncompromising commitment to keeping promises even at enormous personal cost.",
    relevanceBridge: {
      MORAL_DILEMMA_DUTY: "Direct: honoring commitments even when it is painful.",
      BROKEN_TRUST: "What it means to be trustworthy.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_055": {
    incidentId: "CAT_055",
    primaryProblem: "MORAL_DILEMMA_DUTY",
    secondaryProblems: ["FAMILY_RESPONSIBILITY", "INDECISION_CROSSROADS"],
    characterActualSituation: "Understanding moral duty and the sacred obligations of life through Rama's example.",
    relevanceBridge: {
      MORAL_DILEMMA_DUTY: "Direct: understanding one's core duties.",
      FAMILY_RESPONSIBILITY: "Duty to family and society.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_056": {
    incidentId: "CAT_056",
    primaryProblem: "MORAL_DILEMMA_DUTY",
    secondaryProblems: ["INDECISION_CROSSROADS", "WORKPLACE_UNETHICAL"],
    characterActualSituation: "Discerning right from wrong in moral dilemmas — the core dharma teaching.",
    relevanceBridge: {
      MORAL_DILEMMA_DUTY: "Direct: choosing right over wrong.",
      WORKPLACE_UNETHICAL: "Ethical decision in grey areas.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_057": {
    incidentId: "CAT_057",
    primaryProblem: "WORKPLACE_UNETHICAL",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "INDECISION_CROSSROADS"],
    characterActualSituation: "Acting ethically under severe situational pressure — when the situation demands compromise.",
    relevanceBridge: {
      WORKPLACE_UNETHICAL: "Direct: maintaining ethics under pressure.",
      MORAL_DILEMMA_DUTY: "Choosing right action under coercion.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_058": {
    incidentId: "CAT_058",
    primaryProblem: "LEADERSHIP_DILEMMA",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "FORGIVENESS_DIFFICULT"],
    characterActualSituation: "Rama orders honorable rites for fallen Ravana — justice administered with dignity.",
    relevanceBridge: {
      LEADERSHIP_DILEMMA: "Direct: righteous leadership requires dignifying even adversaries.",
      FORGIVENESS_DIFFICULT: "Transcending hatred toward enemies.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_059": {
    incidentId: "CAT_059",
    primaryProblem: "BROKEN_TRUST",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "FAMILY_RESPONSIBILITY"],
    characterActualSituation: "Honoring mutual commitments in sacred alliances even when inconvenient.",
    relevanceBridge: {
      BROKEN_TRUST: "Direct: honoring commitments builds trust.",
      MORAL_DILEMMA_DUTY: "Fulfilling obligations in alliances.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_060": {
    incidentId: "CAT_060",
    primaryProblem: "REGRET_PAST_MISTAKE",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "GUILT_HARM_OTHERS"],
    characterActualSituation: "King Nriga's unintended transgression reveals how even accidental wrongs carry karmic consequences.",
    relevanceBridge: {
      REGRET_PAST_MISTAKE: "Direct: unintended mistakes and their consequences.",
      GUILT_HARM_OTHERS: "Guilt from unintentional harm.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS"],
  },

  // ── RELATIONSHIPS & RESPECT (CAT_061–070) ────────────────────────────────
  "CAT_061": {
    incidentId: "CAT_061",
    primaryProblem: "LONELINESS_ISOLATION",
    secondaryProblems: ["GRIEF_LOSS_PERSON", "PERSECUTION_INJUSTICE"],
    characterActualSituation: "Rama shows tender respect and reverence for elderly Shabari — honoring the marginalized.",
    relevanceBridge: {
      LONELINESS_ISOLATION: "Direct: comfort to someone isolated and forgotten.",
      PERSECUTION_INJUSTICE: "Dignity restored to the marginalized.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "ANGER_INSULT", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_062": {
    incidentId: "CAT_062",
    primaryProblem: "BROKEN_TRUST",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "FAMILY_RESPONSIBILITY"],
    characterActualSituation: "Sita's unshakable loyalty in marital partnership despite extreme duress.",
    relevanceBridge: {
      BROKEN_TRUST: "What unshakable loyalty means.",
      MORAL_DILEMMA_DUTY: "Duty to relationship under extreme pressure.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_063": {
    incidentId: "CAT_063",
    primaryProblem: "SELF_CONTROL_TEMPTATION",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "INDECISION_CROSSROADS"],
    characterActualSituation: "Hanuman maintains healthy moral boundaries in the heart of luxury — disciplined restraint.",
    relevanceBridge: {
      SELF_CONTROL_TEMPTATION: "Direct: maintaining ethical boundaries amid temptation.",
      MORAL_DILEMMA_DUTY: "Choosing duty over pleasure.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_065": {
    incidentId: "CAT_065",
    primaryProblem: "WORKPLACE_CONFLICT",
    secondaryProblems: ["ANGER_GENERAL", "BROKEN_TRUST"],
    characterActualSituation: "Tara defuses Lakshmana's wrath through diplomatic reconciliation — de-escalating conflict.",
    relevanceBridge: {
      WORKPLACE_CONFLICT: "Direct: de-escalating conflict through wise communication.",
      ANGER_WORKPLACE: "Managing anger in conflict situations.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_066": {
    incidentId: "CAT_066",
    primaryProblem: "PERSECUTION_INJUSTICE",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "FORGIVENESS_DIFFICULT"],
    characterActualSituation: "Respecting individual dignity even in fallen adversaries — Rama's treatment of enemies.",
    relevanceBridge: {
      PERSECUTION_INJUSTICE: "Maintaining dignity when victimized.",
      FORGIVENESS_DIFFICULT: "Extending grace to adversaries.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_067": {
    incidentId: "CAT_067",
    primaryProblem: "MORAL_DILEMMA_DUTY",
    secondaryProblems: ["BROKEN_TRUST", "WORKPLACE_UNETHICAL"],
    characterActualSituation: "Vibhishana balances loyalty to truth over toxic relationships — leaving Ravana's court.",
    relevanceBridge: {
      MORAL_DILEMMA_DUTY: "Direct: choosing truth over toxic loyalty.",
      WORKPLACE_UNETHICAL: "Leaving an unethical environment.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  // ── PERSONAL GROWTH (CAT_068–075) ────────────────────────────────────────
  "CAT_068": {
    incidentId: "CAT_068",
    primaryProblem: "LOSS_HOPE_DESPAIR",
    secondaryProblems: ["LACK_CONFIDENCE_SELF", "REPEATED_FAILURE_EFFORT"],
    characterActualSituation: "Awakening latent life purpose in service of a divine mission — Hanuman's self-discovery.",
    relevanceBridge: {
      LOSS_HOPE_DESPAIR: "Finding purpose when drifting.",
      LACK_CONFIDENCE_SELF: "Discovering one's deeper calling.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "ANGER_INSULT"],
  },

  "CAT_069": {
    incidentId: "CAT_069",
    primaryProblem: "SELF_CONTROL_TEMPTATION",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "PATIENCE_WAIT"],
    characterActualSituation: "Hanuman's sensory self-discipline in the heart of Lanka's luxury — discipline over desire.",
    relevanceBridge: {
      SELF_CONTROL_TEMPTATION: "Direct: disciplined restraint over temptation.",
      MORAL_DILEMMA_DUTY: "Duty taking precedence over pleasure.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_070": {
    incidentId: "CAT_070",
    primaryProblem: "REPEATED_FAILURE_EFFORT",
    secondaryProblems: ["PATIENCE_WAIT", "LACK_CONFIDENCE_SELF"],
    characterActualSituation: "Consistency in effort despite incomplete initial results — building the Ram Setu bridge.",
    relevanceBridge: {
      REPEATED_FAILURE_EFFORT: "Direct: consistent effort despite slow progress.",
      UNEMPLOYMENT_JOB_SEARCH: "Maintaining systematic effort without early reward.",
      PATIENCE_WAIT: "Disciplined consistency.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "ANGER_INSULT", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_072": {
    incidentId: "CAT_072",
    primaryProblem: "REGRET_PAST_MISTAKE",
    secondaryProblems: ["OVERTHINKING_RUMINATION", "GUILT_HARM_OTHERS"],
    characterActualSituation: "Hanuman learns from hastiness and mindfully checks fire in Lanka — correcting a mistake.",
    relevanceBridge: {
      REGRET_PAST_MISTAKE: "Direct: learning from a hasty action's consequences.",
      GUILT_HARM_OTHERS: "Repairing harm caused by impulsiveness.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS"],
  },

  "CAT_075": {
    incidentId: "CAT_075",
    primaryProblem: "REPEATED_FAILURE_EFFORT",
    secondaryProblems: ["MORAL_DILEMMA_DUTY", "LACK_CONFIDENCE_SELF"],
    characterActualSituation: "Hanuman makes the meaningful leap of duty across the ocean — transforming potential into purpose.",
    relevanceBridge: {
      REPEATED_FAILURE_EFFORT: "Direct: committing fully to a daunting task through courage.",
      LACK_CONFIDENCE_SELF: "Transcending self-limitation.",
      UNEMPLOYMENT_JOB_SEARCH: "Parallel: taking the decisive leap despite uncertainty.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "BETRAYAL_FRIEND", "ANGER_INSULT", "SOCIAL_COMPARISON_PEERS"],
  },

  // ── BACKWARD-COMPAT aliases ───────────────────────────────────────────────
  "INC_001": {
    incidentId: "INC_001",
    primaryProblem: "LACK_CONFIDENCE_SELF",
    secondaryProblems: ["ANTICIPATORY_FEAR_FAILURE", "LOSS_HOPE_DESPAIR"],
    characterActualSituation: "Hanuman is CAPABLE but UNAWARE of his strength; he has not yet tried and failed.",
    relevanceBridge: {
      LACK_CONFIDENCE_SELF: "Directly parallels: not knowing your own capability.",
      ANTICIPATORY_FEAR_FAILURE: "Relevant: fear of attempting the leap.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "ACTUAL_PAST_FAILURE", "BETRAYAL_FRIEND", "SOCIAL_COMPARISON_PEERS", "UNEMPLOYMENT_JOB_SEARCH", "ANGER_INSULT", "REGRET_PAST_MISTAKE", "GRIEF_LOSS_PERSON"],
  },

  "EVT_SUNDARA_013": {
    incidentId: "EVT_SUNDARA_013",
    primaryProblem: "STORY_REQUEST",
    secondaryProblems: ["REPEATED_FAILURE_EFFORT", "LOSS_HOPE_DESPAIR"],
    characterActualSituation: "Hanuman is on a mission to find Sita; after extensive search he finds her in Ashoka Vatika.",
    relevanceBridge: {
      STORY_REQUEST: "Direct narrative account of discovering Sita.",
      REPEATED_FAILURE_EFFORT: "Relevant: searching everywhere before finding.",
      FACTUAL_RAMAYANA: "Factual: where and how Sita was found.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "EXAM_ANXIETY", "BETRAYAL_FRIEND", "ANGER_INSULT", "REGRET_PAST_MISTAKE", "SOCIAL_COMPARISON_PEERS", "GRIEF_LOSS_PERSON", "UNEMPLOYMENT_JOB_SEARCH", "CAREER_REJECTION"],
  },

  "INC_002": {
    incidentId: "INC_002",
    primaryProblem: "MORAL_DILEMMA_DUTY",
    secondaryProblems: ["BROKEN_TRUST", "WORKPLACE_CONFLICT"],
    characterActualSituation: "Vibhishana faces moral conflict: stay loyal to wicked brother or join righteous Rama.",
    relevanceBridge: {
      MORAL_DILEMMA_DUTY: "Direct: choosing dharma over family loyalty.",
      WORKPLACE_UNETHICAL: "Relevant: choosing ethics over workplace pressure.",
      INDECISION_CROSSROADS: "Relevant: difficult choice with serious consequences.",
    } as any,
    hardNegativeFor: ["EXAM_FAILURE_PAST", "EXAM_ANXIETY", "BETRAYAL_FRIEND", "ANGER_INSULT", "UNEMPLOYMENT_JOB_SEARCH", "SOCIAL_COMPARISON_PEERS"],
  },
};

/**
 * Checks whether an incident is a hard negative for the user's intent.
 * Returns true if the incident should be REJECTED for this query.
 */
export function isHardNegative(
  incidentId: string,
  intentProfile: IntentProfile
): boolean {
  const profile = INCIDENT_THEMATIC_REGISTRY[incidentId];
  if (!profile) return false; // Unknown incident — allow through, scored by other means
  return profile.hardNegativeFor.includes(intentProfile.fineProblemId);
}

/**
 * Computes a direct-relevance score (0–1) between user intent and incident profile.
 * This supplements BM25 scores with semantic problem matching.
 */
export function computeIntentIncidentScore(
  intentProfile: IntentProfile,
  incidentId: string,
  incidentKeywords: string[],
  incidentSummary: string,
): number {
  // Hard negative → score 0
  if (isHardNegative(incidentId, intentProfile)) return 0;

  const profile = INCIDENT_THEMATIC_REGISTRY[incidentId];

  if (profile) {
    if (profile.primaryProblem === intentProfile.fineProblemId) return 1.0;
    if (profile.secondaryProblems.includes(intentProfile.fineProblemId)) return 0.75;
    // Check if the bridge has an entry for this intent
    if (profile.relevanceBridge[intentProfile.fineProblemId]) return 0.6;
  }

  // Fallback: keyword overlap between intent emotion and incident keywords
  const intentWords = new Set([
    intentProfile.primaryEmotion,
    intentProfile.fineProblemId.toLowerCase().replace(/_/g, " "),
    ...intentProfile.characterNames,
    intentProfile.personInvolved || "",
  ].filter(Boolean));

  const keywordText = `${incidentKeywords.join(" ")} ${incidentSummary}`.toLowerCase();
  let overlap = 0;
  for (const w of Array.from(intentWords)) {
    if (keywordText.includes(w)) overlap++;
  }

  return Math.min(0.5, overlap / Math.max(1, intentWords.size) * 0.6);
}
