import * as r from "../src/run.ts";
import { activeZone, maxTier } from "../src/campaign.ts";
import { emptyTree, nodes } from "../src/tree.ts";
import { outfit } from "./outfit.mjs";
const workshops = Number(process.argv[2] || 6),
  limit = Number(process.argv[3] || 60);
for (let i = 1; i <= workshops; i++) {
  const tree = emptyTree();
  tree.owned = nodes.map((n) => n[0]);
  let w = r.startRun(i * 9824181, tree);
  const attempts = Array(maxTier + 1).fill(0);
  for (let j = 0; j < limit; j++) {
    const tier = r.unlocked(w);
    if (!r.selectDifficulty(w, tier) || !r.recruit(w, 0)) throw Error("draft");
    attempts[tier]++;
    while (w.hero && w.zone < r.zones.length) {
      outfit(w, activeZone(w), "prepare");
      if (!r.deploy(w)) throw Error("deploy");
      r.advanceRun(w, 3600000);
      delete w.report;
    }
    if (!w.hero) continue;
    if (!r.graduate(w)) throw Error("retire");
    w = r.readRun(JSON.stringify(w));
    if (tier === maxTier) break;
  }
  console.log(
    JSON.stringify({
      seed: i * 9824181,
      attempts,
      winners: w.legends?.map((l) => l.skill) ?? [],
    }),
  );
}
