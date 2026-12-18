import { retrieve } from "../src/stash.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { start, act, fieldOffers, available } from "../src/game.ts";
import { starters, bases, baseName, isWorn } from "../src/items.ts";
import { handleFind, remaining } from "../src/trade.ts";
import { pack, unpack } from "../src/backup.ts";
import { equipmentIcon } from "../src/art.ts";

test("only Worn level one bases can be bought in town", () => {
  assert.equal(starters.length, 10);
  const w = start(0, 29);
  for (const [i, base] of bases.entries()) {
    assert.equal(available(w, i), starters.includes(base));
    act(w, "buy", i);
    if (!starters.includes(base)) {
      assert.equal(w.stash[0].items.length, 0);
      continue;
    }
    retrieve(w, 0, w.stash[0].items[0].book.id);
    assert.equal(w.item.level, 1);
    assert.match(baseName(w.item), /^Worn /);
    assert.match(equipmentIcon(w.item), /salvage/);
    assert.equal(remaining(w.item), 2);
    assert.equal(isWorn({ base, level: 2 }), false);
    assert.doesNotMatch(equipmentIcon({ base, level: 2 }), /salvage/);
    delete w.item;
    w.scrolls = 2;
  }
});
test("field offers retain lower priced levels, group duplicates and pay the named seller once", () => {
  const w = start(0, 8);
  w.scrolls = 0;
  w.coins = 100;
  for (const [i, level] of [1, 2, 2, 4].entries()) {
    const buyer = w.buyers[i];
    buyer.finds = { orbs: {} };
    handleFind(w, buyer, { base: bases[0], level, mods: [], spent: 0 }, 0);
  }
  assert.deepEqual(
    fieldOffers(w).map((o) => [o.level, o.count]),
    [
      [4, 1],
      [2, 2],
    ],
  );
  act(w, "source", 0);
  assert.equal(w.item, undefined);
  const offer = fieldOffers(w)[1],
    seller = w.buyers[offer.index],
    coins = seller.coins;
  const id = seller.finds.base.book.id;
  act(w, "source", offer.index);
  retrieve(w, 0, w.stash[0].items[0].book.id);
  assert.equal(w.item.book.id, id);
  assert.equal(remaining(w.item), 1);
  assert.equal(w.coins, 100 - offer.cost);
  assert.equal(seller.coins, coins + offer.cost);
  assert.equal(seller.finds.base, undefined);
  assert.equal(fieldOffers(w)[1].index, 2);
  act(w, "source", 2);
  assert.equal(w.stash[0].items.length, 1);
  assert.equal(w.item.book.id, id);
  assert.equal(baseName(w.item), "Cinder blade");
});
test("saved starter equipment retains its key, history, and transfer count", () => {
  const w = start(0, 19);
  act(w, "buy", 2);
  retrieve(w, 0, w.stash[0].items[0].book.id);
  act(w, "exchange");
  act(w, "use");
  const copy = unpack(pack(w));
  assert.deepEqual(copy.item, w.item);
  assert.equal(copy.item.base, "Ash buckler");
  assert.equal(baseName(copy.item), "Worn Buckler");
});
