import { armorStyle, catalogue, bases, foundation, innates, starters, isWorn, varieties, type Base, type Item } from "./items.ts";
import { skillNames, type Build } from "./characters.ts";
import { orbs, type Orb } from "./orbs.ts";
export function icon(i: number) {
  return `<span aria-hidden="true" class="gear g${i}" style="background-position:${((i % 4) * 100) / 3}% ${(Math.floor(i / 4) * 100) / 3}%"></span>`;
}
export function orbIcon(id: Orb["id"]) {
  const i = orbs.findIndex((o) => o.id === id);
  return `<span aria-hidden="true" class="gem" style="background-position:${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%"></span>`;
}

export function salvage(i: number, shape = "") {
  return `<span aria-hidden="true" class="gear salvage ${shape}" style="background-position:${((i % 4) * 100) / 3}% ${Math.floor(i / 4) * 50}%"></span>`;
}
export const coinIcon = '<i class="mint" aria-hidden="true"></i>';
export const coin = (n: number | string) => `<span class="coin">${coinIcon}<span>${n}</span></span>`;
const cell = (kind: string, i: number, cols: number, rows: number) =>
  `<span aria-hidden="true" class="${kind}" style="background-position:${((i % cols) * 100) / (cols - 1)}% ${(Math.floor(i / cols) * 100) / (rows - 1)}%"></span>`;
export const skillIcon = (skill: Build["skill"]) => cell("rune skill-art", skillNames.indexOf(skill), 4, 4);
export const supportOrder: Build["links"][number][] = [
  "Drive", "Depth", "Cinders", "Keen", "Tempo", "Rend", "Rime", "Sunder", "Aegis", "Mending", "Surety", "Bulwark",
];
export const supportIcon = (link: Build["links"][number]) => cell("rune support-art", supportOrder.indexOf(link), 4, 3);
export const materialIcon = (i: number) => cell("rune material-art", i, 3, 2);

// Cells in the veteran and royal sheets, which share one layout. See tools/sheets.py.
const weapons = ["blade", "wand", "shield", "dagger", "book", "axe", "bow", "quiver", "staff"];
const styles = ["Plate", "Chain", "Leather", "Cloth"];
const trinkets: Partial<Record<Base, number>> = {
  "Braided belt": 25, "Studded girdle": 26, "Runner sash": 27, "Ember cord": 28,
  "Copper ring": 29, "Garnet ring": 30, "Iron band": 31, "Falcon ring": 32,
  "Glass pendant": 33, "Bone talisman": 34, "Cinder locket": 35, "Wolf tooth": 36,
};
export function finerCell(base: Base) {
  const { slot } = catalogue[base], style = armorStyle[base];
  if (style) return 9 + ["helm", "body", "gloves", "boots"].indexOf(slot) * 4 + styles.indexOf(style);
  return trinkets[base] ?? weapons.indexOf(slot);
}
/** Finds look veteran from grade III (level 22) and royal from grade V (level 42). */
export const look = (it: Pick<Item, "base" | "level" | "make">) => {
  const { grade } = foundation(it);
  return grade >= 5 ? "royal" : grade >= 3 ? "veteran" : "";
};
export function equipmentIcon(it: Pick<Item, "base" | "level" | "make">): string {
  const finer = look(it);
  if (finer) return cell("gear finer " + finer, finerCell(it.base), 7, 6);
  // Accessory varieties share one picture and differ by colour.
  if (innates[it.base]) {
    const kin = varieties(catalogue[it.base].slot),
      first = kin[0],
      image = isWorn(it) ? salvage(starters.indexOf(first), "g" + bases.indexOf(first)) : icon(bases.indexOf(first));
    return image.replace('class="gear', 'class="gear hue-' + innates[it.base]);
  }
  const i = bases.indexOf(it.base);
  const style = armorStyle[it.base];
  if (style) {
    const slot = catalogue[it.base].slot;
    const spot = slot === "helm" ? 6 : slot === "gloves" ? 8 : slot === "boots" ? 9 : 7;
    const image = slot === "body" && (style === "Cloth" || style === "Leather")
      ? '<span aria-hidden="true" class="gear class-art" style="background-position:' + (style === "Cloth" ? "66.67%" : "100%") + ' 100%"></span>'
      : icon(spot);
    return image.replace('class="gear', 'class="gear armor ' + (isWorn(it) ? 'salvage ' : '') + style);
  }
  if (i >= 13) {
    const spot = ((i - 13) % 8) + (isWorn(it) ? 0 : 8);
    return `<span aria-hidden="true" class="gear class-art ${isWorn(it) ? "salvage" : ""}" style="background-position:${((spot % 4) * 100) / 3}% ${(Math.floor(spot / 4) * 100) / 3}%"></span>`;
  }
  return isWorn(it) ? salvage(starters.indexOf(it.base), "g" + i) : icon(i);
}
