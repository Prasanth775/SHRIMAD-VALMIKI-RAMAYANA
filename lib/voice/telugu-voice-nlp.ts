/**
 * Local-only Telugu & Teluglish (Telugu-English mixed) NLP helpers
 * for the Header Ramayana Voice Assistant.
 * Zero external APIs or cloud services.
 */

const TELUGU_SCRIPT_RE = /[\u0C00-\u0C7F]/;

const TELUGLISH_MARKER_RE =
  /\b(evaru|evvaru|cheppandi|cheppu|cheyyali|chesaru|chesthe|gurinchi|enduku|ela|enti|ekkada|kavali|ledu|undi|unna|naaku|naku|nenu|meeru|manam|ayindi|vachindi|bhayam|kopam|dhairyam|kutumbam|thandri|thalli|bharya|inkaa|inka|marinta|malli|ramudu|seetha|seethadevi|hanumanthudu|ravanudu|bharathudu|lakshmanudu|dasharathudu)\b/i;

export function hasTeluguScript(text: string): boolean {
  return TELUGU_SCRIPT_RE.test(text || "");
}

export function detectTeluguOrTeluglish(text: string): boolean {
  const t = (text || "").trim();
  if (!t) return false;
  return TELUGU_SCRIPT_RE.test(t) || TELUGLISH_MARKER_RE.test(t);
}

const CHARACTER_ALIASES: Array<{ canonical: string; teluguName: string; patterns: RegExp[] }> = [
  {
    canonical: "Rama",
    teluguName: "శ్రీరాముడు",
    patterns: [/(?:శ్రీ\s*)?రాము(?:డు|ని|నికి)/, /\b(?:shri\s*|sri\s*|lord\s*)?rama(?:du|chandra|chandrudu)?\b/i],
  },
  {
    canonical: "Sita",
    teluguName: "సీతాదేవి",
    patterns: [/సీత(?:ా\s*దేవి|మ్మ|ను|కు)?/, /\b(?:mata\s*)?sita(?:\s*devi|mma)?\b/i, /\bseetha(?:\s*devi)?\b/i],
  },
  {
    canonical: "Hanuman",
    teluguName: "హనుమంతుడు",
    patterns: [/హనుమంతు(?:డు|ని)/, /ఆంజనేయు(?:డు|ని)/, /\b(?:hanuman|hanumanthudu|anjaneya|anjaneyudu)\b/i],
  },
  {
    canonical: "Lakshmana",
    teluguName: "లక్ష్మణుడు",
    patterns: [/లక్ష్మణు(?:డు|ని)/, /\blakshman(?:a|udu)?\b/i],
  },
  {
    canonical: "Bharata",
    teluguName: "భరతుడు",
    patterns: [/భరతు(?:డు|ని)/, /\bbharat(?:a|udu|hudu)?\b/i],
  },
  {
    canonical: "Shatrughna",
    teluguName: "శత్రుఘ్నుడు",
    patterns: [/శత్రుఘ్ను(?:డు|ని)/, /\bshatrughn(?:a|udu)?\b/i],
  },
  {
    canonical: "Dasharatha",
    teluguName: "దశరథ మహారాజు",
    patterns: [/దశరథు(?:డు|ని)/, /\bdasharath(?:a|udu)?\b/i],
  },
  {
    canonical: "Ravana",
    teluguName: "రావణుడు",
    patterns: [/రావణు(?:డు|ని)/, /\bravan(?:a|udu)?\b/i],
  },
  {
    canonical: "Vibhishana",
    teluguName: "విభీషణుడు",
    patterns: [/విభీషణు(?:డు|ని)/, /\bvibhishan(?:a|udu)?\b/i],
  },
  {
    canonical: "Sugriva",
    teluguName: "సుగ్రీవుడు",
    patterns: [/సుగ్రీవు(?:డు|ని)/, /\bsugriv(?:a|udu)?\b/i],
  },
  {
    canonical: "Vali",
    teluguName: "వాలి",
    patterns: [/వాలి/, /\bvali\b/i],
  },
  {
    canonical: "Vishwamitra",
    teluguName: "విశ్వామిత్ర మహర్షి",
    patterns: [/విశ్వామిత్రు(?:డు|ని)/, /\bvishwamitra(?:udu)?\b/i],
  },
  {
    canonical: "Vashishtha",
    teluguName: "వశిష్ఠ మహర్షి",
    patterns: [/వశిష్ఠు(?:డు|ని)/, /\bvashishtha\b/i],
  },
  {
    canonical: "Kaikeyi",
    teluguName: "కైకేయి",
    patterns: [/కైకేయి/, /\bkaikeyi\b/i],
  },
  {
    canonical: "Kausalya",
    teluguName: "కౌసల్యాదేవి",
    patterns: [/కౌసల్య/, /\bkausalya\b/i],
  },
  {
    canonical: "Sumitra",
    teluguName: "సుమిత్రాదేవి",
    patterns: [/సుమిత్ర/, /\bsumitra\b/i],
  },
  {
    canonical: "Jatayu",
    teluguName: "జటాయువు",
    patterns: [/జటాయు(?:వు|ని)/, /\bjatayu\b/i],
  },
  {
    canonical: "Shabari",
    teluguName: "శబరి",
    patterns: [/శబరి/, /\bshabari\b/i],
  },
  {
    canonical: "Guha",
    teluguName: "గుహుడు",
    patterns: [/గుహు(?:డు|ని)/, /\bguha(?:udu)?\b/i],
  },
  {
    canonical: "Jambavan",
    teluguName: "జాంబవంతుడు",
    patterns: [/జాంబవంతు(?:డు|ని)/, /\bjambavan(?:thudu)?\b/i],
  },
  {
    canonical: "Maricha",
    teluguName: "మారీచుడు",
    patterns: [/మారీచు(?:డు|ని)/, /\bmaricha\b/i],
  },
];

const TELUGU_CHAR_INTENT_RE =
  /(ఎవరు|గురించి\s*చెప్ప|పరిచయం|అంటే\s*ఎవరు|evaru|evvaru|gurinchi\s*chepp|ante\s*evaru|who\s+(?:is|was)|tell\s+me\s+about)/i;

const NON_CHAR_EXCLUSION_RE =
  /(ఎందుకు|వెళ్ళారు|వెళ్లారు|enduku|why|how|ela|forest|వనవాసం|exile|dharma|ధర్మం|భయం|fear|exam|office|job|career|kopam|anger)/i;

export function extractTeluguCharacterQuery(question: string): string | null {
  const q = (question || "").trim();
  if (!q) return null;
  if (!TELUGU_CHAR_INTENT_RE.test(q) || NON_CHAR_EXCLUSION_RE.test(q)) {
    return null;
  }
  for (const entry of CHARACTER_ALIASES) {
    if (entry.patterns.some((p) => p.test(q))) {
      return entry.canonical;
    }
  }
  return null;
}

const VERIFIED_TELUGU_CHARACTER_SUMMARIES: Record<string, string> = {
  Rama: "శ్రీరాముడు అయోధ్య రాజు దశరథ మహారాజు మరియు కౌసల్యాదేవి కుమారుడు, సత్యధర్మాలకు ప్రతీకగా నిలిచిన ఆదర్శ పురుషుడు.",
  Sita: "సీతాదేవి మిథిలాధిపతి జనక మహారాజు కుమార్తె మరియు శ్రీరాముని ధర్మపత్ని, సహనం మరియు ధైర్యానికి ప్రతీక.",
  Hanuman: "హనుమంతుడు వాయుపుత్రుడు, శ్రీరాముని పరమ భక్తుడు మరియు సీతాన్వేషణలో అసాధారణ ధైర్యసాహసాలను చూపిన వానర వీరుడు.",
  Lakshmana: "లక్ష్మణుడు దశరథుడు మరియు సుమిత్రల కుమారుడు, పద్నాలుగేళ్ల వనవాసంలో శ్రీరామునికి అండగా నిలిచిన ఆదర్శ సోదరుడు.",
  Bharata: "భరతుడు దశరథుడు మరియు కైకేయిల కుమారుడు, శ్రీరాముని పట్ల అచంచల భక్తితో రాజ్యాన్ని త్యజించి పాదుకలతో పాలన చేసిన ధర్మమూర్తి.",
  Shatrughna: "శత్రుఘ్నుడు దశరథుడు మరియు సుమిత్రల కుమారుడు, భరతునికి మరియు శ్రీరామునికి నిరంతర సేవ చేసిన నిష్ఠావంతుడు.",
  Dasharatha: "దశరథ మహారాజు అయోధ్య చక్రవర్తి మరియు శ్రీరాముని తండ్రి, ఇచ్చిన మాటను నిలబెట్టుకోవడానికి ప్రాణాలను సైతం త్యాగం చేసిన సత్యసంధుడు.",
  Ravana: "రావణుడు లంకాధిపతి మరియు మహావిద్వాంసుడైనప్పటికీ, అహంకారం మరియు అధర్మం కారణంగా పతనమైన ప్రతినాయకుడు.",
  Vibhishana: "విభీషణుడు రావణుని సోదరుడైనప్పటికీ సత్యధర్మాల పక్షాన నిలిచి శ్రీరాముని శరణు పొందిన ధర్మాత్ముడు.",
  Sugriva: "సుగ్రీవుడు కిష్కింధ వానర రాజు మరియు శ్రీరామునితో అగ్నిసాక్షిగా మిత్రధర్మాన్ని నెరవేర్చిన సహాయకుడు.",
  Vali: "వాలి కిష్కింధకు బలశాలియైన వానర రాజు మరియు సుగ్రీవుని అన్న, అధర్మ ప్రవర్తన కారణంగా శ్రీరామునిచే వధించబడ్డాడు.",
  Vishwamitra: "విశ్వామిత్ర మహర్షి బ్రహ్మర్షిగా ఎదిగిన మహాతపస్వి, శ్రీరామ లక్ష్మణులకు బల అతిబల విద్యలను బోధించిన గురువు.",
  Vashishtha: "వశిష్ఠ మహర్షి ఇక్ష్వాకు వంశపు కులగురువు మరియు సత్యధర్మ మార్గదర్శకుడు.",
  Kaikeyi: "కైకేయి దశరథుని రాణి మరియు భరతుని తల్లి, మంథర బోధనతో శ్రీరాముని వనవాసాన్ని కోరినది.",
  Kausalya: "కౌసల్యాదేవి దశరథుని పట్టపు రాణి మరియు శ్రీరాముని కన్నతల్లి.",
  Sumitra: "సుమిత్రాదేవి దశరథుని రాణి, లక్ష్మణ శత్రుఘ్నుల తల్లి మరియు ధైర్యసంపన్నమైన మాతృమూర్తి.",
  Jatayu: "జటాయువు వృద్ధ పక్షిరాజు, సీతాదేవిని రక్షించడానికి రావణునితో ధైర్యంగా పోరాడి ప్రాణత్యాగం చేసిన ధర్మవీరుడు.",
  Shabari: "శబరి అరణ్యంలో నిష్కల్మష భక్తితో శ్రీరాముని కోసం నిరీక్షించి ఆతిథ్యం ఇచ్చిన మహాభక్తురాలు.",
  Guha: "గుహుడు శృంగిబేరపుర నిషాద రాజు, వనవాస సమయంలో శ్రీరామునికి ప్రేమతో సేవ చేసిన ఆప్తమిత్రుడు.",
  Jambavan: "జాంబవంతుడు వృద్ధ భల్లూక రాజు, సముద్ర లంఘన సమయంలో హనుమంతునికి తన శక్తిని గుర్తుచేసి ప్రోత్సహించిన జ్ఞాని.",
  Maricha: "మారీచుడు రావణునికి సత్యమైన హితవు చెప్పినప్పటికీ, బలవంతంతో బంగారు లేడి రూపంలో వెళ్లిన రాక్షసుడు.",
};

export function getTeluguCharacterName(englishName: string): string {
  const lower = (englishName || "").toLowerCase();
  const found = CHARACTER_ALIASES.find((a) => a.canonical.toLowerCase() === lower);
  return found ? found.teluguName : englishName;
}

export function buildTeluguCharacterSentence(profile: any): string {
  const rawName = String(profile?.name || "").trim();
  for (const [key, summary] of Object.entries(VERIFIED_TELUGU_CHARACTER_SUMMARIES)) {
    if (rawName.toLowerCase().includes(key.toLowerCase())) {
      return summary;
    }
  }
  const tName = getTeluguCharacterName(rawName);
  const rels = Array.isArray(profile?.familyRelationships)
    ? profile.familyRelationships
        .filter((r: any) => r?.relationType && r?.characterName)
        .slice(0, 2)
        .map((r: any) => {
          const rt = String(r.relationType).toLowerCase();
          const label =
            rt === "father" ? "తండ్రి" : rt === "mother" ? "తల్లి" : rt === "spouse" ? "జీవిత భాగస్వామి" : rt;
          return `${label}: ${getTeluguCharacterName(String(r.characterName))}`;
        })
    : [];
  return rels.length > 0
    ? `వాల్మీకి రామాయణంలో ${tName} ఒక ముఖ్యమైన పాత్ర (${rels.join(", ")}).`
    : `వాల్మీకి రామాయణంలో ${tName} ఒక ముఖ్యమైన పాత్ర.`;
}

export function detectTeluguFollowUpIntent(question: string): "family" | "events" | null {
  const q = (question || "").trim();
  if (!q) return null;
  if (/(కుటుంబ|తండ్రి|తల్లి|భార్య|భర్త|సోదరు|పిల్లలు|kutumbam|thandri|thalli|bharya|family|parents|father|mother|wife|husband|brother|children)/i.test(q)) {
    return "family";
  }
  if (/(ఇంకా|మరింత|సంఘటన|కథ|వివరాలు|inka|inkaa|marinta|katha|more|events|incidents)/i.test(q)) {
    return "events";
  }
  return null;
}

export function buildTeluguFollowUpResponse(prof: any, intent: "family" | "events"): string | null {
  const tName = getTeluguCharacterName(String(prof?.name || ""));
  if (intent === "family" && Array.isArray(prof?.familyRelationships) && prof.familyRelationships.length > 0) {
    const rels = prof.familyRelationships
      .slice(0, 4)
      .map((r: any) => {
        const rt = String(r.relationType || "").toLowerCase();
        const label =
          rt === "father"
            ? "తండ్రి"
            : rt === "mother"
            ? "తల్లి"
            : rt === "spouse"
            ? "జీవిత భాగస్వామి"
            : rt === "brother" || rt === "sibling"
            ? "సోదరుడు"
            : rt;
        return `${label}: ${getTeluguCharacterName(String(r.characterName || ""))}`;
      })
      .filter((s: string) => !s.includes("undefined"))
      .join("; ");
    if (rels) {
      return `వాల్మీకి రామాయణంలో ${tName} కుటుంబ వివరాలు: ${rels}.`;
    }
  }
  if (intent === "events" && Array.isArray(prof?.relatedEvents) && prof.relatedEvents.length > 0) {
    const evs = prof.relatedEvents
      .slice(0, 3)
      .map((e: any) => `${e.title} (${e.kanda} ${e.shlokaRef || ""})`)
      .join("; ");
    return `వాల్మీకి రామాయణంలో ${tName}కు సంబంధించిన ముఖ్య సంఘటనలు: ${evs}.`;
  }
  return null;
}

const TELUGLISH_CONCEPT_HINTS: Array<{ pattern: RegExp; hint: string }> = [
  { pattern: /\b(bhayam|bayam|bhayapadtunna|scared|tension)\b|భయం|ఆందోళన/i, hint: "fear anxiety courage" },
  { pattern: /\b(kopam|krodham|anger)\b|కోపం/i, hint: "anger emotional control calm" },
  { pattern: /\b(dhairyam|confidence|nammakam)\b|ధైర్యం|ఆత్మవిశ్వాసం/i, hint: "confidence courage self-belief" },
  { pattern: /\b(kashtalu|problem|badha|dukkham|failure|odimpulu)\b|కష్టాలు|బాధ|ఓటమి/i, hint: "failure perseverance setback" },
  { pattern: /\b(udyogam|job|career|office|panulu|pani)\b|ఉద్యోగం|పని/i, hint: "career job effort duty" },
  { pattern: /\b(chaduvu|exam|pariksha|study)\b|చదువు|పరీక్ష/i, hint: "exam study focus discipline" },
  { pattern: /\b(kutumbam|thandri|thalli|parents|family)\b|కుటుంబం|తండ్రి|తల్లి/i, hint: "family parents duty" },
  { pattern: /\b(mosam|trust|nammakam|dosth|friend|sneham)\b|మోసం|స్నేహం|నమ్మకం/i, hint: "trust friendship betrayal loyalty" },
  { pattern: /\b(vanavasam|forest|adavi|exile|vellaru)\b|వనవాసం|అడవి/i, hint: "Rama exile forest duty promise" },
  { pattern: /\b(satyam|nijam|dharma|dharmam)\b|సత్యం|ధర్మం/i, hint: "truth dharma integrity" },
  { pattern: /\b(ahankaram|garvam|ego)\b|అహంకారం|గర్వం/i, hint: "ego pride humility" },
];

/**
 * Enriches Teluglish or Telugu-English mixed queries with local concept hints
 * so /api/ask and /api/incidents match accurately while preserving the original question text.
 */
export function buildNormalizedVoiceSearchQuery(rawQuestion: string): string {
  const q = (rawQuestion || "").trim();
  if (!q) return q;
  const hints: string[] = [];
  for (const rule of TELUGLISH_CONCEPT_HINTS) {
    if (rule.pattern.test(q)) {
      hints.push(rule.hint);
    }
  }
  if (hints.length === 0) return q;
  return `${q} ${hints.join(" ")}`.trim();
}
