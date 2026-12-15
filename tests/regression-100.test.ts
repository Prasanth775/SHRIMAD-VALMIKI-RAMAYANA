/**
 * SHRIMAD VALMIKI RAMAYANA GPT — 100-QUESTION COMPREHENSIVE REGRESSION TEST SUITE
 * 
 * Strict Architectural Validations:
 * 1. Exclusively grounded in Valmiki Ramayana across all Seven Kandas.
 * 2. Intent Classification: FACTUAL_QUESTION, LIFE_PROBLEM, STORY_REQUEST, SHLOKA_REQUEST, COMPARISON, OUT_OF_DOMAIN.
 * 3. Factual questions return direct answers first with verified scriptural citations.
 * 4. Life problems return tailored 9-part guidance (Sections A-I) with authentic verses.
 * 5. Multilingual understanding: English, Telugu script, Telugu transliteration.
 * 6. Zero fabricated verses, zero unrelated companion stories for single queries.
 * 7. Transparent handling of out-of-domain and unindexed modern phenomena.
 */

import { describe, it, expect } from "vitest";
import { searchRamayana } from "../lib/retrieval";
import { generateRamayanaAnswer } from "../lib/local-answer-generator";
import { understandQuestion } from "../lib/nlp/question-understanding";
import { validateAnswerStructure } from "../lib/validation";

describe("SHRIMAD RAMAYANA GPT — 100-Question Comprehensive Regression Suite", () => {
  // =========================================================================
  // GROUP 1: MANDATORY 10 GOLDEN ARCHITECTURE TESTS
  // =========================================================================
  describe("Mandatory 10 Golden Tests", () => {
    it("1. Who was Rama's father? (Direct factual answer)", async () => {
      const q = "Who was Rama's father?";
      const u = understandQuestion(q);
      expect(u.intent).toBe("FACTUAL_QUESTION");
      const results = await searchRamayana(q);
      expect(results.length).toBeGreaterThan(0);
      const ans = await generateRamayanaAnswer(q, results.map((r) => r.record));
      expect(ans.directAnswer).toContain("Dasharatha");
      expect(ans.kanda).toBe("Bala Kanda");
      expect(ans.sectionC_SanskritShloka).toBeDefined();
      expect(ans.multiProblemIncidents).toBeUndefined();
    });

    it("2. What did Hanuman learn from Surya? (Direct factual answer)", async () => {
      const q = "What did Hanuman learn from Surya?";
      const u = understandQuestion(q);
      expect(u.intent).toBe("FACTUAL_QUESTION");
      const results = await searchRamayana(q);
      expect(results.length).toBeGreaterThan(0);
      const ans = await generateRamayanaAnswer(q, results.map((r) => r.record));
      expect(ans.directAnswer?.toLowerCase()).toMatch(/veda|grammar|vyakarana/);
      expect(ans.sectionH_SourceReference).toContain("Uttara Kanda");
      expect(ans.multiProblemIncidents).toBeUndefined();
    });

    it("3. I am trying hard but not succeeding in life. What should I do? (Life Problem: Perseverance)", async () => {
      const q = "I am trying hard but not succeeding in life. What should I do?";
      const u = understandQuestion(q);
      expect(u.intent).toBe("LIFE_PROBLEM");
      const results = await searchRamayana(q);
      expect(results.length).toBeGreaterThan(0);
      expect(["EVT_BALA_042", "CAT_049", "CAT_050", "HP001", "CAT_070"]).toContain(results[0].record.id);
      const ans = await generateRamayanaAnswer(q, results.map((r) => r.record));
      const valid = validateAnswerStructure(ans, q);
      expect(valid.success).toBe(true);
      expect(ans.multiProblemIncidents).toBeUndefined();
    });

    it("4. My manager is not recognizing my hard work. (Workplace Recognition)", async () => {
      const q = "My manager is not recognizing my hard work.";
      const u = understandQuestion(q);
      expect(u.intent).toBe("LIFE_PROBLEM");
      const results = await searchRamayana(q);
      expect(results.length).toBeGreaterThan(0);
      expect(["CAT_055", "CAT_050", "CAT_047", "CAT_027"]).toContain(results[0].record.id);
      const ans = await generateRamayanaAnswer(q, results.map((r) => r.record));
      expect(ans.sectionA_Understanding).toBeDefined();
      expect(ans.sectionG_PracticalApplication?.length).toBeGreaterThan(0);
    });

    it("5. My colleague is taking credit for my work. (Workplace Ethics & Justice)", async () => {
      const q = "My colleague is taking credit for my work.";
      const u = understandQuestion(q);
      expect(u.intent).toBe("LIFE_PROBLEM");
      const results = await searchRamayana(q);
      expect(results.length).toBeGreaterThan(0);
      expect(["EVT_AYODHYA_109", "CAT_058", "CAT_056", "HP008"]).toContain(results[0].record.id);
      const ans = await generateRamayanaAnswer(q, results.map((r) => r.record));
      expect(ans.sectionF_LifeLesson).toBeDefined();
    });

    it("6. I was insulted publicly at the office. How should I respond? (Public Insult & Composure)", async () => {
      const q = "I was insulted publicly at the office. How should I respond?";
      const u = understandQuestion(q);
      expect(u.intent).toBe("LIFE_PROBLEM");
      const results = await searchRamayana(q);
      expect(results.length).toBeGreaterThan(0);
      expect(["CAT_038", "CAT_041", "EVT_BALA_076"]).toContain(results[0].record.id);
      const ans = await generateRamayanaAnswer(q, results.map((r) => r.record));
      expect(ans.sectionB_Story).toContain("Parashurama");
    });

    it("7. Why did Rama accept fourteen years of exile? (Factual Vow of Truth)", async () => {
      const q = "Why did Rama accept fourteen years of exile?";
      const u = understandQuestion(q);
      expect(u.intent).toBe("FACTUAL_QUESTION");
      const results = await searchRamayana(q);
      expect(results.length).toBeGreaterThan(0);
      const ans = await generateRamayanaAnswer(q, results.map((r) => r.record));
      expect(ans.directAnswer?.toLowerCase()).toMatch(/dasharatha|kaikeyi|boon|truth|father/);
      expect(ans.kanda).toBe("Ayodhya Kanda");
    });

    it("8. Explain the Jambavan and Hanuman incident. (Story Request)", async () => {
      const q = "Explain the Jambavan and Hanuman incident.";
      const u = understandQuestion(q);
      expect(u.intent).toBe("STORY_REQUEST");
      const results = await searchRamayana(q);
      expect(results.length).toBeGreaterThan(0);
      const ans = await generateRamayanaAnswer(q, results.map((r) => r.record));
      expect(ans.story.toLowerCase()).toMatch(/jambavan|hanuman|ocean|kishkindha/);
      expect(ans.kanda).toBe("Kishkindha Kanda");
    });

    it("9. Give the original Sanskrit verse with verified source. (Shloka Request)", async () => {
      const q = "Give the original Sanskrit verse with verified source.";
      const u = understandQuestion(q);
      expect(u.intent).toBe("SHLOKA_REQUEST");
      const results = await searchRamayana(q);
      expect(results.length).toBeGreaterThan(0);
      const ans = await generateRamayanaAnswer(q, results.map((r) => r.record));
      expect(ans.sectionC_SanskritShloka).toBeDefined();
      expect(ans.sectionD_Transliteration).toBeDefined();
      expect(ans.sectionH_SourceReference).toBeDefined();
    });

    it("10. Explain an incident where no direct parallel to a modern problem exists. (Transparent Boundary)", async () => {
      const q = "Explain an incident where no direct parallel to a modern problem exists.";
      const results = await searchRamayana(q);
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].record.id).toBe("CANONICAL_BOUNDARY_NO_PARALLEL");
      const ans = await generateRamayanaAnswer(q, results.map((r) => r.record));
      expect(ans.isGap).toBe(true);
      expect(ans.sectionA_Understanding).toContain("Boundary Notice");
    });
  });

  // =========================================================================
  // GROUP 2: FACTUAL SCRIPTURAL QUESTIONS ACROSS ALL SEVEN KANDAS (25 Questions)
  // =========================================================================
  describe("Factual Questions across All Seven Kandas", () => {
    const factualCases = [
      { q: "Who was Sita's father?", expected: "Janaka", kanda: "Bala Kanda" },
      { q: "Who was Rama's mother?", expected: "Kausalya", kanda: "Bala Kanda" },
      { q: "Who was Lakshmana's mother?", expected: "Sumitra", kanda: "Bala Kanda" },
      { q: "Who was Bharata's mother?", expected: "Kaikeyi", kanda: "Bala Kanda" },
      { q: "Who was Shatrughna's mother?", expected: "Sumitra", kanda: "Bala Kanda" },
      { q: "Who was Rama's wife?", expected: "Sita", kanda: "Bala Kanda" },
      { q: "Who was Sita's husband?", expected: "Rama", kanda: "Bala Kanda" },
      { q: "Who was Lakshmana's wife?", expected: "Urmila", kanda: "Bala Kanda" },
      { q: "Who was Bharata's wife?", expected: "Mandavi", kanda: "Bala Kanda" },
      { q: "Who was Shatrughna's wife?", expected: "Shrutakirti", kanda: "Bala Kanda" },
      { q: "Who was Ravana's father?", expected: "Vishrava", kanda: "Uttara Kanda" },
      { q: "Who was Ravana's mother?", expected: "Kaikasi", kanda: "Uttara Kanda" },
      { q: "Who was Ravana's wife?", expected: "Mandodari", kanda: "Yuddha Kanda" },
      { q: "Who was Indrajit's father?", expected: "Ravana", kanda: "Yuddha Kanda" },
      { q: "Who was Indrajit's mother?", expected: "Mandodari", kanda: "Uttara Kanda" },
      { q: "Who was Sugriva's brother?", expected: "Vali", kanda: "Kishkindha Kanda" },
      { q: "Who was Vali's son?", expected: "Angada", kanda: "Kishkindha Kanda" },
      { q: "Who was Jatayu's brother?", expected: "Sampati", kanda: "Kishkindha Kanda" },
      { q: "Who was Hanuman's mother?", expected: "Anjana", kanda: "Kishkindha Kanda" },
      { q: "Who slayed Indrajit?", expected: "Lakshmana", kanda: "Yuddha Kanda" },
      { q: "Who slayed Vali?", expected: "Rama", kanda: "Kishkindha Kanda" },
      { q: "Who slayed Ravana?", expected: "Rama", kanda: "Yuddha Kanda" },
      { q: "Who slayed Kumbhakarna?", expected: "Rama", kanda: "Yuddha Kanda" },
      { q: "Who slayed Tataka?", expected: "Rama", kanda: "Bala Kanda" },
      { q: "Who broke Shiva's bow Pinaka?", expected: "Rama", kanda: "Bala Kanda" },
    ];

    for (let i = 0; i < factualCases.length; i++) {
      const tc = factualCases[i];
      it(`Factual Q${i + 11}: "${tc.q}"`, async () => {
        const u = understandQuestion(tc.q);
        expect(u.intent).toBe("FACTUAL_QUESTION");
        const results = await searchRamayana(tc.q);
        expect(results.length).toBeGreaterThan(0);
        const ans = await generateRamayanaAnswer(tc.q, results.map((r) => r.record));
        expect(ans.directAnswer).toContain(tc.expected);
        expect(ans.kanda).toContain(tc.kanda);
        expect(ans.multiProblemIncidents).toBeUndefined();
      });
    }
  });

  // =========================================================================
  // GROUP 3: SCRIPTURAL NUMBERS, BOONS, & WEAPONS (10 Questions)
  // =========================================================================
  describe("Scriptural Numbers, Boons & Weapons", () => {
    const numberCases = [
      { q: "How many years was Rama exiled?", expected: "fourteen", num: "14" },
      { q: "How wide was the ocean to Lanka?", expected: "one hundred", num: "100" },
      { q: "How many Kandas are in Valmiki Ramayana?", expected: "seven", num: "7" },
      { q: "How many heads did Ravana have?", expected: "ten", num: "10" },
      { q: "How many boons did Kaikeyi ask?", expected: "two", num: "2" },
      { q: "How many verses are in Valmiki Ramayana?", expected: "24,000", num: "24,000" },
      { q: "How many ideal virtues did Narada list?", expected: "sixteen", num: "16" },
      { q: "Who built the bridge to Lanka?", expected: "Nala" },
      { q: "Who brought the Sanjeevani mountain?", expected: "Hanuman" },
      { q: "Who gave Aditya Hridaya to Rama?", expected: "Agastya" },
    ];

    for (let i = 0; i < numberCases.length; i++) {
      const tc = numberCases[i];
      it(`Number/Weapon Q${i + 36}: "${tc.q}"`, async () => {
        const results = await searchRamayana(tc.q);
        expect(results.length).toBeGreaterThan(0);
        const ans = await generateRamayanaAnswer(tc.q, results.map((r) => r.record));
        expect(ans.directAnswer?.toLowerCase()).toMatch(new RegExp(tc.expected.toLowerCase()));
      });
    }
  });

  // =========================================================================
  // GROUP 4: LIFE PROBLEMS & MODERN DILEMMAS (20 Questions)
  // =========================================================================
  describe("Life Problems & Modern Human Dilemmas", () => {
    const lifeProblemCases = [
      { q: "How do I deal with fear of failure before my board exams?", intent: "LIFE_PROBLEM" },
      { q: "I feel intense anxiety about my career and future.", intent: "LIFE_PROBLEM" },
      { q: "My closest friend betrayed my trust and lied to me.", intent: "LIFE_PROBLEM" },
      { q: "I am facing intense jealousy towards my colleague's promotion.", intent: "LIFE_PROBLEM" },
      { q: "How do I control my uncontrollable anger when provoked?", intent: "LIFE_PROBLEM" },
      { q: "I feel deep grief after losing my beloved grandfather.", intent: "LIFE_PROBLEM" },
      { q: "How can I maintain patience during prolonged hardship?", intent: "LIFE_PROBLEM" },
      { q: "I have an ethical dilemma: my company wants me to sign false invoices.", intent: "LIFE_PROBLEM" },
      { q: "There is constant property fighting between my brothers.", intent: "LIFE_PROBLEM" },
      { q: "I cannot sleep at night due to constant overthinking.", intent: "LIFE_PROBLEM" },
      { q: "How do I handle public criticism and negative rumors about me?", intent: "LIFE_PROBLEM" },
      { q: "I was rejected in ten consecutive job interviews.", intent: "LIFE_PROBLEM" },
      { q: "My team members are uncooperative and refusing to work together.", intent: "LIFE_PROBLEM" },
      { q: "How do I overcome hesitation when making tough leadership choices?", intent: "LIFE_PROBLEM" },
      { q: "I am feeling demotivated and lost all hope in my goals.", intent: "LIFE_PROBLEM" },
      { q: "How do I deal with depression and sadness after a sudden setback?", intent: "LIFE_PROBLEM" },
      { q: "I made a huge moral error in the past and feel unworthy.", intent: "LIFE_PROBLEM" },
      { q: "How do I balance duty towards my aging parents and my job?", intent: "LIFE_PROBLEM" },
      { q: "I faced severe disappointment when my project was abruptly cancelled.", intent: "LIFE_PROBLEM" },
      { q: "How do I stay calm and focused when surrounded by toxic people?", intent: "LIFE_PROBLEM" },
    ];

    for (let i = 0; i < lifeProblemCases.length; i++) {
      const tc = lifeProblemCases[i];
      it(`Life Problem Q${i + 46}: "${tc.q}"`, async () => {
        const u = understandQuestion(tc.q);
        expect(u.intent).toBe("LIFE_PROBLEM");
        const results = await searchRamayana(tc.q);
        expect(results.length).toBeGreaterThan(0);
        const ans = await generateRamayanaAnswer(tc.q, results.map((r) => r.record));
        const validation = validateAnswerStructure(ans, tc.q);
        expect(validation.success).toBe(true);
        expect(ans.sectionA_Understanding).toBeDefined();
        expect(ans.sectionB_Story).toBeDefined();
        expect(ans.sectionC_SanskritShloka).toBeDefined();
        expect(ans.sectionE_MeaningEnglish).toBeDefined();
        expect(ans.sectionF_LifeLesson).toBeDefined();
        expect(ans.sectionG_PracticalApplication?.length).toBeGreaterThan(0);
      });
    }
  });

  // =========================================================================
  // GROUP 5: TELUGU SCRIPT & TELUGU TRANSLITERATION (15 Questions)
  // =========================================================================
  describe("Telugu Script & Telugu Transliteration Questions", () => {
    const teluguCases = [
      { q: "రాముని తండ్రి ఎవరు?", type: "factual", expected: "Dasharatha|దశరథ" },
      { q: "సీత తండ్రి ఎవరు?", type: "factual", expected: "Janaka|జనక" },
      { q: "హనుమంతుడు సూర్యుని వద్ద ఏమి నేర్చుకున్నాడు?", type: "factual", expected: "Vedas|grammar|వ్యాకరణము|వేద" },
      { q: "శివధనుస్సును ఎవరు విరిచారు?", type: "factual", expected: "Rama|రాము" },
      { q: "ఇంద్రజిత్తును ఎవరు చంపారు?", type: "factual", expected: "Lakshmana|లక్ష్మణ" },
      { q: "రామాయణంలో ఎన్ని కాండలు ఉన్నాయి?", type: "factual", expected: "Seven|seven|7|ఏడు" },
      { q: "సంజీవని పర్వతాన్ని ఎవరు తెచ్చారు?", type: "factual", expected: "Hanuman|హనుమ" },
      { q: "నాకు చాలా కోపంగా ఉంది ఏం చేయాలి?", type: "problem" },
      { q: "నా స్నేహితుడు నాకు ద్రోహం చేశాడు", type: "problem" },
      { q: "పరీక్షలంటే భయంగా ఉంది ఏం చేయాలి?", type: "problem" },
      { q: "ఎంత ప్రయత్నించినా విజయం రావడం లేదు", type: "problem" },
      { q: "naaku chala kopam ga undhi em cheyali", type: "problem" },
      { q: "naa friend naku droham chesadu", type: "problem" },
      { q: "nenu entha try chesina success ravatledhu", type: "problem" },
      { q: "office lo nannu public ga insult chesaru", type: "problem" },
    ];

    for (let i = 0; i < teluguCases.length; i++) {
      const tc = teluguCases[i];
      it(`Telugu Q${i + 66}: "${tc.q}"`, async () => {
        const results = await searchRamayana(tc.q);
        expect(results.length).toBeGreaterThan(0);
        const ans = await generateRamayanaAnswer(tc.q, results.map((r) => r.record));
        expect(ans.sectionC_SanskritShloka).toBeDefined();
        if (tc.type === "factual" && tc.expected) {
          const directOrTelugu = `${ans.directAnswer || ""} ${ans.teluguMeaning || ""} ${ans.sectionE_MeaningTelugu || ""}`;
          expect(directOrTelugu).toMatch(new RegExp(tc.expected));
        } else {
          expect(ans.sectionB_Story).toBeDefined();
        }
      });
    }
  });

  // =========================================================================
  // GROUP 6: STORY REQUESTS & NARRATIVES (10 Questions)
  // =========================================================================
  describe("Story Requests & Episodic Narratives", () => {
    const storyCases = [
      { q: "Tell me the story of the breaking of Shiva's bow Pinaka.", topic: "Shiva" },
      { q: "Narrate the redemption of Ahalya by Sri Rama.", topic: "Ahalya" },
      { q: "Explain the incident of how Hanuman discovered Sita in Ashoka Vatika.", topic: "Sita" },
      { q: "Tell me the story of Jatayu confronting Ravana in the air.", topic: "Jatayu" },
      { q: "Explain the incident where Rama accepted Vibhishana's surrender.", topic: "Vibhishana" },
      { q: "Narrate the episode of Bharata receiving Rama's Padukas at Chitrakuta.", topic: "Padukas" },
      { q: "Explain the incident of Sage Agastya teaching Aditya Hridaya.", topic: "Agastya" },
      { q: "Tell me the story of King Bhagiratha bringing Ganga down.", topic: "Bhagiratha" },
      { q: "Explain the incident of Shabari offering hospitality to Rama.", topic: "Shabari" },
      { q: "Tell me the story of how Hanuman leapt over the ocean to Lanka.", topic: "Hanuman" },
    ];

    for (let i = 0; i < storyCases.length; i++) {
      const tc = storyCases[i];
      it(`Story Q${i + 81}: "${tc.q}"`, async () => {
        const u = understandQuestion(tc.q);
        expect(u.intent).toBe("STORY_REQUEST");
        const results = await searchRamayana(tc.q);
        expect(results.length).toBeGreaterThan(0);
        const ans = await generateRamayanaAnswer(tc.q, results.map((r) => r.record));
        expect(ans.story.length).toBeGreaterThan(50);
        expect(ans.sectionB_Story).toBeDefined();
        expect(ans.sectionH_SourceReference).toBeDefined();
      });
    }
  });

  // =========================================================================
  // GROUP 7: COMPARISONS, SHLOKAS & BOUNDARIES (10 Questions)
  // =========================================================================
  describe("Comparisons, Shloka Requests & Scripture Boundaries", () => {
    it("Q91: Compare Sri Rama and Ravana in adherence to Dharma", async () => {
      const q = "Compare Sri Rama and Ravana in adherence to Dharma";
      const u = understandQuestion(q);
      expect(u.intent).toBe("COMPARISON");
      const results = await searchRamayana(q);
      expect(results.length).toBeGreaterThan(0);
    });

    it("Q92: What is the difference between Sugriva and Vibhishana taking refuge?", async () => {
      const q = "What is the difference between Sugriva and Vibhishana taking refuge?";
      const u = understandQuestion(q);
      expect(u.intent).toBe("COMPARISON");
      const results = await searchRamayana(q);
      expect(results.length).toBeGreaterThan(0);
    });

    it("Q93: Quote the Sanskrit verse where Rama declares truth is supreme", async () => {
      const q = "Quote the Sanskrit verse where Rama declares truth is supreme";
      const u = understandQuestion(q);
      expect(u.intent).toBe("SHLOKA_REQUEST");
      const results = await searchRamayana(q);
      expect(results.length).toBeGreaterThan(0);
      const ans = await generateRamayanaAnswer(q, results.map((r) => r.record));
      expect(ans.sectionC_SanskritShloka).toContain("सत्य");
    });

    it("Q94: Give the original Sanskrit verse for Sumitra instructing Lakshmana", async () => {
      const q = "Give the original Sanskrit verse for Sumitra instructing Lakshmana";
      const results = await searchRamayana(q);
      expect(results.length).toBeGreaterThan(0);
      const ans = await generateRamayanaAnswer(q, results.map((r) => r.record));
      expect(ans.sectionC_SanskritShloka).toBeDefined();
    });

    it("Q95: Transparent gap: Explain an incident without direct ancient parallel", async () => {
      const q = "Explain an incident where no direct parallel to a modern problem exists.";
      const results = await searchRamayana(q);
      expect(results.length).toBeGreaterThan(0);
      const ans = await generateRamayanaAnswer(q, results.map((r) => r.record));
      expect(ans.isGap).toBe(true);
    });

    it("Q96: Out-of-Domain: How do I debug a React state hook?", async () => {
      const q = "How do I debug a React state hook?";
      const u = understandQuestion(q);
      expect(u.intent).toBe("OUT_OF_DOMAIN");
      const results = await searchRamayana(q);
      expect(results.length).toBe(0);
    });

    it("Q97: Out-of-Domain: Give me the recipe for Hyderabadi chicken biryani", async () => {
      const q = "Give me the recipe for Hyderabadi chicken biryani";
      const u = understandQuestion(q);
      expect(u.intent).toBe("OUT_OF_DOMAIN");
      const results = await searchRamayana(q);
      expect(results.length).toBe(0);
    });

    it("Q98: Out-of-Domain: How do I mine Bitcoin cryptocurrency?", async () => {
      const q = "How do I mine Bitcoin cryptocurrency?";
      const u = understandQuestion(q);
      expect(u.intent).toBe("OUT_OF_DOMAIN");
      const results = await searchRamayana(q);
      expect(results.length).toBe(0);
    });

    it("Q99: Out-of-Domain: How to replace a car spark plug?", async () => {
      const q = "How to replace a car spark plug?";
      const u = understandQuestion(q);
      expect(u.intent).toBe("OUT_OF_DOMAIN");
      const results = await searchRamayana(q);
      expect(results.length).toBe(0);
    });

    it("Q100: End-to-End API Integration test with full schema compliance", async () => {
      const q = "I am feeling hopeless and depressed after repeated failures";
      const results = await searchRamayana(q);
      expect(results.length).toBeGreaterThan(0);
      const ans = await generateRamayanaAnswer(q, results.map((r) => r.record));
      const valid = validateAnswerStructure(ans, q);
      expect(valid.success).toBe(true);
      expect(ans.kanda).toBeDefined();
      expect(ans.sarga).toBeDefined();
      expect(ans.sloka).toBeDefined();
      expect(ans.slokaMeaning).toBeDefined();
      expect(ans.story).toBeDefined();
      expect(ans.lifeLesson).toBeDefined();
      expect(ans.sectionA_Understanding).toBeDefined();
      expect(ans.sectionG_PracticalApplication?.length).toBeGreaterThan(0);
      expect(ans.sectionH_SourceReference).toBeDefined();
      expect(ans.multiProblemIncidents).toBeUndefined();
    });
  });
});
