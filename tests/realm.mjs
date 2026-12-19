import test from "node:test";
import assert from "node:assert/strict";
import { start, advance } from "../src/game.ts";
import { pack, unpack } from "../src/backup.ts";
import {
  encounters,
  fight,
  lose,
  recovered,
  frontier,
  fieldLevel,
  qualifies,
  cooldown,
  muster,
  regions,
} from "../src/realm.ts";
import { evaluate, upgrade } from "../src/characters.ts";
import { orderFor, dispose, transfer } from "../src/trade.ts";
import { runExpedition } from "../src/adventure.ts";

function item(base, ...stats) {
  return {
    base,
    level: 1,
    spent: 10,
    crafted: true,
    rare: true,
    mods: stats.map((stat) => ({ stat, value: 5 })),
  };
}
function party(n) {
  const w = start(0, 42);
  w.buyers.length = n;
  for (const b of w.buyers)
    Object.assign(b, {
      skill: "Cleave",
      links: ["Drive"],
      level: 3,
      gear: [
        item("Cinder blade", "Might", "Haste", "Ember"),
        item("Quilted coat", "Life", "Guard", "FireRes"),
      ],
    });
  return w;
}
test("a personal gate survives another party's clear and limits XP and field supply", () => {
  const w = party(2),
    [a, b] = w.buyers;
  b.level = 5;
  b.xp = 249;
  b.gear = [item("Copper ring", "Haste")];
  encounters(w, 100);
  const r = w.realm.raids[0];
  assert.deepEqual(r.queue, [a.name]);
  assert.equal(r.due, 60100);
  fight(w, 0, 60099);
  assert.equal(r.last, null);
  fight(w, 0, 60100, () => 0.5);
  assert.equal(r.ready, 60100 + 720000);
  assert.equal(a.cleared, 1);
  assert.equal(frontier(w.realm), 1);
  assert.equal(fieldLevel(a), 5);
  assert(!qualifies(b, 0));
  b.gear = structuredClone(a.gear);
  runExpedition(w, 300000);
  assert.equal(b.level, 5);
  assert.equal(b.xp, 249);
  assert.equal(b.cleared, undefined);
  assert.equal(b.trial, 0);
  assert.equal(r.queue[0], b.name);
  assert(r.first.party[0].gear.every((g) => g.includes("✦")));
});
test("a full party leaves immediately with stable first-clear priority and separate global cooldowns", () => {
  const w = party(12),
    r = w.realm.raids[0];
  w.buyers[0].cleared = 1;
  r.queue = w.buyers.map((b) => b.name).reverse();
  r.queue.unshift(r.queue.pop());
  encounters(w, 100);
  assert.equal(r.due, 100);
  fight(w, 0, 100, () => 0.5);
  assert.deepEqual(
    r.first.party.map((b) => b.name),
    w.buyers
      .slice(2)
      .reverse()
      .map((b) => b.name),
  );
  assert.equal(r.queue[0], w.buyers[1].name);
  fight(w, 0, 100 + cooldown - 1);
  assert.equal(r.wins, 1);
  const veteran = w.buyers[0];
  veteran.level = 6;
  veteran.trial = 1;
  encounters(w, 200);
  assert.equal(w.realm.raids[1].due, 200 + muster);
  fight(w, 0, 100 + cooldown, () => 0.5);
  assert.equal(r.wins, 2);
  assert.equal(r.first.time, 100);
  assert.equal(r.last.time, 100 + cooldown);
});
test("loss floors XP and creates demand for the missing defense until a real improvement", () => {
  const w = party(1),
    b = w.buyers[0];
  b.level = 11;
  b.xp = 0;
  lose(b, 0, "trial");
  assert.equal(b.level, 11);
  assert.equal(b.xp, 0);
  assert(!recovered(b));
  orderFor(w);
  assert.equal(w.order.stat, "FireRes");
  const ring = item("Copper ring", "FireRes"),
    other = item("Copper ring", "ColdRes");
  assert(upgrade(b, ring, 1).gain > upgrade(b, other, 1).gain);
  b.gear.push(ring);
  b.setback.score = evaluate(b).gearScore;
  assert(recovered(b));
  b.gear.pop();
  b.xp = 180;
  lose(b, 0, "boss");
  assert.equal(b.xp, 149);
  b.level++;
  assert(recovered(b));
  b.level--;
  b.gear.push(item("Iron coif", "Life", "Might"));
  assert(recovered(b));
});
test("a weak party loses, waits for recovery and cannot roll loot", () => {
  const w = party(1),
    b = w.buyers[0];
  b.gear = [item("Quilted coat", "Focus", "Mana", "Resolve")];
  b.trial = 0;
  encounters(w, 1);
  fight(w, 0, 1 + muster, () => 0);
  const r = w.realm.raids[0];
  assert.equal(r.losses, 1);
  assert.equal(b.setback.stage, "boss");
  assert.equal(r.drops, 0);
  assert.equal(r.due, 0);
  assert.equal(r.ready, 1 + muster + cooldown);
});
test("independent five percent rolls, replacement only, permanent binding and destruction", () => {
  const w = party(3);
  encounters(w, 1);
  const rolls = [0.5, 0, 0.049999, 0.05];
  fight(w, 0, 1 + muster, () => rolls.shift());
  assert.equal(w.realm.raids[0].drops, 2);
  const b = w.buyers[0],
    it = b.gear.find((g) => g.relic === 0);
  assert.equal(it.unique, regions[0].drop);
  assert.throws(() => transfer(it, b.name, "Artificer", 100000, "trade"));
  assert.equal(upgrade(b, it, 0, true), null);
  assert.deepEqual(unpack(pack(w)), JSON.parse(JSON.stringify(w)));
  const copy = structuredClone(w);
  copy.buyers[0].gear.push(it);
  assert.throws(() => unpack(pack(copy)));
  const destroyed = w.adventure.destroyed;
  dispose(w, b, it, 200000, true);
  assert.equal(w.adventure.destroyed, destroyed + 1);
  assert.equal(w.adventure.estates.length, 0);
});
test("offline replay matches stepped raids, legacy saves migrate and invalid timers fail", () => {
  const w = party(3);
  delete w.realm;
  const a = unpack(pack(w)),
    b = structuredClone(a);
  advance(a, 2_100_000);
  for (let t = 10000; t <= 2_100_000; t += 10000) advance(b, t);
  assert.deepEqual(a, b);
  assert.equal(a.realm.raids[0].wins, 2);
  assert.equal(a.realm.raids[1].losses, 1);
  a.realm.raids[0].due = 1;
  assert.throws(() => unpack(pack(a)));
});
test("all regions can be cleared using rolls from the preceding field tier", () => {
  const w = party(1),
    b = w.buyers[0];
  for (const [i, r] of regions.entries()) {
    b.level = r.level;
    const [tier, value] = [
      [10, 5],
      [9, 8],
      [8, 12],
      [7, 17],
      [5, 34],
      [4, 46],
    ][i];
    b.gear = [
      "Cinder blade",
      "Ash buckler",
      "Quilted coat",
      "Iron coif",
      "Copper ring",
      "Glass pendant",
      "Braided belt",
    ].map((base) => {
      const g = item(
        base,
        "Might",
        "Life",
        "Ember",
        "Haste",
        "Precision",
        base === "Cinder blade" ? "Guard" : r.stat,
      );
      g.level = r.level;
      for (const m of g.mods) Object.assign(m, { tier, value });
      return g;
    });
    const time = i * 100000 + 1;
    encounters(w, time);
    assert(qualifies(b, i));
    fight(w, i, time + muster, () => 0.5);
    assert.equal(frontier(w.realm), i + 1);
    assert.equal(b.cleared, i + 1);
  }
});
test("a lucky single find does not carry the first twenty idle towns through the frontier", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const w = start(0, seed);
    advance(w, 86400000);
    assert.equal(frontier(w.realm), 0);
  }
});
