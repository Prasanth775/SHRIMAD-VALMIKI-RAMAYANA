import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getDailyInspirationByDate } from "../lib/daily/daily-inspiration";
import {
  buildShareText,
  renderInspirationCardToPng,
  resolveExportCardContent,
} from "../lib/daily/daily-share";
import { translateSingleShlokaOnDemand } from "../lib/translation/hybrid-translator";
import type { HybridTranslationRecord, HybridTranslationStatus } from "../lib/translation/shloka-cache";

function makeRecord(
  coordinate: string,
  targetLanguage: "en" | "te",
  status: HybridTranslationStatus,
  translationText: string
): HybridTranslationRecord {
  const [k, s, v] = coordinate.split(".").map(Number);
  return {
    kanda: "Kishkindha Kanda",
    kandaNumber: k,
    sarga: s,
    shloka: v,
    coordinate,
    originalSanskrit: "",
    sourceHash: "test-hash",
    targetLanguage,
    translationText,
    provider: "local-test",
    providerVersion: "1.0.0",
    status,
    generatedAt: "2026-12-13T00:00:00.000Z",
    reviewInfo: {
      requiresHumanReview: status !== "approved",
      note: "",
    },
  };
}

interface RecordedCanvas {
  drawnTexts: string[];
  fontsUsed: string[];
  dataUrl: string;
}

function installCanvasMock(): RecordedCanvas {
  const recorded: RecordedCanvas = {
    drawnTexts: [],
    fontsUsed: [],
    dataUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  };

  let currentFont = "";
  const ctxMock = {
    set font(val: string) {
      currentFont = val;
      recorded.fontsUsed.push(val);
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
      recorded.drawnTexts.push(text);
    },
  };

  (globalThis as unknown as { document: unknown }).document = {
    createElement: (tag: string) => {
      if (tag === "canvas") {
        return {
          width: 1200,
          height: 1000,
          getContext: () => ctxMock,
          toDataURL: (type: string) => {
            expect(type).toBe("image/png");
            return recorded.dataUrl;
          },
        };
      }
      return {};
    },
  };

  return recorded;
}

describe("Daily Inspiration Share & PNG Download Telugu Sync", () => {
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

  it("verifies December 13, 2026 (2026-12-13) maps to Kishkindha Kanda, Sarga 34, Shloka 1", () => {
    const entry = getDailyInspirationByDate("2026-12-13");
    expect(entry.kandaNumber).toBe(4);
    expect(entry.sargaNumber).toBe(34);
    expect(entry.shlokaNumber).toBe(1);
    expect(entry.referenceLabel.toUpperCase()).toContain("KISHKINDHA");
    expect(entry.referenceLabel).toContain("34");
    expect(entry.referenceLabel).toContain("1");
  });

  it("exports English Share and English PNG when English is selected, and Telugu Share and Telugu PNG when Telugu is selected for 2026-12-13", async () => {
    const entry = getDailyInspirationByDate("2026-12-13");
    const coord = `${entry.kandaNumber}.${entry.sargaNumber}.${entry.shlokaNumber}`;

    const enResult = await translateSingleShlokaOnDemand({
      kanda: entry.kandaNumber,
      sarga: entry.sargaNumber,
      shloka: entry.shlokaNumber,
      targetLang: "en",
    });
    const teResult = await translateSingleShlokaOnDemand({
      kanda: entry.kandaNumber,
      sarga: entry.sargaNumber,
      shloka: entry.shlokaNumber,
      targetLang: "te",
    });

    expect(enResult.ok).toBe(true);
    expect(teResult.ok).toBe(true);
    expect(enResult.record?.coordinate).toBe(coord);
    expect(teResult.record?.coordinate).toBe(coord);

    // 1. Select English -> Share
    const enShare = buildShareText(entry, {
      language: "en",
      syncedTranslation: enResult.record,
      syncedTranslationText: enResult.record?.translationText,
    });
    expect(enShare).toContain("📖 English Translation:");
    expect(enShare).toContain("🌿 TODAY'S LIFE LESSON:");
    expect(enShare).toContain(entry.practicalApplication);
    expect(enShare).toContain(entry.originalSanskrit);

    // 2. Select Telugu -> Share
    const teShare = buildShareText(entry, {
      language: "te",
      syncedTranslation: teResult.record,
      syncedTranslationText: teResult.record?.translationText,
    });
    expect(teShare).toContain("📖 తెలుగు అనువాదం");
    expect(teShare).toContain("🌿 నేటి జీవిత పాఠం:");
    expect(teShare).not.toContain("📖 English Translation:");
    expect(teShare).not.toContain("TODAY'S LIFE LESSON");
    expect(teShare).not.toContain(entry.practicalApplication);
    expect(teShare).toContain(entry.originalSanskrit);
    expect(teShare).toContain(entry.transliteration);
    if (teResult.record && teResult.record.status !== "unavailable") {
      expect(teShare).toContain(teResult.record.translationText);
    } else {
      expect(teShare).toContain("తెలుగు అనువాదం అందుబాటులో లేదు.");
    }

    // 3. Select Telugu -> Download PNG (inspect actual canvas fillText output)
    const teCanvas = installCanvasMock();
    const tePng = renderInspirationCardToPng(entry, {
      language: "te",
      syncedTranslation: teResult.record,
      syncedTranslationText: teResult.record?.translationText,
    });
    expect(tePng.startsWith("data:image/png;base64,")).toBe(true);

    const teDrawn = teCanvas.drawnTexts.join("\n");
    expect(teDrawn).toContain("రామాయణ నిత్య ప్రేరణ");
    expect(teDrawn).toContain(entry.displayDate);
    expect(teDrawn).toContain(entry.referenceLabel);
    expect(teDrawn).toContain("తెలుగు అనువాదం");
    expect(teDrawn).toContain("నేటి జీవిత పాఠం");
    expect(teDrawn).not.toContain("TODAY'S LIFE LESSON");
    expect(teDrawn).not.toContain(entry.englishTranslation);
    expect(teDrawn).not.toContain(entry.practicalApplication);
    if (entry.teluguGuidance?.practicalApplication) {
      expect(teDrawn).toContain(entry.teluguGuidance.practicalApplication.split(/\s+/)[0]);
    } else {
      expect(teDrawn).toContain("ఈ రోజు జీవిత పాఠానికి తెలుగు అనువాదం స్థానికంగా అందుబాటులో లేదు.");
    }
    // Verify Telugu Unicode font stack is applied to canvas context
    expect(teCanvas.fontsUsed.some((f) => f.includes("Noto Sans Telugu") && f.includes("Nirmala UI"))).toBe(true);
    if (teResult.record && teResult.record.status !== "unavailable") {
      const firstWord = teResult.record.translationText.trim().split(/\s+/)[0];
      expect(teDrawn).toContain(firstWord);
    } else {
      expect(teDrawn).toContain("తెలుగు అనువాదం అందుబాటులో లేదు.");
    }

    // 4. Switch back to English -> Download PNG
    const enCanvas = installCanvasMock();
    const enPng = renderInspirationCardToPng(entry, {
      language: "en",
      syncedTranslation: enResult.record,
      syncedTranslationText: enResult.record?.translationText,
    });
    expect(enPng.startsWith("data:image/png;base64,")).toBe(true);
    const enDrawn = enCanvas.drawnTexts.join("\n");
    expect(enDrawn).toContain("TRANSLATION");
    expect(enDrawn).toContain("TODAY'S LIFE LESSON");
    expect(enDrawn).toContain(entry.practicalApplication.split(/\s+/)[0]);
    expect(enDrawn).not.toContain("తెలుగు అనువాదం");
    expect(enDrawn).not.toContain("నేటి జీవిత పాఠం");
  });

  it("renders approved Telugu translation and Telugu Practical Life Lesson on PNG without English fallback", () => {
    const baseEntry = getDailyInspirationByDate("2026-12-13");
    const entryWithTeGuidance = {
      ...baseEntry,
      teluguGuidance: {
        dailyWisdom: "ధర్మమార్గంలో స్థిరంగా నిలబడటం నిజమైన బలం.",
        practicalApplication: "ఈ రోజు మీ బాధ్యతలను ప్రశాంతంగా మరియు నిజాయితీగా పూర్తి చేయండి.",
      },
    };
    const approvedTeRecord = makeRecord(
      "4.34.1",
      "te",
      "approved",
      "కిష్కింధలో హనుమంతుడు ధర్మబద్ధమైన సంభాషణను ప్రారంభించెను."
    );

    const canvas = installCanvasMock();
    renderInspirationCardToPng(entryWithTeGuidance, {
      language: "te",
      syncedTranslation: approvedTeRecord,
    });
    const drawn = canvas.drawnTexts.join("\n");
    expect(drawn).toContain("కిష్కింధలో హనుమంతుడు");
    expect(drawn).toContain("నేటి జీవిత పాఠం");
    expect(drawn).toContain("ఈ రోజు మీ బాధ్యతలను");
    expect(drawn).not.toContain("TODAY'S LIFE LESSON");
    expect(drawn).not.toContain(baseEntry.englishTranslation);
    expect(drawn).not.toContain(baseEntry.practicalApplication);

    // Repeated language toggling (en -> te -> en -> te) never removes Life Lesson
    for (const lang of ["en", "te", "en", "te"] as const) {
      const toggleCanvas = installCanvasMock();
      renderInspirationCardToPng(entryWithTeGuidance, {
        language: lang,
        syncedTranslation: lang === "te" ? approvedTeRecord : null,
      });
      const toggleDrawn = toggleCanvas.drawnTexts.join("\n");
      if (lang === "te") {
        expect(toggleDrawn).toContain("నేటి జీవిత పాఠం");
        expect(toggleDrawn).toContain("ఈ రోజు మీ బాధ్యతలను");
      } else {
        expect(toggleDrawn).toContain("TODAY'S LIFE LESSON");
        expect(toggleDrawn).toContain(baseEntry.practicalApplication.split(/\s+/)[0]);
      }
    }
  });

  it("does not bleed previous date translation when changing date/shloka", () => {
    const dec13 = getDailyInspirationByDate("2026-12-13");
    const dec14 = getDailyInspirationByDate("2026-12-14");
    expect(`${dec13.kandaNumber}.${dec13.sargaNumber}.${dec13.shlokaNumber}`).not.toBe(
      `${dec14.kandaNumber}.${dec14.sargaNumber}.${dec14.shlokaNumber}`
    );

    const dec13Te = makeRecord(
      "4.34.1",
      "te",
      "approved",
      "డిసెంబర్ 13 ప్రత్యేక తెలుగు అనువాదం."
    );

    const dec14Canvas = installCanvasMock();
    renderInspirationCardToPng(dec14, {
      language: "te",
      syncedTranslation: null,
    });
    const dec14Drawn = dec14Canvas.drawnTexts.join("\n");
    expect(dec14Drawn).not.toContain(dec13Te.translationText);
    expect(dec14Drawn).toContain(dec14.referenceLabel);
  });

  it("honestly labels unavailable and pending_review Telugu states without substituting English", () => {
    const entry = getDailyInspirationByDate("2026-12-13");

    // Unavailable state
    const unavailableRecord = makeRecord("4.34.1", "te", "unavailable", "");
    const unavailableResolved = resolveExportCardContent(
      { ...entry, teluguAvailable: false, teluguTranslation: "" },
      { language: "te", syncedTranslation: unavailableRecord }
    );
    expect(unavailableResolved.translationAvailable).toBe(false);
    expect(unavailableResolved.translationText).toBe("తెలుగు అనువాదం అందుబాటులో లేదు.");

    const unavailableCanvas = installCanvasMock();
    renderInspirationCardToPng(
      { ...entry, teluguAvailable: false, teluguTranslation: "" },
      { language: "te", syncedTranslation: unavailableRecord }
    );
    const unavailableDrawn = unavailableCanvas.drawnTexts.join("\n");
    expect(unavailableDrawn).toContain("తెలుగు అనువాదం అందుబాటులో లేదు.");
    expect(unavailableDrawn).not.toContain(entry.englishTranslation);

    // Pending review state
    const pendingRecord = makeRecord(
      "4.34.1",
      "te",
      "pending_review",
      "సమీక్షలో ఉన్న తాత్కాలిక తెలుగు అనువాదం."
    );
    const pendingShare = buildShareText(entry, {
      language: "te",
      syncedTranslation: pendingRecord,
    });
    expect(pendingShare).toContain("సమీక్షలో ఉంది");
    expect(pendingShare).toContain("సమీక్షలో ఉన్న తాత్కాలిక తెలుగు అనువాదం.");
    expect(pendingShare).not.toContain(entry.englishTranslation);

    // Verify DailyInspirationClient passes cardLang & syncedTranslations[activeSyncKey] to PNG & Share Preview and always renders Life Lesson
    const clientSrc = fs.readFileSync(
      path.join(process.cwd(), "components", "DailyInspirationClient.tsx"),
      "utf-8"
    );
    expect(clientSrc).toContain("renderInspirationCardToPng(activeEntry, {");
    expect(clientSrc).toContain("resolveExportCardContent(activeEntry, {");
    expect(clientSrc).toContain('data-testid="share-preview-translation"');
    expect(clientSrc).toContain('data-testid="share-preview-practical"');
    expect(clientSrc).toContain("TODAY'S LIFE LESSON");
    expect(clientSrc).toContain("నేటి జీవిత పాఠం");
    expect(clientSrc).not.toContain("{exportPreview.practicalApplication &&");
  });
});
