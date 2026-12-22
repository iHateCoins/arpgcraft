import { test } from "node:test";
import assert from "node:assert/strict";
import { bonus } from "../src/affixes.ts";
import { evaluateRun } from "../src/characters.ts";

test("modifier text uses player-facing names and units", () => {
  assert.equal(bonus({ stat: "Might", value: 3 }), "+3 to Strength");
  assert.equal(bonus({ stat: "Ember", value: 4 }), "Adds 4 Fire Damage");
  assert.equal(
    bonus({ stat: "Haste", value: 3 }),
    "15% increased Attack and Cast Speed",
  );
  assert.equal(bonus({ stat: "FireRes", value: 4 }), "+12% to Fire Resistance");
});
test("resistance text matches the value used in combat, including its cap", () => {
  for (const value of [1, 9, 40]) {
    const gear = [{ base: "Copper ring", mods: [{ stat: "ColdRes", value }] }];
    const v = evaluateRun({ skill: "Cleave", links: [], level: 1, gear });
    assert.equal(
      bonus(gear[0].mods[0]),
      "+" + v.resists.ColdRes + "% to Cold Resistance",
    );
  }
});

import { useful, skills, classes, runCompatible } from "../src/characters.ts";
import { bases, catalogue, stats } from "../src/items.ts";
import { profile, starterHero } from "../src/run.ts";
const combat = (h, it) => {
  const v = profile(h, [
    ...h.gear.filter((g) => catalogue[g.base].slot !== catalogue[it.base].slot),
    it,
  ]);
  const { score, attributes, ...rest } = v;
  return JSON.stringify(rest);
};
test("the no-effect flag agrees with the combat engine for every skill, slot and modifier", () => {
  for (const [skill, spec] of Object.entries(skills)) {
    const h = starterHero({ name: "Eira", skill, links: [spec.options[0]] });
    for (const base of bases.filter((b) => runCompatible(spec.role, b)))
      for (const stat of stats) {
        const blank = { base, level: 60, mods: [] };
        // Large enough to survive rounding on hybrid classes.
        const rolled = { ...blank, mods: [{ stat, value: 60, tier: 3 }] };
        assert.equal(
          combat(h, blank) !== combat(h, rolled),
          useful(spec.role, stat, catalogue[base].slot),
          [skill, base, stat].join(" "),
        );
      }
  }
  assert.equal(Object.keys(classes).length, 6);
});
test("dead modifiers never raise the equipment score", () => {
  const h = starterHero({ name: "Eira", skill: "Piercing shot", links: ["Tempo"] });
  const ring = (stat) =>
    profile(h, [...h.gear, { base: "Copper ring", level: 1, mods: [{ stat, value: 5 }] }]).score;
  const empty = profile(h, [...h.gear, { base: "Copper ring", level: 1, mods: [] }]).score;
  assert.equal(ring("Guard"), empty);
  assert.ok(ring("Life") > empty);
});
test("one point of Fire Damage always adds at least one hit damage", () => {
  for (const [skill, spec] of Object.entries(skills))
    for (const link of spec.options) {
      const h = starterHero({ name: "Eira", skill, links: [link] });
      const before = profile(h).attack;
      for (const value of [1, 2, 5]) {
        h.gear[0].mods = [{ stat: "Ember", value }];
        assert.ok(profile(h).attack >= before + value, skill + " " + link);
      }
      h.gear[0].mods = [];
    }
});
