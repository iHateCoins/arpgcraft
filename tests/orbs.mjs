import { test } from "node:test";
import assert from "node:assert/strict";
import { band, bases, families, catalogue } from "../src/items.ts";
import { orbs, rarity, applyOrb, accepts } from "../src/orbs.ts";
const glyph = (id) => orbs.find((o) => o.id === id);
function stream(seed) {
  let s = seed >>> 0;
  return () =>
    (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const plain = (base = bases[0]) => ({
  base,
  level: Math.max(3, catalogue[base].level),
  mods: [],
  spent: 0,
});
test("incompatible glyphs are refused and never change the item", () => {
  const it = plain(),
    before = structuredClone(it);
  for (const id of ["add", "reroll", "elevate", "reforge", "extend", "remove", "polish"]) {
    assert.ok(!accepts(it, glyph(id)), id);
    assert.throws(() => applyOrb(it, glyph(id), () => 0.5));
  }
  assert.deepEqual(it, before);
  for (const o of orbs) assert.ok(!accepts({ ...it, unique: "Fang of Gorath" }, o));
});
test("upgrades preserve rolls, removal preserves rarity and every use records its cost", () => {
  const rng = stream(12);
  let it = plain();
  for (const id of ["awaken", "add"]) it = applyOrb(it, glyph(id), rng);
  const pair = structuredClone(it.mods);
  it = applyOrb(it, glyph("elevate"), rng);
  assert.deepEqual(it.mods.slice(0, 2), pair);
  assert.equal(it.mods.length, 3);
  assert.equal(it.spent, glyph("awaken").cost + glyph("add").cost + glyph("elevate").cost);
  for (let i = 0; i < 2; i++) it = applyOrb(it, glyph("remove"), rng);
  assert.equal(it.mods.length, 1);
  assert.equal(rarity(it), "Rare");
  assert.ok(!accepts(it, glyph("remove")));
});
test("rare rolls replay across all bases and stay within family, tier and slot limits", () => {
  const counts = new Set();
  for (let j = 0; j < 360; j++) {
    const build = () => {
      const rng = stream(j * 7919);
      let it = applyOrb(plain(bases[j % bases.length]), glyph("ignite"), rng);
      counts.add(it.mods.length);
      it = applyOrb(it, glyph("reforge"), rng);
      assert.ok([4, 5, 6].includes(it.mods.length));
      while (it.mods.length < 6) it = applyOrb(it, glyph("extend"), rng);
      assert.ok(!accepts(it, glyph("extend")));
      const after = applyOrb(it, glyph("polish"), rng);
      assert.equal(new Set(after.mods.map((m) => m.stat)).size, 6);
      assert.equal(
        after.mods.filter((m) => families[m.stat].side === "Prefix").length,
        3,
      );
      for (const [i, m] of after.mods.entries()) {
        const b = band(m);
        assert.ok(m.value >= b.min && m.value <= b.max && b.level <= it.level);
        assert.deepEqual({ ...m, value: 0 }, { ...it.mods[i], value: 0 });
      }
      return after;
    };
    assert.deepEqual(build(), build());
  }
  assert.deepEqual([...counts].sort(), [4, 5, 6]);
});
test("magic rerolls replace both old modifiers with one of three layouts on every base", () => {
  for (const base of bases) {
    let item = { base, mods: [], spent: 0 };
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
