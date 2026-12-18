import { slots } from "./stash.ts";
import { restoreWorld, type World } from "./game.ts";
import { skills } from "./characters.ts";
import { catalogue, families, band } from "./items.ts";

// Corruption check for portable backups. This is not authentication.
function checksum(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++)
    h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16);
}
export function pack(world: World) {
  const data = JSON.stringify(world);
  return JSON.stringify({
    format: "last-artificer/1",
    checksum: checksum(data),
    data,
  });
}
function check(ok: unknown): asserts ok {
  if (!ok) throw Error("Invalid town data");
}
export function unpack(file: string) {
  const { format, data, checksum: digest } = JSON.parse(file);
  check(
    format === "last-artificer/1" &&
      typeof data === "string" &&
      digest === checksum(data),
  );
  return decode(data);
}
export function decode(text: string): World {
  const w: World = JSON.parse(text, (key, v) => {
    check(!["__proto__", "constructor", "prototype"].includes(key));
    // Saved strings can appear in both text and quoted HTML attributes.
    check(!/[<>"&]/.test(key) && (typeof v !== "string" || !/[<>"&]/.test(v)));
    if (typeof v === "number") check(Number.isFinite(v));
    return v;
  });
  const natural = (n: number) => Number.isSafeInteger(n) && n >= 0;
  check(
    w &&
      natural(w.seed) &&
      natural(w.coins) &&
      natural(w.scrolls) &&
      natural(w.nextShop),
  );
  check(
    Array.isArray(w.buyers) &&
      w.buyers.length > 0 &&
      Array.isArray(w.listings) &&
      Array.isArray(w.history),
  );
  check(natural(w.adventure?.next ?? w.refresh));
  restoreWorld(w);
  check(
    natural(w.market.now) &&
      natural(w.adventure.next) &&
      Array.isArray(w.adventure.estates),
  );
  check(
    [
      w.market.sales,
      w.market.purchases,
      w.market.receipts,
      w.market.samples,
      w.displaced,
    ].every(Array.isArray),
  );
  check(
    w.market.sales.every((s) => typeof s === "string") &&
      w.market.purchases.every((s) => typeof s === "string"),
  );
  for (const r of w.market.receipts)
    check(
      Object.hasOwn(catalogue, r.base) &&
        Array.isArray(r.mods) &&
        r.mods.every((m) => Object.hasOwn(families, m.stat)),
    );
  for (const l of w.listings)
    check(
      l.price > 0 &&
        natural(l.price) &&
        (!l.comments || Array.isArray(l.comments)),
    );
  if (w.order) check(Object.hasOwn(families, w.order.stat));
  for (const b of w.buyers) {
    const find = b.finds?.base;
    if (find)
      check(
        Object.hasOwn(catalogue, find.base) &&
          natural(find.level) &&
          find.level >= catalogue[find.base].level &&
          find.level <= 100,
      );
    check(
      Object.hasOwn(skills, b.skill) &&
        Array.isArray(b.gear) &&
        Array.isArray(b.links) &&
        natural(b.level) &&
        b.level >= 1 &&
        b.level <= 100,
    );
  }
  check(Array.isArray(w.stash) && w.stash.length > 0);
  const ids = new Set([
    w.item?.book?.id,
    ...w.listings.map((l) => l.item.book?.id),
  ]);
  for (const chest of w.stash) {
    check(
      typeof chest.name === "string" &&
        chest.name.length <= 18 &&
        Array.isArray(chest.items) &&
        chest.items.length <= slots,
    );
    for (const item of chest.items) {
      check(
        item.book?.owner === "Artificer" &&
          natural(item.book.id) &&
          !ids.has(item.book.id),
      );
      ids.add(item.book.id);
    }
  }
  for (const it of [
    ...w.stash.flatMap((c) => c.items),
    ...w.buyers.flatMap((b) => b.gear),
    ...w.listings.map((l) => l.item),
    ...w.adventure.estates.map((l) => l.item),
    ...(w.item ? [w.item] : []),
  ]) {
    check(Object.hasOwn(catalogue, it.base) && Array.isArray(it.mods));
    for (const m of it.mods) {
      check(Object.hasOwn(families, m.stat) && natural(m.value));
      band(m);
    }
    if (it.book)
      check(
        Array.isArray(it.book.events) &&
          natural(it.book.left) &&
          it.book.left <= 2,
      );
  }
  return w;
}
