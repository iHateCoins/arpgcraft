import { band, draw, pool, type Item } from "./items.ts";

// Fixed run-shop prices. Only the first three are ever for sale.
export const orbs = [
  {
    id: "awaken",
    name: "Enchantment Glyph",
    cost: 5,
    effect: "Make magic with one modifier.",
  },
  {
    id: "add",
    name: "Enhancement Glyph",
    cost: 3,
    effect: "Fill the open magic slot.",
  },
  {
    id: "reroll",
    name: "Re-enchantment Glyph",
    cost: 3,
    effect: "Reroll magic gear with a prefix, a suffix, or both.",
  },
  {
    id: "elevate",
    name: "Silver Enhancement Glyph",
    cost: 7,
    effect: "Keep magic rolls and add one. Becomes rare.",
  },
  {
    id: "ignite",
    name: "Golden Enchantment Glyph",
    cost: 19,
    effect: "Make rare with 4–6 modifiers.",
  },
  {
    id: "reforge",
    name: "Golden Re-enchantment Glyph",
    cost: 11,
    effect: "Replace all rare rolls with 4–6 new ones.",
  },
  {
    id: "extend",
    name: "Golden Enhancement Glyph",
    cost: 16,
    effect: "Add one rare modifier.",
  },
  {
    id: "remove",
    name: "Nullification Glyph",
    cost: 9,
    effect: "Erase one random rare modifier.",
  },
  {
    id: "polish",
    name: "Prismatic Enchantment Glyph",
    cost: 24,
    effect: "Reroll every value within its tier.",
  },
] as const;
export type Orb = (typeof orbs)[number];
export function rarity(it: Item) {
  if (it.unique) return "Unique";
  return it.rare ? "Rare" : it.mods.length ? "Magic" : "Normal";
}
export function accepts(it: Item, orb: Orb) {
  if (it.unique) return false;
  const r = rarity(it);
  switch (orb.id) {
    case "ignite":
    case "awaken":
      return r === "Normal";
    case "add":
      return r === "Magic" && pool(it).length > 0;
    case "reroll":
      return r === "Magic";
    case "elevate":
      return r === "Magic" && pool(it, "rare").length > 0;
    case "reforge":
      return r === "Rare";
    case "extend":
      return r === "Rare" && pool(it, "rare").length > 0;
    case "remove":
      return r === "Rare" && it.mods.length > 1;
    case "polish":
      return r !== "Normal";
  }
}
export function applyOrb(
  it: Item,
  orb: Orb,
  random: () => number,
): Item {
  if (!accepts(it, orb)) throw Error("Incompatible glyph");
  const next = {
    ...it,
    mods: [...it.mods],
    spent: it.spent + orb.cost,
  };
  switch (orb.id) {
    case "awaken":
      next.mods = [draw({ ...it, mods: [] }, random)];
      break;
    case "reroll": {
      const layout = Math.floor(random() * 3);
      next.mods = [];
      if (layout !== 1) next.mods.push(draw(next, random, "magic", "Prefix"));
      if (layout !== 0) next.mods.push(draw(next, random, "magic", "Suffix"));
      break;
    }
    case "add":
      next.mods.push(draw(it, random));
      break;
    case "elevate":
    case "extend":
      next.rare = true;
      next.mods.push(draw(it, random, "rare"));
      break;
    case "ignite":
    case "reforge": {
      next.rare = true;
      next.mods = [];
      const roll = random();
      const size = roll < 0.65 ? 4 : roll < 0.92 ? 5 : 6;
      while (next.mods.length < size)
        next.mods.push(draw(next, random, "rare"));
      break;
    }
    case "remove":
      next.mods.splice(Math.floor(random() * next.mods.length), 1);
      break;
    case "polish":
      next.mods = it.mods.map((m) => {
        const b = band(m);
        return {
          ...m,
          value: b.min + Math.floor(random() * (b.max - b.min + 1)),
        };
      });
  }
  return next;
}
