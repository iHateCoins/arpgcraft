import {stages} from "../src/campaign.ts";
import * as r from "../src/run.ts";
import { outfit } from "./outfit.mjs";
const trials = Number(process.argv[2] || 120);
for (const policy of ["enchant", "prepare", "invest"]) {
  const results = Array.from({ length: policy === "invest" ? 6 : 1 }, () => ({
    starts: 0,
    den: 0,
    wins: 0,
    links: 0,
    gold: 0,
  }));
  let total = 0;
  for (let i = 1; i <= trials; i++) {
    const w = r.startRun(i * 9824181);
    for (const row of results) {
      row.starts++;
      r.recruit(w, 0);
      row.links += w.hero.links.length;
      for (const z of stages.slice(0, 6)) {
        outfit(w, z, policy);
        if (z.boss) row.den++;
        if (!r.deploy(w)) throw Error("deploy");
        r.advanceRun(w, 1800000);
        delete w.report;
        if (!w.hero) break;
      }
      row.gold += w.gold;
      if (w.hero) {
        row.wins++;
        total++;
        break;
      }
    }
  }
  console.log("Starts, reached Gorath, won, mean links, mean remaining gold");
  console.log(
    policy,
    total,
    results.map(({ starts, den, wins, links, gold }) => [
      starts,
      den,
      wins,
      (links / starts).toFixed(1),
      Math.round(gold / starts),
    ]),
  );
}
