// No intervention. Track the first day in five independently seeded towns.
import { start, advance } from "../src/game.ts";
const towns = [];
for (const seed of [1, 2, 3, 4, 5]) {
  const w = start(0, seed);
  advance(w, 86400000);
  const { found, self, between } = w.market;
  towns.push({
    seed,
    found,
    self,
    between,
    gifts: w.adventure.gifts,
    levels: w.adventure.levels,
  });
}
console.table(towns);
const sum = (k) => towns.reduce((n, t) => n + t[k], 0);
console.log(
  "Direct self-found upgrades",
  sum("self"),
  "of",
  sum("found"),
  "(" + ((100 * sum("self")) / sum("found")).toFixed(2) + "%)",
);
