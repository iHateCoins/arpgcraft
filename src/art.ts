import { bases, starters, isWorn, type Item } from "./items.ts";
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
  const i = bases.indexOf(it.base);
  if (i >= 29) {
    const prototype = ["Quilted coat", "Leather jerkin", "Linen robe"] as const;
    return equipmentIcon({ ...it, base: prototype[i - 29] }).replace(
      'class="gear ',
      'class="gear hybrid h' + i + " ",
    );
  }
  if (i >= 13) {
    const cell = ((i - 13) % 8) + (isWorn(it) ? 0 : 8);
    return `<span aria-hidden="true" class="gear class-art ${isWorn(it) ? "salvage" : ""}" style="background-position:${((cell % 4) * 100) / 3}% ${(Math.floor(cell / 4) * 100) / 3}%"></span>`;
  }
  return isWorn(it) ? salvage(starters.indexOf(it.base), "g" + i) : icon(i);
}
