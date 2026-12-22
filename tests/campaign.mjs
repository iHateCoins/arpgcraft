import { test } from "node:test";
import assert from "node:assert/strict";
import { regions, zones, attack } from "../src/campaign.ts";
import * as r from "../src/run.ts";
import { relics } from "../src/loot.ts";
const reload = (w) => r.readRun(JSON.stringify(w));
function town(n, seed = 23) {
  const w = r.startRun(seed);
  r.recruit(w, 0);
  w.zone = n;
  w.hero.level = n + 1;
  return w;
}
test("six regions have unique routes and six distinct boss mechanics", () => {
  assert.equal(new Set(zones.map((z) => z.name)).size, 60);
  assert.deepEqual(
    zones.filter((z) => z.boss).map((z) => z.enemy),
    regions.map((x) => x.boss),
  );
  for (const [n, z] of zones.entries()) {
    assert.equal(z.region, Math.floor(n / 10));
    assert.equal(z.boss, n % 10 === 9);
    assert.ok(z.pattern.length && z.count && z.hp && z.hit);
  }
  assert.equal(
    attack(zones[9], 0.5, 3).power,
    1.25 * attack(zones[9], 1, 3).power,
  );
  // Below half life the bites keep their weight and carry fire.
  assert.equal(attack(zones[9], 0.5, 2).power, attack(zones[9], 1, 2).power);
  assert.ok(attack(zones[9], 0.5, 2).ember > 0 && !attack(zones[9], 1, 2).ember);
  assert.equal(attack(zones[9], 0.5, 2).pierce, 0);
  assert.equal(attack(zones[9], 1, 3).kind, "fire");
  assert.deepEqual(attack(zones[19], 0.8, 3), {
    kind: "lightning",
    power: 2,
    pierce: 0,
    ember: 0,
  });
  const w = town(29);
  w.hero.gear[0].mods = [{ stat: "Resolve", value: 5 }];
  r.deploy(w);
  w.fight.foe = 10000;
  w.fight.hp -= 20;
  r.advanceRun(w, 2000);
  assert.equal(
    w.fight.arena.log.healed,
    Math.floor(r.profile(w.hero).regen / 2),
  );
  assert.equal(attack(zones[39], 0.8, 4).pierce, 0.5);
  assert.ok(
    attack(zones[49], 0.25, 1).power > attack(zones[49], 0.75, 1).power,
  );
  assert.deepEqual(
    [1, 0.6, 0.3].map((n) => attack(zones[59], n, 1).kind),
    ["fire", "cold", "lightning"],
  );
});
test("preview saves map to the same destination once with workshop and links intact", () => {
  for (const [n, index] of [0, 1, 9, 10, 11, 12].entries()) {
    const w = town(n);
    w.format = "artificer-run/4";
    w.materials = [6, 9];
    delete w.victories;
    const x = reload(w);
    assert.equal(x.zone, index);
    assert.equal(x.hero.level, index + 1);
    assert.deepEqual(x.hero.gear, w.hero.gear);
    assert.deepEqual(x.materials, [6, 9, 0, 0, 0, 0]);
    assert.deepEqual(reload(x), x);
  }
});
test("boss loot, six regional materials, full storage and final victory survive reload", () => {
  for (let i = 0; i < 6; i++) {
    const w = town(i * 10 + 9);
    w.filters = false; // Exercise overflow for every drop.
    w.gold = 300;
    while (r.purchase(w, "Copper ring")) {}
    assert.ok(r.deploy(w));
    // Isolate delivery from build strength. The fourth loot draw rolls the relic.
    w.fight.arena.ward = 1000000;
    w.lootSeed = 9;
    r.advanceRun(w, 6000000);
    assert.equal(w.report.dead, false);
    assert.deepEqual(w.report.materials, [i]);
    assert.equal(w.overflow[0].unique, relics[i]);
    assert.equal(w.overflow.length, w.report.receipts.length);
    assert.ok(w.overflow.every((it) => it.unique || it.level === w.hero.level));
    assert.deepEqual(reload(w), w);
    assert.ok(!r.graduate(w));
    delete w.report;
    if (i === 5) {
      assert.ok(!r.deploy(w));
      assert.ok(r.graduate(w));
      assert.ok(!r.graduate(w));
      assert.equal(reload(w).victories.length, 1);
    } else assert.ok(!r.graduate(w));
  }
});
test("Fang Alpha and Gorath return prevented damage only after surviving breath, including through reload", () => {
  for (const zone of [4, 9]) {
    const w = town(zone);
    r.deploy(w);
    w.fight.arena.ward = 3000;
    r.advanceRun(w, 5900);
    const a = w.fight.arena;
    assert.ok(a.charge > 0);
    assert.equal(a.log.riposte, 0);
    const copy = reload(w);
    r.advanceRun(w, 100);
    r.advanceRun(copy, 100);
    assert.deepEqual(w, copy);
    assert.equal(a.charge, 0);
    const l = a.log;
    assert.equal(
      l.riposte,
      3 * (l.blocked.physical + l.blocked.fire + l.absorbed),
    );
    assert.equal(w.fight.foe + w.fight.dealt, zones[zone].hp);
    r.advanceRun(w, 60000);
    assert.ok(!w.report.dead);
    assert.equal(w.report.dealt, zones[zone].hp);
    assert.equal(w.report.kills, 1);
    assert.deepEqual(reload(w), w);
  }
});
test("M18.1 Fang Pass and Wolf Den fights retain saved opponents", () => {
  for (const zone of [8, 9]) {
    const w = town(zone);
    r.deploy(w);
    const f = w.fight;
    delete f.arena.charge;
    delete f.arena.log.riposte;
    f.foe = zone === 9 ? 6300 : 240;
    if (zone === 8) f.kills = 2;
    const old = reload(w);
    assert.equal(old.fight.classic, true);
    r.advanceRun(old, 300);
    assert.equal(old.fight.arena.enemies.length, zone === 9 ? 1 : 2);
    assert.equal(old.fight.foe, f.foe);
    assert.deepEqual(reload(old), old);
  }
});
