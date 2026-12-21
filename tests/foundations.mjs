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
  h.level = 1;
  assert.ok(r.profile(h), "high-level quiver needs no attributes or levels");
  h.gear[0].mods = [{ stat: "Dexterity", value: 4 }];
  assert.ok(r.profile(h));
});
import { rollDrop, recover, creditGlyph } from "../src/loot.ts";
import { nodes, rank } from "../src/tree.ts";
test("relative magic find, increased quantity, and recovery ranks", () => {
  const w = r.startRun(42);
  r.recruit(w, 0);
  const a = { ...w.hero.gear[0], starter: false },
    b = structuredClone(a);
  rollDrop(a, 0, () => 0.02);
  rollDrop(b, 0, () => 0.02, false, 50);
  assert.ok(!a.rare && b.rare);
  const normal = { ...a, mods: [] };
  assert.equal(
    recover(normal, () => 0.29, w),
    -1,
  );
  const plain = structuredClone(w);
  r.deploy(plain);
  w.tree.owned = nodes.map((n) => n[0]);
  assert.equal(rank(w, "quantity"), 5);
  assert.ok(recover(normal, () => 0.29, w) >= 0);
  assert.equal(
    recover(normal, () => 0.31, w),
    -1,
  );
  const count = w.stock[1];
  assert.ok(creditGlyph(w, 1, () => 0.09));
  assert.equal(w.stock[1], count + 2);
  r.deploy(w);
  assert.ok(w.fight.target > plain.fight.target);
});
test("every boss records the last hit, equipment and purchases without transferring gear", () => {
  for (let zone = 9; zone < 60; zone += 10) {
    const w = r.startRun(382);
    r.recruit(w, 0);
    w.zone = zone;
    w.hero.level = zone + 1;
    w.gold = 200;
    assert.ok(r.invest(w, "spark"));
    const count = w.hero.gear.length;
    r.deploy(w);
    w.fight.hp = 1;
    r.advanceRun(w, 200000);
    const x = r.readRun(JSON.stringify(w));
    assert.ok(
      x.report.dead && x.report.remaining > 0 && x.report.log.largest === 1,
    );
    assert.equal(x.report.snapshot.gear.length, count);
    assert.deepEqual(x.report.snapshot.purchases, ["spark"]);
    assert.equal(x.stash.length, 0);
  }
});
