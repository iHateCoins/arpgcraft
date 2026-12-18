import { retrieve } from "../src/stash.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { pool, required, draw, bases, families, band } from "../src/items.ts";
import { start, act, advance } from "../src/game.ts";
test("item level, base requirement and affix requirement are independent", () => {
  const it = { base: bases[0], level: 6, mods: [] };
  assert.deepEqual([...new Set(pool(it).map((o) => o.tier))], [10, 9, 8]);
  assert.equal(required(it), 1);
  it.mods.push({ stat: "Might", value: 10, tier: 8 });
  assert.equal(required(it), 5);
  assert.ok(pool(it).every((o) => families[o.stat].side === "Suffix"));
  assert.ok(pool(it, "rare").every((o) => o.stat !== "Might"));
  assert.throws(() => pool({ ...it, base: bases[3], level: 2 }));
  assert.ok(!pool({ ...it, base: bases[1] }).some((o) => o.stat === "Guard"));
});
test("rare draws exhaust eligible families and respect side caps", () => {
  for (const base of bases) {
    const it = { base, level: 6, mods: [] };
    while (pool(it, "rare").length) {
      const m = draw(it, () => 0.99999, "rare");
      assert.equal(m.value, band(m).max);
      it.mods.push(m);
    }
    assert.equal(it.mods.length, 6);
    assert.equal(new Set(it.mods.map((m) => m.stat)).size, it.mods.length);
    for (const side of ["Prefix", "Suffix"])
      assert.ok(
        it.mods.filter((m) => families[m.stat].side === side).length <= 3,
      );
  }
});
test("higher bases require capital and an eligible buyer level", () => {
  const w = start(0, 42);
  w.buyers.forEach((b) => (b.level = 2));
  w.coins = 100;
  w.scrolls = 0;
  act(w, "buy", 3);
  assert.equal(w.stash[0].items.length, 0);
  w.buyers[0].level = 3;
  w.buyers[0].finds = { orbs: {}, base: { base: bases[3], level: 3 } };
  w.coins = 18;
  act(w, "buy", 3);
  assert.equal(w.stash[0].items.length, 0);
  act(w, "source", 0);
  assert.equal(w.stash[0].items.length, 0);
  w.coins = 20;
  act(w, "source", 0);
  retrieve(w, 0, w.stash[0].items[0].book.id);
  act(w, "exchange", 0);
  act(w, "use", 0);
  assert.equal(w.item.level, 3);
  assert.equal(w.coins, 1);
  act(w, "list", 1);
  w.buyers[0].level = 2;
  advance(w, 290000);
  assert.equal(w.listings.length, 1);
  w.buyers[0].level = 3;
  advance(w, 305000);
  assert.equal(
    w.buyers[0].gear.find((it) => it.base === bases[3])?.base,
    bases[3],
  );
  assert.equal(w.coins, 1);
  assert.equal(w.scrolls, 2);
  act(w, "buy");
  retrieve(w, 0, w.stash[0].items[0].book.id);
  act(w, "exchange", 0);
  act(w, "use", 0);
  assert.equal(w.item.mods.length, 1);
});
