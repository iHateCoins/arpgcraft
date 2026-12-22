import {stages} from "../src/campaign.ts";
import * as r from "../src/run.ts";
import { catalogue } from "../src/items.ts";
for (let policy of ["starter", "equip", "craft"]) {
  let a = stages.slice(0, 6).map(() => 0);
  for (let i = 0; i < 300; i++) {
    let w = r.startRun(i * 9824181);
    r.recruit(w, 0);
    for (let j = 0; j < a.length && w.hero; j++) {
      if (policy !== "starter") {
        for (const it of [...w.stash])
          if (!r.preview(w, it.id)) r.sell(w, it.id);
        for (let it of [...w.hero.gear]) r.remove(w, it.id);
        for (let it of [...w.stash].sort(
          (a, b) => catalogue[b.base].power - catalogue[a.base].power,
        )) {
          if (!r.preview(w, it.id)) continue;
          if (policy === "craft") {
            if (!it.mods.length) {
              if (!r.craft(w, it.id, 4)) {
                if (!w.stock[0]) r.buy(w, 0);
                r.craft(w, it.id, 0);
              }
            }
            r.craft(w, it.id, 1);
            r.craft(w, it.id, 3);
          }
          r.equip(w, it.id);
        }
      }
      if (!r.deploy(w)) break;
      r.advanceRun(w, 1800000);
      w = r.readRun(JSON.stringify(w));
      if (!w.report.dead) a[j]++;
      delete w.report;
    }
  }
  console.log(policy, a);
}
