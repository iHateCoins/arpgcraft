import { regions, fieldLevel, encounters } from "./realm.ts";
import { handleFind, discover, dispose, type Lot } from "./trade.ts";
import { evaluate, skills, skillNames, type Buyer } from "./characters.ts";
import { catalogue, type Base, type Item } from "./items.ts";
import { orbs, type Stock } from "./orbs.ts";
import type { World } from "./game.ts";
import weights from "../reference/weights.json" with { type: "json" };

export const expedition = 300_000;
export const cap = 100;
export const drops = {
  awaken: [1, weights["Orb of Transmutation"].weight],
  add: [2, weights["Orb of Augmentation"].weight],
  reroll: [2, weights["Orb of Alteration"].weight],
  ignite: [3, weights["Orb of Alchemy"].weight],
  elevate: [5, weights["Regal Orb"].weight],
  reforge: [6, weights["Chaos Orb"].weight],
  remove: [8, weights["Orb of Annulment"].weight],
  extend: [10, weights["Exalted Orb"].weight],
  polish: [12, weights["Divine Orb"].weight],
} as const;
export type Finds = {
  orbs: Stock;
  base?: { base: Base; level: number; book?: Item["book"] };
};
export function campaign(seed: number, next: number) {
  return {
    seed: (seed ^ 0x9e3779b9) >>> 0,
    next,
    income: 0,
    departedGold: 0,
    levels: 0,
    quits: 0,
    retirements: 0,
    destroyed: 0,
    gifts: 0,
    liquidated: 0,
    estates: [] as Lot[],
  };
}
type Campaign = ReturnType<typeof campaign>;
function rand(a: Campaign) {
  a.seed = (Math.imul(1664525, a.seed) + 1013904223) >>> 0;
  return a.seed / 4294967296;
}
// Relative gains over mundane gear prevent innate level bonuses from unlocking XP.
// The geometric blend rewards supporting defenses even on offensive builds.
export function readiness(b: Buyer) {
  const current = evaluate(b),
    plain = evaluate(b, [])!;
  if (!current) return 0;
  const attack = current.offense - plain.offense;
  const defense = current.defense - plain.defense;
  const sustain = current.sustain - plain.sustain;
  const power =
    Math.sqrt((3 + attack) * (3 + defense)) - 3 + Math.min(sustain, 12) * 0.55;
  // Multipliers amplify a good build, but cannot carry starter rolls forever.
  // Count actual roll strength, never the item level printed on a blank base.
  let strength = 0;
  for (const it of b.gear) {
    // Relics aid combat and build synergy. Only mundane and crafted gear
    // supplies the raw strength ceiling on sustained XP.
    if (it.relic !== undefined) continue;
    strength += catalogue[it.base].power - 3;
    for (const mod of it.mods) strength += mod.value;
  }
  return (
    Math.min(power, 2 + 0.55 * strength) / (1.5 * b.level + 0.15 * b.level ** 2)
  );
}
export function stateOf(b: Buyer) {
  return b.level >= cap
    ? "Veteran"
    : b.setback
      ? "Recovering"
      : b.level >= (regions[b.cleared ?? 0]?.limit ?? cap)
        ? "At the gate"
        : readiness(b) >= 1
          ? "Advancing"
          : "Farming";
}
export function loot(level: number, roll: number) {
  const eligible = orbs.filter((o) => drops[o.id][0] <= level);
  let n = roll * eligible.reduce((s, o) => s + drops[o.id][1], 0);
  for (const o of eligible) {
    n -= drops[o.id][1];
    if (n < 0) return o.id;
  }
  return eligible.at(-1)!.id;
}
function gather(b: Buyer, a: Campaign, w: World, time: number) {
  const level = fieldLevel(b);
  const finds = (b.finds ??= { orbs: {} });
  let changed = false;
  const count = Object.values(finds.orbs).reduce((s, n) => s + n, 0);
  const size = 12 + Math.floor(b.level / 3);
  for (
    let j = 0;
    j < Math.min(size - count, 1 + Math.floor(b.level / 8));
    j++
  ) {
    const id = loot(level, rand(a));
    finds.orbs[id] = (finds.orbs[id] ?? 0) + 1;
    changed = true;
  }
  if (!finds.base || finds.base.level < level || (changed && count % 4 === 0)) {
    changed = true;
    handleFind(
      w,
      b,
      discover(level, () => rand(a)),
      time,
    );
  }
  return changed;
}
function replace(w: World, i: number, time: number) {
  const b = w.buyers[i],
    a = w.adventure;
  if (b.level === cap) a.retirements++;
  else a.quits++;
  a.departedGold += b.coins;
  const items = b.gear.concat(
    w.displaced.filter((d) => d.owner === b.name).map((d) => d.item),
  );
  w.displaced = w.displaced.filter((d) => d.owner !== b.name);
  if (w.order?.name === b.name) w.claimed = true;
  const active = a.estates.filter((l) => l.seller === b.name);
  a.estates = a.estates.filter((l) => l.seller !== b.name);
  for (const item of [...items, ...active.map((l) => l.item)])
    dispose(w, b, item, time, true);
  const skill = skillNames[Math.floor(rand(a) * skillNames.length)];
  const options = skills[skill].options;
  w.buyers[i] = {
    name: "Wayfarer" + (a.quits + a.retirements),
    skill,
    links: [options[Math.floor(rand(a) * options.length)]],
    level: 1,
    gear: [],
    thrift: 0.8 + 0.4 * rand(a),
    coins: 18 + Math.floor(rand(a) * 12),
  };
}
export function runExpedition(w: World, time: number) {
  const a = w.adventure;
  let changed = false;
  const leaving: number[] = [];
  for (const [i, b] of w.buyers.entries()) {
    const limit = 40 + b.level * 10;
    const income = Math.max(
      0,
      Math.min(limit - b.coins, Math.ceil((limit - b.coins) / 5)),
    );
    if (income) {
      b.coins += income;
      a.income += income;
      changed = true;
    }
    if (gather(b, a, w, time)) changed = true;
    if (b.level === cap) {
      b.veteran = (b.veteran ?? 0) + 1;
      if (b.veteran >= 288) leaving.push(i);
      changed = true;
      continue;
    }
    if (!b.gear.length) continue;
    const boundary = regions[b.cleared ?? 0];
    if (boundary && b.level >= boundary.limit) continue;
    const readinessRatio = readiness(b);
    if (readinessRatio < 1) continue;
    changed = true;
    b.xp = (b.xp ?? 0) + Math.min(150, Math.floor(100 * readinessRatio));
    const needed = 200 + 10 * b.level;
    if (b.xp < needed) continue;
    b.xp -= needed;
    b.level++;
    // Free pack space for discoveries in the new content band.
    const stock = b.finds!.orbs;
    for (const o of orbs) {
      if (stock[o.id]) {
        stock[o.id] = Math.max(0, stock[o.id]! - 2);
        break;
      }
    }
    a.levels++;
    // Only actual progression can trigger an early exit. Stagnant worlds are safe.
    if (b.level < cap && rand(a) < 0.01) leaving.push(i);
  }
  for (const i of leaving) replace(w, i, time);
  return encounters(w, time) || changed;
}
