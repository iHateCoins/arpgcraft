// node tools/trials.mjs 60 50 | node tools/routes.mjs
import { createInterface } from "node:readline";
import { depths, zones } from "../src/campaign.ts";

const deaths = depths.map(() => 0);
let wins = 0;
for await (const line of createInterface({ input: process.stdin })) {
  const { cleared } = JSON.parse(line);
  if (cleared === zones.length) {
    wins++;
    continue;
  }
  const stop = depths.indexOf(cleared % 10);
  if (stop < 0 || !zones[cleared]) throw Error("Invalid stop");
  deaths[stop]++;
}
const total = deaths.reduce((a,b)=>a+b,0);
console.log(wins, "wins and", total, "losses");
depths.forEach((index,i)=>{
  const z = zones[index];
  const kind = z.elite ? "Elite" : z.boss ? "Boss" : "Normal";
  console.log(i+1, kind, deaths[i], "deaths");
});
