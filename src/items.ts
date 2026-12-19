// Original early-game tuning. Higher bands remain out of the town shop
// until adventurers can supply them.
export const bases = [
  "Cinder blade",
  "Yew wand",
  "Ash buckler",
  "Bronze edge",
  "Willow rod",
  "Oak shield",
  "Iron coif",
  "Quilted coat",
  "Hide gloves",
  "Trail boots",
  "Braided belt",
  "Copper ring",
  "Glass pendant",
] as const;
export type Base = (typeof bases)[number];
export const stats = [
  "Might",
  "Focus",
  "Life",
  "Haste",
  "Mana",
  "Guard",
  "Ember",
  "Resolve",
  "Precision",
  "FireRes",
  "ColdRes",
  "LightningRes",
] as const;
type Stat = (typeof stats)[number];
type Side = "Prefix" | "Suffix";
type Slot =
  | "amulet"
  | "ring"
  | "belt"
  | "boots"
  | "gloves"
  | "body"
  | "helm"
  | "blade"
  | "wand"
  | "shield";
export type Mod = { stat: Stat; value: number; tier?: number };
export type Item = {
  locked?: boolean;
  relic?: number;
  crafted?: boolean;
  book?: import("./trade.ts").RecordBook;
  unique?: string;
  base: Base;
  rare?: boolean;
  mods: Mod[];
  spent: number;
  level?: number;
};
export const catalogue: Record<
  Base,
  { slot: Slot; level: number; cost: number; power: number }
> = {
  "Cinder blade": { slot: "blade", level: 1, cost: 5, power: 3 },
  "Yew wand": { slot: "wand", level: 1, cost: 5, power: 3 },
  "Ash buckler": { slot: "shield", level: 1, cost: 5, power: 3 },
  "Bronze edge": { slot: "blade", level: 3, cost: 11, power: 6 },
  "Willow rod": { slot: "wand", level: 3, cost: 11, power: 6 },
  "Oak shield": { slot: "shield", level: 3, cost: 11, power: 6 },
  "Iron coif": { slot: "helm", level: 1, cost: 5, power: 3 },
  "Quilted coat": { slot: "body", level: 1, cost: 5, power: 3 },
  "Hide gloves": { slot: "gloves", level: 1, cost: 5, power: 3 },
  "Trail boots": { slot: "boots", level: 1, cost: 5, power: 3 },
  "Braided belt": { slot: "belt", level: 1, cost: 5, power: 3 },
  "Copper ring": { slot: "ring", level: 1, cost: 5, power: 3 },
  "Glass pendant": { slot: "amulet", level: 1, cost: 5, power: 3 },
};
export const families: Record<
  Stat,
  { side: Side; weights: Record<"blade" | "wand" | "shield", number> }
> = {
  Might: { side: "Prefix", weights: { blade: 5, wand: 1, shield: 2 } },
  Focus: { side: "Prefix", weights: { blade: 1, wand: 5, shield: 2 } },
  Life: { side: "Prefix", weights: { blade: 2, wand: 2, shield: 5 } },
  Haste: { side: "Suffix", weights: { blade: 5, wand: 3, shield: 1 } },
  Mana: { side: "Suffix", weights: { blade: 1, wand: 5, shield: 2 } },
  Ember: { side: "Prefix", weights: { blade: 3, wand: 3, shield: 1 } },
  Resolve: { side: "Suffix", weights: { blade: 1, wand: 2, shield: 4 } },
  Precision: { side: "Suffix", weights: { blade: 4, wand: 2, shield: 1 } },
  FireRes: { side: "Suffix", weights: { blade: 0, wand: 0, shield: 2 } },
  ColdRes: { side: "Suffix", weights: { blade: 0, wand: 0, shield: 2 } },
  LightningRes: { side: "Suffix", weights: { blade: 0, wand: 0, shield: 2 } },
  Guard: { side: "Suffix", weights: { blade: 2, wand: 0, shield: 5 } },
};
const bands = [
  { tier: 10, level: 1, required: 1, min: 1, max: 5, weight: 100 },
  { tier: 9, level: 3, required: 3, min: 6, max: 8, weight: 45 },
  { tier: 8, level: 6, required: 5, min: 9, max: 12, weight: 22 },
  { tier: 1, level: 82, required: 82, min: 83, max: 100, weight: 2 },
  { tier: 2, level: 65, required: 65, min: 63, max: 82, weight: 3 },
  { tier: 3, level: 49, required: 49, min: 47, max: 62, weight: 4 },
  { tier: 4, level: 35, required: 35, min: 35, max: 46, weight: 5 },
  { tier: 5, level: 24, required: 24, min: 25, max: 34, weight: 6 },
  { tier: 6, level: 16, required: 16, min: 18, max: 24, weight: 7 },
  { tier: 7, level: 10, required: 10, min: 13, max: 17, weight: 8 },
];
export function band(m: Mod) {
  const row = bands.find((b) => b.tier === (m.tier ?? 10));
  if (!row) throw Error("Unknown tier");
  return row;
}
export function required(item: Item) {
  return Math.max(
    catalogue[item.base].level,
    ...item.mods.map((m) => band(m).required),
  );
}
export function pool(item: Item, rarity: "magic" | "rare" = "magic") {
  const base = catalogue[item.base],
    level = item.level ?? base.level;
  if (!Number.isInteger(level) || level < base.level)
    throw Error("Invalid item level");
  return stats.flatMap((stat) => {
    const { side, weights } = families[stat];
    const group =
      base.slot === "blade" || base.slot === "wand" || base.slot === "shield"
        ? base.slot
        : null;
    const affinity = group
      ? weights[group]
      : ["ring", "amulet"].includes(base.slot)
        ? 3
        : ["gloves", "boots"].includes(base.slot)
          ? weights.blade
          : weights.shield;
    if (!affinity || item.mods.some((m) => m.stat === stat)) return [];
    const count = item.mods.filter(
      (m) => families[m.stat].side === side,
    ).length;
    if (count >= (rarity === "magic" ? 1 : 3)) return [];
    return bands
      .filter((b) => b.level <= level)
      .map((b) => ({ ...b, stat, weight: b.weight * affinity }));
  });
}
export function draw(
  item: Item,
  random: () => number,
  rarity: "magic" | "rare" = "magic",
): Mod {
  const options = pool(item, rarity);
  let target = random() * options.reduce((s, o) => s + o.weight, 0);
  for (const o of options) {
    target -= o.weight;
    if (target < 0)
      return {
        stat: o.stat,
        tier: o.tier,
        value: o.min + Math.floor(random() * (o.max - o.min + 1)),
      };
  }
  throw Error("No eligible modifier");
}

// Keep existing base keys for save files, recipe pools and contracts.
// Only introductory item-level 1 gear belongs to the Worn set.
const worn: Partial<Record<Base, string>> = {
  "Cinder blade": "Worn Blade",
  "Yew wand": "Worn Wand",
  "Ash buckler": "Worn Buckler",
  "Iron coif": "Worn Helm",
  "Quilted coat": "Worn Coat",
  "Hide gloves": "Worn Gloves",
  "Trail boots": "Worn Boots",
  "Braided belt": "Worn Belt",
  "Copper ring": "Worn Ring",
  "Glass pendant": "Worn Pendant",
};
export const starters = bases.filter((base) => catalogue[base].level === 1);
type Identity = Pick<Item, "base" | "level">;
export function isWorn(it: Identity) {
  return (it.level ?? catalogue[it.base].level) === 1 && !!worn[it.base];
}
export function baseName(it: Identity) {
  return isWorn(it) ? worn[it.base]! : it.base;
}
export function itemName(it: Identity & Pick<Item, "unique">) {
  return it.unique ?? baseName(it);
}
