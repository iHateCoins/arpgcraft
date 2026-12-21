import { orbs } from "./orbs.ts";
import {
  classes,
  classNames,
  skills,
  skillNames,
  supports,
  type Buyer,
  type ClassName,
} from "./characters.ts";
import type { Workshop, Piece } from "./run.ts";
type Skill = Buyer["skill"];
type Support = Buyer["links"][number];
export type Exclusions = {
  classes: ClassName[];
  skills: Skill[];
  supports: Support[];
};
export const branches = [
  "Enchantment",
  "Reclamation",
  "Prosperity",
  "Recruitment",
  "Discovery",
  "Provisioning",
] as const;
// Rank IDs are permanent save keys. Each rank adds one glyph to future kits.
export const provisions = [
  ["awaken", "Apprentice Enchanter", [20, 45, 80, 130, 200]],
  ["add", "Apprentice Enhancer", [30, 75, 140]],
  ["reroll", "Apprentice Reforger", [20, 45, 80, 130, 200]],
  ["elevate", "Silvercraft", [125, 260]],
  ["ignite", "Goldsmith", [165, 320]],
  ["reforge", "Master Reforger", [375]],
  ["extend", "Master Artificer", [450]],
] as const;
export const provisionRanks = provisions.map(([key, name, prices]) => {
  const glyph = orbs.find((o) => o.id === key)!;
  return prices.map(
    (cost, i) =>
      [
        `kit-${key}-${i + 1}`,
        5,
        `${name} · ${i + 1}/${prices.length}`,
        cost,
        i === 0 ? ("" as const) : (`kit-${key}-${i}` as const),
        `Start each future run with one extra ${glyph.name}. Your current supplies stay the same.`,
      ] as const,
  );
});
export function startingStock(tree: Tree) {
  return orbs.map((o) => {
    const base =
      o.id === "awaken" ? 4 : o.id === "add" || o.id === "reroll" ? 2 : 0;
    const ranks = provisionRanks[provisions.findIndex(([key]) => key === o.id)];
    return (
      base + (ranks?.filter(([id]) => tree.owned.includes(id)).length ?? 0)
    );
  });
}
export const training = [
  [
    "quantity",
    4,
    "Item Quantity",
    "scout",
    [30, 65, 120, 205, 330],
    "+5% equipment found",
  ],
  [
    "find",
    4,
    "Magic Find",
    "scout",
    [35, 75, 130, 210, 340],
    "+10% increased magic and rare discovery",
  ],
  [
    "glyphs",
    4,
    "Glyph Hunter",
    "scout",
    [65, 145, 275],
    "+5% increased glyph discovery on later kills",
  ],
  [
    "region",
    4,
    "Deep Prospector",
    "prospect",
    [55, 130, 270],
    "+5% increased regional material discovery",
  ],
  [
    "treasure",
    4,
    "Treasure Hunter",
    "relic",
    [115, 245, 410],
    "+10% increased unique boss drop chance",
  ],
  [
    "extract",
    1,
    "Fine Extraction",
    "salvage",
    [60],
    "Normal recovery reaches 30%. Magic recovery reaches 50%.",
  ],
  [
    "refine",
    1,
    "Magic Extraction",
    "extract1",
    [130],
    "Magic recovery reaches 55%.",
  ],
  [
    "echoes",
    1,
    "Twin Imprint",
    "distill",
    [200, 390],
    "5% more chance to recover a second copy of a recovered glyph.",
  ],
] as const;
export const paths = training.map(([key, branch, name, root, costs, detail]) =>
  costs.map(
    (price, i) =>
      [
        `${key}${i + 1}`,
        branch,
        name + " · " + (i + 1) + "/" + costs.length,
        price,
        i === 0 ? root : (`${key}${i}` as const),
        detail,
      ] as const,
  ),
);
const catalogue = [
  [
    "spark",
    0,
    "Steady hands",
    18,
    "",
    "Each basic glyph has a 10% chance to remain in inventory after use.",
  ],
  [
    "focus",
    0,
    "Resonance",
    45,
    "spark",
    "Regional materials try one extra roll when seeking a favored modifier.",
  ],
  [
    "golden",
    0,
    "Goldsmith",
    90,
    "spark",
    "Advanced glyphs have a 10% chance to remain after use.",
  ],
  [
    "master",
    0,
    "Lasting imprint",
    165,
    "focus",
    "Regional materials have a 20% chance to remain after use.",
  ],
  [
    "scrap",
    1,
    "Scavenger",
    15,
    "",
    "Add 5 percentage points to normal and magic glyph recovery.",
  ],
  [
    "salvage",
    1,
    "Careful extraction",
    48,
    "scrap",
    "Add another 10 percentage points to normal and magic recovery.",
  ],
  [
    "rare",
    1,
    "Rare salvage",
    60,
    "scrap",
    "Raise rare recovery from 75% to 90%.",
  ],
  [
    "distill",
    1,
    "Distillation",
    125,
    "rare",
    "Rare items that yield a glyph always give an advanced one.",
  ],
  ["purse", 2, "Bounty", 20, "", "Bring home 3 extra gold per cleared zone."],
  [
    "bargain",
    2,
    "Guild discount",
    50,
    "purse",
    "Worn equipment costs 7 gold instead of 9.",
  ],
  [
    "chest",
    2,
    "Oak chest",
    35,
    "purse",
    "Add 20 stash spaces. Overflow moves in automatically.",
  ],
  ["vault", 2, "Iron vault", 105, "chest", "Add another 40 stash spaces."],
  [
    "windfall",
    2,
    "Treasure right",
    130,
    "bargain",
    "Bring home another 5 gold per cleared zone.",
  ],
  [
    "link2",
    3,
    "Second support",
    65,
    "",
    "Future recruits get two supports. Opens Aegis, Mending and Surety.",
  ],
  [
    "lining",
    3,
    "Reinforced lining",
    120,
    "link2",
    "Future recruits gain 55 life plus 3 per point of Maximum Life on gear, up to 130 extra life.",
  ],
  [
    "edge",
    3,
    "Honed edge",
    370,
    "lining",
    "Future recruits gain 9 damage per hit plus 3 per 4 points of their primary attributes on gear, up to 22 extra damage.",
  ],
  [
    "link3",
    3,
    "Third support",
    255,
    "link2",
    "Future recruits get three distinct supports.",
  ],
  [
    "link4",
    3,
    "Fourth support",
    720,
    "link3",
    "Future recruits get four distinct supports.",
  ],
  [
    "link5",
    3,
    "Fifth support",
    1500,
    "link4",
    "Future recruits get five distinct supports.",
  ],
  [
    "support1",
    3,
    "Support exclusion I",
    20,
    "",
    "Exclude one support from future offers.",
  ],
  [
    "support2",
    3,
    "Support exclusion II",
    65,
    "support1",
    "Exclude a second support.",
  ],
  [
    "skill1",
    3,
    "Skill exclusion I",
    35,
    "support1",
    "Exclude one active skill from future offers.",
  ],
  [
    "skill2",
    3,
    "Skill exclusion II",
    95,
    "skill1",
    "Exclude a second active skill.",
  ],
  [
    "class1",
    3,
    "Class exclusion I",
    60,
    "skill1",
    "Exclude one class from future offers.",
  ],
  ["class2", 3, "Class exclusion II", 145, "class1", "Exclude a second class."],
  [
    "scout",
    4,
    "Trail signs",
    20,
    "",
    "Find one additional equipment piece in each zone.",
  ],
  [
    "prospect",
    4,
    "Prospector",
    55,
    "scout",
    "Regional material discovery per kill rises from 16% to 26%.",
  ],
  [
    "relic",
    4,
    "Fine specimens",
    80,
    "scout",
    "Add 3 percentage points to rare equipment rolls.",
  ],
  [
    "cache",
    4,
    "Hidden cache",
    145,
    "prospect",
    "Recover one extra glyph on the first kill in every zone.",
  ],
  ...provisionRanks.flat(),
  ...paths.flat(),
] as const;
// Retain entry costs. More advanced ranks are long-term objectives.
export const nodes = catalogue.map(
  ([id, branch, label, cost, parent, detail]) => {
    const advanced = parent && branch !== 3;
    const price = advanced
      ? Math.round(cost * (cost >= 180 ? 5 : cost >= 70 ? 3 : 1.5))
      : cost;
    return [id, branch, label, price, parent, detail] as const;
  },
);
export type NodeId = (typeof nodes)[number][0];
export type Tree = { owned: NodeId[]; excluded: Exclusions };
export const emptyTree = (): Tree => ({
  owned: [],
  excluded: { classes: [], skills: [], supports: [] },
});
export const owns = (w: Workshop, id: NodeId) => w.tree.owned.includes(id);
export const capacity = (w: Workshop) =>
  20 + 20 * Number(owns(w, "chest")) + 40 * Number(owns(w, "vault"));
export function deposit(w: Workshop, it: Piece) {
  (w.stash.length < capacity(w) ? w.stash : w.overflow).push(it);
}
export function collect(w: Workshop) {
  w.stash.push(
    ...w.overflow.splice(0, Math.max(0, capacity(w) - w.stash.length)),
  );
}
export const slots = (t: Tree, key: keyof Exclusions) =>
  t.owned.filter((id) =>
    id.startsWith(key === "classes" ? "class" : key.slice(0, -1)),
  ).length;
export const linkCount = (t: Tree) =>
  1 + t.owned.filter((id) => id.startsWith("link")).length;
export const validLink = (skill: Skill, s: Support) => {
  const spec = classes[skills[skill].role];
  return (
    skills[skill].options.some((opt) => opt === s) &&
    (s !== "Drive" || spec.primary.some((p) => p === "Might")) &&
    (s !== "Depth" || spec.defenses.some((d) => d === "Ward"))
  );
};
export function options(t: Tree, skill: Skill) {
  return skills[skill].options.filter(
    (s) =>
      validLink(skill, s) &&
      !t.excluded.supports.includes(s) &&
      (linkCount(t) > 1 || !["Aegis", "Mending", "Surety"].includes(s)),
  );
}
export function allowed(t: Tree, job: ClassName) {
  return skillNames.filter(
    (s) =>
      skills[s].role === job &&
      !t.excluded.skills.includes(s) &&
      options(t, s).length >= linkCount(t),
  );
}
export const jobs = (t: Tree) =>
  classNames.filter(
    (c) => !t.excluded.classes.includes(c) && allowed(t, c).length,
  );
export const lists = {
  classes: classNames,
  skills: skillNames,
  supports: Object.keys(supports) as Support[],
};
export function possible(t: Tree) {
  for (const key of ["classes", "skills", "supports"] as const) {
    const a = t.excluded[key];
    if (
      !Array.isArray(a) ||
      new Set<string>(a).size !== a.length ||
      a.length > slots(t, key) ||
      a.some((s) => !(lists[key] as string[]).includes(s))
    )
      return false;
  }
  return jobs(t).length >= 3;
}
export function validTree(t: Tree) {
  if (
    !t ||
    !Array.isArray(t.owned) ||
    !t.excluded ||
    new Set(t.owned).size !== t.owned.length
  )
    return false;
  return (
    t.owned.every((id) =>
      nodes.some((n) => n[0] === id && (!n[4] || t.owned.includes(n[4]))),
    ) && possible(t)
  );
}
export function blocker(w: Workshop, id: NodeId) {
  const node = nodes.find((n) => n[0] === id);
  if (!node || w.fight || w.report) return "Return to the workshop first.";
  if (owns(w, id)) return "Purchased";
  if (!w.hero) return "Recruit a champion before buying upgrades.";
  const parent = nodes.find((n) => n[0] === node[4]);
  if (parent && !owns(w, parent[0])) return "Requires " + parent[2];
  if (!possible({ ...w.tree, owned: [...w.tree.owned, id] }))
    return "Clear some exclusions to keep three eligible classes.";
  if (w.gold < node[3]) return "Need " + (node[3] - w.gold) + " more gold";
  return "";
}

export function rank(w: Workshop, key: (typeof training)[number][0]) {
  return paths[training.findIndex((row) => row[0] === key)].filter((n) =>
    owns(w, n[0]),
  ).length;
}
