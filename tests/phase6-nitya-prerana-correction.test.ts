import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getVerifiedDailyEntries } from "../lib/daily/daily-inspiration";
import { run365UniquenessAudit } from "../lib/daily/uniqueness-audit";
import { run365QualityAudit } from "../lib/daily/quality-audit";

describe("Phase 6 — Correct the Last Two Ramayana Nitya Prerana Content Mismatches", () => {
  it("verifies both corrected entries, uniqueness, translation integrity, and writes Phase 6 reports", () => {
    const entries = getVerifiedDailyEntries();
    expect(entries).toHaveLength(365);

    const uniquenessReport = run365UniquenessAudit(entries);
    const qualityReport = run365QualityAudit(entries);

    expect(uniquenessReport.passed).toBe(true);
    expect(qualityReport.summary.rejectedCount).toBe(0);

    const entryA = entries.find(
      (e) => e.dailyWisdom === "Discouragement ends the journey only if you stop searching for the next open path."
    );
    const entryB = entries.find(
      (e) => e.dailyWisdom === "Foundational training and healthy stamina carry you through trials that defeat hurried effort."
    );

    expect(entryA).toBeDefined();
    expect(entryB).toBeDefined();

    const dayA = entries.indexOf(entryA!) + 1;
    const dayB = entries.indexOf(entryB!) + 1;

    const auditEntryA =
      qualityReport.verifiedEntries.find((v) => v.day === dayA) ||
      qualityReport.needsReviewEntries.find((v) => v.day === dayA);
    const auditEntryB =
      qualityReport.verifiedEntries.find((v) => v.day === dayB) ||
      qualityReport.needsReviewEntries.find((v) => v.day === dayB);

    if (!entryA!.englishAvailable) {
      expect(entryA!.englishTranslation).toBe("Translation Unavailable");
    }
    if (!entryB!.englishAvailable) {
      expect(entryB!.englishTranslation).toBe("Translation Unavailable");
    }

    const shlokaEnAvail = entries.filter((e) => e.englishAvailable).length;

    const report = {
      generatedAt: new Date().toISOString(),
      totalEntries: entries.length,
      counts: {
        automatedVerified: qualityReport.summary.verifiedCount,
        needsReview: qualityReport.summary.needsReviewCount,
        rejected: qualityReport.summary.rejectedCount,
        shlokaEnglishTranslationAvailable: shlokaEnAvail,
        shlokaEnglishTranslationUnavailable: entries.length - shlokaEnAvail,
      },
      corrections: [
        {
          label: "Former Day 229 (dataset index 227)",
          currentDayAfterOrdering: dayA,
          before: {
            topicCategory: "Career struggles and unemployment",
            coordinate: "5.13.24",
            incidentId: "EVT_SUNDARA_013",
            dailyWisdom: "Reputation for fairness outlasts every temporary faction.",
            lifeLessonSummary: "Office politics, gossip, and avoiding rumors.",
          },
          after: {
            topicCategory: entryA!.topicCategory,
            coordinate: `${entryA!.kandaNumber}.${entryA!.sargaNumber}.${entryA!.shlokaNumber}`,
            incidentId: entryA!.matchedIncidentId,
            dailyWisdom: entryA!.dailyWisdom,
            lifeLesson: entryA!.practicalApplication,
            englishShlokaAvailable: entryA!.englishAvailable,
            englishShlokaTranslation: entryA!.englishTranslation,
            groundingEvidence: entryA!.groundingEvidence,
            auditStatus: auditEntryA?.status || entryA!.sourceGroundingStatus,
          },
        },
        {
          label: "Former Day 246 (dataset index 231)",
          currentDayAfterOrdering: dayB,
          before: {
            topicCategory: "Laziness, procrastination and time management",
            coordinate: "1.22.17",
            incidentId: "EVT_BALA_022",
            dailyWisdom: "Hours wasted casually can never be bought back at any price.",
            lifeLessonSummary: "Audit wasted hours and reclaim time as irreplaceable capital.",
          },
          after: {
            topicCategory: entryB!.topicCategory,
            coordinate: `${entryB!.kandaNumber}.${entryB!.sargaNumber}.${entryB!.shlokaNumber}`,
            incidentId: entryB!.matchedIncidentId,
            dailyWisdom: entryB!.dailyWisdom,
            lifeLesson: entryB!.practicalApplication,
            englishShlokaAvailable: entryB!.englishAvailable,
            englishShlokaTranslation: entryB!.englishTranslation,
            groundingEvidence: entryB!.groundingEvidence,
            auditStatus: auditEntryB?.status || entryB!.sourceGroundingStatus,
          },
        },
      ],
      remainingNeedsReview: qualityReport.needsReviewEntries,
      uniqueness: {
        uniqueCoordinates: uniquenessReport.uniqueCoordinates,
        exactDuplicateLessons: uniquenessReport.exactDuplicateLessons,
        nearDuplicateLessonPairs: uniquenessReport.nearDuplicateLessonPairs.length,
        exactDuplicateWisdoms: uniquenessReport.exactDuplicateWisdoms,
        nearDuplicateWisdomPairs: uniquenessReport.nearDuplicateWisdomPairs.length,
        maxLessonSimilarity: uniquenessReport.maxLessonSimilarity,
        maxWisdomSimilarity: uniquenessReport.maxWisdomSimilarity,
        passed: uniquenessReport.passed,
      },
      humanScholarReviewStatus: "NOT_HUMAN_SCHOLAR_REVIEWED",
    };

    const reportsDir = path.resolve(process.cwd(), "reports");
    fs.writeFileSync(
      path.join(reportsDir, "phase6_nitya_prerana_correction.json"),
      JSON.stringify(report, null, 2),
      "utf-8"
    );

    const mdLines = [
      "# Phase 6 — Ramayana Nitya Prerana Correction Report",
      "",
      `Generated: ${report.generatedAt}`,
      "",
      "## 1. Updated 365-Entry Audit Counts",
      `- Total Entries: ${report.totalEntries}`,
      `- Automated Incident-Level VERIFIED: ${report.counts.automatedVerified}`,
      `- Automated NEEDS REVIEW: ${report.counts.needsReview}`,
      `- Automated REJECTED: ${report.counts.rejected}`,
      `- Individual Shloka English Translation Available: ${report.counts.shlokaEnglishTranslationAvailable} / ${report.totalEntries}`,
      `- Individual Shloka English Translation Unavailable: ${report.counts.shlokaEnglishTranslationUnavailable} / ${report.totalEntries}`,
      `- Human Scholarly Review: ${report.humanScholarReviewStatus}`,
      "",
      "## 2. Corrections Applied (Before / After)",
      ...report.corrections.flatMap((c) => [
        `### ${c.label} (Day ${c.currentDayAfterOrdering})`,
        `- **Before:** Incident \`${c.before.incidentId}\` (\`${c.before.coordinate}\`) | Topic: *${c.before.topicCategory}* | Wisdom: "${c.before.dailyWisdom}" | Summary: ${c.before.lifeLessonSummary}`,
        `- **After:** Incident \`${c.after.incidentId}\` (\`${c.after.coordinate}\`) | Topic: *${c.after.topicCategory}* | Status: \`${c.after.auditStatus}\``,
        `- **After Daily Wisdom:** "${c.after.dailyWisdom}"`,
        `- **After Life Lesson:** ${c.after.lifeLesson}`,
        `- **Shloka Translation Status:** ${c.after.englishShlokaTranslation} (englishAvailable=${c.after.englishShlokaAvailable})`,
        `- **Source Evidence:** ${c.after.groundingEvidence}`,
        "",
      ]),
      "## 3. Remaining NEEDS REVIEW Entries",
      ...(report.remainingNeedsReview.length === 0
        ? ["- None."]
        : report.remainingNeedsReview.map(
            (n) => `- Day ${n.day} (${n.kandaName} ${n.coordinate} — ${n.topicCategory}): ${n.matchedIncidentId} | ${n.reasons.join("; ")}`
          )),
      "",
      "## 4. Uniqueness Verification",
      `- Unique Coordinates: ${report.uniqueness.uniqueCoordinates} / 365`,
      `- Exact Duplicate Lessons: ${report.uniqueness.exactDuplicateLessons} | Near-Duplicate Lesson Pairs: ${report.uniqueness.nearDuplicateLessonPairs} (max Jaccard: ${report.uniqueness.maxLessonSimilarity})`,
      `- Exact Duplicate Wisdoms: ${report.uniqueness.exactDuplicateWisdoms} | Near-Duplicate Wisdom Pairs: ${report.uniqueness.nearDuplicateWisdomPairs} (max Jaccard: ${report.uniqueness.maxWisdomSimilarity})`,
      `- Uniqueness Passed: ${report.uniqueness.passed}`,
    ];

    fs.writeFileSync(
      path.join(reportsDir, "phase6_nitya_prerana_correction.md"),
      mdLines.join("\n"),
      "utf-8"
    );
  });
});
