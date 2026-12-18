import { retrieve } from "../src/stash.ts";
// A scripted shopper can use only public actions and their own inventory.
import { start, advance, act, bases, sources } from "../src/game.ts";
import { catalogue } from "../src/items.ts";
import { orbs } from "../src/orbs.ts";
import assert from "node:assert/strict";
const day = 86400000,
  town = bases.flatMap((b, i) => (catalogue[b].level === 1 ? [i] : []));
export function trial(seed, style, days = 7) {
  const w = start(0, seed);
  let found = 0,
    made = 0,
    rare = 0,
    unsold = 0,
    merchant = 0;
  const levels = () => w.adventure.levels;
  function clear() {
    while (w.listings.length) {
      act(w, "return");
      act(w, "sell");
      assert(!w.item);
      unsold++;
    }
  }
  function batch() {
    clear();
    for (let j = 0; j < 5; j++) {
      const index = style === "blade" ? 0 : town[made % town.length];
      if (style === "field" && w.coins >= 60) {
        const owner = sources(w).get(index);
        if (owner) act(w, "source", w.buyers.indexOf(owner));
        if (w.stash[0].items.length) found++;
      }
      if (!w.stash[0].items.length) act(w, "buy", index);
      if (w.stash[0].items.length) retrieve(w, 0, w.stash[0].items[0].book.id);
      if (!w.item) break;
      if ((style === "sunfire" || style === "field") && w.coins >= 26)
        act(w, "exchange", 4);
      const orb = w.stock.ignite ? 4 : 0;
      if (!w.stock[orbs[orb].id]) act(w, "exchange", orb);
      act(w, "use", orb);
      assert(w.item.mods.length);
      made++;
      if (orb) rare++;
      act(w, "list", orb ? 40 + ((w.item.level ?? 1) - 1) : 16);
      if (w.item) {
        act(w, "sell");
        merchant++;
      }
    }
  }
  for (let d = 0; d < days; d++) {
    if (style !== "idle")
      for (let i = 0; i < 12; i++) {
        advance(w, day * d + 600000 * i);
        batch();
      }
    advance(w, day * (d + 1));
    clear();
  }
  const active = levels(),
    equipped = w.buyers.reduce((n, b) => n + b.gear.length, 0);
  advance(w, day * (days + 7));
  const rest = levels();
  advance(w, day * (days + 30));
  const snapshot = {
    seed,
    style,
    made,
    found,
    rare,
    sold: made - merchant - unsold,
    unsold,
    coins: w.coins,
    fees: w.market.fees + w.market.taxes,
    equipped,
    active,
    rest,
    final: levels(),
    peak: Math.max(...w.buyers.map((b) => b.level)),
    supply: w.buyers.reduce((n, b) => n + (b.finds?.orbs.ignite ?? 0), 0),
  };
  if (style !== "idle") {
    for (let i = 0; i < 12; i++) {
      advance(w, day * (days + 30) + 600000 * i);
      batch();
    }
    advance(w, day * (days + 31));
  }
  return { ...snapshot, resumed: levels() - snapshot.final };
}
if (import.meta.main) {
  for (const style of ["idle", "general", "blade", "sunfire", "field"]) {
    const rows = Array.from({ length: Number(process.argv[2] ?? 5) }, (_, i) =>
      trial(i + 1, style),
    );
    console.table(rows);
    console.log(
      style,
      Object.fromEntries(
        Object.keys(rows[0])
          .slice(2)
          .map((k) => [
            k,
            Number(
              (rows.reduce((n, row) => n + row[k], 0) / rows.length).toFixed(2),
            ),
          ]),
      ),
    );
  }
}
