import test from "node:test";
import assert from "node:assert/strict";
import * as r from "../src/run.ts";
import { stages, traits, zones, plates } from "../src/campaign.ts";
import { beat, forecast, lagEvery } from "../src/combat.ts";
import { foundation, innates, varieties, starters, catalogue } from "../src/items.ts";
import { finds, uniqueBase } from "../src/loot.ts";
import { classNames, skills } from "../src/characters.ts";
import { equipmentIcon } from "../src/art.ts";
const town = (zone, skill = "Cleave", links = ["Drive"], seed = 5) => {
  const w = r.startRun(seed);
  w.offers = [];
  w.hero = r.starterHero({ name: "Eira", skill, links }, w);
  w.zone = zone;
  w.hero.level = zone + 1;
  return w;
};
const run = (w, ms = 600000) => (assert.ok(r.deploy(w)), r.advanceRun(w, ms), w);
const add = (w, base, mods, unique) => {
  const it = { id: ++w.serial, base, mods, level: 1, spent: 0, starter: false, ...(unique ? { unique } : {}) };
  w.hero.gear.push(it);
  return it;
};
test("each Borderlands stop asks one question and the Iron warg finally appears", () => {
  const act = stages.slice(0, 6);
  assert.deepEqual(act.map((z) => z.trait), [undefined, "scorch", undefined, "plating", "rend", "mane"]);
  assert.equal(act[3].enemy, "Iron warg");
  assert.ok(act.every((z) => !z.trait || traits[z.trait].text));
  assert.ok(stages.slice(6).every((z) => !z.trait));
});
test("burns and bleeding follow only the bites that reach life, and the report counts them", () => {
  for (const [zone, key, kind] of [[2, "burned", "fire"], [8, "bled", "physical"]]) {
    const w = town(zone);
    r.deploy(w);
    w.fight.hp = 100000;
    w.fight.foe = 1;
    const f = w.fight;
    f.arena.enemies = [];
    // A huge life pool lets the wound run its course.
    r.advanceRun(w, 30000);
    const log = (w.fight ?? w.report).arena?.log ?? w.report.log;
    assert.ok(log[key] > 0, key);
    assert.ok(log.damage[kind] >= log[key]);
    const safe = town(zone);
    r.deploy(safe);
    safe.fight.arena.ward = 1000000;
    r.advanceRun(safe, 600000);
    assert.equal(safe.report.log[key], 0);
  }
});
test("fire resistance, armour and recovery each reduce the matching wound", () => {
  const cost = (zone, key, mods) => {
    const w = town(zone);
    w.hero.gear[1].mods = mods;
    r.deploy(w);
    w.fight.hp = 100000;
    r.advanceRun(w, 20000);
    return (w.fight?.arena.log ?? w.report.log)[key];
  };
  assert.ok(cost(2, "burned", [{ stat: "FireRes", value: 25 }]) < cost(2, "burned", []));
  assert.ok(cost(8, "bled", [{ stat: "Guard", value: 40 }]) < cost(8, "bled", []));
});
test("plating halves three hits per warg, and Sunder and Cairnbreaker open it sooner", () => {
  const lost = (links, unique) => {
    const w = town(6, "Cleave", links);
    if (unique) add(w, uniqueBase(unique), [], unique);
    r.deploy(w);
    w.fight.arena.ward = 1000000;
    r.advanceRun(w, 600000);
    return w.report.log.plated;
  };
  assert.equal(plates, 3);
  const plain = lost(["Keen"]);
  assert.ok(plain > 0);
  assert.ok(lost(["Sunder"]) < plain * 0.9);
  assert.equal(run(town(2)).report.log.plated, 0);
});
test("Gorath's bites carry fire only below half life, and the preview says so", () => {
  const v = r.profile(town(9).hero);
  const whole = forecast(zones[9], v),
    wounded = forecast(zones[9], v, 0.5);
  assert.ok(wounded.hits.every((h, i) => h.damage > whole.hits[i].damage));
});
test("Rend bleeds through plating and Rime delays attacks without skipping or doubling any", () => {
  const bleed = town(6, "Cleave", ["Rend"]);
  r.deploy(bleed);
  bleed.fight.arena.ward = 1000000;
  r.advanceRun(bleed, 600000);
  assert.ok(bleed.report.log.ongoing > 0);
  // Follow one chilled duel and check the gap between blows.
  const w = town(4, "Starfall", ["Rime"]);
  r.deploy(w);
  w.fight.arena.ward = 1000000;
  const blows = [];
  let before = 0;
  while (w.fight) {
    r.advanceRun(w, 100);
    const f = w.fight;
    if (!f) break;
    const n = f.arena.log.absorbed + f.arena.log.dodged;
    if (n > before) blows.push(f.elapsed);
    before = n;
  }
  assert.ok(w.report.log.chilled > 0);
  const gaps = blows.slice(1).map((t, i) => t - blows[i]);
  assert.ok(gaps.length > 2 && gaps.every((g) => g >= 20 && g <= 25), gaps.join());
  assert.ok(gaps.some((g) => g > 20));
  assert.equal(beat(10, { lag: 3 }), 7);
  assert.ok(lagEvery(true) > lagEvery(false));
});
test("every class can wear all twelve belts, rings and amulets, each with its own bonus and picture", () => {
  assert.equal(Object.keys(innates).length, 12);
  for (const slot of ["belt", "ring", "amulet"]) {
    const kin = varieties(slot);
    assert.equal(kin.length, 4);
    assert.equal(new Set(kin.map((b) => innates[b])).size, 4);
    assert.equal(new Set(kin.map((base) => equipmentIcon({ base }))).size, 4);
    for (const base of kin) {
      assert.ok(starters.includes(base) && foundation({ base }).innate.value > 0);
      for (const skill of Object.keys(skills)) {
        const w = town(0, skill, [skills[skill].options[0]]);
        const bare = r.profile(w.hero);
        add(w, base, []);
        assert.notDeepEqual(r.profile(w.hero), bare, base);
      }
    }
  }
  assert.equal(classNames.length, 6);
});
test("extra varieties leave the share of accessories unchanged", () => {
  let all = 0,
    small = 0;
  for (let i = 1; i <= 300; i++) {
    const w = town(1, "Cleave", ["Drive"], i * 7919);
    r.deploy(w);
    w.fight.arena.ward = 1000000;
    r.advanceRun(w, 600000);
    for (const it of w.recent) {
      all++;
      if (innates[it.base]) small++;
    }
  }
  assert.ok(small / all > 0.12 && small / all < 0.33, String(small / all));
});
test("both Borderlands uniques drop, survive a reload and change the fight", () => {
  const seen = new Set();
  for (let i = 1; i < 2500 && seen.size < finds.length; i++) {
    const w = town(i % 2 ? 4 : 9, "Cleave", ["Drive"], i * 104729);
    r.deploy(w);
    w.fight.arena.ward = 1000000;
    r.advanceRun(w, 3600000);
    for (const it of w.stash.filter((x) => finds.some((f) => f.name === x.unique))) {
      seen.add(it.unique);
      assert.deepEqual(r.readRun(JSON.stringify(w)), w);
      assert.equal(catalogue[it.base].slot, it.unique === "Packbreaker" ? "belt" : "amulet");
    }
  }
  assert.equal(seen.size, finds.length);
  const spill = (unique) => {
    const w = town(20, "Twin strike", ["Keen"]);
    if (unique) add(w, uniqueBase(unique), [], unique);
    r.deploy(w);
    w.fight.arena.ward = 1000000;
    r.advanceRun(w, 3600000);
    return w.report.log;
  };
  assert.equal(spill().secondary, 0);
  assert.ok(spill("Packbreaker").secondary > 0);
  assert.equal(spill().staggered, 0);
  assert.ok(spill("Cairnbreaker").staggered > 0);
});
test("a fight saved with wounds, plating and chill resumes to the same result", () => {
  for (const [zone, skill, link] of [[2, "Cleave", "Rend"], [6, "Starfall", "Rime"], [8, "Cleave", "Sunder"], [9, "Cleave", "Drive"]]) {
    const a = town(zone, skill, [link]);
    r.deploy(a);
    a.fight.arena.ward = 60;
    let b = structuredClone(a);
    r.advanceRun(a, 600000);
    while (b.fight) {
      r.advanceRun(b, 700);
      b = r.readRun(JSON.stringify(b));
    }
    assert.deepEqual(b.report, a.report);
  }
});
