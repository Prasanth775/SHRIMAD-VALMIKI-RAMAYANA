import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  getDailyInspirationByDate,
  getVerifiedDailyEntries,
} from "../lib/daily/daily-inspiration";
import { buildShareText } from "../lib/daily/daily-share";
import { translateSingleShlokaOnDemand } from "../lib/translation/hybrid-translator";

describe("Ramayana Nitya Prerana — Synced English / Telugu Card Translation", () => {
  it("renders English and Telugu toggle buttons and binds both card and Translation section to the same activeSyncKey", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "components", "DailyInspirationClient.tsx"),
      "utf-8"
    );
    expect(src).toContain('data-testid="daily-lang-en-btn"');
    expect(src).toContain('data-testid="daily-lang-te-btn"');
    expect(src).toContain('data-testid="daily-card-synced-translation"');
    expect(src).toContain('data-testid="daily-section-synced-translation"');
    expect(src).toContain("syncedTranslations[activeSyncKey]");
    expect(src).toContain("ఈ విభాగానికి తెలుగు అనువాదం స్థానికంగా అందుబాటులో లేదు.");
  });

  it("produces identical shloka translation for both card and Translation section across dates and all 7 Kandas", async () => {
    const entries = getVerifiedDailyEntries();
    const seenKandas = new Set<number>();
    const samples: typeof entries = [];
    for (const e of entries) {
      if (!seenKandas.has(e.kandaNumber)) {
        seenKandas.add(e.kandaNumber);
        samples.push(e);
      }
    }
    expect(seenKandas.size).toBe(7);

    for (const e of samples) {
      const teRes = await translateSingleShlokaOnDemand({
        kanda: e.kandaNumber,
        sarga: e.sargaNumber,
        shloka: e.shlokaNumber,
        targetLang: "te",
      });
      const enRes = await translateSingleShlokaOnDemand({
        kanda: e.kandaNumber,
        sarga: e.sargaNumber,
        shloka: e.shlokaNumber,
        targetLang: "en",
      });
      expect(teRes.ok).toBe(true);
      expect(enRes.ok).toBe(true);
      expect(teRes.record?.coordinate).toBe(`${e.kandaNumber}.${e.sargaNumber}.${e.shlokaNumber}`);
      expect(enRes.record?.coordinate).toBe(`${e.kandaNumber}.${e.sargaNumber}.${e.shlokaNumber}`);
    }
  });

  it("changes coordinates cleanly across consecutive dates without stale bleed and shares in selected language", () => {
    const d1 = getDailyInspirationByDate("2025-01-01");
    const d2 = getDailyInspirationByDate("2025-01-02");
    expect(`${d1.kandaNumber}.${d1.sargaNumber}.${d1.shlokaNumber}`).not.toBe(
      `${d2.kandaNumber}.${d2.sargaNumber}.${d2.shlokaNumber}`
    );

    const shareEn = buildShareText(d1, { language: "en" });
    expect(shareEn).toContain("TODAY'S LIFE LESSON:");

    const shareTe = buildShareText(d1, {
      language: "te",
      syncedTranslationText: "తెలుగు శ్లోక అనువాదం",
    });
    expect(shareTe).toContain("తెలుగు అనువాదం:");
    expect(shareTe).toContain("తెలుగు శ్లోక అనువాదం");
    expect(shareTe).toContain("నేటి జీవిత పాఠం:");
    expect(shareTe).not.toContain("TODAY'S LIFE LESSON:");
  });
});
