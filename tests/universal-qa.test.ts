import { describe, it, expect } from "vitest";
import { searchRamayana } from "../lib/retrieval";
import { generateRamayanaAnswer } from "../lib/local-answer-generator";
import { parseQuestion } from "../lib/nlp/question-understanding";
import { OUT_OF_DATASET_MESSAGE } from "../lib/validation";

describe("Ramayana GPT - Universal Open-Question Answering Tests", () => {
  // =========================================================================
  // 1. UNSEEN QUESTIONS - EDUCATION, EXAMS & ACADEMIC STRESS
  // =========================================================================
  describe("Unseen Education & Exam Stress Questions", () => {
    it("should retrieve mental strength / inner endurance for civil services exam stress", async () => {
      const query = "I am preparing for a civil services competitive exam and feeling overwhelmed by the vast syllabus";
      const results = await searchRamayana(query);

      expect(results.length).toBeGreaterThan(0);
      const top = results[0];
      // Expect either CAT_010 (Developing mental strength / Bala-Atibala) or CAT_008 (Inner strength)
      expect(["CAT_010", "CAT_008", "CAT_006", "CAT_009", "HP003"]).toContain(top.record.id);

      // Verify answer generation with full 8 sections
      const answer = await generateRamayanaAnswer(query, results.map((r) => r.record));
      expect(answer.sectionA_Understanding).toBeDefined();
      expect(answer.sectionA_Understanding!.length).toBeGreaterThan(50);
      expect(answer.sectionB_Story).toBeDefined();
      expect(answer.sectionB_Story!.length).toBeGreaterThan(100);
      expect(answer.sectionC_SanskritShloka).toBeDefined();
      expect(answer.sectionC_SanskritShloka!.length).toBeGreaterThan(10);
      expect(answer.sectionD_Transliteration).toBeDefined();
      expect(answer.sectionE_MeaningEnglish).toBeDefined();
      expect(answer.sectionE_MeaningTelugu).toBeDefined();
      expect(answer.sectionF_LifeLesson).toBeDefined();
      expect(answer.sectionG_PracticalApplication).toBeDefined();
      expect(answer.sectionG_PracticalApplication!.length).toBeGreaterThanOrEqual(3);
      expect(answer.sectionH_SourceReference).toBeDefined();
    });

    it("should retrieve courage / mental focus for student failure anxiety", async () => {
      const query = "I failed my board examinations and I feel like my entire future is ruined";
      const results = await searchRamayana(query);

      expect(results.length).toBeGreaterThan(0);
      const top = results[0];
      // Should match fear of failure (CAT_002), recovering from setbacks (CAT_051), or overcoming failure (CAT_045)
      expect(["CAT_002", "CAT_045", "CAT_051", "HP001", "CAT_003", "CAT_010"]).toContain(top.record.id);
    });
  });

  // =========================================================================
  // 2. UNSEEN QUESTIONS - CAREER & WORKPLACE ETHICS
  // =========================================================================
  describe("Unseen Career & Workplace Questions", () => {
    it("should retrieve ethical action under pressure when boss forces unethical shortcut", async () => {
      const query = "My manager is forcing me to take an unethical shortcut at work";
      const results = await searchRamayana(query);

      expect(results.length).toBeGreaterThan(0);
      const top = results[0];
      // Should match ethical acting (CAT_057), right vs wrong (CAT_056 / HP008), or leadership duty (CAT_031)
      expect(["CAT_057", "CAT_056", "HP008", "CAT_030", "CAT_031", "CAT_053"]).toContain(top.record.id);
    });

    it("should retrieve team coordination for leadership and delegation difficulties", async () => {
      const query = "I was promoted to team lead but my colleagues are uncooperative and missing deadlines";
      const results = await searchRamayana(query);

      expect(results.length).toBeGreaterThan(0);
      const top = results[0];
      // Should match managing a team (CAT_032 / Setu bridge) or leadership qualities (CAT_029 / HP006)
      expect(["CAT_032", "CAT_029", "HP006", "CAT_031"]).toContain(top.record.id);
    });
  });

  // =========================================================================
  // 3. UNSEEN QUESTIONS - OVERTHINKING, INSOMNIA & SOCIAL PRESSURE
  // =========================================================================
  describe("Unseen Overthinking, Anxiety & Social Pressure Questions", () => {
    it("should retrieve emotional balance and patience for chronic overthinking and insomnia", async () => {
      const query = "I overthink constantly and suffer from sleeplessness due to racing thoughts";
      const results = await searchRamayana(query);

      expect(results.length).toBeGreaterThan(0);
      const top = results[0];
      expect(["CAT_041", "CAT_044", "HP010", "CAT_003", "HP001", "CAT_004"]).toContain(top.record.id);
    });

    it("should retrieve self-confidence and integrity for public criticism fear", async () => {
      const query = "I want to start a new initiative but I am paralyzed by what people will say and public criticism";
      const results = await searchRamayana(query);

      expect(results.length).toBeGreaterThan(0);
      const top = results[0];
      // Should match handling criticism (CAT_035), self-confidence (CAT_001 / HP003), or facing challenges (CAT_009)
      expect(["CAT_035", "CAT_001", "HP003", "CAT_007", "CAT_009"]).toContain(top.record.id);
    });
  });

  // =========================================================================
  // 4. SPECIFIC RAMAYANA EVENTS & CHARACTER INQUIRIES
  // =========================================================================
  describe("Specific Ramayana Events and Character Inquiries", () => {
    it("should retrieve Vibhishana surrender / sharanagati in Yuddha Kanda", async () => {
      const query = "Tell me about Vibhishana surrendering to Lord Rama and seeking asylum";
      const results = await searchRamayana(query);

      expect(results.length).toBeGreaterThan(0);
      const top = results[0];
      expect(top.record.kanda).toBe("Yuddha Kanda");
      expect(["17", "18", "17-18"]).toContain(top.record.sargas);
      expect(["CAT_021", "CAT_067", "INC_021", "INC_067"]).toContain(top.incident?.id || top.record.id);
    });

    it("should retrieve Setu bridge construction under Nala in Yuddha Kanda 22", async () => {
      const query = "How did Nala build the bridge across the ocean with the Vanara army?";
      const results = await searchRamayana(query);

      expect(results.length).toBeGreaterThan(0);
      const top = results[0];
      expect(top.record.kanda).toBe("Yuddha Kanda");
      expect(top.record.sargas).toBe("22");
      expect(["CAT_032", "INC_032"]).toContain(top.incident?.id || top.record.id);
      expect(top.record.story).toContain("Nala");
    });

    it("should retrieve Agastya imparting Aditya Hridaya in Yuddha Kanda 107", async () => {
      const query = "When Rama was exhausted on the battlefield, what did Sage Agastya teach him?";
      const results = await searchRamayana(query);

      expect(results.length).toBeGreaterThan(0);
      const top = results[0];
      expect(top.record.kanda).toBe("Yuddha Kanda");
      expect(top.record.sargas).toBe("107");
      expect(["CAT_008", "CAT_048", "INC_008", "INC_048"]).toContain(top.incident?.id || top.record.id);
      expect(top.record.primarySloka.sanskrit).toContain("आదిత్య".replace("దిత్య", "दित्य"));
    });

    it("should retrieve Viswamitra commanding Rama against Tataka in Bala Kanda 26", async () => {
      const query = "Why did Sage Viswamitra order Rama to slay the demoness Tataka?";
      const results = await searchRamayana(query);

      expect(results.length).toBeGreaterThan(0);
      const top = results[0];
      expect(top.record.kanda).toBe("Bala Kanda");
      expect(top.record.sargas).toBe("26");
      expect(["CAT_007", "CAT_009", "CAT_057", "INC_007", "INC_009", "INC_057"]).toContain(top.incident?.id || top.record.id);
    });

    it("should retrieve Hanuman in Ashoka Vatika in Sundara Kanda 13", async () => {
      const query = "What was Hanuman thinking in Ashoka Vatika when he could not find Sita?";
      const results = await searchRamayana(query);

      expect(results.length).toBeGreaterThan(0);
      const top = results[0];
      expect(top.record.kanda).toBe("Sundara Kanda");
      expect(top.record.sargas).toBe("13");
      expect(["HP001", "CAT_002", "CAT_003", "CAT_004", "INC_002", "INC_003", "INC_004"]).toContain(top.incident?.id || top.record.id);
    });
  });

  // =========================================================================
  // 5. MULTI-PROBLEM QUESTIONS
  // =========================================================================
  describe("Multi-Problem Question Decomposition", () => {
    it("should decompose 'Job kavali kani interview ante bhayam' into career and fear components", async () => {
      const query = "Job kavali kani interview ante bhayam";
      const results = await searchRamayana(query);

      expect(results.length).toBeGreaterThanOrEqual(1);

      // Verify response generation handles companion incidents
      const answer = await generateRamayanaAnswer(query, results.map((r) => r.record));
      expect(answer.sectionA_Understanding).toContain("Job kavali kani interview ante bhayam");
      expect(answer.sectionB_Story).toBeDefined();
      expect(answer.sectionC_SanskritShloka).toBeDefined();
      expect(answer.sectionE_MeaningTelugu).toBeDefined();
    });

    it("should decompose contrasting problem 'I have confidence but I fear failure'", async () => {
      const query = "I have confidence but I fear failure";
      const results = await searchRamayana(query);

      expect(results.length).toBeGreaterThan(0);
      // Main dilemma is fear of failure
      const ids = results.map((r) => r.record.id);
      expect(ids.some((id) => ["CAT_002", "HP001", "CAT_003"].includes(id))).toBe(true);
    });
  });

  // =========================================================================
  // 6. MULTILINGUAL - TELUGU SCRIPT & TRANSLITERATION
  // =========================================================================
  describe("Multilingual Unseen Questions", () => {
    it("should understand Telugu script exam anxiety query", async () => {
      const query = "నాకు రాబోయే పరీక్షలంటే విపరీతమైన భయంగా ఉంది, మనోధైర్యం ఎలా తెచ్చుకోవాలి?";
      const results = await searchRamayana(query);

      expect(results.length).toBeGreaterThan(0);
      const answer = await generateRamayanaAnswer(query, results.map((r) => r.record));
      expect(answer.sectionA_Understanding).toBeDefined();
      expect(answer.sectionE_MeaningTelugu).toBeDefined();
      expect(answer.sectionE_MeaningTelugu!.length).toBeGreaterThan(10);
    });

    it("should understand Telugu script friend betrayal query", async () => {
      const query = "నన్ను నా స్నేహితుడు మోసం చేశాడు, ఈ బాధ నుండి ఎలా బయటపడాలి?";
      const results = await searchRamayana(query);

      expect(results.length).toBeGreaterThan(0);
      const top = results[0];
      expect(["HP004", "CAT_023", "CAT_024", "HP009", "CAT_040"]).toContain(top.record.id);
    });

    it("should understand Telugu transliteration anger query", async () => {
      const query = "Naaku office lo boss tho godava aipoindi, kopam ela control chesukovali?";
      const results = await searchRamayana(query);

      expect(results.length).toBeGreaterThan(0);
      const top = results[0];
      expect(["HP002", "CAT_037", "CAT_041"]).toContain(top.record.id);
    });

    it("should understand diverse Telugu anger and emotional queries", async () => {
      const queries = [
        "Naku chala kopam vastundi, em cheyali?",
        "Kopam vachinappudu nannu nenu control chesukolekapothunnanu.",
        "Naa kopam valla vere vallani hurt chesthunnanu.",
        "Evaraina nannu insult chesthe chala kopam vastundi."
      ];

      for (const q of queries) {
        const results = await searchRamayana(q);
        expect(results.length).toBeGreaterThan(0);
        expect(["HP002", "CAT_037", "CAT_038", "CAT_041", "HP010"]).toContain(results[0].record.id);
      }
    });
  });

  // =========================================================================
  // 7. HONEST GAP HANDLING (5 GAPS)
  // =========================================================================
  describe("Transparent Gap Handling", () => {
    it("should honestly report gap for CAT_017 (Responsibility towards children)", async () => {
      const query = "17. Responsibility towards children";
      const results = await searchRamayana(query);

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].isGap).toBe(true);

      const answer = await generateRamayanaAnswer(query, results.map((r) => r.record));
      expect(answer.isGap).toBe(true);
      expect(answer.sectionB_Story).toContain("transparently acknowledge this boundary");
      expect(answer.sectionH_SourceReference).toContain("Ayodhya Kanda Sarga 109");
    });

    it("should honestly report gap for CAT_064 (Understanding different perspectives)", async () => {
      const query = "64. Understanding different perspectives";
      const results = await searchRamayana(query);

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].isGap).toBe(true);
    });
  });

  // =========================================================================
  // 8. OUT-OF-DOMAIN & AMBIGUOUS FILTERING
  // =========================================================================
  describe("Out-of-Domain and Ambiguity Filtering", () => {
    it("should reject automotive repair queries", async () => {
      const query = "How do I fix a carburetor engine on my car?";
      const results = await searchRamayana(query);
      expect(results.length).toBe(0);

      const answer = await generateRamayanaAnswer(query, []);
      expect(answer.isFallback).toBe(true);
      expect(answer.story).toBe(OUT_OF_DATASET_MESSAGE);
      expect(answer.kanda).toBe("N/A");
    });

    it("should reject computer programming queries", async () => {
      const query = "Write a quicksort function in Python to sort an array.";
      const results = await searchRamayana(query);
      expect(results.length).toBe(0);
    });

    it("should reject vague ambiguous queries ('what should i do?')", async () => {
      const query = "what should i do?";
      const results = await searchRamayana(query);
      expect(results.length).toBe(0);
    });
  });

  // =========================================================================
  // 9. MANDATORY 8-PART RESPONSE STRUCTURE INTEGRITY
  // =========================================================================
  describe("Mandatory 8-Part Structure Verification (Sections A through H)", () => {
    it("should return all 8 sections fully populated for any valid query", async () => {
      const query = "How can I develop inner courage when facing unexpected tragedy?";
      const results = await searchRamayana(query);
      expect(results.length).toBeGreaterThan(0);

      const answer = await generateRamayanaAnswer(query, results.map((r) => r.record));

      // Section A: Understanding
      expect(answer.sectionA_Understanding).toBeTruthy();
      expect(answer.sectionA_Understanding).toContain("courage");

      // Section B: Story (~140 words)
      expect(answer.sectionB_Story).toBeTruthy();
      expect(answer.story).toBe(answer.sectionB_Story);

      // Section C: Sanskrit Verse (Devanagari)
      expect(answer.sectionC_SanskritShloka).toBeTruthy();
      expect(/[\u0900-\u097F]/.test(answer.sectionC_SanskritShloka!)).toBe(true);

      // Section D: Transliteration (IAST)
      expect(answer.sectionD_Transliteration).toBeTruthy();

      // Section E: Meaning (Bilingual - English and Telugu)
      expect(answer.sectionE_MeaningEnglish).toBeTruthy();
      expect(answer.sectionE_MeaningTelugu).toBeTruthy();
      expect(/[\u0C00-\u0C7F]/.test(answer.sectionE_MeaningTelugu!)).toBe(true);

      // Section F: Life Lesson (~50 words)
      expect(answer.sectionF_LifeLesson).toBeTruthy();

      // Section G: Practical Application (Modern action points)
      expect(answer.sectionG_PracticalApplication).toBeInstanceOf(Array);
      expect(answer.sectionG_PracticalApplication!.length).toBeGreaterThanOrEqual(3);

      // Section H: Source Reference (Exact citation)
      expect(answer.sectionH_SourceReference).toBeTruthy();
      expect(answer.sectionH_SourceReference).toContain("Kanda");
    });
  });

  // =========================================================================
  // 10. REAL-WORLD END-TO-END VALIDATION SCENARIOS
  // =========================================================================
  describe("Real-World End-to-End Problem Scenarios", () => {
    it("should retrieve perseverance & hope for job rejections and career disappointment", async () => {
      const query = "I have faced multiple job rejections and feel deeply disappointed with my career. How do I regain hope and keep going?";
      const results = await searchRamayana(query, { topK: 5 });
      expect(results.length).toBeGreaterThan(0);
      const topIds = results.map((r) => r.record.id);
      expect(topIds.some((id) => ["EVT_BALA_042", "CAT_048", "CAT_049", "CAT_050", "CAT_051", "HP001"].includes(id))).toBe(true);

      const answer = await generateRamayanaAnswer(query, results.map((r) => r.record));
      expect(answer.sectionC_SanskritShloka).toBeTruthy();
      expect(answer.sectionE_MeaningEnglish).toBeTruthy();
      expect(answer.sectionE_MeaningTelugu).toBeTruthy();
    });

    it("should retrieve betrayal wisdom for friend betrayal query", async () => {
      const query = "My close friend whom I trusted completely betrayed me and broke my trust. How do I cope with this pain?";
      const results = await searchRamayana(query, { topK: 5 });
      expect(results.length).toBeGreaterThan(0);
      expect(["HP004", "CAT_023", "CAT_024"]).toContain(results[0].record.id);
    });

    it("should retrieve historical Ashoka Vatika search for Hanuman finding Sita query", async () => {
      const query = "How did Hanuman discover Sita in Lanka?";
      const results = await searchRamayana(query, { topK: 5 });
      expect(results.length).toBeGreaterThan(0);
      const topIds = results.map((r) => r.record.id);
      expect(topIds.some((id) => ["HP001", "EVT_SUNDARA_013", "CAT_002"].includes(id))).toBe(true);
    });

    it("should retrieve Ahalya redemption or Nriga lesson for guilt over serious mistake", async () => {
      const query = "I made a terrible mistake in the past and I cannot stop feeling guilty. How do I overcome this guilt and redeem myself?";
      const results = await searchRamayana(query, { topK: 5 });
      expect(results.length).toBeGreaterThan(0);
      const topIds = results.map((r) => r.record.id);
      expect(topIds.some((id) => ["EVT_BALA_049", "CAT_060", "CAT_044", "HP010"].includes(id))).toBe(true);
    });

    it("should retrieve mental strength / inner courage for examination fear", async () => {
      const query = "I have extreme fear and anxiety about my upcoming exams. How do I develop courage and focus?";
      const results = await searchRamayana(query, { topK: 5 });
      expect(results.length).toBeGreaterThan(0);
      const topIds = results.map((r) => r.record.id);
      expect(topIds.some((id) => ["HP001", "CAT_010", "CAT_008", "HP003", "CAT_002"].includes(id))).toBe(true);
    });

    it("should retrieve Utsaha / resilience when dejected over losing a match or competition", async () => {
      const query = "We lost an important match in our tournament and I am feeling completely dejected. How do I handle this defeat?";
      const results = await searchRamayana(query, { topK: 5 });
      expect(results.length).toBeGreaterThan(0);
      const topIds = results.map((r) => r.record.id);
      expect(topIds.some((id) => ["EVT_KISHKINDHA_001", "HP009", "CAT_046", "CAT_051", "CAT_048", "EVT_BALA_042"].includes(id))).toBe(true);
    });

    it("should retrieve Rama cooling Lakshmana's rage for workplace argument query", async () => {
      const query = "I had a severe argument with my colleague at work and I am unable to control my burning anger. What should I do?";
      const results = await searchRamayana(query, { topK: 5 });
      expect(results.length).toBeGreaterThan(0);
      expect(["HP002", "CAT_037"]).toContain(results[0].record.id);
    });

    it("should handle multiple problems (interview fear + self doubt) with balanced guidance", async () => {
      const query = "I need a new job but I am terrified of interviews and feeling constant self-doubt.";
      const results = await searchRamayana(query, { topK: 5 });
      expect(results.length).toBeGreaterThan(0);
      const topIds = results.map((r) => r.record.id);
      expect(topIds.some((id) => ["HP003", "EVT_BALA_042", "CAT_001", "CAT_002", "HP001"].includes(id))).toBe(true);
    });
  });
});
