import { runCompatible } from "../src/characters.ts";
import { role } from "../src/run.ts";
import test from "node:test";
import assert from "node:assert/strict";
import {
  startRun,
  recruit,
  deploy,
  advanceRun,
  readRun,
  dismantle,
  purchase,
  sell,
  craft,
  temper,
  remove,
} from "../src/run.ts";
import {
  decision,
  match,
  blank,
  validRule,
  recover,
  value,
  price,
  relicName,
  finds,
} from "../src/loot.ts";
import { previewRules } from "../src/rules.ts";
import { starters } from "../src/items.ts";
import { orbs } from "../src/orbs.ts";
const clone = (w) => readRun(JSON.stringify(w));
function workshop(i = 1) {
  const w = startRun(i * 981311);
  recruit(w, 0);
  w.gold = 100;
  return w;
}
const rule = (action, props = {}) => ({ ...blank(), action, ...props });
test("all filter conditions apply together, and tier and affix refer to the same roll", () => {
  const item = {
    base: "Bronze edge",
    level: 3,
    mods: [
      { stat: "Haste", tier: 9, value: 6 },
      { stat: "Might", tier: 10, value: 2 },
    ],
  };
  const r = rule("Sell", {
    quality: "Magic",
    base: item.base,
    stat: "Haste",
    fit: "Usable",
    tier: 9,
    count: 2,
    min: 3,
    max: 3,
  });
  assert.ok(validRule(r));
  assert.ok(match(item, r, "Knight"));
  assert.ok(!match(item, { ...r, stat: "Might" }, "Knight"));
  assert.ok(!match(item, r, "Monk"));
  for (const [key, value] of Object.entries({
    min: 4,
    max: 2,
    quality: "Rare",
    base: "Ash buckler",
    count: 3,
    tier: 8,
    enabled: false,
  }))
    assert.ok(!match(item, { ...r, [key]: value }, "Knight"));
  assert.ok(
    match(
      { base: "Linen robe", mods: [] },
      rule("Keep", { fit: "Unusable" }),
      "Knight",
    ),
  );
  assert.equal(decision(item, "Knight", [rule("Keep"), r]), "Keep");
  assert.equal(decision(item, "Knight", [r, rule("Keep")]), "Sell");
  for (const prop of [
    { unique: relicName },
    { starter: true },
  ])
    assert.equal(
      decision({ ...item, ...prop }, "Knight", [rule("Sell")]),
      "Keep",
    );
});
test("merchant delivers Worn gear to stash, starter gear gives no return, all normal purchases cost more than salvage", () => {
  const w = workshop(),
    id = w.hero.gear[0].id;
  assert.equal(dismantle(w, id), null);
  remove(w, id);
  craft(w, id, 0);
  assert.equal(dismantle(w, id), null);
  assert.equal(sell(w, id), false);
  assert.ok(w.stash.some((g) => g.id === id));
  assert.equal(purchase(w, "Bronze edge"), false);
  for (const b of starters) {
    if (!runCompatible(role(w.hero), b)) { assert.ok(!purchase(w, b)); continue; }
    w.gold = price;
    assert.ok(purchase(w, b));
    assert.equal(w.gold, 0);
    assert.ok(!purchase(w, b));
    const it = w.stash.at(-1);
    assert.ok(!it.starter && value(it) < price && it.spent === price);
    assert.ok(sell(w, it.id));
    assert.ok(w.gold < price);
  }
  assert.ok(Math.max(...orbs.slice(0, 3).map((o) => o.cost)) < price);
});
test("whole glyph recovery respects thresholds, ownership and no repeat dismantling", () => {
  const it = { base: "Copper ring", mods: [] };
  for (const [p, props] of [
    [0.1, {}],
    [0.3, { mods: [{}] }],
    [0.75, { rare: true }],
    [1, { unique: relicName }],
  ]) {
    const item = { ...it, ...props };
    assert.ok(recover(item, () => p - 0.001) >= 0);
    if (p < 1)
      assert.equal(
        recover(item, () => p),
        -1,
      );
    else assert.ok(recover(item, () => 0) >= 3);
  }
  const w = workshop();
  purchase(w, "Braided belt");
  const id = w.serial,
    stock = [...w.stock];
  const glyph = dismantle(w, id);
  if (glyph >= 0) stock[glyph]++;
  assert.deepEqual(w.stock, stock);
  assert.equal(dismantle(w, id), null);
});
test("settle new drops once, never reprocess stash, preview or equipment", () => {
  const w = workshop();
  w.rules = [rule("Sell")];
  purchase(w, "Braided belt");
  const prior = structuredClone(w.stash),
    gold = w.gold,
    gear = structuredClone(w.hero.gear);
  const manual = clone(w);
  manual.filters = false;
  for (const x of [manual, w]) {
    assert.ok(deploy(x));
    assert.ok(!purchase(x, "Braided belt"));
    assert.equal(dismantle(x, x.serial), null);
    advanceRun(x, 60000);
    assert.ok(!x.report.dead);
  }
  assert.deepEqual(w.stash, prior);
  assert.deepEqual(w.hero.gear, gear);
  assert.equal(
    w.gold,
    gold + w.latest.gold + w.latest.receipts.reduce((s, r) => s + r.coins, 0),
  );
  assert.deepEqual(w.recent, manual.recent);
  assert.equal(w.seed, manual.seed);
  assert.equal(manual.stash.length, prior.length + w.recent.length);
  assert.equal(w.latest.receipts.length, w.recent.length);
  const saved = clone(w);
  assert.match(previewRules(w), /Sell/);
  advanceRun(w, 10000);
  assert.deepEqual(w, saved);
});
test("death skips filtering, preserves regional supplies and rules", () => {
  const w = workshop();
  w.rules = [rule("Dismantle")];
  const old = clone(w);
  deploy(w);
  advanceRun(w, 6200);
  assert.ok(w.fight.items.length);
  w.fight.materials = [0];
  w.fight.hp = 1;
  w.fight.turn = 19;
  w.fight.arena.enemies[0].x = 16;
  w.fight.arena.next = 500;
  w.fight.arena.enemies[0].stun = 0;
  advanceRun(w, 100);
  assert.ok(w.report.dead);
  assert.equal(w.report.receipts, undefined);
  assert.equal(w.gold, 0);
  assert.deepEqual(w.stash, []);
  assert.deepEqual(w.stock, [4, 2, 2, 0, 0, 0, 0, 0, 0]);
  assert.ok(w.materials.every((n) => n === 0));
  assert.deepEqual(w.rules, old.rules);
  delete w.report;
  recruit(w, 1);
  assert.deepEqual(clone(w).rules, old.rules);
});
test("regional materials reroll magic only, keep piece ID and never create unsupported affixes", () => {
  const w = workshop();
  purchase(w, "Copper ring");
  const it = w.stash.at(-1);
  w.materials.fill(1);
  assert.ok(!temper(w, it.id, 0));
  craft(w, it.id, 0);
  craft(w, it.id, 1);
  for (const i of [0, 1, 2, 3, 4, 5]) {
    assert.ok(temper(w, it.id, i));
    assert.equal(w.materials[i], 0);
    assert.equal(it.mods.length, 2);
    assert.equal(it.id, w.serial);
    assert.ok(!temper(w, it.id, i));
  }
  assert.deepEqual(clone(w), w);
});
test("scaling drops and regional exclusivity hold through reload, including boss uniques", () => {
  let unique = 0;
  for (let i = 0; i < 100; i++)
    for (const zone of [0, 1, 9, 10, 11]) {
      const w = workshop(i);
      w.zone = zone;
      w.hero.level = zone + 1;
      w.rules = [rule("Dismantle")];
      deploy(w);
      w.fight.arena.ward = 50000;
      advanceRun(w, 600000);
      assert.ok(!w.report.dead);
      const n = w.recent.length;
      assert.ok(zone >= 10 ? n >= 5 && n <= 8 : n >= 3 && n <= 5);
      assert.ok(
        w.report.materials.length &&
          w.report.materials.every((m) => m === Number(zone >= 10)),
      );
      assert.ok(w.stash.every((g) => [relicName, ...finds.map((f) => f.name)].includes(g.unique)));
      unique += w.stash.length;
      if (w.stash.length) {
        assert.equal(zone, 9);
        assert.equal(w.report.receipts.find((x) => x.quality === "Unique").action, "Keep");
        assert.ok(!craft(w, w.stash[0].id, 0));
      }
      assert.deepEqual(clone(w), w);
    }
  assert.ok(unique > 0 && unique < 20);
});
test("malformed filters and forged materials fail backup validation", () => {
  const w = workshop();
  w.rules = [rule("Sell", { tier: 11 })];
  assert.throws(() => clone(w));
  w.rules = [blank()];
  w.materials = [0, -1];
  assert.throws(() => clone(w));
});
test("magic salvage only gives introductory glyphs, advanced recovery requires higher rarity", () => {
  const item = { base: "Copper ring", mods: [{}] };
  for (let i = 0; i < 100; i++) {
    const randoms = [0, i / 100];
    const id = recover(item, () => randoms.shift());
    assert.ok(id >= 0 && id < 3);
  }
});
test("automatic dismantling credits exactly the recovered glyphs and leaves combat unchanged", () => {
  const w = workshop(33),
    old = [...w.stock];
  w.rules = [rule("Dismantle")];
  const other = clone(w);
  other.filters = false;
  for (const x of [w, other]) {
    deploy(x);
    advanceRun(x, 120000);
  }
  assert.deepEqual(w.report.log, other.report.log);
  assert.equal(w.stash.length, 0);
  for (const g of w.report.glyphs) old[g]++;
  for (const row of w.report.receipts) {
    assert.equal(row.action, "Dismantle");
    if (row.glyph >= 0) old[row.glyph]++;
  }
  assert.deepEqual(w.stock, old);
  assert.deepEqual(w.recent, other.recent);
});
import { improvement, profile, equip } from "../src/run.ts";
import { starterRule, starterRules, canAddDismantle, validReceipts } from "../src/loot.ts";
test("default rules sell unusable Normal gear and dismantle unusable Magic and Rare gear", () => {
  const w = startRun(77);
  assert.deepEqual(w.rules, starterRules());
  assert.ok(w.rules.every(validRule));
  assert.ok(canAddDismantle([starterRule()]));
  assert.ok(!canAddDismantle([{...starterRule(),enabled:false}]));
  assert.ok(!canAddDismantle(w.rules));
  const roll = [{ stat: "Life", value: 2, tier: 10 }];
  const act = (it) => decision(it, "Ranger", w.rules);
  assert.equal(act({ base: "Greathelm", mods: [] }), "Sell");
  assert.equal(act({ base: "Greathelm", mods: roll }), "Dismantle");
  const axe = { base: "Spirit battle axe", mods: roll };
  assert.equal(act(axe), "Dismantle");
  assert.equal(act({ ...axe, rare: true }), "Dismantle");
  assert.equal(act({ ...axe, unique: relicName }), "Keep");
  assert.equal(act({ ...axe, starter: true }), "Keep");
  assert.equal(act({ base: "Hunter hood", mods: roll, rare: true }), "Keep");
  w.rules[1].enabled = false;
  assert.equal(act(axe), "Keep");
  assert.equal(act({ ...axe, rare: true }), "Dismantle");
  assert.equal(act({ base: "Hunter hood", mods: [] }), "Keep");
  assert.equal(act({ base: "Copper ring", mods: [] }), "Keep");
  assert.equal(act({ base: "Copper ring", mods: roll, unique: relicName }), "Keep");
});
test("haul arrows mark real upgrades, never sold or dead finds, and survive reload", () => {
  let marked = 0;
  for (let i = 1; i <= 40; i++) {
    const w = workshop(i);
    deploy(w);
    advanceRun(w, 600000);
    if (w.report.dead) continue;
    assert.ok(validReceipts(w.report.receipts));
    assert.deepEqual(clone(w), w);
    for (const row of w.report.receipts) {
      assert.ok(row.quality);
      if (row.gain) marked++;
      if (row.action !== "Keep") assert.equal(row.gain, undefined);
    }
  }
  assert.ok(marked > 0);
  const w = workshop(3);
  const ring = (stat) => ({
    ...w.hero.gear[0],
    id: ++w.serial,
    starter: false,
    base: "Copper ring",
    mods: [{ stat, value: 5, tier: 10 }],
  });
  const life = ring("Life");
  assert.ok(improvement(w.hero, life) > 0);
  assert.ok(improvement(w.hero, { ...life, mods: [] }) < improvement(w.hero, life));
  const before = profile(w.hero).hp;
  w.stash.push(life);
  assert.ok(equip(w, life.id));
  assert.ok(profile(w.hero).hp > before);
});
test("a Ranger dismantles a newly found magic Worn Spirit Axe only on successful return", () => {
  let w;
  for (let i = 1; i <= 100; i++) {
    w = startRun(i * 9824181);
    const pick = w.offers.findIndex(h => role(h) === "Ranger");
    if (pick >= 0 && recruit(w, pick)) break;
  }
  assert.equal(role(w.hero), "Ranger");
  assert.ok(deploy(w));
  w.fight.arena.ward = 100000;
  w.fight.items.push({
    base: "Spirit battle axe", level: 1, id: ++w.serial, spent: 0,
    mods: [{stat:"Life", value:2, tier:10}],
  });
  const paused = structuredClone(w);
  paused.filters = false;
  for (const state of [w, paused]) {
    advanceRun(state, 600000);
    const row = state.report.receipts[0];
    assert.equal(row.quality, "Magic");
    assert.equal(row.action, state.filters ? "Dismantle" : "Keep");
    assert.equal(state.stash.some(it => it.base === "Spirit battle axe"), !state.filters);
  }
});

import { processStash } from "../src/run.ts";
import { capacity } from "../src/tree.ts";
for (const action of ["sell", "dismantle"]) {
  test(action + " selected matches individual actions and keeps unselected and incoming items", () => {
    const w = workshop();
    w.gold = 1000;
    while(w.stash.length < capacity(w)) assert.ok(purchase(w, "Copper ring"));
    const keep = w.stash[1];
    const incoming = { ...w.stash[0], id: ++w.serial };
    w.overflow.push(incoming);
    const ids = w.stash.filter(it => it !== keep).reverse().map(it => it.id);
    w.stock[0] = 30;
    for (const id of ids) assert.ok(craft(w, id, 0));
    const expected = structuredClone(w);
    const before = w.stock.slice(), gold = w.gold;
    for (const id of ids) (action === "sell" ? sell : dismantle)(expected,id);
    const result = processStash(w,ids,action);
    assert.deepEqual(result, {gold: expected.gold-gold, glyphs: expected.stock.map((v,i)=>v-before[i])});
    assert.deepEqual(w,expected);
    assert.deepEqual(w.stash, [keep, incoming]);
    assert.deepEqual(clone(w), w);
    assert.equal(processStash(w,ids,action), null);
    assert.deepEqual(w,expected);
  });
  test(action + " selected rejects unsafe batches before spending or rolling", () => {
    const w = workshop();
    assert.ok(purchase(w, "Copper ring"));
    const id = w.stash[0].id;
    const extra = { ...w.stash[0], id: ++w.serial, unique: relicName };
    w.stash.push(extra);
    const starter = { ...w.stash[0], id: ++w.serial, starter:true };
    w.stash.push(starter);
    const overflow = { ...w.stash[0], id: ++w.serial };
    w.overflow.push(overflow);
    for (const ids of [[],[id,id],[id,extra.id],[id,starter.id],[id,w.hero.gear[0].id],[id,overflow.id],[id,-1]]) {
      const before = structuredClone(w);
      assert.equal(processStash(w,ids,action), null);
      assert.deepEqual(w,before);
    }
    assert.ok(deploy(w));
    const before = structuredClone(w);
    assert.equal(processStash(w,[id],action),null);
    assert.deepEqual(w,before);
  });
}
