import { test } from "node:test";
import assert from "node:assert/strict";
import {
  generate,
  skills,
  skillNames,
  sockets,
  evaluate,
  upgrade,
} from "../src/characters.ts";
import { start, advance, restoreWorld } from "../src/game.ts";
import { bases } from "../src/items.ts";
const gear = (i, stat, value) => ({
  base: bases[i],
  spent: 10,
  mods: [{ stat, value }],
});
const fighter = {
  name: "A",
  level: 3,
  skill: "Cleave",
  links: ["Drive"],
  coins: 50,
  thrift: 1,
  gear: [],
};
const caster = { ...fighter, skill: "Starfall", links: ["Depth"] };

test("replayable population, distinct names and valid independently colored groups", () => {
  const town = generate(55);
  assert.deepEqual(town, generate(55));
  assert.notDeepEqual(town, generate(56));
  assert.equal(new Set(town.map((b) => b.name)).size, 500);
  assert.equal(new Set(town.map((b) => b.skill)).size, skillNames.length);
  assert.equal(new Set(town.map((b) => b.links.length)).size, 3);
  for (const b of town) {
    assert.ok(b.level >= 1 && b.level <= 5);
    const group = sockets(b);
    assert.equal(group.filter((s) => s.role === "Active").length, 1);
    assert.ok(group.every((s) => ["red", "blue", "green"].includes(s.color)));
    assert.equal(new Set(b.links).size, b.links.length);
    for (const link of b.links)
      assert.ok(skills[b.skill].options.includes(link));
  }
});
test("equipment compatibility, resource saturation, funds and support effects", () => {
  const mana = gear(11, "Mana", 5);
  assert.equal(upgrade(fighter, mana, 1), null);
  assert.ok(upgrade(caster, mana, 1));
  assert.equal(upgrade({ ...caster, coins: 0 }, mana, 1), null);
  assert.equal(upgrade(caster, gear(0, "Life", 4), 1), null);
  assert.equal(
    upgrade(
      { ...caster, gear: [gear(6, "Resolve", 5), gear(19, "Resolve", 5)] },
      gear(11, "Resolve", 5),
      1,
    ),
    null,
  );
  const m = gear(0, "Might", 4);
  assert.ok(
    upgrade(fighter, m, 1).gain >
      upgrade({ ...fighter, links: ["Tempo"] }, m, 1).gain,
  );
  const speed = gear(8, "Haste", 5);
  assert.ok(
    upgrade({ ...fighter, gear: [m] }, speed, 1).gain >
      upgrade(fighter, speed, 1).gain,
  );
});
test("legacy shields give no stats and cannot block upgrades for Sorcerers", () => {
  const belt = gear(10, "Might", 2),
    shield = gear(5, "Might", 4);
  assert.equal(evaluate(caster, [shield]), null);
  assert.equal(evaluate(caster, [belt, shield]), null);
  const legacy = { ...caster, gear: [belt, shield] };
  assert.equal(evaluate(legacy).gearScore, evaluate(caster, [belt]).gearScore);
  assert.equal(
    evaluate(legacy).attributes.Might,
    evaluate(caster, [belt]).attributes.Might,
  );
  assert.ok(upgrade(legacy, gear(10, "Focus", 5), 1));
});
test("ten occupied slots, best ring swap and no extra rings", () => {
  const weak = gear(11, "Life", 1),
    strong = gear(11, "Life", 4);
  const gearset = [
    weak,
    strong,
    ...[0, 2, 6, 7, 8, 9, 10, 12].map((i) => gear(i, "Might", 2)),
  ];
  const b = { ...fighter, gear: gearset };
  assert.ok(evaluate(b));
  assert.equal(evaluate(b, [...gearset, gear(11, "Life", 2)]), null);
  const change = upgrade(b, gear(11, "Life", 3), 1);
  assert.equal(change.old, weak);
  assert.equal(change.gear.length, 10);
  assert.ok(change.gear.includes(strong));
});
test("shopping ranks deals, settles displaced gear and settles offline exactly once", () => {
  const w = start(0, 16);
  const old = gear(0, "Might", 1);
  w.buyers = [{ ...fighter, gear: [old] }];
  w.listings = [
    { item: gear(0, "Might", 2), price: 10 },
    { item: gear(0, "Might", 4), price: 8 },
  ];
  advance(w, 15000);
  assert.equal(w.coins, 8);
  assert.equal(w.buyers[0].coins, 42);
  assert.equal(w.buyers[0].level, 3);
  assert.equal(w.listings.length, 1);
  assert.equal(w.adventure.destroyed + w.adventure.estates.length, 1);
  assert.equal(w.buyers[0].gear[0].mods[0].value, 4);
});
test("legacy roster preserves names, balances, gear and listing state", () => {
  const w = start(0, 25);
  const old = {
    name: "Briarthorn",
    skill: "Cleave",
    level: 1,
    coins: 17,
    gear: [gear(0, "Life", 3)],
  };
  w.buyers = [old];
  delete w.displaced;
  w.listings.push({ item: gear(6, "Life", 2), price: 999 });
  restoreWorld(w);
  assert.equal(w.buyers.length, 500);
  for (const k of Object.keys(old)) assert.deepEqual(w.buyers[0][k], old[k]);
  assert.equal(w.listings.length, 1);
  const copy = structuredClone(w);
  restoreWorld(w);
  assert.deepEqual(w, copy);
});
