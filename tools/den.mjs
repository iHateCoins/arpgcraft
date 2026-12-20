import * as r from "../src/run.ts";
import { outfit } from "./outfit.mjs";
const runs = Number(process.argv[2] || 300);
for (const policy of ["enchant", "prepare", "invest"]) {
  const deaths = Array(10).fill(0),
    wins = [],
    losses = [],
    arrived = [],
    attempts = Array(6).fill(0);
  for (let i = 1; i <= runs; i++) {
    const w = r.startRun(i * 9824181);
    for (let attempt = 0; attempt < (policy === "invest" ? 6 : 1); attempt++) {
      if (policy === "invest")
        for (const key of [
          "link2",
          "lining",
          "edge",
          "link3",
          "link4",
          "link5",
        ])
          r.invest(w, key);
      r.recruit(w, 0);
      for (const z of r.zones.slice(0, 10)) {
        outfit(w, z, policy);
        if (z.boss) arrived.push(i);
        if (!r.deploy(w)) throw Error("deploy");
        r.advanceRun(w, 1800000);
        if (z.boss) (w.report.dead ? losses : wins).push(w.report.elapsed / 10);
        delete w.report;
        if (!w.hero) {
          deaths[z.index]++;
          break;
        }
      }
      if (w.hero) {
        attempts[attempt]++;
        break;
      }
    }
  }
  function median(values) {
    values.sort((a, b) => a - b);
    const n = values.length;
    return n
      ? (values[Math.floor((n - 1) / 2)] + values[Math.floor(n / 2)]) / 2
      : null;
  }
  console.log(
    JSON.stringify({
      policy,
      deaths,
      arrivals: arrived.length,
      wins: wins.length,
      attempts,
      winSeconds: median(wins),
      lossSeconds: median(losses),
    }),
  );
}
