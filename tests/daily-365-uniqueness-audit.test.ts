import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  getVerifiedDailyEntries,
  getDailyInspirationByDate,
} from "../lib/daily/daily-inspiration";
import { run365UniquenessAudit } from "../lib/daily/uniqueness-audit";

describe("Ramayana Nitya Prerana — 365-Day Youth Wisdom Uniqueness Audit", () => {
  it("passes 365-day uniqueness, near-duplicate, word-count, topic diversity, and 7-Kanda checks", () => {
    const entries = getVerifiedDailyEntries();
    const report = run365UniquenessAudit(entries);

    const reportsDir = path.resolve(process.cwd(), "reports");
    fs.mkdirSync(reportsDir, { recursive: true });
    fs.writeFileSync(
      path.join(reportsDir, "daily_365_uniqueness_audit.json"),
      JSON.stringify(report, null, 2),
      "utf-8"
    );

    expect(report.totalEntries).toBe(365);
    expect(report.uniqueCoordinates).toBe(365);
    expect(report.exactDuplicateLessons).toBe(0);
    expect(report.exactDuplicateWisdoms).toBe(0);
    expect(report.nearDuplicateLessonPairs).toEqual([]);
    expect(report.nearDuplicateWisdomPairs).toEqual([]);
    expect(report.wordCountOutOfRange).toEqual([]);
    expect(Object.keys(report.topicDistribution).length).toBeGreaterThanOrEqual(20);
    expect(report.passed).toBe(true);

    const kandas = new Set(entries.map((e) => e.kandaNumber));
    expect(kandas.size).toBe(7);
  });

  it("handles leap-year dates distinctly and maintains deterministic date selection", () => {
    const feb28 = getDailyInspirationByDate("2024-02-28");
    const feb29 = getDailyInspirationByDate("2024-02-29");
    const mar01 = getDailyInspirationByDate("2024-03-01");

    const coords = new Set([
      `${feb28.kandaNumber}.${feb28.sargaNumber}.${feb28.shlokaNumber}`,
      `${feb29.kandaNumber}.${feb29.sargaNumber}.${feb29.shlokaNumber}`,
      `${mar01.kandaNumber}.${mar01.sargaNumber}.${mar01.shlokaNumber}`,
    ]);
    expect(coords.size).toBe(3);

    const lessons = new Set([
      feb28.practicalApplication,
      feb29.practicalApplication,
      mar01.practicalApplication,
    ]);
    expect(lessons.size).toBe(3);

    const wisdoms = new Set([feb28.dailyWisdom, feb29.dailyWisdom, mar01.dailyWisdom]);
    expect(wisdoms.size).toBe(3);

    // Deterministic repeat check
    const feb29Repeat = getDailyInspirationByDate("2024-02-29");
    expect(feb29Repeat.practicalApplication).toBe(feb29.practicalApplication);
    expect(feb29Repeat.dailyWisdom).toBe(feb29.dailyWisdom);
  });
});
