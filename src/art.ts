import { orbs, type Orb } from "./orbs.ts";
export function icon(i: number) {
  return `<span aria-hidden="true" class="gear g${i}" style="background-position:${((i % 4) * 100) / 3}% ${(Math.floor(i / 4) * 100) / 3}%"></span>`;
}
export function orbIcon(id: Orb["id"]) {
  const i = orbs.findIndex((o) => o.id === id);
  return `<span aria-hidden="true" class="gem" style="background-position:${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%"></span>`;
}
