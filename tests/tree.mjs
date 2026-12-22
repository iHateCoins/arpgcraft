import test from "node:test";
import assert from "node:assert/strict";
import * as r from "../src/run.ts";
import { nodes, capacity, validLink, jobs, emptyTree } from "../src/tree.ts";
import { skillNames, skills } from "../src/characters.ts";
import { starters } from "../src/items.ts";
import { recover } from "../src/loot.ts";
const reload = (w) => r.readRun(JSON.stringify(w));
const rich = (seed = 9824181) => ({ ...r.startRun(seed), gold: 100000 });
function buy(w, ...keys) {
  for (const k of keys) assert.ok(r.invest(w, k), k);
}
const links = ["link2", "link3", "link4", "link5"];
function retire(w) {
  w.zone = r.zones.length;
  w.hero.level = w.zone + 1;
  assert.ok(r.graduate(w));
}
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
  buy(w, "kit-add-1");
  w.materials.fill(9);
  w.stock.fill(7);
  assert.equal(r.invest(w, "link2"), false);
  r.deploy(w);
  assert.equal(r.configure(w, emptyTree().excluded), false);
  assert.equal(r.invest(w, "link3"), false);
  r.advanceRun(w, 60000);
  delete w.report;
  r.deploy(w);
  r.advanceRun(w, 6000);
  w.fight.hp = 1;
  w.fight.turn = 19;
  r.advanceRun(w, 100);
  assert.ok(w.report.dead);
  assert.deepEqual(reload(w).tree.owned, ["link2", "kit-add-1"]);
  assert.deepEqual(reload(w).stock, [4, 3, 2, 0, 0, 0, 0, 0, 0]);
  assert.ok(w.materials.every((n) => n === 0));
  assert.ok(w.offers.every((c) => c.links.length === 2));
  assert.equal(r.invest(w, "link3"), false);
});
test("all nodes, legal links and three distinct classes across seeds", () => {
  for (let i = 1; i <= 100; i++) {
    const w = rich(i * 1234567);
    r.recruit(w, 0);
    buy(w, ...nodes.map((n) => n[0]));
    assert.equal(w.gold, 100000 - nodes.reduce((s, n) => s + n[3], 0));
    retire(w);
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
  r.recruit(w, 0);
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
  const original = structuredClone(w);
  const filtered = {
    ...clean,
    classes: ["Knight", "Monk"],
    supports: ["Mending", "Aegis"],
  };
  assert.ok(r.configure(w, filtered));
  assert.equal(jobs(w.tree).length, 4);
  assert.deepEqual(reload(w).hero, original.hero);
  assert.equal(w.seed, original.seed);
  const next = reload(w);
  retire(next);
  const locked = reload(next);
  assert.equal(r.configure(next, clean), false);
  assert.deepEqual(next, locked);
  next.gold = 100000;
  assert.equal(r.invest(next, "link5"), false);
  assert.deepEqual(next.offers, locked.offers);

  assert.ok(
    next.offers.every(
      (c) =>
        !filtered.classes.includes(r.role(c)) &&
        c.links.every((s) => !filtered.supports.includes(s)),
    ),
  );
  const safe = structuredClone(w);
  // Every skill now has at least seven supports, so two exclusions still leave five.
  assert.ok(skillNames.every((s) => skills[s].options.length >= 7));
  assert.ok(!r.configure(w, { ...filtered, skills: ["Cleave", "Ash arc"] }));
  assert.deepEqual(w, safe);
  assert.ok(r.configure(w, clean));
  assert.deepEqual(w, original);
  buy(w, "link5");
  assert.ok(r.configure(w, filtered));
  retire(w);
  w.offers[0].links[1] = w.offers[0].links[0];
  assert.throws(() => reload(w));
  w.tree.owned = ["link5"];
  assert.throws(() => reload(w));
});
test("Retirement clears all equipment and supplies but keeps rules", () => {
  const w = rich();
  r.recruit(w, 0);
  assert.ok(!r.graduate(w));
  for (let i = 0; i < 20; i++) assert.ok(r.purchase(w, "Copper ring"));
  assert.ok(!r.purchase(w, "Copper ring"));
  const gear = structuredClone(w.hero.gear[0]);
  gear.id = ++w.serial;
  w.overflow.push(gear);
  assert.ok(r.rotate(w, gear.id));
  w.materials[1] = 3;
  const beforeExit = reload(w);
  retire(w);
  assert.ok(!r.graduate(w));
  const next = reload(w);
  assert.equal(next.gold, 0);
  assert.deepEqual(next.stash, []);
  assert.deepEqual(next.overflow, []);
  assert.deepEqual(next.stock, beforeExit.stock);
  assert.ok(next.materials.every((n) => n === 0));
  assert.deepEqual(next.rules, beforeExit.rules);
  assert.ok(r.recruit(next, 0));
  assert.ok(next.hero.gear.every((it) => it.starter));
  assert.ok(r.discardStarter(beforeExit, gear.id));
  assert.equal(beforeExit.stash.length, 20);
});
test("capacity upgrades collect overflow, purchases and legacy migration", () => {
  const w = rich();
  r.recruit(w, 0);
  for (let i = 0; i < 20; i++) assert.ok(r.purchase(w, "Copper ring"));
  const extra = structuredClone(w.stash[0]);
  extra.id = ++w.serial;
  w.overflow.push(extra);
  buy(w, "purse", "chest", "bargain");
  assert.equal(w.overflow.length, 0);
  assert.equal(capacity(w), 40);
  const before = w.gold;
  assert.ok(r.purchase(w, "Copper ring"));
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
  r.recruit(w, 0);
  buy(w, "link2", "lining");
  retire(w);
  w.gold = 100000;
  const offer = r.starterHero(w.offers[0], { serial: 0, tree: w.tree });
  r.recruit(w, 0);
  const hero = w.hero;
  assert.deepEqual(r.profile(hero), r.profile(offer));
  assert.equal(r.profile(hero).lining, 55);
  buy(w, "edge");
  assert.equal(r.profile(hero).edge, 0);
  assert.deepEqual(reload(w), w);
  hero.gear[0].mods = [{ stat: "Life", value: 3, tier: 10 }];
  assert.equal(r.profile(hero).lining, 64);
  const next = { ...hero, training: 2 };
  assert.equal(r.profile(next).edge, 9);
  next.gear[0].mods = ["Might", "Focus", "Dexterity"].map((stat) => ({
    stat,
    value: 3,
    tier: 10,
  }));
  assert.ok(r.profile(next).edge >= 11);
  w.hero.training = 3;
  assert.throws(() => reload(w));
});
test("old between-run backups reset supplies without changing recruits", () => {
  const w = rich();
  const gear = r.starterHero(w.offers[0], w).gear;
  w.stash = gear;
  w.materials[0] = 2;
  const next = reload(w);
  assert.deepEqual(next.stash, []);
  assert.equal(next.gold, 0);
  assert.deepEqual(next.offers, w.offers);
  assert.ok(next.materials.every((n) => n === 0));
  assert.deepEqual(reload(next), next);
});

test("Provisioning is permanent, ordered, and only supplies future runs", () => {
  const w = rich();
  r.recruit(w, 0);
  w.stock.fill(15);
  w.materials.fill(12);
  const before = w.gold;
  assert.equal(r.invest(w, "kit-awaken-2"), false);
  buy(w, "kit-awaken-1");
  assert.equal(w.gold, before - 20);
  assert.equal(r.invest(w, "kit-awaken-1"), false);
  assert.ok(reload(w).stock.every((n) => n === 15));
  retire(w);
  assert.deepEqual(w.stock, [5, 2, 2, 0, 0, 0, 0, 0, 0]);
  assert.ok(w.materials.every((n) => n === 0));
  assert.deepEqual(reload(w).stock, w.stock);
  r.recruit(w, 0);
  w.gold = 100000;
  const ranks = nodes.filter((n) => n[1] === 5);
  assert.equal(ranks.length, 19);
  buy(w, ...ranks.slice(1).map((n) => n[0]));
  retire(w);
  assert.deepEqual(reload(w).stock, [9, 5, 7, 2, 2, 1, 1, 0, 0]);
});
