import { describe, it, expect } from "vitest";
import {
  SEVEN_KANDA_INCIDENTS,
  getIncidentByCategoryId,
  getIncidentByCategoryNumber,
  getAllIncidents,
  getVerifiedIncidents,
  getGapIncidents,
} from "../lib/incidents/seven-kanda-index";

describe("Seven Kandas Incident Index Verification", () => {
  it("should contain exactly 75 incidents covering all canonical categories", () => {
    expect(SEVEN_KANDA_INCIDENTS.length).toBe(75);
    const uniqueIds = new Set(SEVEN_KANDA_INCIDENTS.map((inc) => inc.id));
    expect(uniqueIds.size).toBe(75);

    const uniqueCatIds = new Set(SEVEN_KANDA_INCIDENTS.map((inc) => inc.categoryId));
    expect(uniqueCatIds.size).toBe(75);
  });

  it("should maintain honest scriptural coverage: exactly 70 verified and 5 gaps", () => {
    const verified = getVerifiedIncidents();
    const gaps = getGapIncidents();

    expect(verified.length).toBe(70);
    expect(gaps.length).toBe(5);

    const gapIds = gaps.map((g) => g.categoryId).sort();
    expect(gapIds).toEqual(["CAT_017", "CAT_064", "CAT_071", "CAT_073", "CAT_074"]);
  });

  it("should verify representation across all Seven Kandas of Valmiki Ramayana", () => {
    const kandasPresent = new Set(
      getVerifiedIncidents().map((inc) => inc.kanda)
    );

    expect(kandasPresent.has("Bala Kanda")).toBe(true);
    expect(kandasPresent.has("Ayodhya Kanda")).toBe(true);
    expect(kandasPresent.has("Aranya Kanda")).toBe(true);
    expect(kandasPresent.has("Kishkindha Kanda")).toBe(true);
    expect(kandasPresent.has("Sundara Kanda")).toBe(true);
    expect(kandasPresent.has("Yuddha Kanda")).toBe(true);
    expect(kandasPresent.has("Uttara Kanda")).toBe(true);
  });

  it("should verify critical local source verse corrections", () => {
    // 1. Bala Kanda Sarga 22 (Bala-Atibala initiation) -> CAT_010
    const cat10 = getIncidentByCategoryId("CAT_010")!;
    expect(cat10.kanda).toBe("Bala Kanda");
    expect(cat10.sargas).toBe("22");
    expect(cat10.primarySloka.ref).toBe("1.22.12");
    expect(cat10.primarySloka.sanskrit).toContain("बलाम् अतिबलाम् तथा");

    // 2. Bala Kanda Sarga 26 (Tataka encounter) -> CAT_007
    const cat7 = getIncidentByCategoryId("CAT_007")!;
    expect(cat7.kanda).toBe("Bala Kanda");
    expect(cat7.sargas).toBe("26");
    expect(cat7.primarySloka.ref).toBe("1.26.1");
    expect(cat7.primarySloka.sanskrit).toContain("मुनेर् वचनम्");

    // 3. Yuddha Kanda Sarga 107 (Aditya Hridaya in local JSON) -> CAT_008
    const cat8 = getIncidentByCategoryId("CAT_008")!;
    expect(cat8.kanda).toBe("Yuddha Kanda");
    expect(cat8.sargas).toBe("107");
    expect(cat8.primarySloka.ref).toBe("6.107.1");
    expect(cat8.primarySloka.sanskrit).toContain("आदित्यहृदय");

    // 4. Ayodhya Kanda Sarga 22 (Rama counseling Lakshmana) -> CAT_037
    const cat37 = getIncidentByCategoryId("CAT_037")!;
    expect(cat37.kanda).toBe("Ayodhya Kanda");
    expect(cat37.sargas).toBe("22");
    expect(cat37.primarySloka.sanskrit).toContain("सौमित्रे यो अभिषेक अर्थे");

    // 5. Kishkindha Kanda Sarga 66 (Jambavan awakening Hanuman) -> CAT_001
    const cat1 = getIncidentByCategoryId("CAT_001")!;
    expect(cat1.kanda).toBe("Kishkindha Kanda");
    expect(cat1.sargas).toBe("66");
    expect(cat1.primarySloka.ref).toBe("4.66.7");
    expect(cat1.primarySloka.sanskrit).toContain("बलम् बुद्धिः च तेजः च");

    // 6. Sundara Kanda Sarga 13 (Hanuman in Ashoka Vatika) -> CAT_003
    const cat3 = getIncidentByCategoryId("CAT_003")!;
    expect(cat3.kanda).toBe("Sundara Kanda");
    expect(cat3.sargas).toBe("13");
    expect(cat3.primarySloka.ref).toBe("5.13.18");
    expect(cat3.primarySloka.sanskrit).toContain("निवेद्यमाने दोषः स्याद्");
  });

  it("should ensure all verified incidents contain Telugu తాత్పర్యం and authentic translations", () => {
    const verified = getVerifiedIncidents();
    for (const inc of verified) {
      expect(inc.primarySloka.sanskrit.length).toBeGreaterThan(10);
      expect(inc.primarySloka.iast.length).toBeGreaterThan(10);
      expect(inc.primarySloka.englishMeaning.length).toBeGreaterThan(10);
      expect(inc.primarySloka.teluguMeaning.length).toBeGreaterThan(10);
      expect(inc.practicalSteps.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("should ensure lookups work by Category ID and Category Number", () => {
    expect(getIncidentByCategoryId("CAT_001")?.categoryName).toBe("Lack of self-confidence");
    expect(getIncidentByCategoryNumber(37)?.categoryName).toBe("Controlling anger");
    expect(getIncidentByCategoryNumber(75)?.categoryName).toBe("Making meaningful life choices");
    expect(getIncidentByCategoryNumber(999)).toBeUndefined();
  });
});
