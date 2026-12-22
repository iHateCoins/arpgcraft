import { test } from "node:test";
import assert from "node:assert/strict";
import * as r from "../src/run.ts";
import { activeZone, attack, threats, maxTier } from "../src/campaign.ts";
const reload = (w) => r.readRun(JSON.stringify(w));
function clear(w, tier) {
  assert.ok(r.selectDifficulty(w, tier));
  assert.ok(r.recruit(w, 0));
  assert.equal(r.selectDifficulty(w, 0), false);
  w.zone = 60;
  w.hero.level = 61;
  const h = w.hero;
  assert.ok(r.graduate(w));
  assert.equal(r.graduate(w), false);
  assert.deepEqual(reload(w), w);
  return h;
}
test("retirement records an independent build and only unlocks the next uncompleted tier", () => {
  const w = r.startRun(23);
  assert.equal(r.selectDifficulty(w, 1), false);
  const h = clear(w, 0);
  h.gear.length = 0;
  h.links.length = 0;
  assert.ok(w.legends[0].snapshot.gear.length && w.legends[0].links.length);
  assert.equal(w.gold, 0);
  clear(w, 0);
  assert.equal(r.unlocked(w), 1);
  const { offers, seed, draft, lootSeed } = structuredClone(w);
  for (const t of [1, 0, 1]) assert.ok(r.selectDifficulty(w, t));
  assert.deepEqual(
    { offers: w.offers, seed: w.seed, draft: w.draft, lootSeed: w.lootSeed },
    { offers, seed, draft, lootSeed },
  );
  for (const t of [-1, 0.5, 2, NaN]) assert.ok(!r.selectDifficulty(w, t));
  for (let i = 1; i <= maxTier; i++) clear(w, i);
  assert.equal(r.unlocked(w), maxTier);
  assert.ok(!r.selectDifficulty(w, maxTier + 1));
  clear(w, 0);
  assert.equal(r.unlocked(w), maxTier);
});
test("old name-only victories unlock just NG+1 and invalid tier chains and memories are rejected", () => {
  const w = r.startRun(777);
  w.victories = ["Eira", "Eira"];
  assert.equal(r.unlocked(reload(w)), 1);
  assert.throws(() => reload({ ...w, tier: 2 }));
  clear(w, 1);
  assert.equal(r.unlocked(w), 2);
  w.legends[0].tier = 2;
  assert.throws(() => reload(w));
  w.legends[0].tier = 1;
  w.legends[0].snapshot.gear[0].base = "Unknown";
  assert.throws(() => reload(w));
});
test("regional elements are stable and boss surges and fury stack only on their intended turns", () => {
  const w = r.startRun(9824181);
  const hazards = new Set();
  for (let zone = 0; zone < 60; zone++) {
    const z = activeZone({ ...w, tier: 3, zone });
    hazards.add(z.hazard);
    assert.ok(threats(z).includes(z.hazard));
    assert.equal(
      z.hazard,
      activeZone({ ...w, tier: 1, zone: z.region * 10 }).hazard,
    );
    assert.equal(attack(z, 1, 4).kind, z.hazard);
    assert.ok(z.hp > activeZone({...w,zone}).hp);
  }
  assert.ok(hazards.size > 1);
  const z = activeZone({ ...w, tier: 2, zone: 9 });
  assert.equal(attack(z, 1, 5).power, attack(r.zones[9], 1, 5).power * 1.25);
  assert.equal(
    attack({ ...z, tier: 3 }, 0.2, 5).power,
    attack(z, 0.2, 5).power * 1.15,
  );
});
test("a New Game+ battle resumes exactly, pays extra gold and retains the tier on death", () => {
  const w = r.startRun(23);
  w.victories = ["Eira"];
  const normal = reload(w);
  for (const [t, s] of [normal, w].entries()) {
    assert.ok(r.selectDifficulty(s, t));
    r.recruit(s, 0);
    r.deploy(s);
    assert.equal(s.fight.foe, activeZone(s).hp);
    r.advanceRun(s, 900);
    const copy = reload(s);
    r.advanceRun(s, 600000);
    r.advanceRun(copy, 600000);
    assert.deepEqual(copy, s);
    assert.ok(!s.report.dead);
  }
  assert.equal(w.report.gold, Math.ceil(normal.report.gold * 1.1));
  delete w.report;
  w.zone = 59;
  w.hero.level = 60;
  r.deploy(w);
  r.advanceRun(w, 600000);
  assert.ok(w.report.dead);
  assert.equal(w.hall[0].tier, 1);
  assert.ok(!r.selectDifficulty(w, 0));
  delete w.report;
  assert.equal(reload(w).tier, 1);
  assert.ok(r.selectDifficulty(w, 0));
});
