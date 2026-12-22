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

import { details } from "../src/skillView.ts";
test("all 101 legal pairs report the live profile, link impact and compatibility", () => {
  let count = 0;
  for (const skill of skillNames) for (const link of skills[skill].options) {
    const h = starterHero({name:"Eira",skill,links:[link]});
    const before = structuredClone(h);
    const html = details(h,true), v = profile(h);
    assert.ok(html.includes("<b>" + v.dps.toFixed(1) + "</b>"));
    assert.ok(html.includes("<b>" + v.attack*2 + "</b>"));
    assert.ok(html.includes("Without → with " + link));
    assert.ok(html.includes("Other compatible supports · " + (skills[skill].options.length - 1)));
    assert.ok(html.includes(description(skill,link).effect));
    assert.doesNotMatch(html,/NaN|undefined|Infinity|socket (red|blue|green)/);
    assert.deepEqual(h,before);
    count++;
  }
  assert.equal(count,101);
});
test("the inspector handles capped crit, missing weapons and multiple links", () => {
  const h = starterHero({name:"Eira",skill:"Piercing shot",links:["Keen","Tempo","Aegis","Mending","Surety"]});
  h.gear[0].mods.push({stat:"Precision",value:38});
  const html = details(h);
  assert.match(html,/Critical chance capped at 80%/);
  assert.match(html,/Gear already provides 100% accuracy/);
  assert.match(html,/Retains 70%/);
  assert.equal((html.match(/Without → with/g)||[]).length,5);
  h.gear.pop();
  assert.match(details(h),/Equip Bow & quiver/);
  assert.doesNotMatch(details(h),/class="skill-metrics"|class="link-diff"/);
});
test("secondary damage and burn reflect the actual skill and links", () => {
  const h = starterHero({name:"Eira", skill:"Spirit call", links:["Depth"]});
  assert.doesNotMatch(details(h),/Burn deals/);
  h.links.push("Cinders");
  assert.match(details(h),/Burn deals 8%/);
  assert.match(details(h),/together add 36%/);
  const cleave = starterHero({name:"Eira",skill:"Cleave",links:["Drive"]});
  assert.match(details(cleave),/One additional enemy within 18 units takes 60%/);
});
