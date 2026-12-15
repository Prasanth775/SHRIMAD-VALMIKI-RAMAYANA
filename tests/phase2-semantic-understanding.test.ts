import { describe, it, expect } from "vitest";
import { getVerifiedIncidentLayer } from "../lib/phase2/incident-understanding";
import { canonicalizeTeluguTransliteration } from "../lib/nlp/phase4-pipeline";
import { understandQuestion, parseQuestion } from "../lib/nlp/question-understanding";

describe("Phase 2 — Deep Semantic Question Understanding & Incident Layer Integrity", () => {
  it("retains all 75 curated and 27 comprehensive event records (102 total) with separated evidence classes and 5 explicit gaps", () => {
    const layer = getVerifiedIncidentLayer();
    expect(layer.length).toBe(102);

    const curated = layer.filter((r) => r.evidenceClass === "curated_verified");
    const events = layer.filter((r) => r.evidenceClass === "comprehensive_event");
    const sargas = layer.filter((r) => r.evidenceClass === "sanskrit_corpus_sarga");
    const gaps = layer.filter((r) => r.isGap);

    expect(curated.length).toBe(75);
    expect(events.length).toBe(27);
    expect(sargas.length).toBe(0);
    expect(gaps.length).toBe(5);

    const uniqueIds = new Set(layer.map((r) => r.incidentId));
    expect(uniqueIds.size).toBe(102);
  });

  it("normalizes Telugu-transliterated tokens structurally without altering English phonemes", () => {
    const eng = "Both my father and brother kept their faith and truth through death and grief.";
    const engNorm = canonicalizeTeluguTransliteration(eng);
    expect(engNorm.normalized).toBe(eng);
    expect(engNorm.changedTokens).toEqual([]);

    const te = "Naaku udhyogam dorakatledhu, bhayam mariyu asooya chala undhi, nidra pattatledhu.";
    const teNorm = canonicalizeTeluguTransliteration(te);
    expect(teNorm.original).toBe(te);
    expect(teNorm.normalized).toContain("udyogam");
    expect(teNorm.normalized).toContain("dorakatledu");
    expect(teNorm.normalized).toContain("bayam");
    expect(teNorm.normalized).toContain("asuya");
    expect(teNorm.normalized).toContain("undi");
    expect(teNorm.changedTokens.length).toBeGreaterThanOrEqual(5);
  });

  it("produces calibrated semanticFrame with exact evidence spans and returns null/0 on ambiguous or OOD queries", () => {
    const q = "My trusted friend leaked my private secrets because he wanted my promotion, leaving me unable to sleep.";
    const u = understandQuestion(q);
    expect(u.semanticFrame).toBeDefined();
    expect(u.semanticFrame!.actualSituation.value).toBe("friendship_betrayal");
    expect(u.semanticFrame!.actualSituation.confidence).toBeGreaterThan(0.7);
    expect(u.semanticFrame!.actualSituation.evidence.length).toBeGreaterThan(0);
    expect(q.toLowerCase()).toContain(u.semanticFrame!.actualSituation.evidence[0].toLowerCase());
    expect(u.semanticFrame!.rootCause.evidence.length).toBeGreaterThan(0);
    expect(u.semanticFrame!.relationships.value).toContain("friends");

    const amb = understandQuestion("What should I do?");
    expect(amb.isAmbiguous).toBe(true);
    expect(amb.semanticFrame!.actualSituation.value).toBeNull();
    expect(amb.semanticFrame!.actualSituation.confidence).toBe(0);
    expect(amb.semanticFrame!.actualSituation.reason).toBe("ambiguous_insufficient_evidence");

    const ood = understandQuestion("Solve for x in the linear equation 5x - 12 = 38.");
    expect(ood.isOutOfDomain).toBe(true);
    expect(ood.semanticFrame!.actualSituation.value).toBeNull();
    expect(ood.semanticFrame!.actualSituation.reason).toBe("out_of_domain");

    expect(understandQuestion("What is the difference between if let and guard let in Swift?").isOutOfDomain).toBe(true);
    expect(understandQuestion("Why does my C# LINQ query on the RamaList collection return deferred execution results?").isOutOfDomain).toBe(true);
  });

  it("preserves multiple simultaneous problems independently across languages without collapsing into generic emotion", () => {
    const multiMixed = "Trusted friend betrayal tarvata job search rejections kuda add ayyi, appulu peruguthunnayi.";
    const uMixed = understandQuestion(multiMixed);
    const problemTypes = uMixed.semanticFrame!.simultaneousProblems.map((p) => p.problemType);
    expect(problemTypes).toContain("friendship_betrayal");
    expect(problemTypes).toContain("job_rejection");
    expect(problemTypes).toContain("financial_debt");

    const teScript = "ఒకవైపు అమ్మ ఆసుపత్రిలో ఉన్నారు, మరోవైపు ఆఫీసులో కీలకమైన బాధ్యత ఉంది, రెండింటి మధ్య నలిగిపోతున్నాను.";
    const uTe = understandQuestion(teScript);
    expect(uTe.detectedLanguage).toBe("telugu_script");
    expect(uTe.situationType).toBe("conflicting_duties");

    const neg = parseQuestion("Naaku bhayam ledhu, kani naa friend chala kopam ga unnadu.");
    expect(neg.negation.isNegated).toBe(true);
  });

  it("handles clause-scoped negation, property-dispute classification, root-cause separation, transliteration safety, and dynamic confidence across 50+ varied queries", () => {
    // 1. Negation handling across EN, TE script, TE translit, mixed
    const noFearEn = understandQuestion("I do not have fear, but my colleague is angry at me.");
    expect(noFearEn.emotionalState).not.toContain("fear");
    expect(noFearEn.emotionalState).toContain("anger");

    const hasFearEn = understandQuestion("I have fear about my upcoming exam.");
    expect(hasFearEn.emotionalState).toContain("fear");

    const noFearTeTranslit = understandQuestion("Naaku bhayam ledhu, kani naa friend chala kopam ga unnadu.");
    expect(noFearTeTranslit.emotionalState).not.toContain("fear");
    expect(noFearTeTranslit.emotionalState).toContain("anger");
    expect(noFearTeTranslit.situationType).toBe("anger_frustration");

    const noFearTeScript = understandQuestion("నాకు భయం లేదు కానీ నా స్నేహితుడి కోపం చూసి బాధగా ఉంది.");
    expect(noFearTeScript.emotionalState).not.toContain("fear");
    expect(noFearTeScript.emotionalState).toContain("anger");

    // 2. Property dispute must classify as family_conflict, never repeated_failure_perseverance
    const propTe = understandQuestion("ఆస్తి నా పేరు మీద రాశారు కానీ ఆ ఇంటి కోసం కష్టపడింది మా అన్నయ్య, ఇప్పుడు నేను ఏం చేయాలి?");
    expect(propTe.situationType).toBe("family_conflict");
    expect(propTe.situationType).not.toBe("repeated_failure_perseverance");

    // 3. Root-cause separation from consequences & null when absent
    const rcQuery = understandQuestion("My trusted friend leaked my private secrets because he wanted my promotion, leaving me unable to sleep.");
    expect(rcQuery.semanticFrame!.rootCause.value).toBe("he wanted my promotion");
    expect(rcQuery.semanticFrame!.consequences.value).toContain("leaving me unable to sleep");

    const noRcQuery = understandQuestion("Ichina maata nilabettukovadaniki chala kashtam vastondi, em cheyali?");
    expect(noRcQuery.semanticFrame!.rootCause.value).toBeNull();
    expect(noRcQuery.semanticFrame!.rootCause.confidence).toBe(0);

    // 4. Transliteration safety: preserve chesinaa (concessive) and naa (possessive), normalize spelling variants
    const safeTranslit = canonicalizeTeluguTransliteration("Nenu entha prayatnam chesinaa naa bhayam taggatledhu, udhyogam dorakatledhu.");
    expect(safeTranslit.normalized).toContain("chesinaa");
    expect(safeTranslit.normalized).toContain("naa");
    expect(safeTranslit.normalized).toContain("bayam");
    expect(safeTranslit.normalized).toContain("taggatledu");
    expect(safeTranslit.normalized).toContain("udyogam");
    expect(safeTranslit.normalized).toContain("dorakatledu");

    // 5. Confidence is dynamic (not hardcoded to a single value)
    const strongEn = understandQuestion("My trusted friend leaked my private secrets because he wanted my promotion, leaving me unable to sleep.");
    const multiMixed = understandQuestion("Trusted friend betrayal tarvata job search rejections kuda add ayyi, appulu peruguthunnayi.");
    expect(strongEn.semanticFrame!.actualSituation.confidence).not.toBe(multiMixed.semanticFrame!.actualSituation.confidence);

    // 6. 50+ varied queries across EN, TE script, TE translit, mixed, multi-problem, ambiguous, OOD
    const batch50: Array<{ q: string; expectOod?: boolean; expectAmb?: boolean; forbidSit?: string }> = [
      // English (15)
      { q: "I failed three technical interviews in a row and feel hopeless about my career." },
      { q: "My elder brother sacrificed everything for our home, yet relatives treat him unfairly." },
      { q: "My spouse and I live in different cities and the distance is straining our bond." },
      { q: "Since my mother passed away, the house feels empty and silent." },
      { q: "My manager took credit for my entire project in front of the leadership team." },
      { q: "I promised my mentor I would finish the work honestly, even though shortcuts pay more." },
      { q: "Comparing my salary to my batchmates makes me feel bitter at every reunion." },
      { q: "I cannot decide between staying with my aging parents or taking an overseas job." },
      { q: "At 3 a.m. I keep overthinking worst-case scenarios about my future." },
      { q: "Even in a crowded hostel I feel completely isolated and unheard." },
      { q: "I do not have anger, only deep sorrow over losing my grandfather." },
      { q: "Tell me what to do.", expectAmb: true },
      { q: "Please explain React useEffect cleanup functions.", expectOod: true },
      { q: "How much salt should I add to basmati rice?", expectOod: true },
      { q: "Quote the Valmiki Ramayana verse where Lakshmana draws a Lakshmana Rekha.", expectOod: false },
      // Telugu Script (12)
      { q: "ఆస్తి నా పేరు మీద రాశారు కానీ ఆ ఇంటి కోసం కష్టపడింది మా అన్నయ్య, ఇప్పుడు నేను ఏం చేయాలి?", forbidSit: "repeated_failure_perseverance" },
      { q: "ఒకవైపు అమ్మ ఆసుపత్రిలో ఉన్నారు, మరోవైపు ఆఫీసులో కీలకమైన బాధ్యత ఉంది, రెండింటి మధ్య నలిగిపోతున్నాను." },
      { q: "నేను ఇచ్చిన మాటను నిలబెట్టుకోవడం వల్ల నాకు పెద్ద నష్టం జరుగుతున్నా ధర్మం కోసం కట్టుబడి ఉండాలా?" },
      { q: "పరీక్షల కోసం ఎంత చదివినా భయంతో మనసు ఖాళీ అయిపోతోంది." },
      { q: "కుటుంబంలో రోజూ గొడవలు జరుగుతుంటే మనశ్శాంతి ఎలా కాపాడుకోవాలి?" },
      { q: "నాకు ఉద్యోగం దొరకడం లేదు, ఇంట్లో ఆర్థిక భారం పెరుగుతోంది." },
      { q: "నమ్మిన స్నేహితుడే నా రహస్యాలు బయటపెట్టి ద్రోహం చేశాడు." },
      { q: "నాన్నగారు నన్ను అపార్థం చేసుకున్నారు, నిజాన్ని ఎలా చెప్పాలి?" },
      { q: "నాకు భయం లేదు కానీ భవిష్యత్తు గురించి ఆలోచన వస్తోంది." },
      { q: "నేను ఏం చేయాలి?", expectAmb: true },
      { q: "వందే భారత్ ఎక్స్‌ప్రెస్ గరిష్ట వేగం ఎంత?", expectOod: true },
      { q: "హైదరాబాద్ నుండి శ్రీలంకకు విమాన టికెట్ ధర ఎంత?", expectOod: true },
      // Telugu Transliteration (12)
      { q: "Naaku udhyogam dorakatledhu, intlo aarthika bharam ekkuva ayindi." },
      { q: "Syllabus mottham revise chesinaa exam hall mundu bhayam taggatledhu." },
      { q: "Ichina maata nilabettukovadaniki chala kashtam vastondi, em cheyali?" },
      { q: "Aapada lo unnapudu sahayam chesina vaalle ee roju naku venupotu podicharu." },
      { q: "Varusaga vachina ootamulu valla naa meedha naaku nammakam poyindi." },
      { q: "Intlo andaru ma annayya ni tappu pattinaa, nenu nyayam ga ela nilabadali?" },
      { q: "Naaku bhayam ledhu, kani naa friend chala kopam ga unnadu." },
      { q: "Pakkana vallu munduku velthunte manasulo asooya peruguthondi." },
      { q: "Ratri nidra pattatledhu, future gurinchi ekkuva alochisthunnanu." },
      { q: "Andaru unna intlo kuda nenu okkadine ontari ga feel avuthunnanu." },
      { q: "Em cheyali cheppandi?", expectAmb: true },
      { q: "Sita kitchen biryani lo uppu ekkuva ayithe em cheyali?", expectOod: true },
      // Mixed Telugu-English (12)
      { q: "Team lo credit vere vallu teesukunnaru, mind chala confused ga undi." },
      { q: "Trusted friend betrayal tarvata job search rejections kuda add ayyi, appulu peruguthunnayi." },
      { q: "Visa delay valla six months nunchi spouse ki dooram ga untunnanu." },
      { q: "Office stress intlo kopam ga bayatapaduthondi, tarvata regret avuthunnanu." },
      { q: "Job loss tho paatu hospital bills and family arguments okesari vachayi." },
      { q: "Silent ga responsibility mottham moshanu, ipudu credit matram vere vaallaki vellindi." },
      { q: "Exam preparation chesthundaga intlo health emergency collide ayyindi." },
      { q: "Close friend ani help chesanu, kani vaade naa back lo rumours spread chesadu." },
      { q: "Burnout tho paatu elder care responsibility handle cheyalekapothunnanu." },
      { q: "Appulu peruguthunnayi, intlo kuda support ledhu." },
      { q: "Docker build lo sita-backend image fail avuthondi, ela fix cheyali?", expectOod: true },
      { q: "React lo useRamaState hook infinite re-render avuthondi, ela fix cheyali?", expectOod: true },
    ];
    expect(batch50.length).toBeGreaterThanOrEqual(50);

    for (const item of batch50) {
      const res = understandQuestion(item.q);
      expect(res.semanticFrame).toBeDefined();
      if (item.expectOod) {
        expect(res.isOutOfDomain, item.q).toBe(true);
        expect(res.semanticFrame!.actualSituation.value).toBeNull();
        expect(res.semanticFrame!.actualSituation.confidence).toBe(0);
      } else if (item.expectAmb) {
        expect(res.isAmbiguous).toBe(true);
        expect(res.semanticFrame!.actualSituation.value).toBeNull();
        expect(res.semanticFrame!.actualSituation.confidence).toBe(0);
      }
      if (item.forbidSit) {
        expect(res.situationType).not.toBe(item.forbidSit);
      }
    }
  });
});
