import { readiness } from "../src/adventure.ts";
import assert from "node:assert/strict";
import test from "node:test";
import {
  classes,
  roleOf,
  classNames,
  compatible,
  upgrade,
  evaluate,
  generate,
} from "../src/characters.ts";
import { bodyDefense, catalogue, starters, bases, pool } from "../src/items.ts";
import { start } from "../src/game.ts";
import { pack, unpack } from "../src/backup.ts";
import { orderFor } from "../src/trade.ts";
import { encounters, fight, muster, regions } from "../src/realm.ts";
const expected = {
  Knight: [["Might"], ["blade", "shield"], ["Guard"]],
  Sorcerer: [["Focus"], ["wand", "book"], ["Ward"]],
  Battlemage: [["Focus", "Might"], ["axe"], ["Ward", "Guard"]],
  Ranger: [["Dexterity"], ["bow", "quiver"], ["Dodge"]],
  Rogue: [
    ["Dexterity", "Might"],
    ["dagger", "dagger"],
    ["Dodge", "Guard"],
  ],
  Monk: [["Focus", "Dexterity"], ["staff"], ["Dodge", "Ward"]],
};
const piece = (base, ...stats) => ({
  base,
  spent: 10,
  level: 1,
  rare: true,
  mods: stats.map((stat) => ({ stat, value: 5 })),
});
const roster = generate(70);
const buyer = (role) => ({
  ...roster.find((b) => roleOf(b) === role),
  level: 3,
  gear: [],
});
test("class loadouts, stat preferences and offhands follow the six specifications", () => {
  assert.deepEqual(classNames, Object.keys(expected));
  for (const [role, [attributes, hands, defenses]] of Object.entries(
    expected,
  )) {
    const b = buyer(role),
      c = classes[role];
    assert.deepEqual(
      [c.primary, c.hands, c.defenses],
      [attributes, hands, defenses],
    );
    for (const base of starters) {
      const slot = catalogue[base].slot;
      if (!Object.values(expected).some((e) => e[1].includes(slot))) continue;
      assert.equal(!!upgrade(b, piece(base, "Life"), 1), hands.includes(slot));
    }
    for (const stat of [
      "Might",
      "Focus",
      "Dexterity",
      "Guard",
      "Dodge",
      "Ward",
    ]) {
      const change = upgrade(
        b,
        piece(
          stat === "Ward"
            ? "Hide gloves"
            : stat === "Dodge"
              ? "Trail boots"
              : "Copper ring",
          stat,
        ),
        1,
      );
      assert.equal(
        Boolean(change),
        [...attributes, ...defenses].includes(stat),
        role + " " + stat,
      );
    }
  }
});
test("Rogues equip a pair and replace only the weaker dagger", () => {
  const b = buyer("Rogue"),
    weak = piece("Iron dagger", "Dexterity"),
    strong = piece("Iron dagger", "Dexterity", "Haste");
  weak.mods[0].value = 1;
  b.gear = [weak];
  b.gear = upgrade(b, strong, 1).gear;
  assert.equal(b.gear.length, 2);
  assert(!evaluate(b, [...b.gear, weak]));
  const change = upgrade(b, piece("Fang dagger", "Dexterity", "Haste"), 1);
  assert.equal(change.old, weak);
  assert(change.gear.includes(strong));
});
test("each class can field equipment to defeat Gorath with legal opening rolls", () => {
  for (const role of classNames) {
    const w = start(0, 11),
      b = buyer(role),
      c = classes[role];
    w.buyers = [b];
    const weapon = starters.find((x) => catalogue[x].slot === c.hands[0]);
    const chest = starters.find(
      (x) => catalogue[x].slot === "body" && compatible(role, x),
    );
    b.gear = [
      piece(weapon, c.primary[0], "Haste", "Precision"),
      piece(chest, "Life", "FireRes", bodyDefense(chest)),
      piece("Copper ring", c.primary[0], "Life", "FireRes", "Haste"),
    ];
    for (const it of b.gear)
      for (const m of it.mods)
        assert(
          pool({ ...it, mods: [] }, "rare").some((x) => x.stat === m.stat),
        );
    encounters(w, 1);
    fight(w, 0, 1 + muster, () => 0.5);
    assert.equal(b.cleared, 1, role);
  }
});
test("regular and recovery contracts request class-compatible, rollable upgrades", () => {
  const w = start(0, 777);
  for (const failed of [false, true]) {
    for (const [i, b] of w.buyers.entries()) {
      if (failed) b.setback = { stat: regions[0].stat };
      w.contract = i;
      orderFor(w);
      const who = w.buyers.find((x) => x.name === w.order.name),
        base = bases[w.contract];
      assert(compatible(roleOf(who), base));
      assert(
        pool(piece(base)).some((m) => m.stat === w.order.stat),
        base + " " + w.order.stat,
      );
      assert(upgrade(who, piece(base, w.order.stat), 0, true));
    }
  }
});
test("M11 migration keeps equipped casters and replaces the old shield with one spellbook", () => {
  const w = start(0, 22);
  delete w.classVersion;
  for (const b of w.buyers)
    Object.assign(b, { skill: "Starfall", links: ["Depth"] });
  const old = piece("Ash buckler", "Life");
  w.buyers[1].gear = [old];
  const save = unpack(pack(w)),
    b = save.buyers[1];
  assert.equal(new Set(save.buyers.map(roleOf)).size, 6);
  assert.equal(roleOf(b), "Sorcerer");
  assert.deepEqual(b.gear, [old]);
  assert(evaluate(b));
  const book = piece("Ash spellbook", "Life", "Ward");
  const change = upgrade(b, book, 1);
  assert.equal(change.old, b.gear[0]);
  assert.deepEqual(change.gear, [book]);
  assert(!upgrade({ ...b, gear: change.gear }, old, 1));
  assert.deepEqual(unpack(pack(save)), save);
});
test("every class can pass every region with attainable rolls and advance between gates", () => {
  for (const role of classNames) {
    const w = start(0, 11),
      b = buyer(role),
      c = classes[role];
    w.buyers = [b];
    const hands = c.hands.map((h) =>
      starters.find((x) => catalogue[x].slot === h),
    );
    const chest = starters.find(
      (x) => catalogue[x].slot === "body" && compatible(role, x),
    );
    for (const [i, r] of regions.entries()) {
      b.level = r.level;
      b.gear = [
        ...hands,
        chest,
        ...bases.slice(8, 13),
        "Copper ring",
        "Iron coif",
      ].map((base) => {
        const g = piece(base);
        g.level = r.level;
        for (const stat of [
          ...new Set([
            ...c.primary,
            "Life",
            "Ember",
            "Mana",
            r.stat,
            "Haste",
            "Precision",
            ...c.defenses,
            "Resolve",
            "Might",
            "Focus",
          ]),
        ]) {
          const best = pool(g, "rare")
            .filter((x) => x.stat === stat && x.required <= b.level)
            .sort((x, y) => y.max - x.max)[0];
          if (best) g.mods.push({ stat, value: best.max, tier: best.tier });
        }
        return g;
      });
      const time = 100000 * i + 1;
      assert(readiness(b) >= 1, role + " XP " + r.name);
      encounters(w, time);
      fight(w, i, time + muster, () => 0.5);
      assert.equal(b.cleared, i + 1, role + " " + r.boss);
    }
  }
});
