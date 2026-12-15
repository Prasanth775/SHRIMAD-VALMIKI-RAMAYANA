import { describe, it, expect } from "vitest";
import {
  CATEGORIES_75,
  CATEGORY_GROUPS,
  getCategoryById,
  getCategoryByNumber,
  getCategoryByName,
  getCategoriesByGroup,
  getCategoriesByLegacyAlias,
  getAllLegacyAliases,
  CategoryGroupId,
} from "../lib/classification/categories";

describe("Canonical 75 Life Problem Categories Taxonomy", () => {
  const CANONICAL_GROUPS = [
    { code: "A", name: "Self-confidence, Fear and Courage", count: 10 },
    { code: "B", name: "Family Relationships and Responsibilities", count: 10 },
    { code: "C", name: "Friendship, Trust and Betrayal", count: 8 },
    { code: "D", name: "Leadership and Decision-Making", count: 8 },
    { code: "E", name: "Anger, Ego and Emotional Control", count: 8 },
    { code: "F", name: "Difficulties, Failures and Resilience", count: 8 },
    { code: "G", name: "Ethics, Truth and Dharma", count: 8 },
    { code: "H", name: "Relationships, Respect and Loyalty", count: 7 },
    { code: "I", name: "Purpose, Discipline and Personal Growth", count: 8 },
  ];

  const CANONICAL_NAMES = [
    // GROUP A (1-10)
    "Lack of self-confidence",
    "Fear of failure",
    "Fear of difficult situations",
    "Fear of uncertainty",
    "Lack of courage",
    "Self-doubt",
    "Overcoming hesitation",
    "Finding inner strength",
    "Facing challenges",
    "Developing mental strength",
    // GROUP B (11-20)
    "Family responsibilities",
    "Respecting parents",
    "Relationship with siblings",
    "Family misunderstandings",
    "Family conflicts",
    "Balancing personal wishes and family duties",
    "Responsibility towards children",
    "Family loyalty",
    "Difficult family decisions",
    "Maintaining family relationships",
    // GROUP C (21-28)
    "Choosing good friends",
    "Building trust",
    "Broken trust",
    "Betrayal by friends",
    "Loyalty in friendship",
    "Helping friends during difficulties",
    "Friendship and responsibility",
    "Understanding people's intentions",
    // GROUP D (29-36)
    "Leadership qualities",
    "Decision-making under pressure",
    "Taking responsibility",
    "Managing a team",
    "Choosing the right advisors",
    "Strategic thinking",
    "Handling criticism as a leader",
    "Responsible use of authority",
    // GROUP E (37-44)
    "Controlling anger",
    "Overcoming ego",
    "Managing jealousy",
    "Handling sadness",
    "Emotional balance",
    "Managing frustration",
    "Controlling impulsive decisions",
    "Developing patience",
    // GROUP F (45-52)
    "Overcoming failure",
    "Handling unexpected loss",
    "Dealing with difficult circumstances",
    "Remaining hopeful",
    "Perseverance",
    "Coping with disappointment",
    "Recovering from setbacks",
    "Staying determined during hardship",
    // GROUP G (53-60)
    "Speaking the truth",
    "Keeping promises",
    "Understanding responsibility and duty",
    "Choosing between right and wrong",
    "Acting ethically under pressure",
    "Justice and fairness",
    "Honoring commitments",
    "Understanding consequences of actions",
    // GROUP H (61-67)
    "Respecting others",
    "Loyalty in relationships",
    "Maintaining healthy boundaries",
    "Understanding different perspectives",
    "Handling relationship conflicts",
    "Respecting individual dignity",
    "Balancing loyalty and personal judgment",
    // GROUP I (68-75)
    "Finding purpose in life",
    "Self-discipline",
    "Consistency in effort",
    "Personal development",
    "Learning from mistakes",
    "Developing wisdom",
    "Time and responsibility management",
    "Making meaningful life choices",
  ];

  it("should contain exactly 9 canonical groups", () => {
    expect(CATEGORY_GROUPS.length).toBe(9);
    CATEGORY_GROUPS.forEach((group, index) => {
      const canonical = CANONICAL_GROUPS[index];
      expect(group.code).toBe(canonical.code);
      expect(group.name).toBe(canonical.name);
      expect(group.expectedCount).toBe(canonical.count);
    });
  });

  it("should contain exactly 75 canonical categories", () => {
    expect(CATEGORIES_75.length).toBe(75);
  });

  it("should maintain the exact distribution across all 9 groups", () => {
    const expectedCounts: Record<CategoryGroupId, number> = {
      GROUP_A: 10,
      GROUP_B: 10,
      GROUP_C: 8,
      GROUP_D: 8,
      GROUP_E: 8,
      GROUP_F: 8,
      GROUP_G: 8,
      GROUP_H: 7,
      GROUP_I: 8,
    };

    for (const group of CATEGORY_GROUPS) {
      const groupCategories = getCategoriesByGroup(group.id);
      expect(groupCategories.length).toBe(expectedCounts[group.id]);
      expect(groupCategories.length).toBe(group.expectedCount);
    }

    const sum = Object.values(expectedCounts).reduce((acc, c) => acc + c, 0);
    expect(sum).toBe(75);
  });

  it("should have sequential, unique, well-formatted IDs (CAT_001 to CAT_075)", () => {
    const ids = CATEGORIES_75.map((c) => c.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(75);

    CATEGORIES_75.forEach((category, index) => {
      const expectedNum = index + 1;
      const expectedId = `CAT_${String(expectedNum).padStart(3, "0")}`;
      expect(category.id).toBe(expectedId);
      expect(category.categoryNumber).toBe(expectedNum);
    });
  });

  it("should match all 75 canonical names exactly without modifications", () => {
    const names = CATEGORIES_75.map((c) => c.name);
    const uniqueNames = new Set(names);
    expect(uniqueNames.size).toBe(75);

    CATEGORIES_75.forEach((category, index) => {
      expect(category.name).toBe(CANONICAL_NAMES[index]);
    });
  });

  it("should correctly map all legacy HP001-HP010 aliases without invalid aliases", () => {
    const allLegacy = getAllLegacyAliases();
    const expectedLegacy = [
      "HP001",
      "HP002",
      "HP003",
      "HP004",
      "HP005",
      "HP006",
      "HP007",
      "HP008",
      "HP009",
      "HP010",
    ];

    expect(allLegacy).toEqual(expectedLegacy);

    // Verify semantic precision of legacy aliases
    // HP001: Fear and Anxiety -> CAT_003 (Fear of difficult situations), CAT_004 (Fear of uncertainty)
    const hp001Cats = getCategoriesByLegacyAlias("HP001").map((c) => c.name);
    expect(hp001Cats).toContain("Fear of difficult situations");
    expect(hp001Cats).toContain("Fear of uncertainty");

    // HP002: Anger Management -> CAT_037 (Controlling anger)
    const hp002Cats = getCategoriesByLegacyAlias("HP002").map((c) => c.name);
    expect(hp002Cats).toEqual(["Controlling anger"]);

    // HP003: Lack of Confidence and Self-Doubt -> CAT_001 (Lack of self-confidence), CAT_006 (Self-doubt)
    const hp003Cats = getCategoriesByLegacyAlias("HP003").map((c) => c.name);
    expect(hp003Cats).toContain("Lack of self-confidence");
    expect(hp003Cats).toContain("Self-doubt");

    // HP004: Betrayal and Broken Trust -> CAT_023 (Broken trust), CAT_024 (Betrayal by friends)
    const hp004Cats = getCategoriesByLegacyAlias("HP004").map((c) => c.name);
    expect(hp004Cats).toContain("Broken trust");
    expect(hp004Cats).toContain("Betrayal by friends");

    // HP005: Family Conflicts and Relationships -> CAT_015 (Family conflicts), CAT_020 (Maintaining family relationships)
    const hp005Cats = getCategoriesByLegacyAlias("HP005").map((c) => c.name);
    expect(hp005Cats).toContain("Family conflicts");
    expect(hp005Cats).toContain("Maintaining family relationships");

    // HP006: Leadership and Responsibility -> CAT_029 (Leadership qualities), CAT_031 (Taking responsibility)
    const hp006Cats = getCategoriesByLegacyAlias("HP006").map((c) => c.name);
    expect(hp006Cats).toContain("Leadership qualities");
    expect(hp006Cats).toContain("Taking responsibility");

    // HP007: Ego and Arrogance -> CAT_038 (Overcoming ego)
    const hp007Cats = getCategoriesByLegacyAlias("HP007").map((c) => c.name);
    expect(hp007Cats).toEqual(["Overcoming ego"]);

    // HP008: Moral Confusion and Difficult Decisions -> CAT_030 (Decision-making under pressure), CAT_056 (Choosing between right and wrong)
    const hp008Cats = getCategoriesByLegacyAlias("HP008").map((c) => c.name);
    expect(hp008Cats).toContain("Decision-making under pressure");
    expect(hp008Cats).toContain("Choosing between right and wrong");

    // HP009: Grief and Emotional Suffering -> CAT_040 (Handling sadness), CAT_046 (Handling unexpected loss)
    const hp009Cats = getCategoriesByLegacyAlias("HP009").map((c) => c.name);
    expect(hp009Cats).toContain("Handling sadness");
    expect(hp009Cats).toContain("Handling unexpected loss");

    // HP010: Patience, Discipline, and Self-Control -> CAT_044 (Developing patience), CAT_069 (Self-discipline)
    const hp010Cats = getCategoriesByLegacyAlias("HP010").map((c) => c.name);
    expect(hp010Cats).toContain("Developing patience");
    expect(hp010Cats).toContain("Self-discipline");
  });

  it("should support high-performance lookup helpers", () => {
    // Lookup by ID
    const cat1 = getCategoryById("CAT_001");
    expect(cat1).toBeDefined();
    expect(cat1?.name).toBe("Lack of self-confidence");
    expect(cat1?.groupId).toBe("GROUP_A");

    const cat75 = getCategoryById("CAT_075");
    expect(cat75).toBeDefined();
    expect(cat75?.name).toBe("Making meaningful life choices");
    expect(cat75?.groupId).toBe("GROUP_I");

    // Lookup by Number
    expect(getCategoryByNumber(1)?.id).toBe("CAT_001");
    expect(getCategoryByNumber(75)?.id).toBe("CAT_075");
    expect(getCategoryByNumber(999)).toBeUndefined();

    // Lookup by Name (case-insensitive)
    expect(getCategoryByName("Controlling anger")?.id).toBe("CAT_037");
    expect(getCategoryByName("controlling anger")?.id).toBe("CAT_037");
    expect(getCategoryByName("  CONTROLLING ANGER  ")?.id).toBe("CAT_037");
    expect(getCategoryByName("Nonexistent Category")).toBeUndefined();
  });

  it("should handle boundary values, invalid inputs, and unknown aliases gracefully across all lookup helpers", () => {
    // getCategoryById boundary and invalid checks
    expect(getCategoryById("CAT_000")).toBeUndefined();
    expect(getCategoryById("CAT_076")).toBeUndefined();
    expect(getCategoryById("")).toBeUndefined();
    expect(getCategoryById("   ")).toBeUndefined();
    expect(getCategoryById("INVALID_ID")).toBeUndefined();
    expect(getCategoryById("cat_001")).toBeUndefined(); // strict ID matching

    // getCategoryByNumber boundary and invalid checks
    expect(getCategoryByNumber(0)).toBeUndefined();
    expect(getCategoryByNumber(76)).toBeUndefined();
    expect(getCategoryByNumber(-1)).toBeUndefined();
    expect(getCategoryByNumber(100)).toBeUndefined();
    expect(getCategoryByNumber(1.5)).toBeUndefined();
    expect(getCategoryByNumber(NaN)).toBeUndefined();

    // getCategoryByName boundary and invalid checks
    expect(getCategoryByName("")).toBeUndefined();
    expect(getCategoryByName("   ")).toBeUndefined();
    expect(getCategoryByName("Nonexistent Category")).toBeUndefined();
    expect(getCategoryByName("1. Lack of self-confidence")).toBeUndefined();

    // getCategoriesByGroup boundary and invalid checks
    expect(getCategoriesByGroup("GROUP_A" as CategoryGroupId).length).toBe(10);
    expect(getCategoriesByGroup("GROUP_H" as CategoryGroupId).length).toBe(7);
    expect(getCategoriesByGroup("GROUP_Z" as any)).toEqual([]);
    expect(getCategoriesByGroup("" as any)).toEqual([]);
    expect(getCategoriesByGroup("INVALID" as any)).toEqual([]);

    // getCategoriesByLegacyAlias boundary, case-insensitivity, whitespace trimming, and invalid checks
    expect(getCategoriesByLegacyAlias("HP002").length).toBe(1);
    expect(getCategoriesByLegacyAlias("hp002").length).toBe(1);
    expect(getCategoriesByLegacyAlias("  HP002  ").length).toBe(1);
    expect(getCategoriesByLegacyAlias("HP000")).toEqual([]);
    expect(getCategoriesByLegacyAlias("HP011")).toEqual([]);
    expect(getCategoriesByLegacyAlias("UNKNOWN")).toEqual([]);
    expect(getCategoriesByLegacyAlias("")).toEqual([]);
    expect(getCategoriesByLegacyAlias("   ")).toEqual([]);

    // getAllLegacyAliases check
    const allAliases = getAllLegacyAliases();
    expect(allAliases.length).toBe(10);
    expect(new Set(allAliases).size).toBe(10);
    allAliases.forEach((alias) => {
      expect(alias).toMatch(/^HP\d{3}$/);
    });
  });
});
