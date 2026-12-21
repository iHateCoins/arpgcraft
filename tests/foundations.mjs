import test from "node:test";
import assert from "node:assert/strict";
import { foundation, itemName, bases } from "../src/items.ts";
import * as r from "../src/run.ts";
import { applyOrb, orbs } from "../src/orbs.ts";
test("grades preserve fixed properties and identity through crafting", () => {
  for (const base of bases) {
    const names = new Set();
    for (const level of [4, 12, 22, 32, 42, 52])
      for (const make of [0, 1, 2, 3]) {
        const it = {
          base,
          level,
          make,
          mods: [],
          spent: 0,
          book: { owner: "Artificer" },
        };
        names.add(itemName(it));
        const magic = applyOrb(it, orbs[0], () => 0.2);
        assert.deepEqual(
          foundation(applyOrb(magic, orbs[2], () => 0.8)),
          foundation(it),
        );
      }
    assert.equal(names.size, 24);
  }
});
test("new quivers scale hit, preserve old stats and trade damage for loot", () => {
  const h = r.starterHero({
    name: "Eira",
    skill: "Flame volley",
    links: ["Tempo"],
  });
  h.level = 30;
  const it = h.gear[1];
  it.level = 22;
  const old = r.profile(h);
  it.make = 0;
  const v = r.profile(h);
  assert.ok(v.attack > old.attack);
  it.make = 2;
  assert.ok(r.profile(h).quantity > 0 && r.profile(h).attack < v.attack);
  it.make = 3;
  assert.ok(r.profile(h).find > 0);
  h.level = 22;
  assert.equal(r.profile(h), null);
  h.gear[0].mods = [{ stat: "Dexterity", value: 4 }];
  assert.ok(r.profile(h));
});
