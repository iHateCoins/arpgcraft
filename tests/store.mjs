import { test } from "node:test";
import assert from "node:assert/strict";
import { act, advance, start, restoreWorld, interval } from "../src/game.ts";
import { register, player } from "../src/trade.ts";
import { reprice, feesPaid } from "../src/store.ts";
import { comparisons, quote } from "../src/storeView.ts";
function shop(price = 150) {
  const w = start(0, 92);
  w.scrolls = 0;
  w.coins = 100;
  w.item = register(
    w,
    { base: "Cinder blade", spent: 10, mods: [{ stat: "Might", value: 5 }] },
    player,
    0,
  );
  act(w, "list", price);
  return w;
}
test("infrequent feedback is replayable, tied to old prices and restricted to relevant builds", () => {
  const w = shop(),
    copy = structuredClone(w);
  advance(w, 300000);
  for (let t = interval; t <= 300000; t += interval) advance(copy, t);
  assert.deepEqual(w, copy);
  const l = w.listings[0];
  assert(
    l.comments.length > 0 &&
      l.comments.length <= 5 &&
      l.comments.length < l.seen.length,
  );
  assert(
    l.comments.every(
      (n) =>
        n.price === 150 &&
        ["Ravager", "Duelist", "Warden"].includes(n.archetype),
    ),
  );
  assert(reprice(w, l, 88));
  assert.equal(l.seen.length, 0);
  assert(l.comments.every((n) => n.price === 150));
  const silent = shop();
  for (const b of silent.buyers) b.skill = "Starfall";
  advance(silent, 300000);
  assert(!silent.listings[0].comments?.length);
});
test("watchers want an affordable upgrade and stale changes cannot charge after a sale", () => {
  const w = shop(20);
  for (const b of w.buyers)
    Object.assign(b, {
      skill: "Cleave",
      coins: 0,
      thrift: 1,
      links: ["Drive"],
    });
  advance(w, 285000);
  const l = w.listings[0];
  assert(l.watch.length > 0);
  assert(
    l.comments.length > 0 &&
      l.comments.every((n) => /save up|coins/.test(n.text)),
  );
  advance(w, 1200000);
  assert(!w.listings.length);
  const coins = w.coins;
  assert(!reprice(w, l, 15));
  assert.equal(w.coins, coins);
});
test("withdrawal, old saves and edits preserve fees, proceeds and receipt details", () => {
  const w = shop();
  delete w.market.receipts;
  delete w.listings[0].item.book.fees;
  restoreWorld(w);
  act(w, "return");
  act(w, "list", 120);
  const l = w.listings[0];
  for (const v of [120, 0, -1, 2.1, 99999999, Infinity])
    assert(!reprice(w, l, v));
  assert.equal(w.coins, 96);
  assert.match(quote(l.item, 20), /Profit · 4 coins/);
  assert(reprice(w, l, 20));
  assert.equal(feesPaid(l.item), 5);
  assert.equal(l.item.book.left, 2);
  for (const b of w.buyers)
    Object.assign(b, {
      skill: "Cleave",
      coins: 50,
      thrift: 1,
      links: ["Drive"],
    });
  advance(w, interval);
  const s = w.market.receipts[0];
  assert.equal(s.profit, 4);
  assert.equal(s.tax, 1);
  assert.equal(w.coins, 114);
  assert.equal(s.fees, 5);
  assert.match(comparisons(l.item, w.market.receipts), /20 coins/);
  assert.equal(
    comparisons({ base: "Copper ring", mods: l.item.mods }, w.market.receipts),
    "",
  );
});
