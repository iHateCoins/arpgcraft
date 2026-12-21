import { retrieve } from "../src/stash.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { act, start, advance } from "../src/game.ts";
import { band, bases, families, catalogue } from "../src/items.ts";
import { orbs, rarity, applyOrb, accepts } from "../src/orbs.ts";

function fresh(seed = 12, base = 0) {
  const w = start(0, seed);
  w.scrolls = 0;
  w.coins = 1000000;
  w.buyers = w.buyers.slice(0, 1);
  w.buyers[0].level = 3;
  w.buyers[0].finds = { orbs: Object.fromEntries(orbs.map((o) => [o.id, 10])) };
  if (catalogue[bases[base]].level > 1) {
    w.buyers[0].finds.base = { base: bases[base], level: 3 };
    act(w, "source", 0);
  } else act(w, "buy", base);
  retrieve(w, 0, w.stash[0].items[0].book.id);
  return w;
}
function craft(w, id) {
  const i = orbs.findIndex((o) => o.id === id);
  const before = structuredClone(w);
  act(w, "exchange", i);
  assert.equal(w.stock[id], (before.stock[id] ?? 0) + 1);
  assert.equal(w.coins, before.coins - orbs[i].cost);
  assert.deepEqual(w.item, before.item);
  act(w, "use", i);
  assert.equal(w.stock[id], before.stock[id] ?? 0);
  assert.equal(w.item.spent, before.item.spent + orbs[i].cost);
  assert.equal(w.coins, before.coins - orbs[i].cost);
}
test("purchases persist independently and incompatible or empty actions are free of side effects", () => {
  const w = fresh();
  const before = structuredClone(w);
  act(w, "use", 0);
  act(w, "use", 3);
  act(w, "exchange", -1);
  assert.deepEqual(w, before);
  act(w, "exchange", 0);
  act(w, "exchange", 0);
  const loaded = JSON.parse(JSON.stringify(w));
  act(loaded, "use", 0);
  assert.equal(loaded.stock.awaken, 1);
  const magic = structuredClone(loaded);
  act(loaded, "use", 0);
  assert.deepEqual(loaded, magic);
});
test("upgrade preserves rolls, rare removal preserves status, no magic contract for rares", () => {
  const w = fresh();
  craft(w, "awaken");
  craft(w, "add");
  const pair = structuredClone(w.item.mods);
  craft(w, "elevate");
  assert.deepEqual(w.item.mods.slice(0, 2), pair);
  assert.equal(w.item.mods.length, 3);
  craft(w, "remove");
  craft(w, "remove");
  assert.equal(w.item.mods.length, 1);
  assert.equal(rarity(w.item), "Rare");
  const before = structuredClone(w);
  act(w, "deliver");
  act(w, "use", 7);
  assert.deepEqual(w, before);
  act(w, "list", 100);
  act(w, "return");
  assert.deepEqual(w.item.mods, before.item.mods);
  assert.equal(w.item.book.id, before.item.book.id);
});
test("rare rolls replay across all bases and stay within family, tier and slot limits", () => {
  const counts = new Set();
  for (let j = 0; j < 360; j++) {
    const w = fresh(j, j % bases.length);
    const copy = structuredClone(w);
    for (const x of [w, copy]) {
      craft(x, "ignite");
      counts.add(x.item.mods.length);
      craft(x, "reforge");
      assert.ok([4, 5, 6].includes(x.item.mods.length));
      while (x.item.mods.length < 6) craft(x, "extend");
      const previous = structuredClone(x);
      act(x, "use", 6);
      assert.deepEqual(x, previous);
      craft(x, "polish");
      const mods = x.item.mods;
      assert.equal(new Set(mods.map((m) => m.stat)).size, 6);
      assert.equal(
        mods.filter((m) => families[m.stat].side === "Prefix").length,
        3,
      );
      for (const [i, m] of mods.entries()) {
        const b = band(m);
        assert.ok(
          m.value >= b.min && m.value <= b.max && b.level <= x.item.level,
        );
        assert.deepEqual(
          { ...m, value: 0 },
          { ...previous.item.mods[i], value: 0 },
        );
      }
    }
    assert.deepEqual(w, copy);
  }
  assert.deepEqual([...counts].sort(), [4, 5, 6]);
});
test("spare orbs cover the next craft without leaking a scroll or blocking the forge", () => {
  for (const coins of [0, 5]) {
    const w = fresh();
    delete w.item;
    w.coins = coins;
    w.stock.ignite = 1;
    advance(w, 100);
    assert.equal(w.scrolls, coins ? 0 : 1);
    act(w, "buy");
    retrieve(w, 0, w.stash[0].items[0].book.id);
    act(w, "use", 4);
    assert.equal(w.scrolls, 0);
    assert.equal(rarity(w.item), "Rare");
    act(w, "sell");
    assert.ok(w.coins >= 10);
  }
});

test("glyph names follow the existing stock IDs and legacy history fields", async () => {
  const { glyphHistory } = await import("../src/orbs.ts");
  const expected = {
    reroll: "Re-enchantment Glyph",
    add: "Enhancement Glyph",
    awaken: "Enchantment Glyph",
    reforge: "Golden Re-enchantment Glyph",
    polish: "Prismatic Enchantment Glyph",
    extend: "Golden Enhancement Glyph",
    elevate: "Silver Enhancement Glyph",
    ignite: "Golden Enchantment Glyph",
    remove: "Nullification Glyph",
  };
  assert.deepEqual(
    Object.fromEntries(orbs.map((o) => [o.id, o.name])),
    expected,
  );
  const stamp = new Date(0).toISOString();
  for (const { name, formerName } of orbs) {
    const craft = formerName + " · 5 · Life +1 T10";
    assert.equal(glyphHistory(craft, "craft"), name + " · 5 · Life +1 T10");
    for (const amount of ["", "3 × "]) {
      const purchase = stamp + " · " + amount + formerName + " · 5 coins";
      const result = glyphHistory(purchase, "purchase");
      assert.equal(result, stamp + " · " + amount + name + " · 5 coins");
      assert.equal(glyphHistory(result, "purchase"), result);
    }
  }
  assert.equal(
    glyphHistory("Crown of Storms · 15 · Knight", "craft"),
    "Crown of Storms · 15 · Knight",
  );
});

test("magic rerolls replace both old modifiers with one of three layouts on every base", () => {
  const glyph = (id) => orbs.find((o) => o.id === id);
  for (const base of bases) {
    let item = { base, book: { owner: "Artificer" }, mods: [], spent: 0 };
    for (const id of ["awaken", "add"])
      item = applyOrb(item, glyph(id), () => 0);
    for (const [roll, sides] of [
      [0.1, ["Prefix"]],
      [0.5, ["Suffix"]],
      [0.9, ["Prefix", "Suffix"]],
    ]) {
      const next = applyOrb(item, glyph("reroll"), () => roll);
      assert.deepEqual(
        next.mods.map((m) => families[m.stat].side),
        sides,
        base,
      );
      assert.ok(next.mods.every((m) => !item.mods.includes(m)));
      assert.equal(accepts(next, glyph("add")), sides.length === 1);
      assert.equal(item.mods.length, 2);
    }
  }
});
