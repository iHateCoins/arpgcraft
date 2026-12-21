import { test } from "node:test";
import assert from "node:assert/strict";
import * as r from "../src/run.ts";
import { pages, sections } from "../src/pages.ts";
import { stamp, earned } from "../src/journal.ts";
import { journalView, dossier, unread } from "../src/journalView.ts";
const reload = (w) => r.readRun(JSON.stringify(w));
const town = () => {
  const w = r.startRun(23);
  r.recruit(w, 0);
  return w;
};
test("103 unique pages, with sealed disclosures and stable recruit dossiers", () => {
  assert.deepEqual(
    sections.map((_, i) => pages.filter((p) => p.section === i).length),
    [20, 25, 10, 15, 10, 8, 12, 3],
  );
  assert.equal(new Set(pages.map((p) => p.id)).size, 103);
  const w = town(),
    before = structuredClone(w);
  const bio = (h) => dossier(h.hero.name, h.hero.skill, h.draft);
  assert.equal(bio(w), bio(reload(w)));
  assert.ok(!journalView(w.journal, 0).includes("living flesh"));
  assert.ok(!journalView(w.journal, 6).includes("Diminishing returns"));
  assert.deepEqual(before, w);
});
test("failed operations give no credit, rerolls follow the same piece and dates never change", () => {
  const w = town(),
    id = w.hero.gear[0].id;
  assert.equal(r.craft(w, id, 2), false);
  assert.equal(w.journal.counts.craft, undefined);
  assert.ok(r.craft(w, id, 0));
  stamp(w.journal, 1000);
  w.stock[2] = 50;
  for (let i = 0; i < 50; i++) assert.ok(r.craft(w, id, 2));
  stamp(w.journal, 2000);
  assert.equal(w.journal.dates["orb0.1"], 1000);
  assert.equal(w.journal.dates["rerolls.50"], 2000);
  w.journal.read.push("orb0.1");
  assert.equal(
    unread(reload(w).journal).some((p) => p.id === "orb0.1"),
    false,
  );
  assert.equal(w.journal.counts.craft, 51);
});
test("death destroys the expedition but keeps research, dated pages, kills and the original identity", () => {
  const w = town(),
    original = w.draft;
  w.gold = 20;
  assert.ok(r.invest(w, "kit-awaken-1"));
  w.gold = 42;
  r.deploy(w);
  r.advanceRun(w, 600000);
  const kills = w.report.kills;
  delete w.report;
  w.zone = 59;
  w.hero.level = 60;
  r.deploy(w);
  r.advanceRun(w, 600000);
  assert.ok(w.report.dead);
  stamp(w.journal, 1234);
  const v = reload(w),
    c = v.journal.counts;
  assert.equal(c.dead, 1);
  assert.equal(c.spent, 20);
  assert.equal(c.kills, kills + v.report.kills);
  assert.equal(v.hall[0].snapshot.origin, original);
  assert.equal(v.gold, 0);
  assert.deepEqual(v.stash, []);
  assert.equal(v.journal.dates["dead.1"], 1234);
  assert.equal(c.road, 1);
  assert.equal(c.clears, 1);
  assert.deepEqual(reload(v).journal, w.journal);
});
test("the last report reveals living inscriptions, retirement retains them, restricted research requires a new field visit", () => {
  const w = town();
  w.zone = 59;
  w.hero.level = 60;
  r.deploy(w);
  w.fight.arena.ward = 1000000;
  w.lootSeed = 9;
  r.advanceRun(w, 6000000);
  const p = pages.find((p) => p.id === "road.60");
  assert.ok(earned(w.journal, p));
  assert.equal(w.journal.counts.relic5, 1);
  delete w.report;
  assert.ok(r.graduate(w));
  assert.ok(r.selectDifficulty(w, 1));
  r.recruit(w, 0);
  r.deploy(w);
  w.fight.arena.ward = 1000000;
  r.advanceRun(w, 600000);
  assert.equal(w.journal.counts.plus0, 1);
  assert.ok(earned(reload(w).journal, p));
  assert.equal(w.journal.counts.retired, 1);
});
test("M19 migration credits recorded milestones once and rejects unknown counters", () => {
  const w = town();
  w.gold = 20;
  r.invest(w, "kit-awaken-1");
  w.zone = 60;
  w.hero.level = 61;
  r.graduate(w);
  delete w.journal;
  const v = reload(w);
  assert.ok(v.journal.inherited);
  assert.equal(v.journal.counts.spent, 20);
  assert.equal(v.journal.dates["road.60"], 0);
  assert.equal(v.journal.counts.craft, undefined);
  assert.deepEqual(reload(v), v);
  v.journal.counts.bogus = 1;
  assert.throws(() => reload(v));
});
