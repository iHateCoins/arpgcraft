import { test } from "node:test";
import assert from "node:assert/strict";
import {
  startRun,
  starterHero,
  readRun,
  deploy,
  advanceRun,
  profile,
  zones,
} from "../src/run.ts";
import { skills } from "../src/characters.ts";
const load = (w) => readRun(JSON.stringify(w));
function battle(skill, zone = 0, mods = [], seed = 32) {
  const w = startRun(seed);
  w.offers = [];
  w.zone = zone;
  w.hero = starterHero(
    { name: "Eira", skill, links: [skills[skill].options[0]] },
    w,
  );
  w.hero.level = zone + 1;
  w.hero.gear[0].mods = mods.map(([stat, value]) => ({ stat, value }));
  assert.ok(deploy(w));
  return w;
}
test("ranged attacks travel and pierce, melee waits for a target", () => {
  const ranger = battle("Piercing shot"),
    knight = battle("Cleave");
  advanceRun(ranger, 400);
  advanceRun(knight, 300);
  assert.equal(ranger.fight.arena.shots.length, 1);
  assert.equal(knight.fight.arena.log.hits, 0);
  assert.equal(ranger.fight.dealt, 0);
  const copy = load(ranger);
  advanceRun(ranger, 400);
  advanceRun(copy, 400);
  assert.deepEqual(copy, ranger);
  assert.ok(ranger.fight.arena.log.secondary > 0);
  advanceRun(knight, 500);
  assert.ok(knight.fight.arena.log.secondary > 0);
});
test("fire, poison and chaining inflict actual additional damage", () => {
  for (const s of ["Coal storm", "Twin strike", "Storm palm"]) {
    const w = battle(s);
    advanceRun(w, 3000);
    const log = w.fight.arena.log;
    assert.ok((s === "Storm palm" ? log.secondary : log.ongoing) > 0, s);
  }
});
test("Ward depletes first, fire resistance prevents damage and reports reconcile", () => {
  const w = battle("Coal storm", 10, [
    ["Ward", 5],
    ["FireRes", 5],
    ["Resolve", 2],
  ]);
  const p = profile(w.hero);
  assert.equal(p.ward, 26);
  advanceRun(w, 1600);
  assert.equal(w.fight.hp, p.hp);
  assert.ok(w.fight.arena.ward < 26);
  advanceRun(w, 180000);
  const l = w.report.log;
  assert.ok(l.blocked.fire > 0 && l.healed > 0);
  assert.ok(l.absorbed > 26, "recharged Ward absorbs more than one full pool");
  assert.equal(
    Object.values(l.damage).reduce((a, b) => a + b),
    w.report.taken,
  );
  assert.ok(l.damage.cold > 0 && l.damage.lightning > 0);
  assert.equal(l.damage.physical, 0);
  delete w.report;
  assert.deepEqual(load(w).latest, w.latest);
});
test("gear changes hit cadence, accuracy, critical chance, armour and dodge", () => {
  const fast = battle("Twin strike", 1, [
    ["Haste", 5],
    ["Precision", 4],
    ["Dodge", 5],
    ["Guard", 5],
  ]);
  const slow = battle("Twin strike", 1);
  const p = profile(fast.hero),
    q = profile(slow.hero);
  assert.ok(
    p.interval < q.interval &&
      p.accuracy > q.accuracy &&
      p.crit > q.crit &&
      p.dodge > q.dodge &&
      p.reduction < q.reduction,
  );
});
test("M14 mid-fight saves migrate once, preserving bank, wounds, haul and partial foe", () => {
  const w = battle("Starfall");
  w.format = "artificer-run/1";
  delete w.fight.arena;
  w.fight.foe = 20;
  w.fight.gold = 4;
  w.gold = 8;
  w.fight.hp = 26;
  const x = load(w);
  assert.equal(x.format, "artificer-run/5");
  assert.deepEqual(load(x), x);
  advanceRun(x, 100);
  assert.equal(x.fight.arena.enemies[0].hp, 20);
  assert.deepEqual([x.fight.hp, x.gold, x.fight.gold], [26, 8, 4]);
  x.fight.arena.enemies[0].hp = -1;
  assert.throws(() => load(x));
});
test("all skills survive serialization during and after combat across all encounter types", () => {
  for (const skill of Object.keys(skills)) {
    for (const [zone] of zones.entries()) {
      const w = battle(skill, zone, [], 7246);
      advanceRun(w, 2372);
      const restored = load(w);
      for (let i = 0; i < 30000 && restored.fight; i++)
        advanceRun(restored, 100);
      advanceRun(w, 3000000);
      assert.ok(w.report);
      assert.deepEqual(load(w), restored);
      assert.equal(
        w.report.log.damage[w.report.log.last] > 0 || !w.report.dead,
        true,
      );
    }
  }
});
test("fast attacks never suppress burn ticks, even under repeated refreshes", () => {
  const w = battle("Coal storm", 2, [
    ["Haste", 100],
    ["Precision", 5],
  ]);
  const fast = profile(w.hero);
  assert.ok(fast.interval < 3);
  const faster = profile({ ...w.hero, links: [...w.hero.links, "Tempo"] });
  assert.ok(faster.interval < fast.interval);
  assert.ok(Math.abs(faster.dps / fast.dps - 1.125) < 1e-9);
  advanceRun(w, 2000);
  assert.ok(w.fight.arena.log.ongoing > 0);
});
test("a cleared Borderlands save reaches the Mines with banked goods intact", () => {
  const w = battle("Spirit call", 3);
  delete w.fight;
  w.format = "artificer-run/1";
  w.gold = 37;
  const x = load(w);
  assert.equal(x.zone, 10);
  assert.equal(x.gold, 37);
  assert.equal(x.fight, undefined);
  assert.ok(deploy(x));
  advanceRun(x, 120000);
  assert.equal(x.latest.zone, 10);
  assert.equal(x.latest.dead, true);
  assert.equal(x.latest.lostGold, 37);
  assert.equal(x.gold, 0);
});

import { wardRecharge } from "../src/combat.ts";
import { classes, dodgeCap, skillScale } from "../src/characters.ts";
test("Ward recharges every two seconds up to its maximum, and not without a pool", () => {
  assert.equal(wardRecharge(0), 0);
  assert.equal(wardRecharge(8), 1);
  assert.equal(wardRecharge(200), 6);
  assert.equal(wardRecharge(200, true), 3);
  const w = battle("Starfall", 9, [["Ward", 40]]);
  const max = profile(w.hero).ward;
  assert.ok(max > 40);
  w.fight.arena.ward = 10;
  w.fight.elapsed = 1;
  advanceRun(w, 1800);
  assert.equal(w.fight.arena.ward, 10);
  advanceRun(w, 100);
  assert.equal(
    w.fight.arena.ward + w.fight.arena.log.absorbed,
    10 + wardRecharge(max),
  );
});
test("Dodge never exceeds its cap", () => {
  const w = battle("Shadow step", 59, [["Dodge", 100]]);
  w.hero.gear.push({ base: "Forest jerkin", level: 60, mods: [{ stat: "Dodge", value: 100 }] });
  w.hero.gear[1].mods = [{ stat: "Dodge", value: 100 }];
  assert.equal(profile(w.hero).dodge, dodgeCap);
});
test("skill scaling grows monotonically and settles by level 15", () => {
  assert.equal(Object.keys(classes).length, 6);
  for (const skill of Object.keys(skills)) {
    assert.ok(skillScale(skill, 1) <= skillScale(skill, 15));
    assert.equal(skillScale(skill, 15), skillScale(skill, 60));
  }
});
