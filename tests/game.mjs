import { orbs } from "../src/orbs.ts";
import { retrieve } from "../src/stash.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { start, act, advance, interval } from "../src/game.ts";
function opening(seed = 5) {
  const w = start(0, seed);
  act(w, "buy", 0);
  retrieve(w, 0, w.stash[0].items[0].book.id);
  act(w, "exchange", 0);
  act(w, "use", 0);
  return w;
}
test("two scrolls always fund another attempt after vendor sale", () => {
  for (let seed = 1; seed <= 500; seed++) {
    const w = opening(seed);
    assert.equal(w.scrolls, 0);
    assert.equal(w.item.mods.length, 1);
    act(w, "sell");
    assert.ok(w.coins >= 10);
    act(w, "buy", 1);
    retrieve(w, 0, w.stash[0].items[0].book.id);
    act(w, "exchange", 0);
    act(w, "use", 0);
    assert.equal(w.item.mods.length, 1);
  }
});
test("unaffordable listing can always be reclaimed", () => {
  const w = opening();
  w.coins = 50;
  act(w, "list", 5000);
  assert.equal(w.listings.length, 1);
  advance(w, 1e12);
  act(w, "return", 0);
  act(w, "sell");
  assert.ok(w.coins >= 10);
});
test("contract pays once, then rotates", () => {
  const w = opening();
  w.item.mods = [{ stat: "Might", value: 5 }];
  const reward = w.order.reward;
  act(w, "deliver");
  assert.equal(w.coins, reward);
  assert.equal(w.buyers[0].gear.length, 1);
  act(w, "buy");
  retrieve(w, 0, w.stash[0].items[0].book.id);
  act(w, "exchange", 0);
  act(w, "use", 0);
  act(w, "deliver");
  assert.equal(w.coins, reward - 10);
  advance(w, w.refresh);
  assert.ok(w.order && w.order.name !== w.buyers[0].name);
  assert.equal(w.claimed, false);
});
test("offline replay equals active play and transfers gold once", () => {
  const w = opening();
  w.item.mods = [{ stat: "Might", value: 5 }];
  w.coins = 1;
  act(w, "list", 16);
  const total = (s) => s.coins + s.buyers.reduce((a, b) => a + b.coins, 0);
  const copy = structuredClone(w);
  for (let t = interval; t <= 600000; t += interval) advance(copy, t);
  advance(w, 600000);
  advance(w, 600000);
  assert.deepEqual(w, copy);
  assert.equal(w.coins, 16);
  assert.equal(
    total(w),
    total(opening()) + w.adventure.income - w.adventure.departedGold,
  );
  assert.equal(
    w.buyers
      .flatMap((b) => b.gear)
      .filter((it) => it.book?.events.some(([, e]) => e.includes("Store sale")))
      .length,
    1,
  );
  act(w, "buy");
  retrieve(w, 0, w.stash[0].items[0].book.id);
  act(w, "exchange", 0);
  act(w, "use", 0);
  w.item.mods = [{ stat: "Mana", value: 5 }];
  act(w, "list", 1);
  advance(w, 1200000);
  assert.equal(w.listings.length, 1);
});
test("seeded additions use opposite slots and reroll replaces both", () => {
  const w = opening();
  w.coins = 60;
  act(w, "exchange", 1);
  act(w, "use", 1);
  assert.equal(w.item.mods.length, 2);
  assert.equal(
    w.item.mods.filter((m) =>
      ["Life", "Focus", "Might", "Ember"].includes(m.stat),
    ).length,
    1,
  );
  act(w, "use", 1);
  assert.equal(w.coins, 60 - orbs[1].cost);
  act(w, "exchange", 2);
  act(w, "use", 2);
  assert.equal(w.item.mods.length, 1);
  assert.equal(w.coins, 60 - orbs[1].cost - orbs[2].cost);
});
