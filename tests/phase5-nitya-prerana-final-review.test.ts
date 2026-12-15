import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getVerifiedDailyEntries } from "../lib/daily/daily-inspiration";
import { run365UniquenessAudit } from "../lib/daily/uniqueness-audit";
import { run365QualityAudit } from "../lib/daily/quality-audit";
import { getVerifiedIncidentLayer } from "../lib/phase2/incident-understanding";

describe("Phase 5 — Final Review of the Last 2 Nitya Prerana Entries (Days 229 & 246)", () => {
  it("inspects Days 229 and 246 against local Sanskrit, matched incidents, and writes Phase 5 final review reports", () => {
    const entries = getVerifiedDailyEntries();
    expect(entries).toHaveLength(365);

    const uniquenessReport = run365UniquenessAudit(entries);
    const qualityReport = run365QualityAudit(entries);
    const incidentMap = new Map(
      getVerifiedIncidentLayer().map((r) => [r.incidentId, r])
    );

    expect(uniquenessReport.passed).toBe(true);
    expect(qualityReport.summary.rejectedCount).toBe(0);

    const allAuditEntries = [
      ...qualityReport.verifiedEntries,
      ...qualityReport.needsReviewEntries,
      ...qualityReport.rejectedEntries,
    ];
    const targetAuditItems = [229, 246]
      .map((d) => allAuditEntries.find((x) => x.day === d))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
    expect(targetAuditItems).toHaveLength(2);

    const targetReviews = targetAuditItems.map((item) => {
      const entry = entries[item.day - 1];
      const inc = item.matchedIncidentId ? incidentMap.get(item.matchedIncidentId) : undefined;
      expect(inc).toBeDefined();
      expect(entry.originalSanskrit.trim().length).toBeGreaterThan(0);
      expect(entry.englishAvailable).toBe(false);
      expect(entry.englishTranslation).toBe("Translation Unavailable");
      expect(entry.teluguAvailable).toBe(false);
      expect(entry.teluguTranslation).toBe("Translation Unavailable");

      return {
        day: item.day,
        topicCategory: entry.topicCategory,
        coordinate: item.coordinate,
        kandaName: entry.kandaName,
        sargaNumber: entry.sargaNumber,
        shlokaNumber: entry.shlokaNumber,
        originalSanskrit: entry.originalSanskrit,
        transliteration: entry.transliteration,
        englishShlokaTranslation: entry.englishTranslation,
        teluguShlokaTranslation: entry.teluguTranslation,
        matchedIncidentId: item.matchedIncidentId,
        incidentTitleOrSituation: inc?.actualSituation || "",
        incidentBackgroundContext: inc?.backgroundContext || "",
        incidentCompleteStory: inc?.completeStory || "",
        incidentCharacterActions: inc?.characterActions || [],
        incidentDecisions: inc?.decisions || [],
        incidentScripturalPrinciples: inc?.valuesOrPrinciples || [],
        lifeLesson: entry.practicalApplication,
        dailyWisdom: entry.dailyWisdom,
        automatedAuditStatus: item.status,
        automatedAuditReasons: item.reasons,
        phase5ReviewConclusion:
          item.day === 229
            ? "NEEDS_REVIEW_SPECIFIC_LESSON_MISMATCH"
            : "NEEDS_REVIEW_PARTIAL_INCIDENT_SUPPORT_SHLOKA_TRANSLATION_UNAVAILABLE",
        phase5Notes:
          item.day === 229
            ? "Broad topicCategory ('Career struggles and unemployment') matched EVT_SUNDARA_013, but the specific Life Lesson ('Do office politics tempt you to gossip and take sides?... refuse to repeat unverified rumors') and Daily Wisdom ('Reputation for fairness outlasts every temporary faction') are about avoiding gossip/office politics rather than overcoming despair. Shloka 5.13.24 depicts Hanuman's despair monologue and has no local English/Telugu translation ('Translation Unavailable'). Retained as NEEDS REVIEW."
            : "Incident EVT_BALA_022 (Bala Kanda Sarga 22) supports mental/physical discipline and stamina under mentor guidance, partially aligning with anti-laziness/time management, but shloka 1.22.17 specifically promises freedom from hunger/thirst during Bala/Atibala recitation and has no local English/Telugu translation ('Translation Unavailable'). Retained as NEEDS REVIEW.",
        humanScholarReviewStatus: "NOT_HUMAN_SCHOLAR_REVIEWED",
      };
    });

    const shlokaEnAvail = entries.filter((e) => e.englishAvailable).length;
    const shlokaTeAvail = entries.filter((e) => e.teluguAvailable).length;

    const finalReview = {
      generatedAt: new Date().toISOString(),
      totalEntries: entries.length,
      automatedAuditCounts: {
        verified: qualityReport.summary.verifiedCount,
        needsReview: qualityReport.summary.needsReviewCount,
        rejected: qualityReport.summary.rejectedCount,
      },
      shlokaTranslationCoverage: {
        englishAvailable: shlokaEnAvail,
        englishUnavailable: entries.length - shlokaEnAvail,
        teluguAvailable: shlokaTeAvail,
        teluguUnavailable: entries.length - shlokaTeAvail,
      },
      reviewedEntries: targetReviews,
      uniquenessAuditPassed: uniquenessReport.passed,
      humanScholarReviewStatus: "NOT_HUMAN_SCHOLAR_REVIEWED",
      decision: {
        automatedIncidentLevelSupport: "363 / 365 automated VERIFIED at incident level; 2 retained as NEEDS REVIEW (Day 229 specific lesson mismatch on office gossip vs despair; Day 246 partial discipline support with translation unavailable); 0 REJECTED",
        scholarlyAndVerseTranslationStatus:
          "314 / 365 individual shlokas lack local English/Telugu verse translations ('Translation Unavailable') and 0 / 365 have independent Sanskrit-scholar human review.",
      },
    };

    const reportsDir = path.resolve(process.cwd(), "reports");
    fs.writeFileSync(
      path.join(reportsDir, "phase5_nitya_prerana_final_review.json"),
      JSON.stringify(finalReview, null, 2),
      "utf-8"
    );

    const mdLines = [
      "# Phase 5 — Final Review of the Last 2 Nitya Prerana Entries",
      "",
      `Generated: ${finalReview.generatedAt}`,
      "",
      "## 1. Automated 365-Entry Audit Summary (Unmodified Thresholds)",
      `- Total Entries: ${finalReview.totalEntries}`,
      `- Automated Audit — VERIFIED: ${finalReview.automatedAuditCounts.verified}`,
      `- Automated Audit — NEEDS REVIEW: ${finalReview.automatedAuditCounts.needsReview} (Days 229, 246)`,
      `- Automated Audit — REJECTED: ${finalReview.automatedAuditCounts.rejected}`,
      `- Individual Shloka English Translation Available: ${finalReview.shlokaTranslationCoverage.englishAvailable} / ${finalReview.totalEntries}`,
      `- Individual Shloka English Translation Unavailable: ${finalReview.shlokaTranslationCoverage.englishUnavailable} / ${finalReview.totalEntries}`,
      `- Human Scholarly Review: ${finalReview.humanScholarReviewStatus}`,
      "",
      "## 2. Detailed Review of Days 229 and 246",
      ...targetReviews.flatMap((r) => [
        `### Day ${r.day} — ${r.topicCategory} (${r.kandaName} ${r.coordinate})`,
        `- **Matched Incident:** \`${r.matchedIncidentId}\` — ${r.incidentTitleOrSituation}`,
        `- **Original Sanskrit:** ${r.originalSanskrit}`,
        `- **Shloka English / Telugu Translation:** ${r.englishShlokaTranslation} / ${r.teluguShlokaTranslation}`,
        `- **Life Lesson:** ${r.lifeLesson}`,
        `- **Daily Wisdom:** ${r.dailyWisdom}`,
        `- **Automated Audit Status:** \`${r.automatedAuditStatus}\` (${r.automatedAuditReasons.join("; ")})`,
        `- **Phase 5 Review Conclusion:** \`${r.phase5ReviewConclusion}\``,
        `- **Evidence & Distinction:** ${r.phase5Notes}`,
        "",
      ]),
      "## 3. Final Distinction",
      `- **Automated Incident-Level Support:** ${finalReview.decision.automatedIncidentLevelSupport}`,
      `- **Verse Translation & Scholarly Review:** ${finalReview.decision.scholarlyAndVerseTranslationStatus}`,
    ];

    fs.writeFileSync(
      path.join(reportsDir, "phase5_nitya_prerana_final_review.md"),
      mdLines.join("\n"),
      "utf-8"
    );
  });
});
