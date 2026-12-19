import { orbs } from "../src/orbs.ts";
import { retrieve } from "../src/stash.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, act, start, interval, restoreWorld } from "../src/game.ts";
import {
  expedition,
  runExpedition,
  loot,
  drops,
  readiness,
} from "../src/adventure.ts";
import { pool, bases } from "../src/items.ts";
const day = 86400000;
const item = (i, stat, value = 5) => ({
  base: bases[i],
  spent: 10,
  mods: [{ stat, value }],
});
function town() {
  const w = start(0, 55);
  w.buyers = w.buyers.slice(0, 2);
  for (const b of w.buyers)
    Object.assign(b, { skill: "Cleave", links: ["Drive"], coins: 0, level: 1 });
  return w;
}
test("self-found upgrades settle with limited earnings and storage over a century", () => {
  const w = start(0, 2);
  advance(w, 36500 * day);
  assert.ok(w.market.self > 0 && w.market.self < w.market.found * 0.15);
  assert.ok(
    w.buyers.every(
      (b) =>
        b.coins >= 40 + 10 * b.level &&
        Object.values(b.finds.orbs).reduce((a, c) => a + c, 0) ===
          12 + Math.floor(b.level / 3),
    ),
  );
  const snapshot = structuredClone(w.buyers);
  advance(w, 36501 * day);
  assert.deepEqual(w.buyers, snapshot);
});
test("income reopens shopping, purchased gear enables XP later and stalls again", () => {
  const w = town();
  w.listings = [{ item: item(0, "Might"), price: 16 }];
  advance(w, expedition);
  assert.equal(w.listings.length, 1);
  advance(w, 2 * expedition);
  assert.equal(w.coins, 16);
  assert.equal(w.buyers[0].level, 1);
  assert.ok(readiness(w.buyers[0]) >= 1);
  advance(w, day);
  assert.ok(w.buyers[0].level > 1);
  assert.ok(readiness(w.buyers[0]) < 1);
  const levels = w.adventure.levels;
  advance(w, 30 * day);
  assert.equal(w.adventure.levels, levels);
  w.listings = [{ item: item(7, "Life"), price: 2 }];
  advance(w, 31 * day);
  assert.ok(w.adventure.levels > levels);
});
test("offline replay equals repeated calls across expedition and trade boundaries", () => {
  const w = town();
  w.listings = [
    { item: item(0, "Might"), price: 16 },
    { item: item(7, "Life"), price: 12 },
    { item: item(5, "Guard"), price: 15 },
  ];
  const copy = structuredClone(w);
  for (let t = interval; t <= day; t += interval) advance(w, t);
  advance(copy, day);
  assert.deepEqual(w, copy);
  const snap = structuredClone(w);
  advance(w, day);
  assert.deepEqual(w, snap);
});
test("drop pools gate every currency, including the least common roll", () => {
  const seen = new Set();
  for (const level of [1, 2, 3, 5, 6, 8, 10, 12]) {
    for (let i = 0; i < 2000; i++) {
      const id = loot(level, i / 2000);
      assert.ok(drops[id][0] <= level);
      seen.add(id);
    }
    seen.add(loot(level, 0.9999999));
  }
  assert.deepEqual(seen, new Set(Object.keys(drops)));
});
test("NPC supplies are consumed once and proceeds reach the seller", () => {
  const w = town(),
    b = w.buyers[0];
  w.coins = 50;
  w.scrolls = 0;
  b.finds = { base: { base: bases[0], level: 6 }, orbs: {} };
  act(w, "source", 0);
  retrieve(w, 0, w.stash[0].items[0].book.id);
  assert.equal(b.coins, 11);
  assert.equal(b.finds.base, undefined);
  assert.ok(pool(w.item).some((o) => o.tier === 8));
  act(w, "exchange", 4);
  assert.equal(w.coins, 39);
  b.finds.orbs.ignite = 1;
  act(w, "exchange", 4);
  act(w, "exchange", 4);
  assert.equal(w.stock.ignite, 1);
  assert.equal(b.finds.orbs.ignite, 0);
  assert.equal(w.coins + b.coins, 50);
  assert.equal(b.coins, 11 + orbs[4].cost);
});
test("retirement disposes each equipped and displaced piece exactly once, including fallback sales", () => {
  const w = town();
  const b = w.buyers[0];
  Object.assign(b, { level: 100, veteran: 287, gear: [item(0, "Might")] });
  w.displaced = Array.from({ length: 199 }, () => ({
    owner: b.name,
    item: item(7, "Life"),
  }));
  runExpedition(w, expedition);
  const a = w.adventure;
  assert.equal(a.retirements, 1);
  assert.equal(w.buyers.length, 2);
  assert.equal(w.buyers[0].level, 1);
  assert.notEqual(w.buyers[0].name, b.name);
  assert.equal(a.destroyed + a.liquidated + a.gifts, 200);
  assert.ok(a.destroyed > 0 && a.liquidated > 0 && a.gifts === 1);
  assert.equal(a.estates.length, a.liquidated);
  assert.equal(w.displaced.length, 0);
  w.coins = 50;
  w.scrolls = 0;
  const lot = a.estates[0];
  act(w, "salvage");
  assert.equal(w.coins, 50 - lot.price);
  assert.equal(w.stash[0].items[0].spent, lot.price);
  assert.equal(a.estates.length, a.liquidated - 1);
  advance(w, day + expedition);
  assert.equal(a.estates.length, 0);
});
test("early departure occurs only on progression and keeps the same census", () => {
  const w = start(0, 1);
  for (const b of w.buyers)
    Object.assign(b, {
      level: 1,
      xp: 200,
      skill: "Cleave",
      links: ["Drive"],
      gear: [item(0, "Might")],
    });
  runExpedition(w, expedition);
  assert.ok(w.adventure.quits > 0);
  assert.equal(w.buyers.filter((b) => b.level === 1).length, w.adventure.quits);
  assert.equal(new Set(w.buyers.map((b) => b.name)).size, 500);
});
test("legacy save begins expeditions at its saved shopping clock", () => {
  const w = town();
  delete w.adventure;
  restoreWorld(w);
  assert.equal(w.adventure.next, expedition);
});
test("a well equipped veteran reaches 100 and remains active before retirement", () => {
  const w = town(),
    b = w.buyers[0];
  b.level = 99;
  b.cleared = 6;
  b.gear = [0, 2, 6, 7, 8, 9, 10, 11, 11, 12].map((i) => ({
    base: bases[i],
    level: 90,
    rare: true,
    spent: 300,
    mods: ["Might", "Life", "Ember", "Precision", "Haste", "Guard"].map(
      (stat) => ({ stat, tier: 1, value: 90 }),
    ),
  }));
  assert.ok(readiness(b) > 1);
  advance(w, 10 * expedition);
  assert.equal(b.level, 100);
  assert.equal(w.adventure.retirements, 0);
  advance(w, day + 10 * expedition);
  assert.equal(w.adventure.retirements, 1);
  assert.equal(w.buyers[0].level, 1);
});
