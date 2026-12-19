import { retrieve } from "../src/stash.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { act, advance, start, restoreWorld } from "../src/game.ts";
import {
  register,
  remaining,
  transfer,
  dispose,
  discover,
  qualification,
  player,
} from "../src/trade.ts";
import { orbs, applyOrb, rarity } from "../src/orbs.ts";
import { bases } from "../src/items.ts";
const item = () => ({
  base: bases[0],
  mods: [{ stat: "Might", value: 5 }],
  spent: 10,
});
function town() {
  const w = start(0, 88);
  w.scrolls = 0;
  w.coins = 500;
  w.buyers = w.buyers.slice(0, 2);
  w.buyers.forEach((b) =>
    Object.assign(b, {
      level: 4,
      skill: "Cleave",
      links: ["Drive"],
      coins: 60,
      thrift: 1,
    }),
  );
  return w;
}
test("a found base survives crafting, relisting and one final paid transfer", () => {
  const w = town(),
    a = w.buyers[0],
    b = w.buyers[1];
  a.finds = { base: { base: bases[0], level: 3 }, orbs: {} };
  act(w, "source", 0);
  retrieve(w, 0, w.stash[0].items[0].book.id);
  const id = w.item.book.id;
  assert.equal(remaining(w.item), 1);
  act(w, "exchange", 0);
  act(w, "use", 0);
  act(w, "exchange", 3); // no NPC stock
  assert.equal(w.stock.elevate, undefined);
  act(w, "list", 12);
  act(w, "return");
  act(w, "list", 12);
  assert.equal(w.market.fees, 2);
  const it = w.listings[0].item;
  assert.equal(it.book.id, id);
  assert.equal(remaining(it), 1);
  transfer(it, player, b.name, 0, "Test sale");
  const frozen = structuredClone(it);
  assert.throws(() => transfer(it, b.name, a.name, 0, "Gift"));
  assert.throws(() => applyOrb(it, orbs[2], () => 0));
  assert.deepEqual(frozen, it);
  dispose(w, b, it, 1);
  assert.equal(w.adventure.destroyed, 1);
  assert.equal(w.adventure.estates.length, 0);
});
test("two paid sales, real revenue, no duplicate or free item", () => {
  const w = town(),
    b = w.buyers[0];
  w.item = register(w, item(), player, 0);
  act(w, "list", 20);
  assert.equal(w.coins, 499);
  advance(w, 15000);
  assert.equal(w.market.taxes, 1);
  assert.equal(w.coins, 518);
  assert.equal(b.coins, 40);
  assert.equal(remaining(b.gear[0]), 1);
  assert.ok(w.claimed);
  const it = b.gear.pop();
  w.adventure.estates.push({
    item: it,
    seller: b.name,
    price: 8,
    expires: 50000,
  });
  act(w, "salvage");
  assert.equal(w.item, undefined);
  act(w, "bind");
  retrieve(w, 0, w.stash[0].items[0].book.id);
  assert.equal(b.coins, 48);
  assert.equal(w.coins, 510);
  assert.equal(remaining(w.item), 0);
  for (const action of ["sell", "deliver", "list"]) act(w, action, 2);
  assert.equal(w.item.book.id, it.book.id);
  assert.equal(w.listings.length, 0);
  act(w, "discard");
  assert.equal(w.item, undefined);
});
test("secondary purchase transfers coins from one NPC to another", () => {
  const w = town(),
    [buyer, owner] = w.buyers;
  const it = register(w, item(), owner.name, 0);
  w.adventure.estates.push({
    item: it,
    seller: owner.name,
    price: 7,
    expires: 80000,
  });
  w.nextShop = 0;
  advance(w, 0);
  assert.equal(buyer.coins, 53);
  assert.equal(owner.coins, 67);
  assert.equal(buyer.gear[0], it);
  assert.equal(remaining(it), 1);
  assert.equal(w.market.between, 1);
  assert.equal(w.coins, 500);
});
test("fixed expiry, no relisting or payment at the deadline", () => {
  const w = town(),
    b = w.buyers[1];
  w.adventure.estates.push({
    item: register(w, item(), b.name, 0),
    seller: b.name,
    price: 20,
    expires: 15000,
  });
  advance(w, 15000);
  act(w, "salvage");
  assert.equal(w.adventure.estates.length, 0);
  assert.equal(w.market.expired, 1);
  assert.equal(w.coins, 500);
});
test("all loot rarities arise independently of character skill and equipment", () => {
  const seen = {};
  let seed = 123;
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let j = 0; j < 100000; j++) {
    const x = discover(5, rnd);
    seen[rarity(x)] = (seen[rarity(x)] ?? 0) + 1;
  }
  assert.ok(seen.Normal > 98000 && seen.Normal < 99500);
  assert.ok(seen.Magic > 850 && seen.Magic < 1150);
  assert.ok(seen.Rare > 60 && seen.Rare < 140);
  assert.ok(seen.Unique > 0 && seen.Unique < 30);
});
test("legacy records migrate once and cannot manufacture extra transfers", () => {
  const w = town();
  delete w.market;
  w.buyers[0].gear = [item()];
  w.item = item();
  restoreWorld(w);
  const copy = structuredClone(w);
  restoreWorld(w);
  assert.deepEqual(w, copy);
  assert.equal(remaining(w.buyers[0].gear[0]), 0);
  assert.equal(remaining(w.item), 1);
});
test("guild checks modifier, rarity and compatibility, funds the upgrade once", () => {
  const w = town(),
    b = w.buyers[0];
  w.item = register(w, item(), player, 0);
  w.item.mods[0].stat = "Mana";
  assert.ok(!qualification(w, w.item));
  w.item.mods[0].stat = "Might";
  const expected = w.order.reward;
  act(w, "deliver");
  assert.equal(w.coins, 500 + expected);
  assert.equal(b.coins, 60);
  assert.equal(w.market.guild, expected);
  assert.equal(remaining(b.gear[0]), 1);
  assert.equal(w.claimed, true);
});
test("five slots, permanent expansion, and listing fees are not refundable", () => {
  const w = town();
  for (let j = 0; j < 6; j++) {
    w.item = register(w, item(), player, 0);
    act(w, "list", 101);
  }
  assert.equal(w.listings.length, 5);
  assert.equal(w.coins, 490);
  act(w, "expand");
  act(w, "list", 101);
  assert.equal(w.listings.length, 6);
  assert.equal(w.coins, 238);
  act(w, "return");
  assert.equal(w.coins, 238);
  assert.equal(restoreWorld(structuredClone(w)).market.stage, 1);
});
test("mixed clock replay preserves ownership and balances", () => {
  const w = start(0, 19);
  w.scrolls = 0;
  w.coins = 100;
  w.item = register(w, item(), player, 0);
  act(w, "list", 50);
  const copy = structuredClone(w);
  for (let t = 15000; t <= 7200000; t += 15000) advance(w, t);
  advance(copy, 7200000);
  assert.deepEqual(w, copy);
});
test("NPC custody prevents forging even when the NPC has a matching orb", () => {
  const w = town(),
    b = w.buyers[0];
  const it = register(w, item(), b.name, 0);
  b.gear = [it];
  b.finds = { orbs: { reroll: 100 } };
  const old = structuredClone(b);
  assert.throws(() => applyOrb(it, orbs[2], () => 0), /Artificer/);
  assert.deepEqual(b, old);
});
test("a real contract delivery on a field base binds the result without charging the client", () => {
  const w = town();
  const b = w.buyers[0];
  b.finds = { base: { base: bases[0], level: 2 }, orbs: {} };
  act(w, "source", 0);
  retrieve(w, 0, w.stash[0].items[0].book.id);
  act(w, "exchange", 0);
  act(w, "use", 0);
  w.item.mods = [{ tier: 10, stat: "Might", value: 5 }];
  const budget = b.coins;
  act(w, "deliver");
  assert.equal(b.coins, budget);
  assert.equal(remaining(b.gear[0]), 0);
  assert.equal(w.claimed, true);
  const equipment = structuredClone(b.gear[0]);
  b.gear = [];
  dispose(w, b, equipment, 1, true);
  assert.equal(w.adventure.destroyed, 1);
  assert.equal(w.adventure.estates.length, 0);
});
test("manual exchange cannot strand a normal base or overdraw its seller", () => {
  const w = town();
  w.coins = 10 + orbs[1].cost - 1;
  act(w, "buy");
  retrieve(w, 0, w.stash[0].items[0].book.id);
  act(w, "exchange", 1);
  assert.equal(w.coins, 5 + orbs[1].cost - 1);
  act(w, "exchange", 0);
  act(w, "use", 0);
  assert.equal(rarity(w.item), "Magic");
});
test("M5 displaced pieces survive as single-transfer lots", () => {
  const w = town();
  delete w.market;
  w.displaced = [{ item: item(), owner: w.buyers[0].name }];
  restoreWorld(w);
  assert.equal(w.displaced.length, 0);
  assert.equal(w.adventure.estates.length, 1);
  assert.equal(remaining(w.adventure.estates[0].item), 1);
});
