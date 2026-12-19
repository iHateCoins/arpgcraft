import { regions, partySize } from "./realm.ts";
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
  for (const stock of [w.stock, w.legacyStock]) {
    check(stock && typeof stock === "object" && !Array.isArray(stock));
    for (const count of Object.values(stock)) check(natural(count));
  }
  for (const [id, count] of Object.entries(w.legacyStock))
    check(count <= (w.stock[id as keyof typeof w.stock] ?? 0));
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
  check(
    natural(w.realm.seed) &&
      natural(w.realm.revision) &&
      Array.isArray(w.realm.raids) &&
      w.realm.raids.length === regions.length,
  );
  const names = new Set(w.buyers.map((b) => b.name));
  check(names.size === w.buyers.length);
  for (const raid of w.realm.raids) {
    check(
      [raid.ready, raid.due, raid.wins, raid.losses, raid.drops].every(natural),
    );
    check(!raid.due || raid.due >= raid.ready);
    check(
      Array.isArray(raid.queue) &&
        raid.queue.every((name) => names.has(name)) &&
        new Set(raid.queue).size === raid.queue.length,
    );
    for (const report of [raid.first, raid.last]) {
      if (report === null) continue;
      check(
        natural(report.time) &&
          natural(report.left) &&
          natural(report.resist) &&
          typeof report.won === "boolean" &&
          Array.isArray(report.party) &&
          report.party.length <= partySize,
      );
      for (const m of report.party)
        check(
          typeof m.name === "string" &&
            Array.isArray(m.gear) &&
            m.gear.every((x) => typeof x === "string") &&
            (m.loot === undefined || typeof m.loot === "string"),
        );
    }
  }
  const bound = new Set();
  for (const b of w.buyers) {
    const n = b.cleared ?? 0;
    check(
      natural(n) &&
        n <= regions.length &&
        natural(b.deaths ?? 0) &&
        (b.trial === undefined || (b.trial === n && n < regions.length)),
    );
    const s = b.setback;
    if (s)
      check(
        [s.region, s.level, s.score, s.resist].every(natural) &&
          regions[s.region]?.stat === s.stat &&
          s.region < regions.length &&
          ["boss", "trial"].includes(s.stage),
      );
    const seen = new Set();
    for (const item of b.gear)
      if (item.relic !== undefined) {
        const r = regions[item.relic];
        check(
          natural(item.relic) &&
            r &&
            item.relic < n &&
            !seen.has(item.relic) &&
            item.unique === r.drop &&
            item.base === r.base &&
            item.book?.owner === b.name &&
            item.book.left === 0,
        );
        seen.add(item.relic);
        bound.add(item);
      }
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
    check(it.relic === undefined || bound.has(it));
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
