import { test } from "node:test";
import assert from "node:assert/strict";
import { bestMedian, estimatedMedian, perfectRolls } from "../src/appraisal.ts";
import { bases, catalogue, families, pool } from "../src/items.ts";
import { generate, upgrade } from "../src/characters.ts";
import { start } from "../src/game.ts";

const blade = {
  base: "Cinder blade",
  level: 1,
  spent: 10,
  mods: [{ stat: "Might", value: 5, tier: 10 }],
};
const fighter = {
  name: "Test",
  skill: "Cleave",
  links: ["Drive"],
  level: 1,
  coins: 100,
  thrift: 1,
  gear: [],
};

test("median counts only payable upgrades, not incompatible builds or existing better equipment", () => {
  assert.equal(
    estimatedMedian({ ...blade, base: "Bronze edge", mods: [] }, [
      { ...fighter, level: 5 },
    ]),
    0,
  );
  const buyers = [
    fighter,
    { ...fighter, coins: 16 },
    { ...fighter, coins: 0 },
    { ...fighter, skill: "Starfall" },
    { ...fighter, gear: [blade] },
  ];
  assert.equal(estimatedMedian(blade, buyers), 22);
  assert.equal(
    estimatedMedian(blade, [...buyers, { ...fighter, coins: 23 }]),
    23,
  );
  assert.equal(estimatedMedian(blade, [{ ...fighter, gear: [blade] }]), 0);
  assert.equal(
    estimatedMedian({ ...blade, mods: [{ stat: "Mana", value: 5 }] }, [
      fighter,
    ]),
    0,
  );
  assert.equal(estimatedMedian({ ...blade, spent: 6000 }, buyers), 22);
});

test("a single buyer's estimated coin amount matches the last accepted whole price", () => {
  for (const b of generate(90).slice(0, 40)) {
    const n = estimatedMedian(blade, [b]);
    if (n) assert.ok(upgrade(b, blade, n));
    assert.equal(upgrade(b, blade, n + 1), null);
  }
});

test("all bases use every legal full rare combination and only their best available rolls", () => {
  for (const base of bases) {
    for (const level of [catalogue[base].level, 5, 6, 82]) {
      const rolls = [...perfectRolls({ ...blade, base, level })];
      const options = pool({ base, level, mods: [], spent: 0 }, "rare");
      const distinct = new Set(
        rolls.map((r) =>
          r.mods
            .map((m) => m.stat)
            .sort()
            .join(),
        ),
      );
      const triples = (side) => {
        const n = new Set(
          options
            .filter((o) => families[o.stat].side === side)
            .map((o) => o.stat),
        ).size;
        assert.ok(n >= 3);
        return (n * (n - 1) * (n - 2)) / 6;
      };
      assert.equal(distinct.size, triples("Prefix") * triples("Suffix"));
      assert.equal(rolls.length, distinct.size);
      for (const r of rolls) {
        assert.equal(r.base, base);
        assert.equal(r.mods.length, 6);
        assert.equal(new Set(r.mods.map((m) => m.stat)).size, 6);
        assert.equal(
          r.mods.filter((m) => families[m.stat].side === "Prefix").length,
          3,
        );
        for (const m of r.mods) {
          const best = options
            .filter((o) => o.stat === m.stat)
            .sort((a, b) => b.max - a.max)[0];
          assert.equal(m.tier, best.tier);
          assert.equal(m.value, best.max);
        }
      }
    }
  }
});

test("benchmark ignores current rarity, rolls and wallets and leaves the town unchanged", () => {
  const w = start(0, 4532);
  const before = structuredClone(w);
  const buyers = w.buyers.slice(0, 30);
  const n = bestMedian(blade, buyers);
  assert.equal(
    n,
    Math.max(
      ...Array.from(perfectRolls(blade), (item) =>
        estimatedMedian(
          item,
          buyers.map((b) => ({ ...b, coins: 99999 })),
        ),
      ),
    ),
  );
  assert.equal(
    n,
    bestMedian(
      { ...blade, rare: true, mods: [{ stat: "Focus", value: 1 }] },
      buyers.map((b) => ({ ...b, coins: 1 })),
    ),
  );
  assert.ok(bestMedian({ ...blade, level: 6 }, buyers) > n);
  assert.deepEqual(w, before);
});
