import test from "node:test";
import assert from "node:assert/strict";
import { bases, catalogue, armorStyle, starters } from "../src/items.ts";
import { runCompatible, skills } from "../src/characters.ts";
import { profile, starterHero } from "../src/run.ts";
import { match, blank, fits } from "../src/loot.ts";
import { pages } from "../src/pages.ts";

const styles = {Knight:"Plate", Rogue:"Leather", Ranger:"Leather", Sorcerer:"Cloth", Monk:"Cloth", Battlemage:"Chain"};
const slots = ["helm","body","gloves","boots"];
for (const [job, style] of Object.entries(styles)) {
  test(job + " can equip only " + style + " armor at any item level", () => {
    const skill = Object.keys(skills).find(k => skills[k].role === job);
    const hero = starterHero({name:"Eira", skill, links:[skills[skill].options[0]]});
    for (const slot of slots) {
      assert.ok(starters.some(b => catalogue[b].slot === slot && runCompatible(job,b)));
    }
    for (const base of bases) {
      const slot = catalogue[base].slot;
      if (!slots.includes(slot) && !["belt","ring","amulet"].includes(slot)) continue;
      const usable = !slots.includes(slot) || armorStyle[base] === style;
      const item = {base,level:60,make:0,mods:[]};
      assert.equal(runCompatible(job,base), usable, base);
      assert.equal(!!profile(hero,[...hero.gear,item]), usable, base);
      for (const fit of ["Usable","Unusable"])
        assert.equal(match(item,{...blank(),fit},job), fit === "Usable" ? usable : !usable);
    }
    for (const piece of hero.gear) {piece.level = 60; piece.make = 0;}
    assert.ok(profile(hero)?.armed);
  });
}
test("no partial fits or gear variant pages", () => {
  assert.deepEqual(fits, ["Any","Usable","Unusable"]);
  assert.ok(!pages.some(p => /^make\d/.test(p.key)));
});
