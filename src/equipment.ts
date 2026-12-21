import { classes } from "./characters.ts";
import { catalogue, type Slot } from "./items.ts";
import { role, type Hero } from "./run.ts";

export const slotNames: Record<Slot, string> = {
  blade: "Sword",
  shield: "Shield",
  bow: "Bow",
  quiver: "Quiver",
  wand: "Wand",
  book: "Spellbook",
  dagger: "Dagger",
  staff: "War staff",
  axe: "Spirit axe",
  helm: "Helmet",
  body: "Body",
  gloves: "Gloves",
  belt: "Belt",
  boots: "Boots",
  ring: "Ring",
  amulet: "Amulet",
};
export function equipmentSlots(h: Hero) {
  const [main, off] = classes[role(h)].hands;
  const slots: Slot[] = [
    main,
    "helm",
    ...(off ? [off] : []),
    "body",
    "gloves",
    "belt",
    "amulet",
    "ring",
    "boots",
    "ring",
  ];
  return slots.map((slot, i) => {
    const index = slots.slice(0, i).filter((s) => s === slot).length;
    const piece = h.gear.filter((it) => catalogue[it.base].slot === slot)[
      index
    ];
    const label =
      slotNames[slot] +
      (slot === "ring" || slot === "dagger" ? " " + (index + 1) : "");
    return { slot, piece, label };
  });
}
