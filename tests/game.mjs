import { test } from "node:test";
import assert from "node:assert/strict";
import { start, act, advance, interval } from "../src/game.ts";
function opening(seed = 5) {
  const w = start(0, seed);
  act(w, "buy", 0);
  act(w, "purchase", 0);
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
    act(w, "purchase", 0);
    act(w, "use", 0);
    assert.equal(w.item.mods.length, 1);
  }
});
test("unaffordable listing can always be reclaimed", () => {
  const w = opening();
  act(w, "list", 5000);
  advance(w, 1e12);
  act(w, "return", 0);
  act(w, "sell");
  assert.ok(w.coins >= 10);
});
test("contract pays once, then rotates", () => {
  const w = opening();
  act(w, "deliver");
  assert.equal(w.coins, 22);
  act(w, "buy");
  act(w, "purchase", 0);
  act(w, "use", 0);
  act(w, "deliver");
  assert.equal(w.coins, 12);
  advance(w, w.refresh);
  assert.equal(w.contract, 1);
  assert.equal(w.claimed, false);
});
test("offline replay equals active play and transfers gold once", () => {
  const w = opening();
  w.item.mods = [{ stat: "Might", value: 5 }];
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
  assert.equal(w.buyers.filter((b) => b.gear.length).length, 1);
  act(w, "buy");
  act(w, "purchase", 0);
  act(w, "use", 0);
  w.item.mods = [{ stat: "Mana", value: 5 }];
  act(w, "list", 1);
  advance(w, 1200000);
  assert.equal(w.listings.length, 1);
});
test("seeded additions use opposite slots and reroll replaces both", () => {
  const w = opening();
  w.coins = 20;
  act(w, "purchase", 1);
  act(w, "use", 1);
  assert.equal(w.item.mods.length, 2);
  assert.equal(
    w.item.mods.filter((m) =>
      ["Life", "Focus", "Might", "Ember"].includes(m.stat),
    ).length,
    1,
  );
  act(w, "purchase", 1);
  act(w, "use", 1);
  assert.equal(w.coins, 14);
  act(w, "purchase", 2);
  act(w, "use", 2);
  assert.equal(w.item.mods.length, 1);
  assert.equal(w.coins, 11);
});
