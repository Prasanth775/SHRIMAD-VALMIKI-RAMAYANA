import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  getVerifiedDailyEntries,
  getDailyInspirationByDate,
} from "../lib/daily/daily-inspiration";
import { run365UniquenessAudit } from "../lib/daily/uniqueness-audit";
import { run365QualityAudit } from "../lib/daily/quality-audit";

describe("Phase 4 — Nitya Prerana Release Blocker Resolution & Final Audit", () => {
  it("verifies Day 148 blocker is resolved, zero rejected entries remain, and writes Phase 4 release audit reports", () => {
    const entries = getVerifiedDailyEntries();
    expect(entries).toHaveLength(365);

    const uniquenessReport = run365UniquenessAudit(entries);
    const qualityReport = run365QualityAudit(entries);

    // Verify no Friendship entry is mismatched to Parashurama confrontation (EVT_BALA_076)
    const friendshipEntries = entries.filter(
      (e) => e.topicCategory === "Friendship and choosing good companions"
    );
    expect(friendshipEntries.length).toBe(15);
    for (const fe of friendshipEntries) {
      expect(fe.matchedIncidentId).not.toBe("EVT_BALA_076");
    }

    // Verify Joy shared multiplies; envy divides. (former Day 148) is validly matched
    const envyEntry = entries.find((e) => e.dailyWisdom === "Joy shared multiplies; envy divides.");
    expect(envyEntry).toBeDefined();
    expect(envyEntry?.matchedIncidentId).not.toBe("EVT_BALA_076");

    // Verify 0 REJECTED entries and 365 unique coordinates
    expect(qualityReport.summary.rejectedCount).toBe(0);
    expect(uniquenessReport.passed).toBe(true);

    // Leap year check
    const leapSet = new Set([
      getDailyInspirationByDate("2024-02-28"),
      getDailyInspirationByDate("2024-02-29"),
      getDailyInspirationByDate("2024-03-01"),
    ].map((x) => `${x.kandaNumber}.${x.sargaNumber}.${x.shlokaNumber}`));
    expect(leapSet.size).toBe(3);

    const shlokaEnAvail = entries.filter((e) => e.englishAvailable).length;
    const shlokaTeAvail = entries.filter((e) => e.teluguAvailable).length;

    const releaseAudit = {
      generatedAt: new Date().toISOString(),
      totalEntries: entries.length,
      counts: {
        automatedVerified: qualityReport.summary.verifiedCount,
        needsReview: qualityReport.summary.needsReviewCount,
        rejected: qualityReport.summary.rejectedCount,
        shlokaEnglishTranslationAvailable: shlokaEnAvail,
        shlokaEnglishTranslationUnavailable: entries.length - shlokaEnAvail,
        shlokaTeluguTranslationAvailable: shlokaTeAvail,
        shlokaTeluguTranslationUnavailable: entries.length - shlokaTeAvail,
      },
      formerBlockerVerification: {
        wisdom: envyEntry?.dailyWisdom,
        newCoordinate: `${envyEntry?.kandaNumber}.${envyEntry?.sargaNumber}.${envyEntry?.shlokaNumber}`,
        newMatchedIncidentId: envyEntry?.matchedIncidentId,
        groundingEvidence: envyEntry?.groundingEvidence,
        allFriendshipIncidents: friendshipEntries.map((fe) => ({
          coordinate: `${fe.kandaNumber}.${fe.sargaNumber}.${fe.shlokaNumber}`,
          matchedIncidentId: fe.matchedIncidentId,
        })),
      },
      needsReviewEntries: qualityReport.needsReviewEntries,
      rejectedEntries: qualityReport.rejectedEntries,
      uniqueness: {
        uniqueCoordinates: uniquenessReport.uniqueCoordinates,
        exactDuplicateLessons: uniquenessReport.exactDuplicateLessons,
        nearDuplicateLessonPairs: uniquenessReport.nearDuplicateLessonPairs.length,
        exactDuplicateWisdoms: uniquenessReport.exactDuplicateWisdoms,
        nearDuplicateWisdomPairs: uniquenessReport.nearDuplicateWisdomPairs.length,
        maxLessonSimilarity: uniquenessReport.maxLessonSimilarity,
        maxWisdomSimilarity: uniquenessReport.maxWisdomSimilarity,
      },
      humanScholarReviewStatus: "NOT_HUMAN_SCHOLAR_REVIEWED",
    };

    const reportsDir = path.resolve(process.cwd(), "reports");
    fs.writeFileSync(
      path.join(reportsDir, "phase4_nitya_prerana_release_audit.json"),
      JSON.stringify(releaseAudit, null, 2),
      "utf-8"
    );

    const mdLines = [
      "# Phase 4 — Ramayana Nitya Prerana Release Audit Report",
      "",
      `Generated: ${releaseAudit.generatedAt}`,
      "",
      "## 1. Exact Status & Translation Coverage Counts",
      `- Total Entries: ${releaseAudit.totalEntries}`,
      `- Automated Incident-Level VERIFIED: ${releaseAudit.counts.automatedVerified}`,
      `- Automated NEEDS REVIEW: ${releaseAudit.counts.needsReview}`,
      `- Automated REJECTED: ${releaseAudit.counts.rejected}`,
      `- Individual Shloka English Translation Available: ${releaseAudit.counts.shlokaEnglishTranslationAvailable} / ${releaseAudit.totalEntries}`,
      `- Individual Shloka English Translation Unavailable: ${releaseAudit.counts.shlokaEnglishTranslationUnavailable} / ${releaseAudit.totalEntries}`,
      `- Individual Shloka Telugu Translation Available: ${releaseAudit.counts.shlokaTeluguTranslationAvailable} / ${releaseAudit.totalEntries}`,
      `- Human Scholarly Review: ${releaseAudit.humanScholarReviewStatus}`,
      "",
      "## 2. Former Day 148 Blocker Verification",
      `- Entry: "${releaseAudit.formerBlockerVerification.wisdom}"`,
      `- Reassigned Coordinate: \`${releaseAudit.formerBlockerVerification.newCoordinate}\``,
      `- Reassigned Incident: \`${releaseAudit.formerBlockerVerification.newMatchedIncidentId}\``,
      `- Grounding Evidence: ${releaseAudit.formerBlockerVerification.groundingEvidence}`,
      "",
      "## 3. Remaining NEEDS REVIEW Entries",
      ...releaseAudit.needsReviewEntries.map(
        (n) => `- Day ${n.day} (${n.kandaName} ${n.coordinate} — ${n.topicCategory}): ${n.matchedIncidentId} | ${n.reasons.join("; ")}`
      ),
      "",
      "## 4. Uniqueness & Leap-Year Summary",
      `- Unique Coordinates: ${releaseAudit.uniqueness.uniqueCoordinates} / 365`,
      `- Exact Duplicate Lessons: ${releaseAudit.uniqueness.exactDuplicateLessons} | Near-Duplicate Lesson Pairs: ${releaseAudit.uniqueness.nearDuplicateLessonPairs} (max Jaccard: ${releaseAudit.uniqueness.maxLessonSimilarity})`,
      `- Exact Duplicate Wisdoms: ${releaseAudit.uniqueness.exactDuplicateWisdoms} | Near-Duplicate Wisdom Pairs: ${releaseAudit.uniqueness.nearDuplicateWisdomPairs} (max Jaccard: ${releaseAudit.uniqueness.maxWisdomSimilarity})`,
      `- Leap-Year 2024 (Feb 28, Feb 29, Mar 1) Distinct Coordinates: 3 / 3`,
    ];

    fs.writeFileSync(
      path.join(reportsDir, "phase4_nitya_prerana_release_audit.md"),
      mdLines.join("\n"),
      "utf-8"
    );
  });
});
