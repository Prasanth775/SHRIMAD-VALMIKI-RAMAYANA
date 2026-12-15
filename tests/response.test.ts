import { describe, it, expect } from "vitest";
import {
  validateQuestion,
  validateAnswerStructure,
  OUT_OF_DATASET_MESSAGE,
} from "../lib/validation";
import { generateDeterministicAnswer, generateRamayanaAnswer } from "../lib/local-answer-generator";
import { loadDataset } from "../lib/dataset";

describe("Ramayana GPT - Response & Validation Tests", () => {
  it("should validate and sanitize valid question inputs", () => {
    const val = validateQuestion("  How to manage anger in Ramayana?  ");
    expect(val.success).toBe(true);
    expect(val.data).toBe("How to manage anger in Ramayana?");
  });

  it("should reject empty or whitespace questions", () => {
    const val = validateQuestion("     ");
    expect(val.success).toBe(false);
    expect(val.error).toContain("Please enter a question");
  });

  it("should reject questions exceeding maximum character limit (500)", () => {
    const longQ = "a".repeat(501);
    const val = validateQuestion(longQ);
    expect(val.success).toBe(false);
    expect(val.error).toContain("exceeds maximum allowed length");
  });

  it("should validate complete structured answer schema", () => {
    const validJson = {
      question: "How to overcome anxiety?",
      kanda: "Sundara Kanda",
      sarga: "Sarga 13",
      sloka: "निवेद्यमाने दोषः स्याद् दोषः स्यादनिवेदने",
      slokaMeaning: "If I report it there is fault; if I do not report it there is also fault.",
      story: "In Sundara Kanda, Hanuman searches Lanka...",
      lifeLesson: "Anxiety shrinks when the question changes from how to face everything to where to look next.",
      sources: ["Valmiki Ramayana, Sundara Kanda Sarga 13 [5.13.18]"],
    };

    const val = validateAnswerStructure(validJson, "How to overcome anxiety?");
    expect(val.success).toBe(true);
    expect(val.data?.kanda).toBe("Sundara Kanda");
    expect(val.data?.isFallback).toBe(false);
  });

  it("should catch missing fields in incomplete JSON response", () => {
    const incompleteJson = {
      question: "How to overcome anxiety?",
      kanda: "Sundara Kanda",
      // missing sarga, sloka, story
    };

    const val = validateAnswerStructure(incompleteJson, "How to overcome anxiety?");
    expect(val.success).toBe(false);
    expect(val.error).toContain("Missing or empty required field");
  });

  it("should correctly identify and format out-of-dataset fallback responses", () => {
    const fallbackJson = {
      question: "How to code in Python?",
      kanda: "N/A",
      sarga: "N/A",
      sloka: "N/A",
      slokaMeaning: OUT_OF_DATASET_MESSAGE,
      story: OUT_OF_DATASET_MESSAGE,
      lifeLesson: "Please ask a question related to the Valmiki Ramayana dataset.",
      sources: [],
    };

    const val = validateAnswerStructure(fallbackJson, "How to code in Python?");
    expect(val.success).toBe(true);
    expect(val.data?.isFallback).toBe(true);
    expect(val.data?.story).toBe(OUT_OF_DATASET_MESSAGE);
  });

  it("should generate 100% grounded deterministic answers without hallucination", () => {
    const dataset = loadDataset();
    const hp001 = dataset.filter((r) => r.id === "HP001");

    const answer = generateDeterministicAnswer("How to manage fear?", hp001);
    expect(answer.kanda).toBe("Sundara Kanda");
    expect(answer.sarga).toBe("Sarga 13");
    expect(answer.sloka).toContain("निवेद्यमाने दोषः स्याद्");
    expect(answer.slokaMeaning).toContain("If I report it there is fault");
    expect(answer.story).toContain("In Sundara Kanda, Hanuman");
    expect(answer.lifeLesson).toContain("Anxiety shrinks when");
    expect(answer.sources[0]).toContain("5.13.18");
  });
});
