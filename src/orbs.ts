import { band, draw, pool, type Item } from "./items.ts";

// Temporary merchant stock for testing until the population supplies orbs.
export const orbs = [
  {
    id: "awaken",
    name: "Awakening",
    cost: 5,
    effect: "Make magic with one modifier.",
  },
  { id: "add", name: "Echo", cost: 6, effect: "Fill the open magic slot." },
  {
    id: "reroll",
    name: "Flux",
    cost: 3,
    effect: "Replace all magic rolls with one.",
  },
  {
    id: "elevate",
    name: "Ascension",
    cost: 12,
    effect: "Keep magic rolls and add one. Becomes rare.",
  },
  {
    id: "ignite",
    name: "Sunfire",
    cost: 16,
    effect: "Make rare with 4–6 modifiers.",
  },
  {
    id: "reforge",
    name: "Tempest",
    cost: 12,
    effect: "Replace all rare rolls with 4–6 new ones.",
  },
  { id: "extend", name: "Crown", cost: 18, effect: "Add one rare modifier." },
  {
    id: "remove",
    name: "Eclipse",
    cost: 9,
    effect: "Erase one random rare modifier.",
  },
  {
    id: "polish",
    name: "Prism",
    cost: 8,
    effect: "Reroll every value within its tier.",
  },
] as const;
type Orb = (typeof orbs)[number];
export type Stock = Partial<Record<Orb["id"], number>>;
export function rarity(it: Item) {
  return it.rare ? "Rare" : it.mods.length ? "Magic" : "Normal";
}
export function accepts(it: Item, orb: Orb) {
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
export function applyOrb(it: Item, orb: Orb, random: () => number): Item {
  if (!accepts(it, orb)) throw Error("Incompatible orb");
  const next = { ...it, mods: [...it.mods], spent: it.spent + orb.cost };
  switch (orb.id) {
    case "awaken":
    case "reroll":
      next.mods = [draw({ ...it, mods: [] }, random)];
      break;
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
