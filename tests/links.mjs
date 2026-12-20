import { test } from "node:test";
import assert from "node:assert/strict";
import { skills, skillNames, classes, supports } from "../src/characters.ts";
import { catalogue } from "../src/items.ts";
import {
  starterHero,
  validLink,
  profile,
  techniques,
  deploy,
  startRun,
  advanceRun,
} from "../src/run.ts";
import { description, supportChanges } from "../src/links.ts";
test("every advertised link works with its required weapon and changes a live combat stat", () => {
  for (const skill of skillNames) {
    for (const support of Object.keys(supports)) {
      const h = starterHero({ name: "Eira", skill, links: [support] });
      const legal = skills[skill].options.includes(support);
      assert.equal(validLink(skill, support), legal);
      const p = profile(h);
      if (!legal) {
        assert.equal(p, null);
        continue;
      }
      assert.ok(p.armed);
      assert.deepEqual(
        h.gear.map((it) => catalogue[it.base].slot),
        classes[skills[skill].role].hands,
      );
      assert.ok(techniques[skill].text && description(skill, support).effect);
      assert.ok(supportChanges(h).length > 0, skill + " " + support);
      const w = startRun(32);
      w.hero = h;
      w.offers = [];
      assert.ok(deploy(w));
      advanceRun(w, p.interval * 100);
      assert.ok(w.fight.dealt >= p.attack);
    }
  }
});
test("skill scaling follows the actual equipment and Bulwark works with a bow", () => {
  for (const [skill, stat] of Object.entries({
    Cleave: "Might",
    "Ash arc": "Ember",
    Starfall: "Mana",
    "Coal storm": "Ember",
    "Shield bash": "Guard",
    "Spirit call": "Life",
    "Rune cleave": "Ward",
    "Ember sweep": "Ember",
    "Piercing shot": "Precision",
    "Flame volley": "Ember",
    "Twin strike": "Haste",
    "Shadow step": "Dodge",
    "Storm palm": "Focus",
    "Sun wheel": "Dexterity",
  })) {
    const h = starterHero({
      name: "Eira",
      skill,
      links: [skills[skill].options[0]],
    });
    const initial = profile(h);
    h.gear[0].mods.push({ stat, value: 4 });
    assert.ok(profile(h).attack > initial.attack, skill);
  }
  const h = starterHero({
    name: "Eira",
    skill: "Piercing shot",
    links: ["Bulwark"],
  });
  h.gear[0].mods.push({ stat: "Dodge", value: 4 });
  assert.deepEqual(
    supportChanges(h).map((x) => x[0]),
    ["Life", "Dodge"],
  );
});
