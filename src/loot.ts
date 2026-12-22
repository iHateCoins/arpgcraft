import { owns, rank } from "./tree.ts";
import { runCompatible, type ClassName } from "./characters.ts";
import {
  bases,
  catalogue,
  stats,
  draw,
  pool,
  type Base,
  type Item,
  type Mod,
} from "./items.ts";
import { rarity, orbs } from "./orbs.ts";
import type { Piece, Workshop } from "./run.ts";
export const actions = ["Keep", "Sell", "Dismantle"] as const;
export const rarities = ["Normal", "Magic", "Rare", "Unique"] as const;
export const fits = ["Any", "Usable", "Unusable"] as const;
export type Rule = {
  action: (typeof actions)[number];
  quality: string;
  base: string;
  fit: (typeof fits)[number];
  min: number;
  max: number;
  stat: string;
  tier: number;
  count: number;
  enabled: boolean;
};
export const blank = (): Rule => ({
  action: "Keep",
  quality: "Any",
  base: "Any",
  fit: "Any",
  min: 1,
  max: 100,
  stat: "Any",
  tier: 0,
  count: 0,
  enabled: true,
});
// Explicit rarities keep each action independently editable.
export const starterRule = (): Rule => ({
  ...blank(),
  action: "Sell",
  quality: "Normal",
  fit: "Unusable",
});
export const starterRules = (): Rule[] => [
  starterRule(),
  { ...blank(), action: "Dismantle", quality: "Magic", fit: "Unusable" },
  { ...blank(), action: "Dismantle", quality: "Rare", fit: "Unusable" },
];
export const canAddDismantle = (rules: Rule[]) =>
  rules.length === 1 && Object.entries(starterRule()).every(
    ([key, value]) => rules[0][key as keyof Rule] === value,
  );
export const materials = [
  {
    name: "Cinder Salt",
    region: "Borderlands",
    effect: "Favors Fire Damage, Fire Resistance and Maximum Life.",
    stats: ["Ember", "FireRes", "Life"],
  },
  {
    name: "Stormglass",
    region: "Forgotten Mines",
    effect: "Favors Ward, Cold Resistance and Lightning Resistance.",
    stats: ["Ward", "ColdRes", "LightningRes"],
  },
  {
    name: "Pale Resin",
    region: "Hollow Woods",
    effect: "Favors Dexterity, Dodge and Cold Resistance.",
    stats: ["Dexterity", "Dodge", "ColdRes"],
  },
  {
    name: "Royal Iron",
    region: "Fallen Keep",
    effect: "Favors Strength, Armour and Maximum Life.",
    stats: ["Might", "Guard", "Life"],
  },
  {
    name: "Heartcoal",
    region: "Ashen Wastes",
    effect: "Favors Fire Damage, Fire Resistance and Attack Speed.",
    stats: ["Ember", "FireRes", "Haste"],
  },
  {
    name: "Star Dust",
    region: "Shattered Citadel",
    effect: "Favors all three elemental resistances.",
    stats: ["ColdRes", "FireRes", "LightningRes"],
  },
];
export const relicName = "Fang of Gorath";
export const relics = [
  relicName,
  "Widow’s Coil",
  "Pale Promise",
  "Seal of the Keep",
  "Mordren’s Heart",
  "Last Star",
];
// Borderlands finds that change how any champion fights. The Fang Alpha and Gorath carry them.
export const finds: { name: string; base: Base; text: string; mods: Mod[] }[] = [
  {
    name: "Packbreaker",
    base: "Braided belt",
    text: "After each kill, the next hit strikes the whole pack.",
    mods: [
      { stat: "Life", value: 5, tier: 10 },
      { stat: "Resolve", value: 3, tier: 10 },
    ],
  },
  {
    name: "Cairnbreaker",
    base: "Glass pendant",
    text: "Every fifth hit staggers for 1s and shatters all plating. Bosses resist another stagger for 4s.",
    mods: [
      { stat: "Precision", value: 3, tier: 10 },
      { stat: "FireRes", value: 4, tier: 10 },
    ],
  },
];
export const uniqueNames = [...relics, ...finds.map((f) => f.name)];
export const uniqueBase = (name: string) =>
  finds.find((f) => f.name === name)?.base ?? "Copper ring";
export const uniqueText = (name: string) => finds.find((f) => f.name === name)?.text ?? "";
export const wears = (h: { gear: Item[] }, name: string) =>
  h.gear.some((it) => it.unique === name);
export const price = 9;
export type Receipt = {
  name: string;
  action: Rule["action"];
  coins: number;
  glyph: number;
  doubled?: boolean;
  quality?: (typeof rarities)[number];
  gain?: number;
};
const between = (n: number, a: number, b: number) =>
  Number.isInteger(n) && a <= n && n <= b;
export function validRule(r: Rule) {
  return (
    !!r &&
    actions.includes(r.action) &&
    ["Any", ...rarities].includes(r.quality) &&
    ["Any", ...bases].includes(r.base) &&
    fits.includes(r.fit) &&
    between(r.min, 1, 100) &&
    between(r.max, r.min, 100) &&
    ["Any", ...stats].includes(r.stat) &&
    between(r.tier, 0, 10) &&
    between(r.count, 0, 6) &&
    typeof r.enabled === "boolean"
  );
}
export function match(it: Item, r: Rule, job: ClassName) {
  const level = it.level ?? catalogue[it.base].level;
  const fit = runCompatible(job, it.base) ? "Usable" : "Unusable";
  return (
    r.enabled &&
    (r.quality === "Any" || r.quality === rarity(it)) &&
    (r.base === "Any" || r.base === it.base) &&
    (r.fit === "Any" || r.fit === fit) &&
    level >= r.min &&
    level <= r.max &&
    it.mods.length >= r.count &&
    ((r.stat === "Any" && !r.tier) ||
      it.mods.some(
        (m) =>
          (r.stat === "Any" || m.stat === r.stat) &&
          (!r.tier || (m.tier ?? 10) <= r.tier),
      ))
  );
}
export function decision(
  it: Item & { starter?: boolean },
  job: ClassName,
  rules: Rule[],
) {
  if (it.unique || it.starter) return "Keep";
  return rules.find((r) => match(it, r, job))?.action ?? "Keep";
}
export const value = (it: Item & { starter?: boolean }) =>
  it.starter ? 0 : it.unique ? 20 : 2 + it.mods.length;
export function recover(it: Piece, random: () => number, w?: Workshop) {
  if (it.starter) return -1;
  const quality = rarity(it);
  const boost = w?.tree
    ? Number(owns(w, "scrap")) * 0.05 + Number(owns(w, "salvage")) * 0.1
    : 0;
  const extraction = w ? rank(w, "extract") * 0.05 : 0;
  if (
    random() >=
    {
      Normal: 0.1 + boost + extraction,
      Magic: 0.3 + boost + extraction + (w ? rank(w, "refine") * 0.05 : 0),
      Rare: w && owns(w, "rare") ? 0.9 : 0.75,
      Unique: 1,
    }[quality]
  )
    return -1;
  const options =
    quality === "Unique" || (quality === "Rare" && w && owns(w, "distill"))
      ? [3, 4, 5, 6, 7, 8]
      : quality === "Rare"
        ? [0, 0, 1, 1, 2, 3, 4, 5, 6, 7, 8]
        : [0, 1, 2];
  return options[Math.floor(random() * options.length)];
}
export function creditGlyph(w: Workshop, glyph: number, random: () => number) {
  if (glyph < 0) return false;
  const chance = 0.05 * rank(w, "echoes");
  const doubled = chance > 0 && random() < chance;
  w.stock[glyph] += doubled ? 2 : 1;
  return doubled;
}
export function destroy(w: Workshop, id: number, random: () => number) {
  const index = w.stash.findIndex((it) => it.id === id);
  if (index < 0 || w.fight || !value(w.stash[index])) return null;
  const glyph = recover(w.stash.splice(index, 1)[0], random, w);
  creditGlyph(w, glyph, random);
  return glyph;
}
// A regional material rerolls a magic item. All legal families can still win.
export function eligible(it: Item, i: number) {
  return (
    !!materials[i] &&
    rarity(it) === "Magic" &&
    pool({ ...it, mods: [] }).some((m) => materials[i].stats.includes(m.stat))
  );
}
export function infuse(
  w: Workshop,
  id: number,
  i: number,
  random: () => number,
) {
  const it = [...w.stash, ...(w.hero?.gear ?? [])].find((g) => g.id === id);
  if (!it || w.fight || !w.materials[i] || !eligible(it, i)) return false;
  const next = { ...it, mods: [] as Mod[] };
  const n = it.mods.length;
  for (let j = 0; j < n; j++) {
    if (!pool(next).length) break;
    let m = draw(next, random);
    for (
      let k = 0;
      k < (owns(w, "focus") ? 3 : 2) && !materials[i].stats.includes(m.stat);
      k++
    )
      m = draw(next, random);
    next.mods.push(m);
  }
  it.mods = next.mods;
  w.materials[i]--;
  return true;
}
export function rollDrop(
  it: Piece,
  zone: number,
  random: () => number,
  boost = false,
  find = 0,
  guaranteed = false,
) {
  const roll = random();
  const rare = guaranteed ||
    roll < (0.015 + zone * 0.0025 + (boost ? 0.03 : 0)) * (1 + find / 100);
  const count = rare
    ? 3 + Math.floor(random() * 3)
    : roll < (0.34 + zone * 0.005) * (1 + find / 100)
      ? 1 + Number(random() < 0.2)
      : 0;
  if (rare) it.rare = true;
  const type = rare ? "rare" : "magic";
  while (it.mods.length < count && pool(it, type).length)
    it.mods.push(draw(it, random, type));
}
export function validReceipts(rows: Receipt[]) {
  return (
    Array.isArray(rows) &&
    rows.length <= 56 &&
    rows.every(
      (r) =>
        typeof r.name === "string" &&
        actions.includes(r.action) &&
        between(r.coins, 0, 20) &&
        (r.doubled === undefined || typeof r.doubled === "boolean") &&
        (r.quality === undefined || rarities.includes(r.quality)) &&
        (r.gain === undefined || between(r.gain, 1, 9999)) &&
        between(r.glyph, -1, orbs.length - 1),
    )
  );
}
