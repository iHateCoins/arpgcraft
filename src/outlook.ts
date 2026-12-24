import { families, pool, type Item, type Side } from "./items.ts";
import { rarity, type Orb } from "./orbs.ts";
import { materials } from "./loot.ts";

type Mod = Item["mods"][number];
/** What a strike would do to one slot. */
export type Fate = "stay" | "replace" | "risk" | "reroll" | "open" | "new" | "may";
export type Slot = { mod?: Mod; fate: Fate; chance?: number };
export type Outlook = { Prefix: Slot[]; Suffix: Slot[]; text: string };
export const sides: Side[] = ["Prefix", "Suffix"];
const room = (it: Item) => (it.rare ? 3 : 1);

/** Chance that the next modifier lands on each side, using the forge's own weights. */
export function sideOdds(it: Item, kind: "magic" | "rare"): Record<Side, number> {
  const options = pool(it, kind), total = options.reduce((sum, o) => sum + o.weight, 0);
  const share = (side: Side) =>
    total ? options.filter((o) => families[o.stat].side === side).reduce((sum, o) => sum + o.weight, 0) / total : 0;
  return { Prefix: share("Prefix"), Suffix: share("Suffix") };
}
/** Read an item as it stands, or as a chosen glyph or material would leave it. Changes nothing. */
export function outlook(it: Item, tool?: Orb["id"] | number): Outlook {
  const lay = (cap: number, filled: Fate, empty: (side: Side, first: boolean) => Slot) =>
    Object.fromEntries(sides.map((side) => {
      const mods = it.mods.filter((m) => families[m.stat].side === side);
      const list: Slot[] = mods.map((mod) => ({ mod, fate: filled }));
      while (list.length < cap) list.push(empty(side, list.length === mods.length));
      return [side, list];
    })) as Record<Side, Slot[]>;
  const open = (): Slot => ({ fate: "open" });
  const landing = (cap: number, kind: "magic" | "rare", bare = it) => {
    const odds = sideOdds(bare, kind);
    return lay(cap, "stay", (side, first) => (first && odds[side] ? { fate: "new", chance: odds[side] } : open()));
  };
  const count = it.mods.length;
  if (typeof tool === "number")
    return { ...lay(1, "replace", () => ({ fate: "may" })), text: `Rerolls ${count === 1 ? "its modifier" : "both modifiers"}. ${materials[tool].effect}` };
  switch (tool) {
    case "awaken":
      return { ...landing(1, "magic"), text: "Adds one modifier and makes this item magic." };
    case "ignite":
      return { ...lay(3, "replace", () => ({ fate: "may" })), text: "Makes this item rare with 4 to 6 new modifiers." };
    case "add":
      return { ...landing(1, "magic"), text: "Fills the open slot and keeps the other modifier." };
    case "reroll":
      return { ...lay(1, "replace", () => ({ fate: "may" })), text: "Wipes this item, then rolls a prefix, a suffix, or both." };
    case "elevate":
      return { ...landing(3, "rare"), text: "Makes this item rare, keeps what it has and adds one modifier." };
    case "extend":
      return { ...landing(3, "rare"), text: "Adds one modifier and keeps the rest." };
    case "reforge":
      return { ...lay(3, "replace", () => ({ fate: "may" })), text: `Wipes all ${count} modifiers and rolls 4 to 6 new ones.` };
    case "remove":
      return { ...lay(3, "risk", open), text: `Erases one modifier at random. Each has a 1 in ${count} chance.` };
    case "polish":
      return { ...lay(room(it), "reroll", open), text: "Keeps every modifier and rerolls its number within the same tier." };
    default:
      return { ...lay(room(it), "stay", open), text: rarity(it) === "Normal" ? "This item has no modifiers yet." : "" };
  }
}
