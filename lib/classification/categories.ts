/**
 * Canonical 75 Life Problem Categories Taxonomy for Valmiki Ramayana GPT.
 * 
 * Strict Canonical Specification:
 * - Exactly 9 Groups (Groups A to I).
 * - Exactly 75 Categories numbered 1 to 75 with stable IDs CAT_001 to CAT_075.
 * - Group distribution:
 *   - GROUP A: 10 categories
 *   - GROUP B: 10 categories
 *   - GROUP C: 8 categories
 *   - GROUP D: 8 categories
 *   - GROUP E: 8 categories
 *   - GROUP F: 8 categories
 *   - GROUP G: 8 categories
 *   - GROUP H: 7 categories
 *   - GROUP I: 8 categories
 *   Total: 75 categories.
 * 
 * Legacy Aliases:
 * - Maps original HP001–HP010 IDs to semantically appropriate categories without merging
 *   or altering the canonical 75 categories.
 */

export type GroupCode = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "I";

export type CategoryGroupId =
  | "GROUP_A"
  | "GROUP_B"
  | "GROUP_C"
  | "GROUP_D"
  | "GROUP_E"
  | "GROUP_F"
  | "GROUP_G"
  | "GROUP_H"
  | "GROUP_I";

export interface CategoryGroup {
  id: CategoryGroupId;
  code: GroupCode;
  name: string;
  expectedCount: number;
}

export interface ProblemCategory {
  id: string; // e.g. "CAT_001"
  categoryNumber: number; // 1 to 75
  name: string; // Canonical category name verbatim
  groupId: CategoryGroupId;
  groupName: string;
  groupCode: GroupCode;
  legacyAliases: string[]; // e.g. ["HP003"]
}

export const CATEGORY_GROUPS: readonly CategoryGroup[] = [
  {
    id: "GROUP_A",
    code: "A",
    name: "Self-confidence, Fear and Courage",
    expectedCount: 10,
  },
  {
    id: "GROUP_B",
    code: "B",
    name: "Family Relationships and Responsibilities",
    expectedCount: 10,
  },
  {
    id: "GROUP_C",
    code: "C",
    name: "Friendship, Trust and Betrayal",
    expectedCount: 8,
  },
  {
    id: "GROUP_D",
    code: "D",
    name: "Leadership and Decision-Making",
    expectedCount: 8,
  },
  {
    id: "GROUP_E",
    code: "E",
    name: "Anger, Ego and Emotional Control",
    expectedCount: 8,
  },
  {
    id: "GROUP_F",
    code: "F",
    name: "Difficulties, Failures and Resilience",
    expectedCount: 8,
  },
  {
    id: "GROUP_G",
    code: "G",
    name: "Ethics, Truth and Dharma",
    expectedCount: 8,
  },
  {
    id: "GROUP_H",
    code: "H",
    name: "Relationships, Respect and Loyalty",
    expectedCount: 7,
  },
  {
    id: "GROUP_I",
    code: "I",
    name: "Purpose, Discipline and Personal Growth",
    expectedCount: 8,
  },
] as const;

export const CATEGORIES_75: readonly ProblemCategory[] = [
  // GROUP A: Self-confidence, Fear and Courage (10)
  {
    id: "CAT_001",
    categoryNumber: 1,
    name: "Lack of self-confidence",
    groupId: "GROUP_A",
    groupName: "Self-confidence, Fear and Courage",
    groupCode: "A",
    legacyAliases: ["HP003"],
  },
  {
    id: "CAT_002",
    categoryNumber: 2,
    name: "Fear of failure",
    groupId: "GROUP_A",
    groupName: "Self-confidence, Fear and Courage",
    groupCode: "A",
    legacyAliases: [],
  },
  {
    id: "CAT_003",
    categoryNumber: 3,
    name: "Fear of difficult situations",
    groupId: "GROUP_A",
    groupName: "Self-confidence, Fear and Courage",
    groupCode: "A",
    legacyAliases: ["HP001"],
  },
  {
    id: "CAT_004",
    categoryNumber: 4,
    name: "Fear of uncertainty",
    groupId: "GROUP_A",
    groupName: "Self-confidence, Fear and Courage",
    groupCode: "A",
    legacyAliases: ["HP001"],
  },
  {
    id: "CAT_005",
    categoryNumber: 5,
    name: "Lack of courage",
    groupId: "GROUP_A",
    groupName: "Self-confidence, Fear and Courage",
    groupCode: "A",
    legacyAliases: [],
  },
  {
    id: "CAT_006",
    categoryNumber: 6,
    name: "Self-doubt",
    groupId: "GROUP_A",
    groupName: "Self-confidence, Fear and Courage",
    groupCode: "A",
    legacyAliases: ["HP003"],
  },
  {
    id: "CAT_007",
    categoryNumber: 7,
    name: "Overcoming hesitation",
    groupId: "GROUP_A",
    groupName: "Self-confidence, Fear and Courage",
    groupCode: "A",
    legacyAliases: [],
  },
  {
    id: "CAT_008",
    categoryNumber: 8,
    name: "Finding inner strength",
    groupId: "GROUP_A",
    groupName: "Self-confidence, Fear and Courage",
    groupCode: "A",
    legacyAliases: [],
  },
  {
    id: "CAT_009",
    categoryNumber: 9,
    name: "Facing challenges",
    groupId: "GROUP_A",
    groupName: "Self-confidence, Fear and Courage",
    groupCode: "A",
    legacyAliases: [],
  },
  {
    id: "CAT_010",
    categoryNumber: 10,
    name: "Developing mental strength",
    groupId: "GROUP_A",
    groupName: "Self-confidence, Fear and Courage",
    groupCode: "A",
    legacyAliases: [],
  },

  // GROUP B: Family Relationships and Responsibilities (10)
  {
    id: "CAT_011",
    categoryNumber: 11,
    name: "Family responsibilities",
    groupId: "GROUP_B",
    groupName: "Family Relationships and Responsibilities",
    groupCode: "B",
    legacyAliases: [],
  },
  {
    id: "CAT_012",
    categoryNumber: 12,
    name: "Respecting parents",
    groupId: "GROUP_B",
    groupName: "Family Relationships and Responsibilities",
    groupCode: "B",
    legacyAliases: [],
  },
  {
    id: "CAT_013",
    categoryNumber: 13,
    name: "Relationship with siblings",
    groupId: "GROUP_B",
    groupName: "Family Relationships and Responsibilities",
    groupCode: "B",
    legacyAliases: [],
  },
  {
    id: "CAT_014",
    categoryNumber: 14,
    name: "Family misunderstandings",
    groupId: "GROUP_B",
    groupName: "Family Relationships and Responsibilities",
    groupCode: "B",
    legacyAliases: [],
  },
  {
    id: "CAT_015",
    categoryNumber: 15,
    name: "Family conflicts",
    groupId: "GROUP_B",
    groupName: "Family Relationships and Responsibilities",
    groupCode: "B",
    legacyAliases: ["HP005"],
  },
  {
    id: "CAT_016",
    categoryNumber: 16,
    name: "Balancing personal wishes and family duties",
    groupId: "GROUP_B",
    groupName: "Family Relationships and Responsibilities",
    groupCode: "B",
    legacyAliases: [],
  },
  {
    id: "CAT_017",
    categoryNumber: 17,
    name: "Responsibility towards children",
    groupId: "GROUP_B",
    groupName: "Family Relationships and Responsibilities",
    groupCode: "B",
    legacyAliases: [],
  },
  {
    id: "CAT_018",
    categoryNumber: 18,
    name: "Family loyalty",
    groupId: "GROUP_B",
    groupName: "Family Relationships and Responsibilities",
    groupCode: "B",
    legacyAliases: [],
  },
  {
    id: "CAT_019",
    categoryNumber: 19,
    name: "Difficult family decisions",
    groupId: "GROUP_B",
    groupName: "Family Relationships and Responsibilities",
    groupCode: "B",
    legacyAliases: [],
  },
  {
    id: "CAT_020",
    categoryNumber: 20,
    name: "Maintaining family relationships",
    groupId: "GROUP_B",
    groupName: "Family Relationships and Responsibilities",
    groupCode: "B",
    legacyAliases: ["HP005"],
  },

  // GROUP C: Friendship, Trust and Betrayal (8)
  {
    id: "CAT_021",
    categoryNumber: 21,
    name: "Choosing good friends",
    groupId: "GROUP_C",
    groupName: "Friendship, Trust and Betrayal",
    groupCode: "C",
    legacyAliases: [],
  },
  {
    id: "CAT_022",
    categoryNumber: 22,
    name: "Building trust",
    groupId: "GROUP_C",
    groupName: "Friendship, Trust and Betrayal",
    groupCode: "C",
    legacyAliases: [],
  },
  {
    id: "CAT_023",
    categoryNumber: 23,
    name: "Broken trust",
    groupId: "GROUP_C",
    groupName: "Friendship, Trust and Betrayal",
    groupCode: "C",
    legacyAliases: ["HP004"],
  },
  {
    id: "CAT_024",
    categoryNumber: 24,
    name: "Betrayal by friends",
    groupId: "GROUP_C",
    groupName: "Friendship, Trust and Betrayal",
    groupCode: "C",
    legacyAliases: ["HP004"],
  },
  {
    id: "CAT_025",
    categoryNumber: 25,
    name: "Loyalty in friendship",
    groupId: "GROUP_C",
    groupName: "Friendship, Trust and Betrayal",
    groupCode: "C",
    legacyAliases: [],
  },
  {
    id: "CAT_026",
    categoryNumber: 26,
    name: "Helping friends during difficulties",
    groupId: "GROUP_C",
    groupName: "Friendship, Trust and Betrayal",
    groupCode: "C",
    legacyAliases: [],
  },
  {
    id: "CAT_027",
    categoryNumber: 27,
    name: "Friendship and responsibility",
    groupId: "GROUP_C",
    groupName: "Friendship, Trust and Betrayal",
    groupCode: "C",
    legacyAliases: [],
  },
  {
    id: "CAT_028",
    categoryNumber: 28,
    name: "Understanding people's intentions",
    groupId: "GROUP_C",
    groupName: "Friendship, Trust and Betrayal",
    groupCode: "C",
    legacyAliases: [],
  },

  // GROUP D: Leadership and Decision-Making (8)
  {
    id: "CAT_029",
    categoryNumber: 29,
    name: "Leadership qualities",
    groupId: "GROUP_D",
    groupName: "Leadership and Decision-Making",
    groupCode: "D",
    legacyAliases: ["HP006"],
  },
  {
    id: "CAT_030",
    categoryNumber: 30,
    name: "Decision-making under pressure",
    groupId: "GROUP_D",
    groupName: "Leadership and Decision-Making",
    groupCode: "D",
    legacyAliases: ["HP008"],
  },
  {
    id: "CAT_031",
    categoryNumber: 31,
    name: "Taking responsibility",
    groupId: "GROUP_D",
    groupName: "Leadership and Decision-Making",
    groupCode: "D",
    legacyAliases: ["HP006"],
  },
  {
    id: "CAT_032",
    categoryNumber: 32,
    name: "Managing a team",
    groupId: "GROUP_D",
    groupName: "Leadership and Decision-Making",
    groupCode: "D",
    legacyAliases: [],
  },
  {
    id: "CAT_033",
    categoryNumber: 33,
    name: "Choosing the right advisors",
    groupId: "GROUP_D",
    groupName: "Leadership and Decision-Making",
    groupCode: "D",
    legacyAliases: [],
  },
  {
    id: "CAT_034",
    categoryNumber: 34,
    name: "Strategic thinking",
    groupId: "GROUP_D",
    groupName: "Leadership and Decision-Making",
    groupCode: "D",
    legacyAliases: [],
  },
  {
    id: "CAT_035",
    categoryNumber: 35,
    name: "Handling criticism as a leader",
    groupId: "GROUP_D",
    groupName: "Leadership and Decision-Making",
    groupCode: "D",
    legacyAliases: [],
  },
  {
    id: "CAT_036",
    categoryNumber: 36,
    name: "Responsible use of authority",
    groupId: "GROUP_D",
    groupName: "Leadership and Decision-Making",
    groupCode: "D",
    legacyAliases: [],
  },

  // GROUP E: Anger, Ego and Emotional Control (8)
  {
    id: "CAT_037",
    categoryNumber: 37,
    name: "Controlling anger",
    groupId: "GROUP_E",
    groupName: "Anger, Ego and Emotional Control",
    groupCode: "E",
    legacyAliases: ["HP002"],
  },
  {
    id: "CAT_038",
    categoryNumber: 38,
    name: "Overcoming ego",
    groupId: "GROUP_E",
    groupName: "Anger, Ego and Emotional Control",
    groupCode: "E",
    legacyAliases: ["HP007"],
  },
  {
    id: "CAT_039",
    categoryNumber: 39,
    name: "Managing jealousy",
    groupId: "GROUP_E",
    groupName: "Anger, Ego and Emotional Control",
    groupCode: "E",
    legacyAliases: [],
  },
  {
    id: "CAT_040",
    categoryNumber: 40,
    name: "Handling sadness",
    groupId: "GROUP_E",
    groupName: "Anger, Ego and Emotional Control",
    groupCode: "E",
    legacyAliases: ["HP009"],
  },
  {
    id: "CAT_041",
    categoryNumber: 41,
    name: "Emotional balance",
    groupId: "GROUP_E",
    groupName: "Anger, Ego and Emotional Control",
    groupCode: "E",
    legacyAliases: [],
  },
  {
    id: "CAT_042",
    categoryNumber: 42,
    name: "Managing frustration",
    groupId: "GROUP_E",
    groupName: "Anger, Ego and Emotional Control",
    groupCode: "E",
    legacyAliases: [],
  },
  {
    id: "CAT_043",
    categoryNumber: 43,
    name: "Controlling impulsive decisions",
    groupId: "GROUP_E",
    groupName: "Anger, Ego and Emotional Control",
    groupCode: "E",
    legacyAliases: [],
  },
  {
    id: "CAT_044",
    categoryNumber: 44,
    name: "Developing patience",
    groupId: "GROUP_E",
    groupName: "Anger, Ego and Emotional Control",
    groupCode: "E",
    legacyAliases: ["HP010"],
  },

  // GROUP F: Difficulties, Failures and Resilience (8)
  {
    id: "CAT_045",
    categoryNumber: 45,
    name: "Overcoming failure",
    groupId: "GROUP_F",
    groupName: "Difficulties, Failures and Resilience",
    groupCode: "F",
    legacyAliases: [],
  },
  {
    id: "CAT_046",
    categoryNumber: 46,
    name: "Handling unexpected loss",
    groupId: "GROUP_F",
    groupName: "Difficulties, Failures and Resilience",
    groupCode: "F",
    legacyAliases: ["HP009"],
  },
  {
    id: "CAT_047",
    categoryNumber: 47,
    name: "Dealing with difficult circumstances",
    groupId: "GROUP_F",
    groupName: "Difficulties, Failures and Resilience",
    groupCode: "F",
    legacyAliases: [],
  },
  {
    id: "CAT_048",
    categoryNumber: 48,
    name: "Remaining hopeful",
    groupId: "GROUP_F",
    groupName: "Difficulties, Failures and Resilience",
    groupCode: "F",
    legacyAliases: [],
  },
  {
    id: "CAT_049",
    categoryNumber: 49,
    name: "Perseverance",
    groupId: "GROUP_F",
    groupName: "Difficulties, Failures and Resilience",
    groupCode: "F",
    legacyAliases: [],
  },
  {
    id: "CAT_050",
    categoryNumber: 50,
    name: "Coping with disappointment",
    groupId: "GROUP_F",
    groupName: "Difficulties, Failures and Resilience",
    groupCode: "F",
    legacyAliases: [],
  },
  {
    id: "CAT_051",
    categoryNumber: 51,
    name: "Recovering from setbacks",
    groupId: "GROUP_F",
    groupName: "Difficulties, Failures and Resilience",
    groupCode: "F",
    legacyAliases: [],
  },
  {
    id: "CAT_052",
    categoryNumber: 52,
    name: "Staying determined during hardship",
    groupId: "GROUP_F",
    groupName: "Difficulties, Failures and Resilience",
    groupCode: "F",
    legacyAliases: [],
  },

  // GROUP G: Ethics, Truth and Dharma (8)
  {
    id: "CAT_053",
    categoryNumber: 53,
    name: "Speaking the truth",
    groupId: "GROUP_G",
    groupName: "Ethics, Truth and Dharma",
    groupCode: "G",
    legacyAliases: [],
  },
  {
    id: "CAT_054",
    categoryNumber: 54,
    name: "Keeping promises",
    groupId: "GROUP_G",
    groupName: "Ethics, Truth and Dharma",
    groupCode: "G",
    legacyAliases: [],
  },
  {
    id: "CAT_055",
    categoryNumber: 55,
    name: "Understanding responsibility and duty",
    groupId: "GROUP_G",
    groupName: "Ethics, Truth and Dharma",
    groupCode: "G",
    legacyAliases: [],
  },
  {
    id: "CAT_056",
    categoryNumber: 56,
    name: "Choosing between right and wrong",
    groupId: "GROUP_G",
    groupName: "Ethics, Truth and Dharma",
    groupCode: "G",
    legacyAliases: ["HP008"],
  },
  {
    id: "CAT_057",
    categoryNumber: 57,
    name: "Acting ethically under pressure",
    groupId: "GROUP_G",
    groupName: "Ethics, Truth and Dharma",
    groupCode: "G",
    legacyAliases: [],
  },
  {
    id: "CAT_058",
    categoryNumber: 58,
    name: "Justice and fairness",
    groupId: "GROUP_G",
    groupName: "Ethics, Truth and Dharma",
    groupCode: "G",
    legacyAliases: [],
  },
  {
    id: "CAT_059",
    categoryNumber: 59,
    name: "Honoring commitments",
    groupId: "GROUP_G",
    groupName: "Ethics, Truth and Dharma",
    groupCode: "G",
    legacyAliases: [],
  },
  {
    id: "CAT_060",
    categoryNumber: 60,
    name: "Understanding consequences of actions",
    groupId: "GROUP_G",
    groupName: "Ethics, Truth and Dharma",
    groupCode: "G",
    legacyAliases: [],
  },

  // GROUP H: Relationships, Respect and Loyalty (7)
  {
    id: "CAT_061",
    categoryNumber: 61,
    name: "Respecting others",
    groupId: "GROUP_H",
    groupName: "Relationships, Respect and Loyalty",
    groupCode: "H",
    legacyAliases: [],
  },
  {
    id: "CAT_062",
    categoryNumber: 62,
    name: "Loyalty in relationships",
    groupId: "GROUP_H",
    groupName: "Relationships, Respect and Loyalty",
    groupCode: "H",
    legacyAliases: [],
  },
  {
    id: "CAT_063",
    categoryNumber: 63,
    name: "Maintaining healthy boundaries",
    groupId: "GROUP_H",
    groupName: "Relationships, Respect and Loyalty",
    groupCode: "H",
    legacyAliases: [],
  },
  {
    id: "CAT_064",
    categoryNumber: 64,
    name: "Understanding different perspectives",
    groupId: "GROUP_H",
    groupName: "Relationships, Respect and Loyalty",
    groupCode: "H",
    legacyAliases: [],
  },
  {
    id: "CAT_065",
    categoryNumber: 65,
    name: "Handling relationship conflicts",
    groupId: "GROUP_H",
    groupName: "Relationships, Respect and Loyalty",
    groupCode: "H",
    legacyAliases: [],
  },
  {
    id: "CAT_066",
    categoryNumber: 66,
    name: "Respecting individual dignity",
    groupId: "GROUP_H",
    groupName: "Relationships, Respect and Loyalty",
    groupCode: "H",
    legacyAliases: [],
  },
  {
    id: "CAT_067",
    categoryNumber: 67,
    name: "Balancing loyalty and personal judgment",
    groupId: "GROUP_H",
    groupName: "Relationships, Respect and Loyalty",
    groupCode: "H",
    legacyAliases: [],
  },

  // GROUP I: Purpose, Discipline and Personal Growth (8)
  {
    id: "CAT_068",
    categoryNumber: 68,
    name: "Finding purpose in life",
    groupId: "GROUP_I",
    groupName: "Purpose, Discipline and Personal Growth",
    groupCode: "I",
    legacyAliases: [],
  },
  {
    id: "CAT_069",
    categoryNumber: 69,
    name: "Self-discipline",
    groupId: "GROUP_I",
    groupName: "Purpose, Discipline and Personal Growth",
    groupCode: "I",
    legacyAliases: ["HP010"],
  },
  {
    id: "CAT_070",
    categoryNumber: 70,
    name: "Consistency in effort",
    groupId: "GROUP_I",
    groupName: "Purpose, Discipline and Personal Growth",
    groupCode: "I",
    legacyAliases: [],
  },
  {
    id: "CAT_071",
    categoryNumber: 71,
    name: "Personal development",
    groupId: "GROUP_I",
    groupName: "Purpose, Discipline and Personal Growth",
    groupCode: "I",
    legacyAliases: [],
  },
  {
    id: "CAT_072",
    categoryNumber: 72,
    name: "Learning from mistakes",
    groupId: "GROUP_I",
    groupName: "Purpose, Discipline and Personal Growth",
    groupCode: "I",
    legacyAliases: [],
  },
  {
    id: "CAT_073",
    categoryNumber: 73,
    name: "Developing wisdom",
    groupId: "GROUP_I",
    groupName: "Purpose, Discipline and Personal Growth",
    groupCode: "I",
    legacyAliases: [],
  },
  {
    id: "CAT_074",
    categoryNumber: 74,
    name: "Time and responsibility management",
    groupId: "GROUP_I",
    groupName: "Purpose, Discipline and Personal Growth",
    groupCode: "I",
    legacyAliases: [],
  },
  {
    id: "CAT_075",
    categoryNumber: 75,
    name: "Making meaningful life choices",
    groupId: "GROUP_I",
    groupName: "Purpose, Discipline and Personal Growth",
    groupCode: "I",
    legacyAliases: [],
  },
];

// Lookup indexes for high-performance retrieval
const CATEGORIES_BY_ID = new Map<string, ProblemCategory>(
  CATEGORIES_75.map((c) => [c.id, c])
);

const CATEGORIES_BY_NUMBER = new Map<number, ProblemCategory>(
  CATEGORIES_75.map((c) => [c.categoryNumber, c])
);

const CATEGORIES_BY_NAME = new Map<string, ProblemCategory>(
  CATEGORIES_75.map((c) => [c.name.toLowerCase(), c])
);

export function getCategoryById(id: string): ProblemCategory | undefined {
  return CATEGORIES_BY_ID.get(id);
}

export function getCategoryByNumber(num: number): ProblemCategory | undefined {
  return CATEGORIES_BY_NUMBER.get(num);
}

export function getCategoryByName(name: string): ProblemCategory | undefined {
  return CATEGORIES_BY_NAME.get(name.trim().toLowerCase());
}

export function getCategoriesByGroup(groupId: CategoryGroupId): ProblemCategory[] {
  return CATEGORIES_75.filter((c) => c.groupId === groupId);
}

export function getCategoriesByLegacyAlias(legacyId: string): ProblemCategory[] {
  const norm = legacyId.trim().toUpperCase();
  return CATEGORIES_75.filter((c) => c.legacyAliases.includes(norm));
}

export function getAllLegacyAliases(): string[] {
  const aliases = new Set<string>();
  for (const cat of CATEGORIES_75) {
    for (const alias of cat.legacyAliases) {
      aliases.add(alias);
    }
  }
  return Array.from(aliases).sort();
}
