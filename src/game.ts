import { campaign, runExpedition, expedition } from "./adventure.ts";
import { orbs, accepts, applyOrb, rarity, type Stock } from "./orbs.ts";
import { bases, catalogue, type Item } from "./items.ts";
export { bases, type Base } from "./items.ts";
import { generate, upgrade, type Buyer } from "./characters.ts";
export type World = {
  adventure: ReturnType<typeof campaign>;
  stock: Stock;
  seed: number;
  scrolls: number;
  coins: number;
  item?: Item;
  listings: { item: Item; price: number }[];
  buyers: Buyer[];
  displaced: { owner: string; item: Item }[];
  nextShop: number;
  contract: number;
  refresh: number;
  claimed: boolean;
  history: string[];
};
export const interval = 15_000;
const term = 180_000;
// Mulberry32 mixes the output before the first draw, including for adjacent seeds.
function random(w: World) {
  w.seed = (w.seed + 0x6d2b79f5) >>> 0;
  let t = w.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function start(now: number, seed: number): World {
  const w: World = {
    seed,
    adventure: campaign(seed, now + expedition),
    stock: {},
    scrolls: 2,
    coins: 0,
    listings: [],
    buyers: generate(seed),
    displaced: [],
    nextShop: now + interval,
    contract: 0,
    refresh: now + term,
    claimed: false,
    history: [],
  };
  return w;
}
export function restoreWorld(w: World) {
  w.adventure ??= campaign(w.seed, w.nextShop + expedition - interval);
  w.stock ??= {};
  w.displaced ??= [];
  if (!w.buyers[0]?.links) w.buyers = generate(w.seed, w.buyers);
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
  const a = w.adventure;
  while (a.next <= now) {
    shop(w, a.next - 1);
    const changed = runExpedition(w, a.next);
    a.next += expedition;
    if (!changed) {
      // The buyers are stable. Resolve any remaining trades before skipping.
      const count = w.listings.length;
      shop(w, Math.min(now, a.next - 1));
      if (count === w.listings.length && a.next <= now) {
        a.next += (1 + Math.floor((now - a.next) / expedition)) * expedition;
      }
    }
  }
  shop(w, now);
  if (a.estates.some((e) => e.expires <= now))
    a.estates = a.estates.filter((e) => e.expires > now);
  recover(w);
}
function shop(w: World, now: number) {
  // A complete pass with no sales proves that skipped passes cannot
  // change the market until a buyer's stats, gear or funds change.
  const group = 25;
  const rounds = Math.ceil(w.buyers.length / group);
  let idle = 0;
  while (w.listings.length && w.nextShop <= now && idle < rounds) {
    const first = (Math.floor(w.nextShop / interval) % rounds) * group;
    w.nextShop += interval;
    idle++;
    for (const b of w.buyers.slice(first, first + group)) {
      if (!w.listings.length) break;
      let choice:
        | { index: number; gear: Item[]; old: Item | undefined; value: number }
        | undefined;
      for (const [index, { item, price }] of w.listings.entries()) {
        const result = upgrade(b, item, price);
        if (!result) continue;
        const value = result.gain / price;
        if (!choice || value > choice.value)
          choice = { index, gear: result.gear, old: result.old, value };
      }
      if (!choice) continue;
      const [{ item, price }] = w.listings.splice(choice.index, 1);
      b.coins -= price;
      b.gear = choice.gear;
      if (choice.old) w.displaced.push({ owner: b.name, item: choice.old });
      w.coins += price;
      note(
        w,
        b.name + " bought your " + item.base + " for " + price + " coins.",
      );
      idle = 0;
    }
  }
  if (now >= w.nextShop)
    w.nextShop += (1 + Math.floor((now - w.nextShop) / interval)) * interval;
}
function recover(w: World) {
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
export function seller(w: World, index: number) {
  const orb = orbs[index];
  return w.buyers.find((b) => b.finds?.orbs[orb.id]);
}
export function sources(w: World) {
  const best = new Map<number, Buyer>();
  for (const b of w.buyers) {
    const find = b.finds?.base;
    if (!find) continue;
    const i = bases.indexOf(find.base);
    if (
      (best.get(i)?.finds?.base?.level ?? catalogue[find.base].level) <
      find.level
    )
      best.set(i, b);
  }
  return best;
}
export function canPurchase(w: World, index: number) {
  const orb = orbs[index];
  if (!w.item || !orb || !accepts(w.item, orb)) return false;
  if (w.scrolls) return orb.id === "awaken" && !w.stock.awaken;
  return w.coins >= orb.cost && (index < 3 || !!seller(w, index));
}
export type Action =
  | "salvage"
  | "source"
  | "buy"
  | "purchase"
  | "use"
  | "sell"
  | "list"
  | "return"
  | "deliver";
export function act(w: World, action: Action, n = 0) {
  const it = w.item;
  if (!it && action === "salvage") {
    const lot = w.adventure.estates[n];
    if (!lot || w.coins < lot.price || w.scrolls) return;
    w.coins -= lot.price;
    w.item = { ...lot.item, spent: lot.price };
    w.adventure.estates.splice(n, 1);
    return;
  }
  if (!it && action === "source") {
    const owner = w.buyers[n],
      find = owner?.finds?.base;
    if (!find || w.scrolls) return;
    const cost = catalogue[find.base].cost + find.level;
    if (w.coins < cost + (hasStarter(w) ? 0 : 5)) return;
    w.coins -= cost;
    owner.coins += cost;
    w.item = { base: find.base, level: find.level, mods: [], spent: cost };
    delete owner.finds!.base;
    return;
  }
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
    else {
      const owner = seller(w, n);
      if (owner) {
        owner.coins += orb.cost;
        const bag = owner.finds!.orbs;
        bag[orb.id] = bag[orb.id]! - 1;
      }
      w.coins -= orb.cost;
    }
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
