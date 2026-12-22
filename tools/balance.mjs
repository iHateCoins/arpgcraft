// npm run balance · Fails when skills drift apart or the campaign gets easier or harder.
// Optional arguments: runs per skill, workshops. Takes a few minutes.
import {
  Worker,
  isMainThread,
  parentPort,
  workerData,
} from "node:worker_threads";
import { availableParallelism } from "node:os";
import { attempt, firstWin } from "./measure.mjs";
import { skillNames } from "../src/characters.ts";

// Approved targets. Change them only with a design decision.
const spreadLimit = 15; // percentage points between best and worst skill, all upgrades owned
const firstWinRange = [16, 24]; // median attempts to the first campaign clear

if (!isMainThread) {
  for (const job of workerData)
    parentPort.postMessage({
      ...job,
      result: job.skill ? attempt(job.skill, job.seed).cleared : firstWin(job.seed),
    });
} else {
  const runs = Number(process.argv[2] || 200),
    workshops = Number(process.argv[3] || 120);
  const jobs = [
    ...skillNames.flatMap((skill) =>
      Array.from({ length: runs }, (_, i) => ({ skill, seed: 50001 + i })),
    ),
    ...Array.from({ length: workshops }, (_, i) => ({ seed: 3000 + i })),
  ];
  const cores = Math.max(1, availableParallelism()),
    done = [];
  await Promise.all(
    Array.from(
      { length: cores },
      (_, c) =>
        new Promise((resolve, reject) => {
          const worker = new Worker(new URL(import.meta.url), {
            workerData: jobs.filter((_, i) => i % cores === c),
          });
          worker.on("message", (m) => done.push(m));
          worker.on("error", reject);
          worker.on("exit", resolve);
        }),
    ),
  );
  if (done.length !== jobs.length) throw Error("Some simulations did not finish");
  const rates = skillNames
    .map((skill) => {
      const mine = done.filter((d) => d.skill === skill);
      return [
        skill,
        (100 * mine.filter((d) => d.result === 60).length) / mine.length,
      ];
    })
    .sort((a, b) => b[1] - a[1]);
  console.log("Campaign wins with all upgrades · " + runs + " runs per skill");
  for (const [skill, rate] of rates)
    console.log("  " + skill.padEnd(14) + rate.toFixed(1).padStart(6) + "%");
  const spread = rates[0][1] - rates.at(-1)[1];
  const firsts = done.filter((d) => !d.skill).map((d) => d.result).sort((a, b) => a - b);
  const median = (firsts[(firsts.length - 1) >> 1] + firsts[firsts.length >> 1]) / 2;
  const checks = [
    [`Skill spread ${spread.toFixed(1)} points, limit ${spreadLimit}`, spread <= spreadLimit],
    [
      `Median first win on attempt ${median}, target ${firstWinRange.join("–")}`,
      median >= firstWinRange[0] && median <= firstWinRange[1],
    ],
    // A spread means little if everything loses or everything wins.
    [
      `Weakest skill wins ${rates.at(-1)[1].toFixed(1)}%, strongest ${rates[0][1].toFixed(1)}%`,
      rates.at(-1)[1] >= 5 && rates[0][1] <= 60,
    ],
  ];
  for (const [text, ok] of checks) console.log((ok ? "PASS  " : "FAIL  ") + text);
  if (checks.some(([, ok]) => !ok)) process.exitCode = 1;
}
