import {plan} from "./route-policy.mjs";
import {stages} from "../src/campaign.ts";
// Seeded campaign runs shared by the balance check. Same seed, same result.
import * as r from "../src/run.ts";
import { outfit } from "./outfit.mjs";
import { emptyTree, linkCount, nodes, options } from "../src/tree.ts";
const full = () => ({ ...emptyTree(), owned: nodes.map((n) => n[0]) });
export function attempt(skill, seed, policy = "prepare", tree = full(), route = "safe") {
  const w = r.startRun(Math.imul(seed, 7919317) >>> 0, tree);
  // Give the first recruit the requested skill with a random legal set of supports.
  let s = Math.imul(seed, 2654435761) >>> 0;
  const pool = options(tree, skill),
    links = [];
  while (links.length < linkCount(tree)) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    links.push(...pool.splice(Math.floor((s / 4294967296) * pool.length), 1));
  }
  w.offers[0] = { name: w.offers[0].name, skill, links };
  r.recruit(w, 0);
  let cleared = 0,
    ticks = 0;
  for (const z of stages) {
    outfit(w, plan(w, route), policy);
    r.deploy(w);
    r.advanceRun(w, 3600000);
    ticks += w.report.elapsed;
    delete w.report;
    if (!w.hero) break;
    cleared=w.zone;
  }
  return { cleared, seconds: ticks / 10 };
}
// Buy upgrades with earned gold, as in tools/trials.mjs, until the first victory.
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
export function firstWin(seed, limit = 60) {
  const w = r.startRun(Math.imul(seed, 9824181) >>> 0);
  for (let n = 1; n <= limit; n++) {
    r.recruit(w, 0);
    for (const z of stages) {
      outfit(w, plan(w), "prepare");
      for (const key of priorities) {
        if (w.tree.owned.includes(key)) continue;
        const node = nodes.find((x) => x[0] === key);
        if (w.gold < node[3] && !z.boss) break;
        if (r.invest(w, key) && w.gold < 15) break;
      }
      r.deploy(w);
      r.advanceRun(w, 3600000);
      delete w.report;
      if (!w.hero) break;
    }
    if (w.zone === r.zones.length) return n;
  }
  return limit + 1;
}
