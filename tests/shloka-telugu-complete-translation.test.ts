import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { translateSingleShlokaOnDemand } from "../lib/translation/hybrid-translator";
import { translateSanskritOfflineNlp } from "../lib/translation/local-sanskrit-nlp";

describe("Complete Sanskrit Shloka-to-Telugu Translation System", () => {
  it("audits existing translation coverage across all 7 Kandas accurately without inflating coverage", () => {
    const stats = {
      approved: 0,
      explanatory_only: 0,
      pending_review: 0,
      translation_unavailable: 0,
      total: 0,
    };

    const teDir = path.join(process.cwd(), "data", "shloka-translations", "te");
    for (const file of fs.readdirSync(teDir).filter((f) => f.endsWith(".json"))) {
      const pack = JSON.parse(fs.readFileSync(path.join(teDir, file), "utf8"));
      for (const rec of Object.values(pack.records || {}) as Array<{ status: string }>) {
        stats.total++;
        if (rec.status in stats) {
          (stats as Record<string, number>)[rec.status]++;
        }
      }
    }

    expect(stats.total).toBe(22681);
    expect(stats.approved).toBeGreaterThanOrEqual(57);
    expect(stats.translation_unavailable).toBeGreaterThan(22000);
    expect(
      stats.approved + stats.explanatory_only + stats.pending_review + stats.translation_unavailable
    ).toBe(stats.total);
  });

  it("returns complete approved Telugu and English sentence translations for Shloka 3.50.12", async () => {
    const teOut = await translateSingleShlokaOnDemand({
      kanda: 3,
      sarga: 50,
      shloka: 12,
      targetLang: "te",
      bypassCache: true,
    });
    expect(teOut.ok).toBe(true);
    expect(teOut.record?.status).toBe("approved");
    expect(teOut.record?.translationText).toBe(
      "కోరికలే స్వభావంగా కలిగిన వ్యక్తిలో ఆ స్వభావాన్ని పూర్తిగా తొలగించడం సాధ్యం కాదు. ఎందుకంటే చెడు స్వభావం కలిగిన వారి దగ్గర మంచితనం ఎక్కువకాలం నిలవదు."
    );
    expect(teOut.record?.translationText).not.toContain("పాక్షిక పదాల అర్థం");
    expect(teOut.record?.translationText).not.toContain("काम:");

    const enOut = await translateSingleShlokaOnDemand({
      kanda: 3,
      sarga: 50,
      shloka: 12,
      targetLang: "en",
      bypassCache: true,
    });
    expect(enOut.ok).toBe(true);
    expect(enOut.record?.status).toBe("approved");
    expect(enOut.record?.translationText).toContain("wicked-minded");
  });

  it("never places partial word-by-word glosses inside translationText and separates Available Word Meanings", () => {
    const nlpTe = translateSanskritOfflineNlp(
      "काम स्वभावो यः सः असौ न शक्यः तम् प्रमार्जितुम् । न हि दुष्ट आत्मनाम् आर्यम् आवसति आलये चिरम् ॥",
      "te"
    );
    expect(nlpTe.status).toBe("partial");
    expect(nlpTe.translationText).not.toContain("काम:");
    expect(nlpTe.translationText).not.toContain("న:");
    expect(nlpTe.translationText).not.toContain("పాక్షిక పదాల అర్థం (");
    expect(nlpTe.resolvedWords.length).toBeGreaterThan(0);
    expect(nlpTe.unresolvedWords.length).toBeGreaterThan(0);

    const nlpEn = translateSanskritOfflineNlp(
      "काम स्वभावो यः सः असौ न शक्यः तम् प्रमार्जितुम् ।",
      "en"
    );
    expect(nlpEn.status).toBe("partial");
    expect(nlpEn.translationText).not.toContain("Partial lexical gloss (");
  });

  it("benchmarks 70 representative shlokas (10 per Kanda) for status honesty, word coverage, and latency", async () => {
    const kandaCoords: Array<[number, number, number]> = [
      // 10 from Bala Kanda
      [1, 1, 1], [1, 1, 2], [1, 1, 3], [1, 22, 1], [1, 22, 2], [1, 26, 1], [1, 42, 1], [1, 49, 1], [1, 76, 1], [1, 76, 6],
      // 10 from Ayodhya Kanda
      [2, 7, 1], [2, 19, 1], [2, 19, 22], [2, 22, 1], [2, 22, 5], [2, 100, 1], [2, 100, 15], [2, 109, 1], [2, 109, 13], [2, 112, 1],
      // 10 from Aranya Kanda
      [3, 10, 1], [3, 15, 1], [3, 37, 1], [3, 37, 2], [3, 46, 1], [3, 50, 1], [3, 50, 12], [3, 74, 1], [3, 74, 2], [3, 74, 5],
      // 10 from Kishkindha Kanda
      [4, 1, 1], [4, 5, 1], [4, 5, 17], [4, 18, 1], [4, 30, 1], [4, 34, 1], [4, 66, 1], [4, 66, 7], [4, 66, 10], [4, 66, 16],
      // 10 from Sundara Kanda
      [5, 1, 1], [5, 11, 1], [5, 11, 41], [5, 13, 1], [5, 13, 24], [5, 13, 52], [5, 13, 58], [5, 21, 1], [5, 55, 1], [5, 55, 2],
      // 10 from Yuddha Kanda
      [6, 17, 1], [6, 18, 1], [6, 18, 3], [6, 22, 1], [6, 22, 45], [6, 74, 32], [6, 107, 1], [6, 107, 4], [6, 112, 1], [6, 112, 26],
      // 10 from Uttara Kanda
      [7, 16, 1], [7, 16, 2], [7, 16, 26], [7, 49, 1], [7, 49, 10], [7, 53, 1], [7, 111, 1], [7, 111, 2], [7, 111, 4], [7, 111, 11],
    ];

    expect(kandaCoords.length).toBe(70);
    const startMs = Date.now();
    const statusCounts: Record<string, number> = {
      approved: 0,
      generated: 0,
      pending_review: 0,
      partial: 0,
      unavailable: 0,
    };

    for (const [k, s, v] of kandaCoords) {
      const teRes = await translateSingleShlokaOnDemand({
        kanda: k,
        sarga: s,
        shloka: v,
        targetLang: "te",
        bypassCache: true,
      });
      expect(teRes.ok).toBe(true);
      const st = teRes.record?.status || "unavailable";
      expect(["approved", "generated", "pending_review", "partial", "unavailable"]).toContain(st);
      statusCounts[st]++;
      expect(teRes.record?.coordinate).toBe(`${k}.${s}.${v}`);
      expect(teRes.record?.translationText).not.toContain("పాక్షిక పదాల అర్థం (");
    }

    // Verify SOV sentence generation works on 100%-covered Sanskrit clause
    const fullSov = translateSanskritOfflineNlp("रामः सत्यम् धर्मः च", "te");
    expect(fullSov.status).toBe("generated");
    expect(fullSov.coveragePercent).toBe(100);
    expect(fullSov.translationText).toContain("శ్రీరాముడు");

    const elapsedMs = Date.now() - startMs;
    expect(elapsedMs).toBeLessThan(15000);
    console.log("70-shloka benchmark:", JSON.stringify({ statusCounts, elapsedMs }));
  });

  it("renders Available Word Meanings and Unresolved Sanskrit Words separately in ShlokaDetailClient and DailyInspirationClient", () => {
    const shlokaClient = fs.readFileSync(
      path.join(process.cwd(), "components", "ShlokaDetailClient.tsx"),
      "utf-8"
    );
    expect(shlokaClient).toContain("Available Word Meanings");
    expect(shlokaClient).toContain("Unresolved Sanskrit Words");
    expect(shlokaClient).toContain('data-testid={`shloka-${bLang}-word-meanings`}');
    expect(shlokaClient).toContain('data-testid={`shloka-${bLang}-unresolved-words`}');

    const dailyClient = fs.readFileSync(
      path.join(process.cwd(), "components", "DailyInspirationClient.tsx"),
      "utf-8"
    );
    expect(dailyClient).toContain("Available Word Meanings");
    expect(dailyClient).toContain('data-testid="daily-card-available-word-meanings"');
  });
});
