// Original early-game tuning. Higher bands remain out of the town shop
// until adventurers can supply them.
export const bases = [
  "Cinder blade",
  "Yew wand",
  "Ash buckler",
  "Bronze edge",
  "Willow rod",
  "Oak shield",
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
] as const;
type Stat = (typeof stats)[number];
type Side = "Prefix" | "Suffix";
type Slot = "blade" | "wand" | "shield";
export type Mod = { stat: Stat; value: number; tier?: number };
export type Item = {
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
};
export const families: Record<
  Stat,
  { side: Side; weights: Record<Slot, number> }
> = {
  Might: { side: "Prefix", weights: { blade: 5, wand: 1, shield: 2 } },
  Focus: { side: "Prefix", weights: { blade: 1, wand: 5, shield: 2 } },
  Life: { side: "Prefix", weights: { blade: 2, wand: 2, shield: 5 } },
  Haste: { side: "Suffix", weights: { blade: 5, wand: 3, shield: 1 } },
  Mana: { side: "Suffix", weights: { blade: 1, wand: 5, shield: 2 } },
  Ember: { side: "Prefix", weights: { blade: 3, wand: 3, shield: 1 } },
  Resolve: { side: "Suffix", weights: { blade: 1, wand: 2, shield: 4 } },
  Precision: { side: "Suffix", weights: { blade: 4, wand: 2, shield: 1 } },
  Guard: { side: "Suffix", weights: { blade: 2, wand: 0, shield: 5 } },
};
const bands = [
  { tier: 10, level: 1, required: 1, min: 1, max: 5, weight: 100 },
  { tier: 9, level: 3, required: 3, min: 6, max: 8, weight: 45 },
  { tier: 8, level: 6, required: 5, min: 9, max: 12, weight: 22 },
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
    if (!weights[base.slot] || item.mods.some((m) => m.stat === stat))
      return [];
    const count = item.mods.filter(
      (m) => families[m.stat].side === side,
    ).length;
    if (count >= (rarity === "magic" ? 1 : 3)) return [];
    return bands
      .filter((b) => b.level <= level)
      .map((b) => ({ ...b, stat, weight: b.weight * weights[base.slot] }));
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
