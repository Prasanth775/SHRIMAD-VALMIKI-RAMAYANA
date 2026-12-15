import { describe, it, expect, beforeEach, afterEach } from "vitest";
import crypto from "node:crypto";
import {
  getVerifiedDailyEntries,
  getDailyInspirationByDate,
  shiftDateKey,
} from "../lib/daily/daily-inspiration";
import {
  buildShareText,
  renderInspirationCardToPng,
  resolveExportCardContent,
} from "../lib/daily/daily-share";
import daily365LifeLessonsTe from "../data/translations/daily_365_life_lessons_te.json";

function installCanvasMock() {
  const drawnTexts: string[] = [];
  let currentFont = "";
  const ctxMock = {
    set font(val: string) {
      currentFont = val;
    },
    get font() {
      return currentFont;
    },
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    textAlign: "left" as CanvasTextAlign,
    createLinearGradient: () => ({ addColorStop: () => {} }),
    fillRect: () => {},
    strokeRect: () => {},
    measureText: (text: string) => ({ width: text.length * 10 }),
    fillText: (text: string) => {
      drawnTexts.push(text);
    },
  };

  (globalThis as unknown as { document: unknown }).document = {
    createElement: (tag: string) => {
      if (tag === "canvas") {
        return {
          width: 1200,
          height: 1000,
          getContext: () => ctxMock,
          toDataURL: () => "data:image/png;base64,MOCK_PNG",
        };
      }
      return {};
    },
  };

  return drawnTexts;
}

describe("365-Day Ramayana Nitya Prerana Telugu Life Lesson System", () => {
  const originalDocument = (globalThis as unknown as { document?: unknown }).document;

  beforeEach(() => {
    installCanvasMock();
  });

  afterEach(() => {
    if (originalDocument === undefined) {
      delete (globalThis as unknown as { document?: unknown }).document;
    } else {
      (globalThis as unknown as { document?: unknown }).document = originalDocument;
    }
  });

  it("audits all 365 daily entries and confirms 365/365 approved Telugu translations with valid sourceHash and zero duplicates", () => {
    const entries = getVerifiedDailyEntries();
    expect(entries.length).toBe(365);

    const datasetEntries = (daily365LifeLessonsTe as {
      totalEntries: number;
      approvedCount: number;
      pendingReviewCount: number;
      missingCount: number;
      entries: Record<
        string,
        {
          entryId: string;
          enLifeLesson: string;
          teLifeLesson: string;
          sourceHash: string;
          reviewStatus: string;
        }
      >;
    }).entries;

    expect(daily365LifeLessonsTe.totalEntries).toBe(365);
    expect(daily365LifeLessonsTe.approvedCount).toBe(365);
    expect(daily365LifeLessonsTe.pendingReviewCount).toBe(0);
    expect(daily365LifeLessonsTe.missingCount).toBe(0);

    const seenEnglish = new Set<string>();
    const seenTelugu = new Set<string>();

    for (const entry of entries) {
      expect(entry.practicalApplication.trim().length).toBeGreaterThan(20);
      expect(seenEnglish.has(entry.practicalApplication)).toBe(false);
      seenEnglish.add(entry.practicalApplication);

      const rec = datasetEntries[entry.id];
      expect(rec).toBeDefined();
      expect(rec.reviewStatus).toBe("approved");
      expect(rec.enLifeLesson).toBe(entry.practicalApplication);

      const expectedHash = crypto
        .createHash("sha256")
        .update(entry.practicalApplication, "utf8")
        .digest("hex");
      expect(rec.sourceHash).toBe(expectedHash);

      // Must contain Telugu Unicode characters, no English sentence leakage, no Kanda/Sarga/Shloka references, and no literal calques
      expect(/[\u0C00-\u0C7F]/.test(rec.teLifeLesson)).toBe(true);
      expect(/[A-Za-z]{4,}\s+[A-Za-z]{4,}/.test(rec.teLifeLesson)).toBe(false);
      expect(/(కాండ|సర్గ|శ్లోక|Kanda|Sarga|Shloka|\d+\.\d+)/i.test(rec.teLifeLesson)).toBe(false);
      expect(rec.teLifeLesson).not.toContain("ఆరు అంగుళాల తెర");
      expect(seenTelugu.has(rec.teLifeLesson)).toBe(false);
      seenTelugu.add(rec.teLifeLesson);

      // Must be wired onto entry.teluguGuidance.practicalApplication
      expect(entry.teluguGuidance?.practicalApplication).toBe(rec.teLifeLesson);
    }

    expect(seenEnglish.size).toBe(365);
    expect(seenTelugu.size).toBe(365);
  });

  it("maps all 365 calendar days of 2026 deterministically to unique Telugu Life Lessons without missing or stale data", () => {
    const seenIds = new Set<string>();
    const seenTe = new Set<string>();

    for (let i = 0; i < 365; i++) {
      const dateKey = shiftDateKey("2026-01-01", i);
      const entry = getDailyInspirationByDate(dateKey);
      expect(seenIds.has(entry.id)).toBe(false);
      seenIds.add(entry.id);

      const teLesson = entry.teluguGuidance?.practicalApplication || "";
      expect(teLesson.length).toBeGreaterThan(20);
      expect(/[\u0C00-\u0C7F]/.test(teLesson)).toBe(true);
      expect(seenTe.has(teLesson)).toBe(false);
      seenTe.add(teLesson);
    }

    expect(seenIds.size).toBe(365);
    expect(seenTe.size).toBe(365);
  });

  it("verifies December 13, 2026 (Kishkindha Kanda 34.1) displays its exact Telugu Life Lesson in card, Share, and PNG", () => {
    const dec13 = getDailyInspirationByDate("2026-12-13");
    expect(dec13.id).toBe("VR-4-34-1");
    expect(dec13.kandaNumber).toBe(4);
    expect(dec13.sargaNumber).toBe(34);
    expect(dec13.shlokaNumber).toBe(1);

    const teResolved = resolveExportCardContent(dec13, { language: "te" });
    expect(teResolved.practicalHeading).toBe("నేటి జీవిత పాఠం");
    expect(teResolved.practicalAvailable).toBe(true);
    expect(teResolved.practicalApplication).toContain("తార వివేకంతో");
    expect(teResolved.practicalApplication).not.toContain("ఆరు అంగుళాల తెర");
    expect(teResolved.practicalApplication).not.toContain("కిష్కింధకాండ");
    expect(teResolved.practicalApplication).not.toContain(dec13.practicalApplication);

    const teShare = buildShareText(dec13, { language: "te" });
    expect(teShare).toContain("🌿 నేటి జీవిత పాఠం:");
    expect(teShare).toContain("తార వివేకంతో");

    const drawn = installCanvasMock();
    renderInspirationCardToPng(dec13, { language: "te" });
    const pngText = drawn.join("\n");
    expect(pngText).toContain("నేటి జీవిత పాఠం");
    expect(pngText).toContain("తార వివేకంతో");
    expect(pngText).not.toContain(dec13.practicalApplication);
  });

  it("supports clean English -> Telugu -> English switching and date changes without stale bleed across multiple dates", () => {
    for (const dateKey of ["2026-01-01", "2026-06-15", "2026-12-13", "2026-12-14"]) {
      const entry = getDailyInspirationByDate(dateKey);

      const enOut = resolveExportCardContent(entry, { language: "en" });
      expect(enOut.practicalHeading).toBe("TODAY'S LIFE LESSON");
      expect(enOut.practicalApplication).toBe(entry.practicalApplication);

      const teOut = resolveExportCardContent(entry, { language: "te" });
      expect(teOut.practicalHeading).toBe("నేటి జీవిత పాఠం");
      expect(teOut.practicalAvailable).toBe(true);
      expect(teOut.practicalApplication).toBe(entry.teluguGuidance?.practicalApplication);
      expect(teOut.practicalApplication).not.toBe(entry.practicalApplication);

      const enAgain = resolveExportCardContent(entry, { language: "en" });
      expect(enAgain.practicalApplication).toBe(entry.practicalApplication);
    }

    const d13 = getDailyInspirationByDate("2026-12-13");
    const d14 = getDailyInspirationByDate("2026-12-14");
    expect(d13.teluguGuidance?.practicalApplication).not.toBe(
      d14.teluguGuidance?.practicalApplication
    );
  });
});
