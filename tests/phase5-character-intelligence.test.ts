import { describe, it, expect } from "vitest";
import {
  buildCharacterIntelligence,
  listAllCharactersIntelligence,
} from "../lib/knowledge/character-intelligence";

describe("Phase 5 — Advanced Character Intelligence", () => {
  it("builds complete verified profile for Hanuman with Sanskrit name, relationships, Kanda/Sarga presence, and fact classification", () => {
    const profile = buildCharacterIntelligence("Anjaneya");
    expect(profile).not.toBeNull();
    expect(profile!.name).toContain("Hanuman");
    expect(profile!.sanskritName).toContain("हनुमान्");
    expect(profile!.kandaPresence.length).toBeGreaterThanOrEqual(2);
    expect(profile!.sargaPresence.length).toBeGreaterThanOrEqual(1);
    expect(profile!.relatedEvents.length).toBeGreaterThanOrEqual(1);

    const explicitFacts = profile!.facts.filter(
      (f) => f.evidenceClassification === "EXPLICIT_SOURCE_FACT"
    );
    expect(explicitFacts.length).toBeGreaterThan(0);

    // Every motivation is explicitly classified as EVIDENCE_SUPPORTED_INTERPRETATION, never disguised as direct scripture
    for (const m of profile!.motivations) {
      expect(m.classification).toBe("EVIDENCE_SUPPORTED_INTERPRETATION");
    }
  });

  it("separates family, alliances, and conflicts accurately for Rama", () => {
    const rama = buildCharacterIntelligence("Rama");
    expect(rama).not.toBeNull();
    expect(rama!.familyRelationships.length).toBeGreaterThanOrEqual(3);
    expect(rama!.alliances.length).toBeGreaterThanOrEqual(1);
    expect(rama!.conflicts.length).toBeGreaterThanOrEqual(1);
    expect(rama!.facts.every((f) => Boolean(f.characterId && f.factType && f.evidenceClassification))).toBe(true);
  });

  it("lists all characters from the knowledge base without empty profiles", () => {
    const all = listAllCharactersIntelligence();
    expect(all.length).toBeGreaterThanOrEqual(10);
    for (const p of all) {
      expect(p.characterId.length).toBeGreaterThan(0);
      expect(p.facts.length).toBeGreaterThan(0);
    }
  });

  it("returns null cleanly for unknown or non-Ramayana names", () => {
    expect(buildCharacterIntelligence("Harry Potter")).toBeNull();
  });
});
