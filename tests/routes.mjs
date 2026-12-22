import test from "node:test";
import assert from "node:assert/strict";
import * as r from "../src/run.ts";
import { skillNames, skills } from "../src/characters.ts";
import { stages, activeZone } from "../src/campaign.ts";
const restore = w => r.readRun(JSON.stringify(w));

test("fixed gear never loses hit damage on leveling and each fire point counts", () => {
  for (const skill of skillNames) for (const link of skills[skill].options) {
    const h = r.starterHero({name:"Eira", skill, links:[link]});
    let last = 0;
    for(h.level=1; h.level<=60; h.level++) {
      const value = r.profile(h).attack;
      assert.ok(value>=last, skill+" level "+h.level);
      h.gear[0].mods.push({stat:"Ember", value:1});
      assert.ok(r.profile(h).attack>=value+1,skill+" fire at "+h.level);
      h.gear[0].mods.pop();
      last=value;
    }
  }
});
test("every region builds from two opening packs through an Elite and two stronger packs to a boss",()=>{
  assert.equal(stages.length,36);
  for(let region=0;region<6;region++) for(let tier=0;tier<=3;tier++){
    const group=stages.slice(region*6,region*6+6).map(z=>activeZone({zone:region*10+z.index,tier}));
    assert.deepEqual(group.map(z=>z.boss?"B":z.elite?"E":"N"),["N","N","E","N","N","B"]);
    const [a,b,e,c,d]=group;
    assert.equal(e.count,1);
    assert.ok(a.hp < b.hp && b.hp < c.hp && c.hp < d.hp);
    assert.ok(a.hit < b.hit && b.hit < c.hit && c.hit < d.hit);
  }
});
test("each Elite saves mid-fight and awards a rare and an advanced glyph",()=>{
  for(let region=0;region<6;region++){
    let w=r.startRun(123);
    r.recruit(w,0);
    w.zone=region*10+4;
    w.hero.level=w.zone+1;
    assert.ok(r.deploy(w));
    r.advanceRun(w,250);
    w=restore(w);
    w.fight.arena.ward=1e7;
    r.advanceRun(w,3600000);
    w=restore(w);
    assert.equal(w.zone,region*10+6);
    assert.ok(w.recent.some(it=>it.rare));
    assert.ok(w.report.glyphs.at(-1)>=3);
  }
});
