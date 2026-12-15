import { describe, it, expect } from "vitest";
import {
  getCompleteIncidentIndex,
  exploreByKanda,
  exploreBySarga,
  searchIncidentsAndStories,
  searchByCharacter,
  getChronologicalTimeline,
  findRelatedIncidents,
  compareIncidents,
} from "../lib/incidents/story-intelligence";

describe("Phase 6 — Complete Incident and Story Intelligence", () => {
  it("builds deduplicated index across all 7 Kandas with supporting source records", () => {
    const idx = getCompleteIncidentIndex();
    expect(idx.length).toBeGreaterThanOrEqual(50);
    const kandas = new Set(idx.map((r) => r.kanda));
    expect(kandas.size).toBe(7);
    const ids = new Set(idx.map((r) => r.incidentId));
    expect(ids.size).toBe(idx.length);
  });

  it("supports Kanda-wise and Sarga-wise exploration with authentic verses", () => {
    const sundara = exploreByKanda("Sundara Kanda");
    expect(sundara.length).toBeGreaterThan(0);
    expect(sundara.every((r) => r.kanda === "Sundara Kanda")).toBe(true);

    const sarga13 = exploreBySarga("Sundara Kanda", 13);
    expect(sarga13.verses.length).toBeGreaterThan(0);
    expect(sarga13.verses[0].sarg).toBe(13);
  });

  it("supports story search, character search, chronological timeline, related incidents, and comparison", () => {
    const hits = searchIncidentsAndStories("Hanuman ocean Lanka");
    expect(hits.length).toBeGreaterThan(0);

    const bharata = searchByCharacter("Bharata");
    expect(bharata.length).toBeGreaterThan(0);

    const timeline = getChronologicalTimeline();
    for (let i = 1; i < timeline.length; i++) {
      expect(timeline[i].chronologicalPosition as number).toBeGreaterThanOrEqual(
        timeline[i - 1].chronologicalPosition as number
      );
    }

    const firstWithRelated = timeline.find((t) => t.relatedIncidentIds.length > 0);
    expect(firstWithRelated).toBeDefined();
    expect(findRelatedIncidents(firstWithRelated!.incidentId).length).toBeGreaterThan(0);

    const cmp = compareIncidents(timeline[0].incidentId, timeline[1].incidentId);
    expect(cmp).not.toBeNull();
    expect(cmp!.incidentA.incidentId).toBe(timeline[0].incidentId);
  });
});
