import test from "node:test";
import assert from "node:assert/strict";
import * as r from "../src/run.ts";
import { skillNames, skills } from "../src/characters.ts";
import { stages, choices } from "../src/campaign.ts";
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
test("six stops, four forks and an optional Elite in each region",()=>{
  assert.equal(stages.length,36);
  for(let i=0;i<60;i+=10){
    assert.deepEqual(stages.slice(i*.6,i*.6+6).map(z=>z.region*10+z.index),[0,2,4,6,8,9].map(n=>i+n));
    for(const d of [2,4,6,8]){
      const [a,b]=choices(i+d,1234);
      assert.ok(["Hunt","Forge camp"].includes(a));
      assert.ok(["Elite","Vein"].includes(b));
      if(d===8)assert.equal(b,"Elite");
    }
  }
});
for(const route of ["Hunt","Vein","Elite","Forge camp"])test(route+" persists and locks on departure",()=>{
  const d=route==="Elite"?8:2;
  let w;
  for(let seed=1;seed<=100;seed++){
    w=r.startRun(seed*9824181);
    if(choices(d,w.draft).includes(route))break;
  }
  r.recruit(w,0);w.zone=d;w.hero.level=d+1;
  assert.ok(r.chooseRoute(w,route));
  w=restore(w);
  assert.equal(w.route,route);
  assert.ok(r.deploy(w));
  assert.ok(!r.chooseRoute(w,route));
  r.advanceRun(w,250);
  w=restore(w);
  w.fight.arena.ward=1e7;
  r.advanceRun(w,3600000);
  w=restore(w);
  assert.equal(w.report.route,route);
  assert.equal(w.trail[d],route);
  assert.equal(w.route,undefined);
  if(route==="Elite"){
    assert.ok(w.recent.some(it=>it.rare));
    assert.ok(w.report.glyphs.at(-1)>=3);
  }
  if(route==="Vein")assert.deepEqual(w.report.materials.slice(-3),[0,0,0]);
  if(route==="Forge camp"){
    delete w.report;
    const copy=restore(w);
    assert.ok(r.deploy(copy));
    assert.ok(!copy.freeRoll);
    const id=w.hero.gear[0].id;
    assert.ok(r.craft(w,id,0));
    w.stock[2]=0;
    assert.ok(r.craft(w,id,2));
    assert.equal(w.stock[2],0);
    assert.ok(!r.craft(restore(w),id,2));
  }
});
