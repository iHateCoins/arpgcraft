// Controlled production experiment. Inject supply at a low price to isolate
// gear progression from the player's budget and shortage of crafting orbs.
import { register, player } from "../src/trade.ts";
import { start, advance } from "../src/game.ts";
import { bases, catalogue } from "../src/items.ts";
import { applyOrb, orbs } from "../src/orbs.ts";
const day = 86400000;
const town = start(0, 12345);
const rows = [];
for (const supply of [0, 500, 1000]) {
  const w = structuredClone(town);
  let seed = 477;
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < supply; i++) {
    const base = bases[i % bases.length];
    const item = applyOrb(
      register(
        w,
        {
          base,
          spent: catalogue[base].cost,
          level: catalogue[base].level,
          mods: [],
        },
        player,
        0,
        "Trial base",
      ),
      orbs[4],
      random,
    );
    w.listings.push({ item, price: 2 });
  }
  for (const days of [1, 7, 30]) {
    advance(w, days * day);
    const levels = w.buyers.map((b) => b.level);
    rows.push({
      supply,
      days,
      sales: supply - w.listings.length,
      advances: w.adventure.levels,
      mean: levels.reduce((a, b) => a + b, 0) / levels.length,
      max: Math.max(...levels),
      quits: w.adventure.quits,
    });
  }
}
console.table(rows);
