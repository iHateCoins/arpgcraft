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
