import { describe, it, expect } from "vitest";
import { searchRamayana, calculateKeywordScore } from "../lib/retrieval";
import { loadDataset } from "../lib/dataset";

describe("Ramayana GPT - Retrieval Tests", () => {
  it("should perform exact question retrieval for all 10 dataset questions", async () => {
    const dataset = loadDataset();
    expect(dataset.length).toBe(10);

    for (const record of dataset) {
      // Test matching with exact question string (e.g. "1. Fear and Anxiety")
      const results = await searchRamayana(record.exactQuestion);
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].record.id).toBe(record.id);
      expect(results[0].score).toBe(1.0);
    }
  });

  it("should match similar and situational questions (Anger Management)", async () => {
    const query = "How to control anger when treated unfairly and seeking revenge?";
    const results = await searchRamayana(query);

    expect(results.length).toBeGreaterThan(0);
    expect(results[0].record.id).toBe("HP002");
    expect(results[0].record.sargas).toBe("22");
  });

  it("should match paraphrased emotional questions (Lack of Self-Confidence)", async () => {
    const query = "I am capable but keep hesitating and doubting my abilities.";
    const results = await searchRamayana(query);

    expect(results.length).toBeGreaterThan(0);
    expect(results[0].record.id).toBe("HP003");
  });

  it("should tolerate spelling variations and informal transliterations", async () => {
    const query = "hanuman despair in lanka sundara kanda";
    const results = await searchRamayana(query);

    expect(results.length).toBeGreaterThan(0);
    expect(results[0].record.id).toBe("HP001");
  });

  it("should correctly retrieve Leadership & Rajadharma questions", async () => {
    const query = "What are the leadership qualities of a ruler in Ayodhya Kanda Sarga 100?";
    const results = await searchRamayana(query);

    expect(results.length).toBeGreaterThan(0);
    expect(results[0].record.id).toBe("HP006");
    expect(results[0].record.title).toBe("Leadership and Responsibility");
  });

  it("should retrieve Moral Dilemmas & Vali episode", async () => {
    const query = "Rama justification to Vali when conflicting duties arose";
    const results = await searchRamayana(query);

    expect(results.length).toBeGreaterThan(0);
    expect(results[0].record.id).toBe("HP008");
  });

  it("should retrieve Family Conflicts and Relationships", async () => {
    const query = "family conflict with parents and brothers";
    const results = await searchRamayana(query);

    expect(results.length).toBeGreaterThan(0);
    expect(results[0].record.id).toBe("HP005");
  });

  it("should retrieve Patience, Discipline, and Self-Control", async () => {
    const query = "how to control mind and resist temptations";
    const results = await searchRamayana(query);

    expect(results.length).toBeGreaterThan(0);
    expect(results[0].record.id).toBe("HP010");
  });

  it("should reject completely irrelevant out-of-domain questions", async () => {
    const irrelevants = [
      "How do I change the oil in my Honda Civic engine?",
      "Write a Python function to balance a red-black binary search tree.",
      "Who won the FIFA football world cup tournament in 2022?",
      "What are the latest stock market cryptocurrency prices today?",
    ];

    for (const q of irrelevants) {
      const results = await searchRamayana(q);
      expect(results.length).toBe(0);
    }
  });

  it("should compute positive keyword score for valid domain terms", () => {
    const dataset = loadDataset();
    const hp001 = dataset.find((r) => r.id === "HP001")!;
    const res = calculateKeywordScore("Hanuman despair in Lanka search", hp001);

    expect(res.score).toBeGreaterThan(0.2);
    expect(res.matchedTerms.length).toBeGreaterThan(0);
  });

  it("should retrieve relevant incidents for Telugu transliteration questions", async () => {
    // Anger in Telugu transliteration -> HP002 / CAT_037
    const resultsAnger = await searchRamayana("Naaku kopam control avvatledhu");
    expect(resultsAnger.length).toBeGreaterThan(0);
    expect(["HP002", "CAT_037"]).toContain(resultsAnger[0].record.id);

    // Confidence in Telugu transliteration -> HP003 / CAT_001
    const resultsConf = await searchRamayana("Naku confidence ledhu interview ki");
    expect(resultsConf.length).toBeGreaterThan(0);
    expect(["HP003", "CAT_001", "CAT_006"]).toContain(resultsConf[0].record.id);
  });

  it("should retrieve relevant incidents for Telugu script questions", async () => {
    // Fear in Telugu script -> HP001 / CAT_003
    const resultsFear = await searchRamayana("నాకు చాలా భయంగా ఉంది");
    expect(resultsFear.length).toBeGreaterThan(0);
    expect(["HP001", "CAT_003", "CAT_004"]).toContain(resultsFear[0].record.id);
  });

  it("should filter out negated problem queries ('Naaku bhayam ledhu.')", async () => {
    const resultsNeg = await searchRamayana("Naaku bhayam ledhu.");
    // Negated statement should not retrieve fear problems
    const containsFear = resultsNeg.some((r) => r.record.title.toLowerCase().includes("fear") || r.record.id === "HP001");
    expect(containsFear).toBe(false);
  });
});
