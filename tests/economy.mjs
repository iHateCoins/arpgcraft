import { test } from "node:test";
import assert from "node:assert/strict";
import { benchmark } from "../tools/economy.mjs";
import { start, act, buyOrbs } from "../src/game.ts";
import { pack, unpack } from "../src/backup.ts";
import { retrieve } from "../src/stash.ts";
import { nextGlyphCost, orbs } from "../src/orbs.ts";

test("Worn opening and enhancement usually cover fees at median while rare rolls carry risk", () => {
  const [open, add, reroll, silver, gold] = benchmark();
  assert.equal(open.cost, 10);
  assert.ok(open.positivePct >= 95 && add.positivePct >= 75);
  assert.ok(reroll.positivePct < add.positivePct);
  for (const roll of [silver, gold])
    assert.ok(roll.positivePct > 20 && roll.positivePct < 65);
});
test("old stock keeps its cost until consumed, including across a backup", () => {
  const old = start(0, 51);
  old.scrolls = 0;
  old.coins = 300;
  old.stock = { reroll: 1 };
  delete old.legacyStock;
  old.market.samples.at(-1).prices = orbs.map((o) => o.previousCost);
  let w = unpack(pack(old));
  assert.equal(w.market.samples.at(-2).prices[2], 33);
  assert.equal(w.market.samples.at(-1).prices[2], 3);
  act(w, "buy", 0);
  retrieve(w, 0, w.stash[0].items[0].book.id);
  act(w, "exchange", 0);
  act(w, "use", 0);
  assert.ok(buyOrbs(w, 2, 1));
  w = unpack(pack(w));
  for (const cost of [33, 3]) {
    assert.equal(nextGlyphCost(w.legacyStock, orbs[2]), cost);
    const invested = w.item.spent,
      ledger = w.market.craftCost;
    act(w, "use", 2);
    assert.equal(w.item.spent, invested + cost);
    assert.equal(w.market.craftCost, ledger + cost);
    w = unpack(pack(w));
  }
  assert.equal(w.stock.reroll, 0);
  w.legacyStock.reroll = 1;
  assert.throws(() => unpack(pack(w)), /Invalid town/);
});
