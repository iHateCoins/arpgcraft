import { armorStyle, catalogue, bases, innates, starters, isWorn, varieties, type Item } from "./items.ts";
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
export function equipmentIcon(it: Pick<Item, "base" | "level">): string {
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
    const cell = slot === "helm" ? 6 : slot === "gloves" ? 8 : slot === "boots" ? 9 : 7;
    const image = slot === "body" && (style === "Cloth" || style === "Leather")
      ? '<span aria-hidden="true" class="gear class-art" style="background-position:' + (style === "Cloth" ? "66.67%" : "100%") + ' 100%"></span>'
      : icon(cell);
    return image.replace('class="gear', 'class="gear armor ' + (isWorn(it) ? 'salvage ' : '') + style);
  }
  if (i >= 13) {
    const cell = ((i - 13) % 8) + (isWorn(it) ? 0 : 8);
    return `<span aria-hidden="true" class="gear class-art ${isWorn(it) ? "salvage" : ""}" style="background-position:${((cell % 4) * 100) / 3}% ${(Math.floor(cell / 4) * 100) / 3}%"></span>`;
  }
  return isWorn(it) ? salvage(starters.indexOf(it.base), "g" + i) : icon(i);
}
