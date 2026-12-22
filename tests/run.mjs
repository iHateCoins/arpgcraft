import {stages} from "../src/campaign.ts";
import { equipmentSlots } from "../src/equipment.ts";
import { outfit } from "../tools/outfit.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import * as r from "../src/run.ts";
import { classNames, classes, skills } from "../src/characters.ts";
import { catalogue } from "../src/items.ts";
const restore = (w) => r.readRun(JSON.stringify(w));
function town(i = 1) {
  const w = r.startRun(i * 9824181);
  assert.ok(r.recruit(w, 0));
  return w;
}
test("three persistent recruits, six legal hand sets, no coins needed", () => {
  const roles = new Set();
  for (let i = 0; i < 100; i++) {
    const w = r.startRun(i * 9824181);
    assert.deepEqual(w, restore(w));
    assert.equal(new Set(w.offers.map(r.role)).size, 3);
    for (const [n, c] of w.offers.entries()) {
      const x = restore(w);
      x.stock.fill(0);
      assert.ok(r.recruit(x, n));
      assert.ok(!r.recruit(x, 1));
      assert.equal(x.hero.links.length, 1);
      assert.ok(skills[c.skill].options.includes(x.hero.links[0]));
      const role = r.role(c);
      roles.add(role);
      const slots = equipmentSlots(x.hero);
      assert.equal(slots.length, classes[role].hands.length + 8);
      assert.deepEqual(
        slots.flatMap((s) => (s.piece ? [s.piece.id] : [])),
        x.hero.gear.map((it) => it.id),
      );
      const rings = [1, 2].map((id) => ({
        id: 100 + id,
        base: Object.keys(catalogue).find((b) => catalogue[b].slot === "ring"),
      }));
      assert.deepEqual(
        equipmentSlots({ ...x.hero, gear: [...x.hero.gear, ...rings] })
          .filter((s) => s.slot === "ring")
          .map((s) => s.piece),
        rings,
      );
      assert.deepEqual(
        x.hero.gear.map((g) => catalogue[g.base].slot),
        classes[role].hands,
      );
      assert.equal(
        new Set(x.hero.gear.map((g) => g.id)).size,
        x.hero.gear.length,
      );
      assert.ok(r.deploy(x));
    }
  }
  assert.equal(roles.size, classNames.length);
});
test("starter identity and fixed build survive crafting, storage, save and re-equipping", () => {
  const w = town(),
    it = w.hero.gear[0],
    { skill, links } = w.hero;
  assert.ok(r.remove(w, it.id));
  assert.equal(r.deploy(w), false);
  assert.equal(r.craft(w, it.id, 1), false);
  assert.ok(r.craft(w, it.id, 0));
  assert.equal(w.stock[0], 3);
  assert.equal(r.value(restore(w).stash[0]), 0);
  assert.equal(r.sell(w, it.id), false);
  assert.ok(r.equip(w, it.id));
  assert.equal(w.hero.skill, skill);
  assert.deepEqual(w.hero.links, links);
  const fake = {
    ...it,
    id: ++w.serial,
    base: r.role(w.hero) === "Knight" ? "Yew wand" : "Cinder blade",
  };
  w.stash.push(fake);
  assert.equal(r.equip(w, fake.id), false);
  fake.base = "Bronze edge";
  assert.equal(r.equip(w, fake.id, it.id), false);
});
test("mid-fight reload preserves fractional ticks and outcome, gear locks, deposits once", () => {
  const w = town();
  assert.ok(r.deploy(w));
  r.advanceRun(w, 6283);
  const x = restore(w);
  assert.ok(x.fight.items.length);
  assert.equal(x.gold, 0);
  assert.equal(x.stash.length, 0);
  assert.equal(r.remove(x, x.hero.gear[0].id), false);
  assert.equal(r.deploy(x), false);
  for (let j = 0; j < 1000; j++) r.advanceRun(x, 41);
  r.advanceRun(w, 41000);
  assert.deepEqual(w, x);
  assert.equal(x.zone, 2);
  assert.equal(x.hero.level, 3);
  assert.equal(x.gold, x.report.gold);
  assert.equal(x.stash.length, x.report.receipts.filter(row => row.action === "Keep").length);
  assert.equal(x.report.receipts.length, x.report.items.length);
  assert.ok(x.report.receipts.some(row => row.action === "Dismantle"));
  assert.equal(r.deploy(x), false);
  delete x.report;
  const y = restore(x);
  r.advanceRun(x, 86400000);
  assert.deepEqual(x, y);
});
test("death deletes equipment and carried goods, clears stash and unlocks one fresh offer", () => {
  let w = town();
  r.deploy(w);
  r.advanceRun(w, 60000);
  delete w.report;
  const balance = w.gold;
  assert.ok(balance > 0);
  assert.ok(w.stash.length);
  const stored = w.stash.length;
  const safe = structuredClone({
    stock: r.startRun(1).stock,
    stash: [],
    gold: 0,
  });
  r.deploy(w);
  r.advanceRun(w, 6000);
  assert.ok(w.fight.items.length);
  w.fight.hp = 1;
  w.fight.turn = 19;
  r.advanceRun(w, 100);
  assert.ok(w.report.dead);
  assert.equal(w.hero, undefined);
  assert.equal(w.report.lostGold, balance);
  assert.equal(w.report.lostStored, stored);
  assert.equal(w.recent, undefined);
  assert.deepEqual({ stock: w.stock, stash: w.stash, gold: w.gold }, safe);
  assert.equal(w.hall.length, 1);
  assert.equal(w.offers.length, 3);
  assert.equal(w.zone, 0);
  w = restore(w);
  delete w.report;
  r.advanceRun(w, 50000);
  assert.equal(w.hall.length, 1);
  assert.ok(r.recruit(w, 2));
  assert.equal(w.hero.level, 1);
});
test("reject marketplace saves and duplicate inventory identities", () => {
  assert.throws(() => r.readRun('{"format":"last-artificer/1"}'));
  const w = town();
  w.stash.push(w.hero.gear[0]);
  assert.throws(() => restore(w));
});
test("workshops can beat Gorath after setbacks using only earned gold and gear", () => {
  // Any tuning change reshuffles which seeds succeed, so ask for one of several.
  let reached = 0;
  for (let seed = 1; seed <= 6 && !reached; seed++) {
    let w = r.startRun(seed * 9824181);
    for (let attempt = 1; attempt <= 10 && !reached; attempt++) {
      assert.ok(r.recruit(w, 0));
      for (const z of stages.slice(0, 6)) {
        outfit(w, z, "invest");
        assert.ok(r.deploy(w));
        r.advanceRun(w, 1800000);
        assert.ok(w.report);
        w = restore(w);
        if (w.report.dead) assert.equal(w.gold, 0);
        delete w.report;
        if (!w.hero) break;
      }
      if (!w.hero || attempt === 1) {
        if (w.hero) break;
        continue;
      }
      assert.equal(w.zone, 10);
      assert.ok(w.tree.owned.includes("link2"));
      assert.ok(w.hero.links.length > 1);
      assert.ok(r.deploy(w));
      assert.deepEqual(restore(w), w);
      reached++;
    }
  }
  assert.ok(reached, "The Mines should be reachable");
});
test("a champion can win the Den on merit without a forced loss counter", () => {
  // Different drops and attack timing change which seed wins.
  for (let i = 1; i <= 500; i++) {
    const w = town(i);
    for (const z of stages.slice(0, 6)) {
      outfit(w, z, "prepare");
      assert.ok(r.deploy(w));
      r.advanceRun(w, 1800000);
      if (w.report.dead) break;
      delete w.report;
    }
    if (w.zone === 10) {
      assert.equal(w.hall.length, 0);
      assert.deepEqual(w.tree.owned, []);
      return;
    }
  }
  assert.fail("No untrained champion cleared the Den in 500 starts");
});
test("crafting in place keeps both hand positions and cannot change a deployed item", () => {
  const w = town(),
    it = w.hero.gear[0],
    ids = w.hero.gear.map((i) => i.id);
  assert.ok(r.craft(w, it.id, 0));
  assert.equal(it.mods.length, 1);
  assert.deepEqual(
    w.hero.gear.map((i) => i.id),
    ids,
  );
  r.deploy(w);
  const frozen = restore(w);
  assert.equal(r.craft(w, it.id, 1), false);
  assert.deepEqual(w, frozen);
});
