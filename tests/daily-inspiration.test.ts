import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import fs from "fs";
import path from "path";
import {
  getDailyInspiration,
  getDailyInspirationByDate,
  getPreviousInspirations,
  getVerifiedDailyEntries,
  shiftDateKey,
  toLocalDateKey,
} from "../lib/daily/daily-inspiration";
import { buildShareText, renderInspirationCardToPng } from "../lib/daily/daily-share";
import { verifyScripturalReference } from "../lib/grounding/source-verifier";
import { getSargaDetail } from "../lib/corpus/kanda-explorer";
import { GET as dailyGet } from "../app/api/daily-inspiration/route";

describe("Ramayana Nitya Prerana (Daily Inspiration)", () => {
  it("loads 365 unique verified entries distributed across all 7 Kandas with valid source coordinates", () => {
    const entries = getVerifiedDailyEntries();
    expect(entries).toHaveLength(365);

    const uniqueCoords = new Set(entries.map((e) => `${e.kandaNumber}.${e.sargaNumber}.${e.shlokaNumber}`));
    expect(uniqueCoords.size).toBe(365);

    const byKanda = new Map<number, number>();
    for (const e of entries) {
      byKanda.set(e.kandaNumber, (byKanda.get(e.kandaNumber) || 0) + 1);
    }
    expect(Array.from(byKanda.keys()).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (let k = 1; k <= 7; k++) {
      expect(byKanda.get(k)!).toBeGreaterThanOrEqual(40);
    }

    // First 7 entries distribute round-robin across all 7 Kandas
    const firstSevenKandas = new Set(entries.slice(0, 7).map((e) => e.kandaNumber));
    expect(firstSevenKandas.size).toBe(7);

    // Every entry verifies against the local 7-Kanda corpus and labels unavailable translations honestly
    for (const e of entries) {
      const v = verifyScripturalReference(e.kandaName, e.sargaNumber, e.shlokaNumber);
      expect(v.verified).toBe(true);
      expect(e.originalSanskrit).toBe(v.sourceText!.trim());
      expect(e.exploreUrl).toBe(`/kandas/${e.kandaSlug}/${e.sargaNumber}?shloka=${e.shlokaNumber}`);
      if (!e.englishAvailable) {
        expect(e.englishTranslation).toBe("Translation Unavailable");
      }
      if (!e.teluguAvailable) {
        expect(e.teluguTranslation).toBe("Translation Unavailable");
      }
    }
  });

  it("produces 365 unique inspirations across a 365-day cycle and a predictable new cycle on day 366", () => {
    const seenIds = new Set<string>();
    const start = "2026-01-01";
    for (let offset = 0; offset < 365; offset++) {
      const dk = shiftDateKey(start, offset);
      const entry = getDailyInspirationByDate(dk);
      expect(seenIds.has(entry.id)).toBe(false);
      seenIds.add(entry.id);
    }
    expect(seenIds.size).toBe(365);

    const day1 = getDailyInspirationByDate(start);
    const day366 = getDailyInspirationByDate(shiftDateKey(start, 365));
    expect(day366.id).toBe(day1.id);
  });

  it("rotates deterministically by calendar date with same-day and historical consistency", () => {
    const d1a = getDailyInspiration("2026-12-08");
    const d1b = getDailyInspirationByDate("2026-12-08");
    const d2 = getDailyInspirationByDate("2026-12-07");
    const d3 = getDailyInspirationByDate("2026-12-06");

    expect(d1a).toEqual(d1b);
    expect(d1a.id).not.toBe(d2.id);
    expect(d2.id).not.toBe(d3.id);

    const prev = getPreviousInspirations("2026-12-08", 4);
    expect(prev).toHaveLength(4);
    expect(prev.map((p) => p.dayLabel)).toEqual(["Day 1", "Day 2", "Day 3", "Day 4"]);
    expect(prev.map((p) => p.dateKey)).toEqual([
      "2026-12-08",
      "2026-12-07",
      "2026-12-06",
      "2026-12-05",
    ]);
    expect(prev[0].entry).toEqual(d1a);
    expect(prev[1].entry).toEqual(d2);
    expect(prev[2].entry).toEqual(d3);
  });

  it("handles local date keys and calendar arithmetic across month/year boundaries", () => {
    expect(shiftDateKey("2026-01-01", -1)).toBe("2025-12-31");
    expect(shiftDateKey("2026-03-01", -1)).toBe("2026-02-28");
    const localDate = new Date(2026, 11, 8, 23, 55, 0);
    expect(toLocalDateKey(localDate)).toBe("2026-12-08");
  });

  it("provides word-by-word breakdown, translations, meaning, contemplation question, and practical application", () => {
    const entry = getDailyInspiration("2026-12-08");
    expect(entry.wordBreakdown.length).toBeGreaterThan(0);
    for (const w of entry.wordBreakdown) {
      expect(w.devanagari.length).toBeGreaterThan(0);
      expect(w.iast.length).toBeGreaterThan(0);
      if (!w.englishAvailable) {
        expect(w.englishMeaning).toBe("Meaning unavailable in local lexicon");
      }
    }
    expect(entry.meaning.whatItCommunicates.length).toBeGreaterThan(10);
    expect(entry.meaning.ramayanaContext.length).toBeGreaterThan(10);
    expect(entry.meaning.dharmaWisdom.length).toBeGreaterThan(10);
    expect(entry.meaning.modernLifeRelation.length).toBeGreaterThan(10);
    expect(entry.contemplationQuestion.endsWith("?")).toBe(true);
    expect(entry.practicalApplication.length).toBeGreaterThan(15);

    // Explore Shloka target exists in Kanda Explorer
    const sargaDetail = getSargaDetail(entry.kandaSlug, entry.sargaNumber);
    expect(sargaDetail).not.toBeNull();
    expect(sargaDetail!.shlokas.some((s) => s.shlokaNumber === entry.shlokaNumber)).toBe(true);
  });

  it("serves /api/daily-inspiration and builds WhatsApp/Share payloads", async () => {
    const okRes = await dailyGet(
      new NextRequest("http://localhost:3000/api/daily-inspiration?date=2026-12-08&limit=4")
    );
    expect(okRes.status).toBe(200);
    const okJson = await okRes.json();
    expect(okJson.success).toBe(true);
    expect(okJson.entry.dateKey).toBe("2026-12-08");
    expect(okJson.previous).toHaveLength(4);

    const badRes = await dailyGet(
      new NextRequest("http://localhost:3000/api/daily-inspiration?date=invalid")
    );
    expect(badRes.status).toBe(400);

    const shareText = buildShareText(okJson.entry);
    expect(shareText).toContain(okJson.entry.referenceLabel);
    expect(shareText).toContain("Shrimad Valmiki Ramayana GPT");
    expect(shareText).toContain("TODAY'S LIFE LESSON:");
    expect(shareText).not.toContain("💡 Meaning:");
    expect(shareText).not.toContain("MEANING & CONTEXT");

    // Youth transformation Practical Application (~80 words max ~88, reflection + action + call to action)
    for (const dateKey of ["2026-12-08", "2026-06-15", "2026-09-20"]) {
      const e = getDailyInspirationByDate(dateKey);
      const wordCount = e.practicalApplication.trim().split(/\s+/).filter(Boolean).length;
      expect(wordCount).toBeGreaterThanOrEqual(35);
      expect(wordCount).toBeLessThanOrEqual(90);
      expect(e.practicalApplication).toContain("?");
    }
  });

  it("renders downloaded PNG card without Meaning/Context and with dynamic height (no clipping)", () => {
    const shareSrc = fs.readFileSync(
      path.join(process.cwd(), "lib", "daily", "daily-share.ts"),
      "utf-8"
    );
    expect(shareSrc).not.toContain("MEANING & CONTEXT");
    expect(shareSrc).not.toContain("entry.meaning");

    const drawnTexts: Array<{ text: string; x: number; y: number }> = [];
    const createdCanvases: Array<{ width: number; height: number }> = [];

    const origDocument = (globalThis as { document?: unknown }).document;
    (globalThis as { document: unknown }).document = {
      createElement: (tag: string) => {
        if (tag !== "canvas") return {};
        const c = {
          width: 0,
          height: 0,
          getContext: () => ({
            font: "",
            fillStyle: "",
            strokeStyle: "",
            lineWidth: 1,
            textAlign: "left",
            measureText: (txt: string) => ({ width: txt.length * 10.5 }),
            createLinearGradient: () => ({ addColorStop: () => {} }),
            fillRect: () => {},
            strokeRect: () => {},
            fillText: (text: string, x: number, y: number) => {
              drawnTexts.push({ text, x, y });
            },
          }),
          toDataURL: (mime: string) => `data:${mime};base64,MOCK_PNG`,
        };
        createdCanvases.push(c);
        return c;
      },
    };

    try {
      for (const dateKey of ["2026-12-08", "2026-06-15"]) {
        drawnTexts.length = 0;
        createdCanvases.length = 0;
        const entry = getDailyInspirationByDate(dateKey);
        const dataUrl = renderInspirationCardToPng(entry);
        expect(dataUrl).toBe("data:image/png;base64,MOCK_PNG");

        const renderCanvas = createdCanvases[createdCanvases.length - 1];
        expect(renderCanvas.height).toBeGreaterThanOrEqual(1060);

        const allRendered = drawnTexts.map((d) => d.text).join("\n");
        expect(allRendered).toContain("TODAY'S LIFE LESSON");
        expect(allRendered).not.toContain("MEANING & CONTEXT");
        expect(allRendered).not.toContain(entry.meaning.ramayanaContext);

        // Verify no drawn line overflows below the footer margin
        const maxTextY = Math.max(
          ...drawnTexts
            .filter((d) => !d.text.includes("Shrimad Valmiki Ramayana GPT"))
            .map((d) => d.y)
        );
        expect(maxTextY).toBeLessThan(renderCanvas.height - 80);
      }
    } finally {
      (globalThis as { document?: unknown }).document = origDocument;
    }
  });

  it("wires sidebar Daily Inspiration link to /daily and keeps light ivory/gold design", () => {
    const sidebarSrc = fs.readFileSync(
      path.join(process.cwd(), "components", "AppSidebar.tsx"),
      "utf-8"
    );
    expect(sidebarSrc).toContain('href: "/daily"');

    const clientSrc = fs.readFileSync(
      path.join(process.cwd(), "components", "DailyInspirationClient.tsx"),
      "utf-8"
    );
    expect(clientSrc).toContain("rgpt_saved_inspirations");
    expect(clientSrc).toContain("renderInspirationCardToPng");
    expect(clientSrc).not.toContain("bg-black");
    expect(clientSrc).not.toContain("bg-slate-900");
    expect(clientSrc).not.toContain("daily.meaningHeading");
    expect(clientSrc).not.toContain("daily.whatCommunicates");
    expect(clientSrc).not.toContain("daily.ramayanaContext");
    expect(clientSrc).not.toContain("daily.dharmaWisdom");
    expect(clientSrc).not.toContain("daily.modernLife");
    expect(clientSrc).not.toContain("activeEntry.meaning");
  });
});
