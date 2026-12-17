import { orbs, accepts, applyOrb, rarity, type Stock } from "./orbs.ts";
import { bases, catalogue, stats, required, type Item } from "./items.ts";
export { bases, type Base } from "./items.ts";
type Buyer = {
  name: string;
  skill: string;
  level: number;
  coins: number;
  gear: Item[];
};
export type World = {
  stock: Stock;
  seed: number;
  scrolls: number;
  coins: number;
  item?: Item;
  listings: { item: Item; price: number }[];
  buyers: Buyer[];
  nextShop: number;
  contract: number;
  refresh: number;
  claimed: boolean;
  history: string[];
};
export const interval = 15_000;
const term = 180_000;
function random(w: World) {
  w.seed = (Math.imul(1664525, w.seed) + 1013904223) >>> 0;
  return w.seed / 4294967296;
}
export function start(now: number, seed: number): World {
  const w: World = {
    seed,
    stock: {},
    scrolls: 2,
    coins: 0,
    listings: [],
    buyers: [],
    nextShop: now + interval,
    contract: 0,
    refresh: now + term,
    claimed: false,
    history: [],
  };
  for (const first of ["Briar", "Reed", "Sable", "Ash", "Flint", "Moss"]) {
    for (const [i, last] of ["thorn", "veil", "ward"].entries()) {
      w.buyers.push({
        name: first + last,
        skill: ["Cleave", "Starfall", "Shield bash"][i],
        level: 1 + Math.floor(random(w) * 3),
        coins: 18 + Math.floor(random(w) * 32),
        gear: [],
      });
    }
  }
  return w;
}
export function available(w: World, index: number) {
  const def = catalogue[bases[index]];
  if (!def || !w.buyers.some((b) => b.level >= def.level)) return false;
  return w.scrolls > 0
    ? def.level === 1
    : w.coins >= def.cost + (hasStarter(w) ? 0 : 5);
}
export function vendor(item: Item) {
  return 10 + item.mods.reduce((sum, m) => sum + m.value, 0);
}
function power(b: Buyer, item: Item) {
  const base = catalogue[item.base];
  const index = ["blade", "wand", "shield"].indexOf(base.slot);
  const build = ["Cleave", "Starfall", "Shield bash"].indexOf(b.skill);
  if (index !== 2 && index !== build) return 0;
  const weights = [
    [3, 0, 1, 2, 0, 1, 1, 1, 2],
    [0, 3, 1, 1, 2, 1, 2, 1, 1],
    [1, 0, 2, 1, 0, 3, 1, 2, 1],
  ][build];
  const values = stats.map(
    (s) => item.mods.find((m) => m.stat === s)?.value ?? 0,
  );
  const synergy = (values[build] * values[build + 3]) / 5;
  return (
    values.reduce((v, n, i) => v + n * weights[i], base.power - 3) + synergy
  );
}
function note(w: World, message: string) {
  w.history = [message, ...w.history.slice(0, 19)];
}
export function advance(w: World, now: number) {
  if (now >= w.refresh) {
    const steps = 1 + Math.floor((now - w.refresh) / term);
    w.contract = (w.contract + steps) % 3;
    w.refresh += term * steps;
    w.claimed = false;
  }
  // Fixed prototype buyers have no income. One full pass without a sale
  // proves no further matches are possible, even after a long absence.
  let idle = 0;
  while (w.listings.length && w.nextShop <= now && idle < w.buyers.length) {
    const b = w.buyers[Math.floor(w.nextShop / interval) % w.buyers.length];
    w.nextShop += interval;
    idle++;
    for (const [i, { item, price }] of w.listings.entries()) {
      if (required(item) > b.level) continue;
      const old = b.gear.find(
        (g) => catalogue[g.base].slot === catalogue[item.base].slot,
      );
      const gain = power(b, item) - (old ? power(b, old) : 0);
      if (gain <= 0 || price > b.coins || price > 12 + gain * 2) continue;
      b.coins -= price;
      b.gear = b.gear.filter((g) => g !== old).concat(item);
      w.coins += price;
      w.listings.splice(i, 1);
      note(
        w,
        b.name + " bought your " + item.base + " for " + price + " coins.",
      );
      idle = 0;
      break;
    }
  }
  if (now >= w.nextShop)
    w.nextShop += (1 + Math.floor((now - w.nextShop) / interval)) * interval;
  if (
    !w.item &&
    !w.listings.length &&
    w.coins < (hasStarter(w) ? 5 : 10) &&
    !w.scrolls
  ) {
    w.scrolls = hasStarter(w) ? 1 : 2;
    note(w, "The merchant supplied recovery scrolls.");
  }
}
function hasStarter(w: World) {
  return !!(w.stock.awaken || w.stock.ignite);
}
export function canPurchase(w: World, index: number) {
  const orb = orbs[index];
  if (!w.item || !orb || !accepts(w.item, orb)) return false;
  if (w.scrolls) return orb.id === "awaken" && !w.stock.awaken;
  return w.coins >= orb.cost;
}
export type Action =
  "buy" | "purchase" | "use" | "sell" | "list" | "return" | "deliver";
export function act(w: World, action: Action, n = 0) {
  const it = w.item;
  if (action === "buy" && !it && available(w, n)) {
    const { level, cost } = catalogue[bases[n]];
    if (w.scrolls) w.scrolls--;
    else w.coins -= cost;
    w.item = { base: bases[n], level, spent: cost, mods: [] };
    return;
  }
  if (action === "return" && !it && w.listings[n]) {
    w.item = w.listings.splice(n, 1)[0].item;
    return;
  }
  if (!it) return;
  if (action === "purchase" && canPurchase(w, n)) {
    const orb = orbs[n];
    if (w.scrolls) w.scrolls--;
    else w.coins -= orb.cost;
    w.stock[orb.id] = (w.stock[orb.id] ?? 0) + 1;
    return;
  }
  if (action === "use") {
    const orb = orbs[n];
    if (!orb || !w.stock[orb.id] || !accepts(it, orb)) return;
    const next = applyOrb(it, orb, () => random(w));
    w.stock[orb.id] = w.stock[orb.id]! - 1;
    w.item = next;
    return;
  }
  if (!it.mods.length) return;
  if (action === "list" && Number.isSafeInteger(n) && n > 0) {
    w.listings.push({ item: it, price: n });
  } else if (
    action === "sell" ||
    (action === "deliver" &&
      rarity(it) === "Magic" &&
      !w.claimed &&
      it.base === bases[w.contract])
  ) {
    const payout = action === "sell" ? vendor(it) : 22;
    if (action === "deliver") w.claimed = true;
    w.coins += payout;
    note(
      w,
      (action === "sell" ? "Merchant" : "Contract") +
        " · " +
        it.base +
        " · +" +
        payout +
        " coins",
    );
  } else return;
  delete w.item;
}
