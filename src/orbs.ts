import { band, draw, pool, type Item } from "./items.ts";

// Fixed M13.1 coin prices. The historical rarity weights stay in adventure.ts.
// Keep M12.2 unit costs for unused glyphs bought before the price change.
export const orbs = [
  {
    id: "awaken",
    name: "Enchantment Glyph",
    formerName: "Awakening",
    cost: 5,
    previousCost: 5,
    effect: "Make magic with one modifier.",
  },
  {
    id: "add",
    name: "Enhancement Glyph",
    formerName: "Echo",
    cost: 3,
    previousCost: 17,
    effect: "Fill the open magic slot.",
  },
  {
    id: "reroll",
    name: "Re-enchantment Glyph",
    formerName: "Flux",
    cost: 3,
    previousCost: 33,
    effect: "Reroll magic gear with a prefix, a suffix, or both.",
  },
  {
    id: "elevate",
    name: "Silver Enhancement Glyph",
    formerName: "Ascension",
    cost: 7,
    previousCost: 167,
    effect: "Keep magic rolls and add one. Becomes rare.",
  },
  {
    id: "ignite",
    name: "Golden Enchantment Glyph",
    formerName: "Sunfire",
    cost: 19,
    previousCost: 25,
    effect: "Make rare with 4–6 modifiers.",
  },
  {
    id: "reforge",
    name: "Golden Re-enchantment Glyph",
    formerName: "Tempest",
    cost: 11,
    previousCost: 250,
    effect: "Replace all rare rolls with 4–6 new ones.",
  },
  {
    id: "extend",
    name: "Golden Enhancement Glyph",
    formerName: "Crown",
    cost: 16,
    previousCost: 3660,
    effect: "Add one rare modifier.",
  },
  {
    id: "remove",
    name: "Nullification Glyph",
    formerName: "Eclipse",
    cost: 9,
    previousCost: 1042,
    effect: "Erase one random rare modifier.",
  },
  {
    id: "polish",
    name: "Prismatic Enchantment Glyph",
    formerName: "Prism",
    cost: 24,
    previousCost: 53125,
    effect: "Reroll every value within its tier.",
  },
] as const;
// Only translate material fields in pre-M12.2 records. Leave saved text intact.
export function glyphHistory(record: string, kind: "craft" | "purchase") {
  const pattern =
    kind === "craft"
      ? /^([A-Za-z]+)(?= · \d+ · )/
      : /^(?:\S+ · (?:\d+ × )?)([A-Za-z]+)(?= · \d+ (?:coins?|scrolls?)$)/;
  return record.replace(pattern, (prefix, old) => {
    const glyph = orbs.find((o) => o.formerName === old);
    return glyph ? prefix.slice(0, -old.length) + glyph.name : prefix;
  });
}
export type Orb = (typeof orbs)[number];
export type Stock = Partial<Record<Orb["id"], number>>;
export function nextGlyphCost(stock: Stock, orb: Orb): number {
  return stock[orb.id] ? orb.previousCost : orb.cost;
}
export function rarity(it: Item) {
  if (it.unique) return "Unique";
  return it.rare ? "Rare" : it.mods.length ? "Magic" : "Normal";
}
export function accepts(it: Item, orb: Orb) {
  if (it.locked || it.unique || (it.book && it.book.owner !== "Artificer"))
    return false;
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
  legacy = false,
): Item {
  if (it.book?.owner !== "Artificer")
    throw Error("Only the Artificer can craft");
  if (!accepts(it, orb)) throw Error("Incompatible glyph");
  const next = {
    ...it,
    crafted: true,
    mods: [...it.mods],
    spent: it.spent + (legacy ? orb.previousCost : orb.cost),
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
