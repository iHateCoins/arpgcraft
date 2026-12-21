import { test } from "node:test";
import assert from "node:assert/strict";
import { pool, draw, bases, families, band } from "../src/items.ts";
test("item level opens tiers and occupied families and sides leave the pool", () => {
  const it = { base: bases[0], level: 6, mods: [] };
  assert.deepEqual([...new Set(pool(it).map((o) => o.tier))], [10, 9, 8]);
  it.mods.push({ stat: "Might", value: 10, tier: 8 });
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
