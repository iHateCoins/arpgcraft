import test from "node:test";
import assert from "node:assert/strict";
import * as r from "../src/run.ts";
import { nodes, capacity, validLink, jobs, emptyTree } from "../src/tree.ts";
import { starters } from "../src/items.ts";
import { recover } from "../src/loot.ts";
const reload = (w) => r.readRun(JSON.stringify(w));
const rich = (seed = 9824181) => ({ ...r.startRun(seed), gold: 5000 });
function buy(w, ...keys) {
  for (const k of keys) assert.ok(r.invest(w, k), k);
}
const links = ["link2", "link3", "link4", "link5"];
test("gold, prerequisites, death and future links", () => {
  const w = r.startRun(9824181);
  assert.equal(r.invest(w, "link2"), false);
  w.gold = 65;
  assert.equal(r.invest(w, "link3"), false);
  r.recruit(w, 0);
  buy(w, "link2");
  assert.equal(w.gold, 0);
  assert.equal(w.hero.links.length, 1);
  w.gold = 500;
  assert.equal(r.invest(w, "link2"), false);
  assert.equal(r.configure(w, emptyTree().excluded), false);
  r.deploy(w);
  assert.equal(r.invest(w, "link3"), false);
  r.advanceRun(w, 60000);
  delete w.report;
  r.deploy(w);
  r.advanceRun(w, 6000);
  w.fight.hp = 1;
  w.fight.turn = 19;
  r.advanceRun(w, 100);
  assert.ok(w.report.dead);
  assert.deepEqual(reload(w).tree.owned, ["link2"]);
  assert.ok(w.offers.every((c) => c.links.length === 2));
  assert.equal(r.invest(w, "link3"), false);
});
test("all nodes, legal links and three distinct classes across seeds", () => {
  for (let i = 1; i <= 100; i++) {
    const w = rich(i * 1234567);
    buy(w, ...nodes.map((n) => n[0]));
    assert.equal(w.gold, 5000 - nodes.reduce((s, n) => s + n[3], 0));
    assert.equal(new Set(w.offers.map(r.role)).size, 3);
    for (const c of w.offers) {
      assert.equal(new Set(c.links).size, 5);
      assert.ok(c.links.every((s) => validLink(c.skill, s)));
      const h = r.starterHero(c);
      assert.deepEqual(
        r.profile(h),
        r.profile({ ...h, links: [...h.links].reverse() }),
      );
    }
    assert.deepEqual(reload(w), w);
  }
});
test("slot limits, support conflicts and reproducible recruitment", () => {
  const w = rich();
  buy(
    w,
    "support1",
    "support2",
    "skill1",
    "class1",
    "class2",
    ...links.slice(0, 3),
  );
  const clean = emptyTree().excluded;
  const original = structuredClone(w.offers);
  const filtered = {
    ...clean,
    classes: ["Knight", "Monk"],
    supports: ["Mending", "Aegis"],
  };
  assert.ok(r.configure(w, filtered));
  assert.equal(jobs(w.tree).length, 4);
  assert.ok(
    w.offers.every(
      (c) =>
        !filtered.classes.includes(r.role(c)) &&
        c.links.every((s) => !filtered.supports.includes(s)),
    ),
  );
  const safe = structuredClone(w);
  assert.ok(!r.invest(w, "link5"));
  assert.ok(!r.configure(w, { ...filtered, skills: ["Cleave", "Ash arc"] }));
  assert.deepEqual(w, safe);
  assert.ok(r.configure(w, clean));
  assert.deepEqual(w.offers, original);
  buy(w, "link5");
  assert.ok(!r.configure(w, filtered));
  w.offers[0].links[1] = w.offers[0].links[0];
  assert.throws(() => reload(w));
  w.tree.owned = ["link5"];
  assert.throws(() => reload(w));
});
test("Campaign exit preserves gear and overflow exactly once", () => {
  const w = rich();
  r.recruit(w, 0);
  assert.ok(!r.graduate(w));
  for (let i = 0; i < 20; i++) assert.ok(r.purchase(w, starters[0]));
  assert.ok(!r.purchase(w, starters[0]));
  w.zone = 60;
  w.hero.level = 61;
  const gear = w.hero.gear.slice();
  assert.ok(r.graduate(w));
  assert.equal(reload(w).gold, 0);
  assert.ok(!r.graduate(w));
  assert.deepEqual(reload(w).overflow, gear);
  assert.ok(r.rotate(w, gear[0].id));
  r.recruit(w, 0);
  assert.ok(r.discardStarter(w, gear[0].id));
  assert.equal(w.stash.length, 20);
  w.gold = 5000;
  buy(w, "purse", "chest", "bargain");
  assert.equal(w.overflow.length, 0);
  assert.equal(capacity(w), 40);
  const before = w.gold;
  assert.ok(r.purchase(w, starters[0]));
  assert.equal(w.gold, before - 7);
  const migrated = reload({ ...w, format: "artificer-run/3" });
  assert.deepEqual([...migrated.stash, ...migrated.overflow], w.stash);
  assert.ok(r.sell(migrated, migrated.stash[0].id));
  assert.deepEqual(reload(migrated), migrated);
});
test("recovery, glyph conservation, guaranteed extra loot and gold", () => {
  const w = rich();
  r.recruit(w, 0);
  const it = { ...w.hero.gear[0], starter: false };
  assert.equal(
    recover(it, () => 0.2, w),
    -1,
  );
  buy(w, "scrap", "salvage", "spark");
  assert.ok(recover(it, () => 0.2, w) >= 0);
  w.lootSeed = 2000;
  const before = w.stock[0];
  assert.ok(r.craft(w, w.hero.gear[0].id, 0));
  assert.equal(w.stock[0], before);
  const baseline = structuredClone(w);
  buy(w, "scout", "purse", "bargain", "windfall");
  const extra = structuredClone(baseline);
  buy(extra, "scout");
  for (const run of [baseline, extra, w]) {
    r.deploy(run);
    r.advanceRun(run, 60000);
    assert.ok(!run.report.dead);
  }
  assert.equal(w.report.receipts.length, baseline.report.receipts.length + 1);
  assert.equal(w.report.gold, extra.report.gold + 8);
  assert.deepEqual(reload(w), w);
});
test("Recruitment training follows the next hire and scales with specific modifiers", () => {
  const w = rich();
  buy(w, "link2", "lining");
  const offer = r.starterHero(w.offers[0], { serial: 0, tree: w.tree });
  r.recruit(w, 0);
  const hero = w.hero;
  assert.deepEqual(r.profile(hero), r.profile(offer));
  assert.equal(r.profile(hero).lining, 85);
  buy(w, "edge");
  assert.equal(r.profile(hero).edge, 0);
  assert.deepEqual(reload(w), w);
  hero.gear[0].mods = [{ stat: "Life", value: 3, tier: 10 }];
  assert.equal(r.profile(hero).lining, 97);
  const next = { ...hero, training: 2 };
  assert.equal(r.profile(next).edge, 16);
  next.gear[0].mods = ["Might", "Focus", "Dexterity"].map((stat) => ({
    stat,
    value: 3,
    tier: 10,
  }));
  assert.ok(r.profile(next).edge >= 19);
  w.hero.training = 3;
  assert.throws(() => reload(w));
});
