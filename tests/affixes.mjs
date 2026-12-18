import { test } from "node:test";
import assert from "node:assert/strict";
import { bonus, rollRange, historyText } from "../src/affixes.ts";
import { directory, filterBy } from "../src/directory.ts";
import { start } from "../src/game.ts";
import { evaluate } from "../src/characters.ts";

test("saved craft records display familiar units without renaming characters", () => {
  const text = historyText("Sunfire · 25 · Ember +4 T10, Haste +3 T10");
  assert.equal(text, "Sunfire · 25 · Adds 4 Fire Damage T10, 15% increased Attack and Cast Speed T10");
  assert.equal(historyText(text), text);
  assert.equal(historyText("Emberfall sold to Emberbrook"), "Emberfall sold to Emberbrook");
  assert.equal(rollRange("Haste", 1, 5), "5–25%");
  assert.equal(bonus({stat:"Might",value:3}), "+3 to Strength");
});

test("speed text matches unmodified attack and spell scaling", () => {
  for (const skill of ["Cleave","Starfall"]) {
    const b = { ...start(0, 17).buyers[0], skill, links: [] };
    const item = {base:"Copper ring",mods:[{stat:"Haste",value:3}]};
    assert.equal(evaluate(b,[item]).offense, evaluate(b,[]).offense * 1.15);
  }
});

test("the Fire Damage filter finds legacy rolls and excludes other equipment", () => {
  const buyers = start(0, 22).buyers.slice(0,2);
  buyers[0].gear = [{base:"Copper ring",mods:[{stat:"Ember",value:4}]}];
  filterBy("Modifier","Fire Damage");
  const html = directory(buyers);
  assert.match(html,/1 of 2 adventurers/);
  assert.match(html,/Adds 4 Fire Damage/);
  assert.doesNotMatch(html,/>Ember<|\+4 Ember/);
});
