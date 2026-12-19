import { test } from "node:test";
import assert from "node:assert/strict";
import { start, act, buyOrbs, purchaseLimit, advance } from "../src/game.ts";
import { spaceLeft, retrieve, store } from "../src/stash.ts";
import { orbs } from "../src/orbs.ts";
import { register } from "../src/trade.ts";
import { pack, unpack } from "../src/backup.ts";

const funded = () => ({ ...start(0, 7), coins: 5000, scrolls: 0 });

test("the opening scrolls work in either order before using the forge", () => {
  for (const order of [
    ["buy", "exchange"],
    ["exchange", "buy"],
  ]) {
    const w = start(0, 3);
    for (const action of order) {
      act(w, action);
      advance(w, 100);
    }
    assert.equal(w.item, undefined);
    assert.equal(w.scrolls, 0);
    assert.equal(w.stock.awaken, 1);
    assert.equal(spaceLeft(w), 19);
    assert.ok(retrieve(w, 0, w.stash[0].items[0].book.id));
    act(w, "use");
    assert.equal(w.item.mods.length, 1);
  }
});

test("ten bases and thirty orbs persist, and finishing an item leaves the forge empty", () => {
  const w = funded();
  for (let i = 0; i < 10; i++) act(w, "buy");
  assert.ok(buyOrbs(w, 0, 30));
  assert.equal(w.market.purchases.length, 1);
  assert.equal(w.coins, 4800);
  const next = unpack(pack(w));
  for (const action of ["sell", "list", "store"]) {
    assert.equal(next.item, undefined);
    const piece = next.stash[0].items[0];
    assert.ok(retrieve(next, 0, piece.book.id));
    act(next, "use");
    if (action === "store") assert.ok(store(next, 0));
    else act(next, action, 100);
    assert.equal(next.item, undefined);
  }
  assert.equal(next.stock.awaken, 27);
  assert.equal(spaceLeft(next), 12);
  assert.equal(next.listings.length, 1);
});

test("full stash blocks purchases before any charge or transfer, currency still fits", () => {
  const w = funded();
  for (let i = 0; i < 20; i++) act(w, "buy", 1);
  const seller = w.buyers[0];
  seller.finds = { orbs: {}, base: { base: "Bronze edge", level: 3 } };
  const item = register(
    w,
    { base: "Copper ring", spent: 0, mods: [{ stat: "Life", value: 4 }] },
    seller.name,
    0,
  );
  w.adventure.estates.push({
    item,
    price: 8,
    seller: seller.name,
    expires: 20000,
  });
  const before = pack(w);
  for (const action of ["buy", "source", "salvage"]) act(w, action);
  assert.equal(pack(w), before);
  assert.ok(buyOrbs(w, 0, 3));
  act(w, "addTab");
  act(w, "source");
  act(w, "salvage");
  assert.equal(w.stash[1].items.length, 2);
  assert.equal(w.item, undefined);
  assert.equal(seller.finds.base, undefined);
  assert.equal(w.adventure.estates.length, 0);
});

test("bulk purchases pay each supplier and reject invalid or unavailable quantities atomically", () => {
  const w = funded();
  const [a, b] = w.buyers;
  a.finds = { orbs: { ignite: 2, awaken: 1 } };
  b.finds = { orbs: { ignite: 3 } };
  const gold = [a.coins, b.coins, w.coins];
  assert.equal(purchaseLimit(w, 4), 5);
  const before = pack(w);
  for (const n of [-1, 0, 1.2, 6, Infinity, NaN])
    assert.equal(buyOrbs(w, 4, n), false);
  assert.equal(pack(w), before);
  assert.ok(buyOrbs(w, 4, 4));
  const cost = orbs[4].cost;
  assert.equal(a.coins, gold[0] + 2 * cost);
  assert.equal(b.coins, gold[1] + 2 * cost);
  assert.equal(w.coins, gold[2] - 4 * cost);
  assert.equal(purchaseLimit(w, 4), 1);
  assert.equal(w.stock.ignite, 4);
  assert.ok(buyOrbs(w, 0, 10));
  assert.equal(a.coins, gold[0] + 2 * cost + orbs[0].cost);
  assert.equal(a.finds.orbs.awaken, 0);
  assert.equal(w.stock.awaken, 10);
});

test("bulk spending reserves an opening orb for a stashed blank", () => {
  const w = funded();
  w.coins = 10 + orbs[1].cost * 2;
  act(w, "buy");
  assert.equal(purchaseLimit(w, 1), 2);
  assert.equal(buyOrbs(w, 1, 3), false);
  assert.ok(buyOrbs(w, 1, 2));
  assert.ok(buyOrbs(w, 0, 1));
});
