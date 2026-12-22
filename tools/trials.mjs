import {stages} from "../src/campaign.ts";
import * as r from "../src/run.ts";
import { outfit } from "./outfit.mjs";
import { emptyTree, nodes } from "../src/tree.ts";
const count = +(process.argv[2] || 60),
  runs = +(process.argv[3] || 1);
const priorities = [
  "link2",
  "lining",
  "purse",
  "link3",
  "scout",
  "edge",
  "relic",
  "bargain",
  "windfall",
  "link4",
  "link5",
  ...nodes.map((n) => n[0]),
];
const byClass = {};
for (
  let i = 1;
  Object.values(byClass).reduce((a, b) => a + b, 0) < count;
  i++
) {
  const seed = i * 9824181;
  const job = r.role(r.startRun(seed).offers[0]);
  if ((byClass[job] ?? 0) >= Math.ceil(count / 6)) continue;
  byClass[job] = (byClass[job] ?? 0) + 1;
  for (const policy of runs > 1
    ? ["invest"]
    : ["enchant", "prepare", "offense", "defense", "boss", "master"]) {
    const tree = emptyTree();
    if (policy === "master") tree.owned = nodes.map((n) => n[0]);
    const w = r.startRun(seed, tree);
    for (let attempt = 1; attempt <= runs; attempt++) {
      if (!r.recruit(w, 0)) throw Error("hire");
      const hero = w.hero,
        role = r.role(hero);
      const checkpoints = [];
      let cleared = 0,
        time = 0;
      for (const z of stages) {
        outfit(w, z, policy === "invest" ? "prepare" : policy);
        if (policy === "invest") {
          // Prioritize future recruits and carry spare gold to more expensive nodes during a run.
          for (const key of priorities) {
            if (w.tree.owned.includes(key)) continue;
            const n = nodes.find((n) => n[0] === key);
            if (w.gold < n[3] && !z.boss) break;
            if (r.invest(w, key) && w.gold < 15) break;
          }
        }
        if (z.boss)
          checkpoints.push({
            zone: w.zone,
            rare: hero.gear.filter((it) => it.rare).length,
            gear: hero.gear.length,
            gold: w.gold,
            stock: w.stock.reduce((a, b) => a + b, 0),
            advanced: w.stock.slice(3).reduce((a, b) => a + b, 0),
          });
        if (!r.deploy(w)) throw Error("deploy " + seed);
        r.advanceRun(w, 3600000);
        time += w.report.elapsed;
        delete w.report;
        if (!w.hero) break;
        cleared=w.zone;
      }
      console.log(
        JSON.stringify({
          seed,
          attempt,
          role,
          skill: hero.skill,
          policy,
          cleared,
          seconds: time / 10,
          owned: w.tree.owned.length,
          checkpoints,
        }),
      );
      if (process.argv[4] === "tree") {
        if (w.tree.owned.length === nodes.length) break;
        if (cleared === 60 && !r.graduate(w)) throw Error("graduate");
      } else if (cleared === 60) break;
    }
  }
}
