// Compare two deterministic workshop policies using the same initial seeds and recruits.
import * as r from "../src/run.ts";
import { outfit } from "./outfit.mjs";
import { nodes } from "../src/tree.ts";
const trials = Number(process.argv[2] || 60);
for (const policy of ["enchant", "prepare", "master"]) {
  const clears = r.zones.map(() => 0),
    seconds = r.zones.map(() => 0),
    classes = {},
    win = [];
  for (let i = 1; i <= trials; i++) {
    let w = r.startRun(i * 9824181);
    if (policy === "master") {
      w.gold = 5000;
      for (const n of nodes) r.invest(w, n[0]);
      w.gold = 0;
    }
    r.recruit(w, 0);
    const job = r.role(w.hero);
    classes[job] ??= [0, 0];
    classes[job][0]++;
    for (const [j, z] of r.zones.entries()) {
      outfit(w, z, policy);
      if (!r.deploy(w)) throw Error("deploy");
      r.advanceRun(w, 1800000);
      if (w.report.dead) break;
      if (z.boss) w = r.readRun(JSON.stringify(w));
      clears[j]++;
      seconds[j] += w.report.elapsed / 10;
      delete w.report;
      if (j === 59) {
        classes[job][1]++;
        win.push(i);
      }
    }
  }
  console.log(
    policy,
    clears.join(" "),
    classes,
    win.slice(0, 6),
    Math.round(seconds.reduce((s, t, i) => s + t / (clears[i] || 1), 0) / 60),
    "minutes",
  );
}
