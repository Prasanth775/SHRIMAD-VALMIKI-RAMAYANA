import { describe, it, expect } from "vitest";
import {
  detectLanguage,
  normalizeMultilingualText,
  analyzeNegation,
  checkOutOfDomain,
  checkAmbiguous,
  parseQuestion,
} from "../lib/nlp/question-understanding";

describe("Traditional NLP Question Understanding Engine", () => {
  describe("Language Detection", () => {
    it("should detect English questions", () => {
      expect(detectLanguage("How do I overcome fear of failure?")).toBe("english");
      expect(detectLanguage("I am struggling with anger management.")).toBe("english");
    });

    it("should detect Telugu script questions", () => {
      expect(detectLanguage("నాకు చాలా భయంగా ఉంది")).toBe("telugu_script");
      expect(detectLanguage("కోపం ఎలా తగ్గించుకోవాలి?")).toBe("telugu_script");
    });

    it("should detect Telugu transliteration questions", () => {
      expect(detectLanguage("Naaku kopam control avvatledhu")).toBe("telugu_transliteration");
      expect(detectLanguage("Naku confidence ledhu interview ante")).toBe("telugu_transliteration");
      expect(detectLanguage("Intlo godavalu ekkuva ayyayi em cheyali")).toBe("telugu_transliteration");
    });

    it("should detect mixed Telugu and English questions", () => {
      expect(detectLanguage("నాకు job interview అంటే చాలా fear గా ఉంది")).toBe("mixed");
      expect(detectLanguage("family లో peace ఎలా maintain చేయాలి?")).toBe("mixed");
    });
  });

  describe("Transliteration and Script Normalization", () => {
    it("should normalize Telugu transliterations into canonical search terms", () => {
      const norm1 = normalizeMultilingualText("naaku bhayam ga undi");
      expect(norm1).toContain("fear");

      const norm2 = normalizeMultilingualText("kopam ekkuva aipoindi");
      expect(norm2).toContain("anger");

      const norm3 = normalizeMultilingualText("mithrudu nammasakyam chesadu");
      expect(norm3).toContain("friend");
      expect(norm3).toContain("betrayal");
    });

    it("should normalize Telugu script words into canonical search concepts", () => {
      const norm1 = normalizeMultilingualText("నాకు చాలా భయం ఉంది");
      expect(norm1).toContain("fear");

      const norm2 = normalizeMultilingualText("లక్ష్మణుని కోపం");
      expect(norm2).toContain("anger");
    });
  });

  describe("Negation & Subject Distinction Handling", () => {
    it("should identify pure negation in Telugu transliteration ('Naaku bhayam ledhu')", () => {
      const analysis = analyzeNegation("Naaku bhayam ledhu.");
      expect(analysis.isNegated).toBe(true);
      expect(analysis.negatedTerms).toContain("bhayam");
    });

    it("should distinguish subject contrast ('Nenu kopam ga lenu, naa friend kopam ga unnadu')", () => {
      const analysis = analyzeNegation("Nenu kopam ga lenu, naa friend kopam ga unnadu");
      expect(analysis.isNegated).toBe(false);
      expect(analysis.scope).toBe("subject_contrast_friend_affected");
      expect(analysis.positiveTerms).toContain("naa friend");
      expect(analysis.positiveTerms).toContain("kopam ga");
    });

    it("should not confuse contrastive clauses ('I have confidence, but I fear failure')", () => {
      const analysis = analyzeNegation("I have confidence, but I fear failure");
      expect(analysis.isNegated).toBe(false);
    });
  });

  describe("Out-of-Domain Detection", () => {
    it("should flag programming and software queries as out-of-domain", () => {
      expect(checkOutOfDomain("Write a Python script to sort an array")).toBe(true);
      expect(checkOutOfDomain("Fix react hydrated component error in Nextjs")).toBe(true);
      expect(checkOutOfDomain("Explain SQL database join queries")).toBe(true);
    });

    it("should flag sports, crypto, culinary, and automotive queries as out-of-domain", () => {
      expect(checkOutOfDomain("What is the recipe for Hyderabadi biryani?")).toBe(true);
      expect(checkOutOfDomain("Who won the cricket match between India and Australia?")).toBe(true);
      expect(checkOutOfDomain("How to buy Bitcoin on Coinbase?")).toBe(true);
      expect(checkOutOfDomain("How to replace spark plugs in Honda Civic?")).toBe(true);
      expect(checkOutOfDomain("What is the capital of Madagascar?")).toBe(true);
    });

    it("should NOT flag legitimate human problem queries", () => {
      expect(checkOutOfDomain("How can I control my anger when insulted?")).toBe(false);
      expect(checkOutOfDomain("My friend betrayed my trust and I feel heartbroken")).toBe(false);
      expect(checkOutOfDomain("Dealing with family conflicts between brothers")).toBe(false);
    });
  });

  describe("Ambiguous Query Detection", () => {
    it("should flag overly vague or greeting queries as ambiguous", () => {
      expect(checkAmbiguous("Tell me what to do")).toBe(true);
      expect(checkAmbiguous("Em cheyali?")).toBe(true);
      expect(checkAmbiguous("Give me some good advice")).toBe(true);
      expect(checkAmbiguous("Hello Ramayana GPT")).toBe(true);
      expect(checkAmbiguous("What is your opinion?")).toBe(true);
    });

    it("should NOT flag specific problem questions as ambiguous", () => {
      expect(checkAmbiguous("How did Rama handle grief when Sita was lost?")).toBe(false);
      expect(checkAmbiguous("I lack self-confidence before speaking in public")).toBe(false);
    });
  });

  describe("Full Question Parsing", () => {
    it("should parse a Telugu transliteration query completely", () => {
      const parsed = parseQuestion("Naaku kopam control avvatledhu em cheyali");
      expect(parsed.language).toBe("telugu_transliteration");
      expect(parsed.isOutOfDomain).toBe(false);
      expect(parsed.normalized).toContain("anger");
    });
  });
});
