import { test } from "node:test";
import assert from "node:assert/strict";
import { trial } from "../tools/balance.mjs";
import { start, advance, interval } from "../src/game.ts";
import { bases } from "../src/items.ts";
import { readiness } from "../src/adventure.ts";

test("a pause stalls a stocked town and new production restores progress", () => {
  const idle = trial(1, "idle", 2),
    active = trial(1, "field", 2);
  assert(active.active > idle.active && active.sold > 0 && active.found > 0);
  assert.equal(active.rest, active.final);
  assert(active.resumed > 0);
  assert.equal(idle.active, idle.final);
});
test("a synchronized restock reaches different shoppers on the next pair of circuits", () => {
  const w = start(0, 3);
  const lot = {
    item: { base: bases[0], mods: [{ stat: "Might", value: 1 }], spent: 10 },
    price: 9999,
  };
  w.listings.push(lot);
  advance(w, interval);
  const first = [...lot.seen];
  advance(w, 40 * interval);
  assert.equal(lot.seen.length, w.buyers.length);
  lot.seen = [];
  advance(w, 41 * interval);
  assert.equal(lot.seen.length, 25);
  assert(lot.seen.every((name) => !first.includes(name)));
});
test("even perfect starter rares stall before level 30 and blank item levels cannot help", () => {
  const b = start(0, 12).buyers[0];
  Object.assign(b, {
    level: 30,
    skill: "Cleave",
    links: ["Drive", "Tempo", "Keen"],
  });
  b.gear = [0, 2, 6, 7, 8, 9, 10, 11, 11, 12].map((i) => ({
    base: bases[i],
    level: 1,
    spent: 30,
    rare: true,
    mods: ["Might", "Life", "Ember", "Haste", "Precision", "Guard"].map(
      (stat) => ({ stat, value: 5, tier: 10 }),
    ),
  }));
  const initial = readiness(b);
  assert(initial > 0 && initial < 1);
  for (const it of b.gear) it.level = 30;
  assert.equal(readiness(b), initial);
  for (const it of b.gear)
    for (const m of it.mods) Object.assign(m, { tier: 6, value: 20 });
  assert(readiness(b) > 1);
});
