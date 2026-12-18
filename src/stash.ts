import type { World } from "./game.ts";
import type { Item } from "./items.ts";
import { player, remaining } from "./trade.ts";

export type Chest = { name: string; items: Item[] };
export const slots = 20;
export const newChest = (name = "Equipment"): Chest => ({ name, items: [] });
export const tabCost = (w: World) => 250 * w.stash.length;
export function rename(chest: Chest, name: string) {
  const value = name.trim();
  if (!value || value.length > 18 || /[<>"&]/.test(value)) return false;
  chest.name = value;
  return true;
}
export function store(w: World, index: number) {
  const chest = w.stash[index],
    item = w.item;
  if (
    !chest ||
    chest.items.length >= slots ||
    !item ||
    item.book?.owner !== player
  )
    return false;
  chest.items.push(item);
  delete w.item;
  return true;
}
export function retrieve(w: World, index: number, id: number) {
  const chest = w.stash[index];
  const pos = chest?.items.findIndex((i) => i.book?.id === id) ?? -1;
  if (pos < 0) return false;
  const item = chest.items[pos];
  if (w.item) chest.items[pos] = w.item;
  else chest.items.splice(pos, 1);
  w.item = item;
  return true;
}
export function move(w: World, index: number, id: number, target: number) {
  const from = w.stash[index],
    to = w.stash[target];
  const pos = from?.items.findIndex((i) => i.book?.id === id) ?? -1;
  if (pos < 0 || !to || to === from || to.items.length >= slots) return false;
  to.items.push(...from.items.splice(pos, 1));
  return true;
}
export function hasReserves(w: World) {
  return w.stash.some((c) =>
    c.items.some(
      (i) =>
        remaining(i) > 0 &&
        (i.mods.length > 0 || w.stock.awaken || w.stock.ignite || w.coins >= 5),
    ),
  );
}

export function spaceLeft(w: World) {
  return w.stash.reduce((n, c) => n + slots - c.items.length, 0);
}
export function destination(w: World, preferred = 0) {
  return w.stash[preferred]?.items.length < slots
    ? preferred
    : w.stash.findIndex((c) => c.items.length < slots);
}
