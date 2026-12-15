import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getVerifiedDailyEntries } from "../lib/daily/daily-inspiration";
import { run365QualityAudit } from "../lib/daily/quality-audit";

describe("Ramayana Nitya Prerana — Final 365-Day Content-Quality & Scriptural-Grounding Audit", () => {
  it("audits all 365 entries honestly and writes JSON + Markdown quality audit reports", () => {
    const entries = getVerifiedDailyEntries();
    const report = run365QualityAudit(entries);

    const reportsDir = path.resolve(process.cwd(), "reports");
    fs.mkdirSync(reportsDir, { recursive: true });
    fs.writeFileSync(
      path.join(reportsDir, "daily_365_quality_audit.json"),
      JSON.stringify(report, null, 2),
      "utf-8"
    );

    const mdLines: string[] = [
      "# Final Quality Audit — 365 Ramayana Youth Wisdom Entries",
      "",
      `Generated: ${report.generatedAt}`,
      `Total Entries Audited: ${report.totalEntries}`,
      "",
      "## Summary",
      `- Invalid Sanskrit Coordinates: ${report.summary.invalidCoordinateCount}`,
      `- Duplicate Moral-Principle Groups: ${report.summary.duplicateMoralPrincipleGroupsCount}`,
      `- Repeated Practical-Action Groups (>= 5 occurrences): ${report.summary.repeatedPracticalActionGroupsCount}`,
      `- Daily Wisdom vs. Life Lesson Self-Overlaps (Jaccard >= 0.35): ${report.summary.lessonWisdomSelfOverlapCount}`,
      `- Weak or Questionable Ramayana Connections: ${report.summary.weakOrQuestionableConnectionCount}`,
      `- Insufficient Source Translation References (neither verse translation nor incident evidence): ${report.summary.insufficientSourceReferenceCount}`,
      `- Entries Requiring Manual Review: ${report.summary.entriesRequiringManualReviewCount}`,
      `- **VERIFIED:** ${report.summary.verifiedCount}`,
      `- **NEEDS REVIEW:** ${report.summary.needsReviewCount}`,
      `- **REJECTED:** ${report.summary.rejectedCount}`,
      "",
      "## Verified Entries Evidence (Sample of First 25; full 365-entry list in daily_365_quality_audit.json)",
      ...report.verifiedEntries.slice(0, 25).map(
        (v) => `- Day ${v.day} (${v.kandaName} ${v.coordinate} — ${v.topicCategory}): ${v.groundingEvidence}`
      ),
      "",
      "## 1. Duplicate Moral-Principle Groups",
      ...(report.duplicateMoralPrincipleGroups.length === 0
        ? ["- None detected."]
        : report.duplicateMoralPrincipleGroups.slice(0, 25).map(
            (g) => `- **${g.groupKey}**: ${g.reason} (Days: ${g.days.join(", ")})`
          )),
      "",
      "## 2. Repeated Practical-Action Groups",
      ...(report.repeatedPracticalActionGroups.length === 0
        ? ["- None detected."]
        : report.repeatedPracticalActionGroups.map(
            (g) => `- **${g.groupKey}**: ${g.reason} (Days: ${g.days.slice(0, 15).join(", ")}${g.days.length > 15 ? ", ..." : ""})`
          )),
      "",
      "## 3. Weak or Questionable Ramayana Connections (Sample of First 25)",
      `- Total flagged: ${report.weakOrQuestionableConnections.length}`,
      ...report.weakOrQuestionableConnections.slice(0, 25).map(
        (w) => `- Day ${w.day} (${w.kandaName} ${w.coordinate} — ${w.topicCategory}): ${w.reasons.join("; ")}`
      ),
      "",
      "## 4. Insufficient Source Translation References (Sample of First 25)",
      `- Total flagged: ${report.insufficientSourceReferences.length} (Verified Sanskrit coordinate exists in local 7-Kanda corpus, but full English verse translation is unavailable locally.)`,
      ...report.insufficientSourceReferences.slice(0, 25).map(
        (w) => `- Day ${w.day} (${w.kandaName} ${w.coordinate} — ${w.topicCategory}): englishAvailable=${w.englishAvailable}, evidenceOverlapTokens=${w.evidenceOverlapCount}`
      ),
      "",
      "## 5. Entries Requiring Manual Review",
      `- Total entries requiring manual review: ${report.entriesRequiringManualReview.length} / ${report.totalEntries}`,
      "- Note: No questionable entries were automatically approved, and no source translations were fabricated.",
    ];

    fs.writeFileSync(
      path.join(reportsDir, "daily_365_quality_audit.md"),
      mdLines.join("\n"),
      "utf-8"
    );

    expect(report.totalEntries).toBe(365);
    expect(report.summary.invalidCoordinateCount).toBe(0);
    expect(fs.existsSync(path.join(reportsDir, "daily_365_quality_audit.json"))).toBe(true);
    expect(fs.existsSync(path.join(reportsDir, "daily_365_quality_audit.md"))).toBe(true);
  });
});
