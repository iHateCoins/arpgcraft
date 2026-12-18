import { test } from "node:test";
import assert from "node:assert/strict";
import { start, act, advance, available } from "../src/game.ts";
import { store, retrieve, move, rename, tabCost } from "../src/stash.ts";
import { pack, unpack } from "../src/backup.ts";

test("storing the starting base reserves Awakening and cannot farm scrolls", () => {
  const w = start(0, 47);
  act(w, "buy");
  const id = w.stash[0].items[0].book.id;
  assert.equal(available(w, 0), false);
  act(w, "buy");
  assert.equal(w.item, undefined);
  assert.equal(w.scrolls, 1);
  assert.ok(retrieve(w, 0, id));
  act(w, "exchange");
  act(w, "use");
  assert.ok(w.item.mods.length);
  assert.ok(store(w, 0));
  advance(w, 30000);
  assert.equal(w.scrolls, 0);
  assert.ok(retrieve(w, 0, id));
  act(w, "sell");
  assert.ok(w.coins > 0);
});

test("full chests swap without losing gear, provenance or lock status", () => {
  const w = start(0, 47);
  w.scrolls = 0;
  w.coins = 2000;
  act(w, "buy");
  retrieve(w, 0, w.stash[0].items[0].book.id);
  for (let i = 0; i < 20; i++) act(w, "buy");
  const original = w.item;
  assert.equal(store(w, 0), false);
  const first = w.stash[0].items[0];
  first.locked = true;
  const before = structuredClone(first);
  assert.ok(retrieve(w, 0, first.book.id));
  assert.deepEqual(w.item, before);
  assert.equal(w.stash[0].items[0], original);
  const coins = w.coins;
  act(w, "addTab");
  assert.equal(w.coins, coins - 250);
  assert.equal(tabCost(w), 500);
  assert.ok(rename(w.stash[1], "Rings"));
  assert.equal(rename(w.stash[1], "<unsafe>"), false);
  assert.ok(move(w, 0, original.book.id, 1));
  const copy = unpack(pack(w));
  assert.deepEqual(copy.item, before);
  assert.deepEqual(copy.stash, w.stash);
  copy.stash[1].items.push(copy.item);
  assert.throws(() => unpack(pack(copy)));
});

test("locks prevent crafting, listing, destruction and sale", () => {
  const w = start(0, 47);
  act(w, "buy");
  retrieve(w, 0, w.stash[0].items[0].book.id);
  act(w, "exchange");
  w.item.locked = true;
  act(w, "use");
  assert.equal(w.stock.awaken, 1);
  w.item.locked = false;
  act(w, "use");
  w.item.locked = true;
  w.coins = 100;
  const before = pack(w);
  for (const action of ["sell", "deliver", "list"]) act(w, action, 10);
  assert.equal(pack(w), before);
  w.item.book.left = 0;
  act(w, "discard");
  assert.ok(w.item);
});

test("M8 saves gain an empty chest without replacing the forge", () => {
  const w = start(0, 47);
  act(w, "buy");
  retrieve(w, 0, w.stash[0].items[0].book.id);
  delete w.stash;
  const loaded = unpack(pack(w));
  assert.deepEqual(loaded.item, w.item);
  assert.deepEqual(loaded.stash, [{ name: "Equipment", items: [] }]);
});
