import { describe, it, expect } from "vitest";
import { getAllIncidents } from "@/lib/incidents/seven-kanda-index";
import { getAllComprehensiveEvents } from "@/lib/incidents/comprehensive-seven-kanda-index";

const TEMPLATE_RE = /Navigating\s+.*\s+requires\s+adherence\s+to\s+timeless\s+moral\s+principles|Align\s+your\s+conduct\s+with\s+truth,\s+maintain\s+disciplined\s+patience/i;

describe("Final Life Lesson Semantic Audit — Zero Template Enforcement", () => {
  it("has zero generic template lifeLessons across all non-gap curated incidents and comprehensive events", () => {
    const curated = getAllIncidents().filter((i) => !i.isGap);
    const comp = getAllComprehensiveEvents();

    for (const inc of curated) {
      expect(inc.lifeLessons.trim().length).toBeGreaterThan(25);
      expect(TEMPLATE_RE.test(inc.lifeLessons)).toBe(false);
    }

    for (const evt of comp) {
      expect(evt.lifeLessons.trim().length).toBeGreaterThan(25);
      expect(TEMPLATE_RE.test(evt.lifeLessons)).toBe(false);
    }
  });
});
