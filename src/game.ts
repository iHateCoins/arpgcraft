import { createRealm, nextRaid, fight, type Realm } from "./realm.ts";
import {
  destination,
  type Chest,
  newChest,
  tabCost,
  hasReserves,
} from "./stash.ts";
import { observe, chargeListing, receipt } from "./store.ts";
import { bonus } from "./affixes.ts";
import {
  market,
  register,
  remaining,
  transfer,
  player,
  fee,
  tax,
  capacity,
  expansion,
  orderFor,
  qualification,
  equip,
  expire,
  sample,
  logItem,
  type Listing,
} from "./trade.ts";
import { stateOf } from "./adventure.ts";
import { campaign, runExpedition, expedition } from "./adventure.ts";
import { orbs, accepts, applyOrb, rarity, type Stock } from "./orbs.ts";
import { type Base, itemName, bases, catalogue, type Item } from "./items.ts";
export { bases, type Base } from "./items.ts";
import {
  compatible,
  roleOf,
  migrateClasses,
  generate,
  upgrade,
  type Buyer,
} from "./characters.ts";
export type World = {
  legacyStock: Stock;
  classVersion?: 1;
  realm: Realm;
  stash: Chest[];
  adventure: ReturnType<typeof campaign>;
  stock: Stock;
  seed: number;
  scrolls: number;
  coins: number;
  item?: Item;
  listings: Listing[];
  market: ReturnType<typeof market>;
  order?: {
    name: string;
    stat: Item["mods"][number]["stat"];
    minimum: number;
    rare: boolean;
    gain: number;
    reward: number;
  };
  buyers: Buyer[];
  displaced: { owner: string; item: Item }[];
  nextShop: number;
  contract: number;
  refresh: number;
  claimed: boolean;
  history: string[];
};
export const interval = 15_000;
const term = expedition;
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
    realm: createRealm(seed),
    classVersion: 1,
    legacyStock: {},
    market: market(now),
    stash: [newChest()],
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
  orderFor(w);
  sample(w, now);
  return w;
}
export function restoreWorld(w: World) {
  w.adventure ??= campaign(w.seed, w.nextShop + expedition - interval);
  w.realm ??= createRealm(w.seed);
  w.stock ??= {};
  const oldPrices = w.legacyStock === undefined;
  if (oldPrices) w.legacyStock = { ...w.stock };
  w.stash ??= [newChest()];
  w.displaced ??= [];
  if (!w.buyers[0]?.links) w.buyers = generate(w.seed, w.buyers);
  if (!w.classVersion) {
    migrateClasses(w.buyers, w.seed, w.order?.name);
    w.classVersion = 1;
    const client = w.buyers.find((b) => b.name === w.order?.name);
    if (
      client &&
      bases[w.contract] &&
      !w.claimed &&
      !compatible(roleOf(client), bases[w.contract])
    )
      orderFor(w);
  }
  if (!w.market) {
    const t = w.nextShop - interval;
    w.market = market(t);
    w.market.sales = [...w.history].reverse();
    if (w.item) register(w, w.item, player, t, "Legacy forge", 1);
    for (const l of w.listings)
      register(w, l.item, player, t, "Legacy listing", 1);
    for (const b of w.buyers)
      for (const it of b.gear) register(w, it, b.name, t, "Legacy gear", 0);
    for (const lot of w.adventure.estates)
      register(w, lot.item, "Estate", t, "Legacy sale", 1);
    for (const { item, owner } of w.displaced) {
      register(w, item, owner, t, "Legacy secondhand", 1);
      w.adventure.estates.push({
        item,
        seller: w.buyers.some((b) => b.name === owner) ? owner : undefined,
        price: Math.max(5, Math.ceil(item.spent / 2)),
        expires: t + 86400000,
      });
    }
    w.displaced = [];
    w.refresh = w.adventure.next;
    orderFor(w);
    sample(w, t);
  }
  if (oldPrices) sample(w, w.market.now);
  w.market.receipts ??= [];
  return w;
}
export function available(w: World, index: number) {
  const def = catalogue[bases[index]];
  if (!def || def.level !== 1 || destination(w) < 0) return false;
  if (w.scrolls) return w.scrolls > 1 || hasStarter(w);
  return w.coins >= def.cost + (hasStarter(w) ? 0 : 5);
}
export function vendor(item: Item) {
  return 10 + item.mods.reduce((sum, m) => sum + m.value, 0);
}
function note(w: World, message: string) {
  w.history = [message, ...w.history.slice(0, 19)];
}
export function advance(w: World, now: number) {
  if (now < w.market.now) return;
  w.market.now = now;
  const a = w.adventure;
  while (Math.min(a.next, nextRaid(w.realm)) <= now) {
    const raidAt = nextRaid(w.realm);
    if (raidAt < a.next) {
      shop(w, raidAt - 1);
      expire(w, raidAt);
      for (let i = 0; i < w.realm.raids.length; i++)
        if (w.realm.raids[i].due === raidAt) fight(w, i, raidAt);
      continue;
    }
    shop(w, a.next - 1);
    expire(w, a.next);
    const changed = runExpedition(w, a.next);
    sample(w, a.next);
    w.contract = Math.floor(a.next / expedition) % w.buyers.length;
    orderFor(w);
    a.next += expedition;
    if (!changed && !a.estates.length && nextRaid(w.realm) === Infinity) {
      // The buyers are stable. Resolve any remaining trades before skipping.
      const count = w.listings.length;
      shop(w, Math.min(now, a.next - 1));
      if (count === w.listings.length && a.next <= now) {
        a.next += (1 + Math.floor((now - a.next) / expedition)) * expedition;
        w.contract =
          Math.floor((a.next - expedition) / expedition) % w.buyers.length;
        orderFor(w);
      }
    }
  }
  shop(w, now);
  w.refresh = a.next;
  expire(w, now);
  recover(w);
}
function shop(w: World, now: number) {
  const group = 25,
    rounds = Math.ceil(w.buyers.length / group);
  let idle = 0;
  while (
    (w.listings.length || w.adventure.estates.length) &&
    w.nextShop <= now &&
    idle < rounds * 3
  ) {
    const time = w.nextShop,
      tick = Math.floor(time / interval);
    expire(w, time);
    // Shift the queue every two circuits so regularly timed restocks reach new buyers.
    // Three circuits cover a partial one plus a full advancing and farming pair.
    const circuit = Math.floor(tick / rounds);
    const first = (tick % rounds) * group;
    const shift =
      rounds > 1 ? (Math.floor(circuit / 2) * 37) % w.buyers.length : 0;
    w.nextShop += interval;
    idle++;
    for (
      let offset = 0;
      offset < group && first + offset < w.buyers.length;
      offset++
    ) {
      const b = w.buyers[(first + offset + shift) % w.buyers.length];
      const browse = offset === circuit % group && (tick + circuit) % 5 === 0;
      if (!w.listings.length && !browse) continue;
      if (!b.setback && circuit % 2 && stateOf(b) === "Advancing") continue;
      let best:
        | {
            lot: Listing;
            change: NonNullable<ReturnType<typeof upgrade>>;
            value: number;
          }
        | undefined;
      const offers = browse
        ? [...w.listings, ...w.adventure.estates]
        : w.listings;
      for (const l of offers) {
        if (!remaining(l.item)) continue;
        const npc = "expires" in l;
        if (npc && l.item.book?.owner === b.name) continue;
        const change = upgrade(b, l.item, l.price);
        if (!npc) observe(l, b, time, !!change);
        if (!change) continue;
        const value = change.gain / l.price;
        if (!best || value > best.value) best = { lot: l, change, value };
      }
      if (!best) continue;
      const { lot, change } = best,
        { price, item } = lot;
      const index = w.listings.indexOf(lot);
      if (index >= 0) {
        register(w, item, player, time);
        transfer(
          item,
          player,
          b.name,
          time,
          "Store sale · " + price + " coins",
        );
        w.market.receipts.push(receipt(lot, b, time, change.old));
        const net = price - tax(price);
        w.market.taxes += tax(price);
        w.coins += net;
        w.listings.splice(index, 1);
        const msg =
          b.name +
          " bought #" +
          item.book!.id +
          " " +
          itemName(item) +
          " · " +
          price +
          " gross · " +
          net +
          " net · invested " +
          item.spent;
        note(w, msg);
        w.market.sales.push(new Date(time).toISOString() + " · " + msg);
      } else {
        const j = w.adventure.estates.findIndex((e) => e === lot);
        const sale = w.adventure.estates[j];
        const owner = w.buyers.find((x) => x.name === sale.seller);
        if ((sale.seller && !owner) || owner === b) continue;
        transfer(
          item,
          item.book!.owner,
          b.name,
          time,
          "Secondhand · " + price + " coins",
        );
        if (owner) {
          owner.coins += price;
          w.market.between++;
        }
        w.adventure.estates.splice(j, 1);
      }
      b.coins -= price;
      equip(w, b, item, change, time);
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
    !hasReserves(w) &&
    w.coins < (hasStarter(w) ? 5 : 10) &&
    !w.scrolls
  ) {
    w.scrolls =
      hasStarter(w) ||
      w.stash.some((c) => c.items.some((i) => remaining(i) > 0))
        ? 1
        : 2;
    note(w, "The merchant supplied recovery scrolls.");
  }
}
function hasStarter(w: World) {
  return !!(w.stock.awaken || w.stock.ignite);
}
export function sources(w: World) {
  const best = new Map<number, Buyer>();
  for (const b of w.buyers) {
    const find = b.finds?.base;
    if (!find) continue;
    const i = bases.indexOf(find.base);
    if (
      (best.get(i)?.finds?.base?.level ??
        (catalogue[find.base].level === 1 ? 1 : 0)) < find.level
    )
      best.set(i, b);
  }
  return best;
}
export function needsStarter(w: World) {
  return (
    !hasStarter(w) &&
    ((w.item && !w.item.mods.length) ||
      w.stash.some((c) => c.items.some((i) => !i.mods.length)))
  );
}
export function purchaseLimit(w: World, index: number) {
  const orb = orbs[index];
  if (!orb) return 0;
  if (w.scrolls)
    return orb.id === "awaken" &&
      !w.stock.awaken &&
      (w.scrolls > 1 || needsStarter(w))
      ? 1
      : 0;
  const reserve =
    orb.id !== "awaken" && orb.id !== "ignite" && needsStarter(w) ? 5 : 0;
  const funds = Math.min(
    99999999,
    Math.max(0, Math.floor((w.coins - reserve) / orb.cost)),
  );
  return index < 3
    ? funds
    : Math.min(
        funds,
        w.buyers.reduce((n, b) => n + (b.finds?.orbs[orb.id] ?? 0), 0),
      );
}

// Validate the entire order before paying any seller. Only the introductory
// orbs have a merchant fallback after adventurer supply runs out.
export function buyOrbs(w: World, index: number, quantity: number) {
  if (
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    quantity > purchaseLimit(w, index)
  )
    return false;
  const orb = orbs[index],
    cost = quantity * orb.cost;
  const scroll = w.scrolls > 0;
  if (scroll) w.scrolls--;
  else {
    let left = quantity;
    for (const b of w.buyers) {
      const bag = b.finds?.orbs;
      if (!bag?.[orb.id]) continue;
      const take = Math.min(left, bag[orb.id]!);
      b.coins += take * orb.cost;
      bag[orb.id] = bag[orb.id]! - take;
      left -= take;
      if (!left) break;
    }
    w.coins -= cost;
  }
  w.stock[orb.id] = (w.stock[orb.id] ?? 0) + quantity;
  w.market.purchases.push(
    new Date(w.market.now).toISOString() +
      " · " +
      (quantity > 1 ? quantity + " × " : "") +
      orb.name +
      " · " +
      (scroll ? "1 scroll" : cost + " coins"),
  );
  sample(w, w.market.now);
  recover(w);
  return true;
}
export type Action =
  | "expand"
  | "addTab"
  | "discard"
  | "bind"
  | "exchange"
  | "salvage"
  | "source"
  | "buy"
  | "use"
  | "sell"
  | "list"
  | "return"
  | "deliver";
export function act(w: World, action: Action, n = 0, preferred = 0) {
  const it = w.item;
  const t = w.market.now;
  if (action === "expand" || action === "addTab") {
    const cost = action === "addTab" ? tabCost(w) : expansion[w.market.stage];
    if (cost && w.coins >= cost && (!needsStarter(w) || w.coins - cost >= 5)) {
      w.coins -= cost;
      if (action === "addTab")
        w.stash.push(newChest("Chest " + (w.stash.length + 1)));
      else w.market.stage++;
      recover(w);
    }
    return;
  }
  if (
    action === "buy" ||
    action === "source" ||
    action === "salvage" ||
    action === "bind"
  ) {
    const target = destination(w, preferred);
    if (target < 0) return;
    const items = w.stash[target].items;
    if (action === "salvage" || action === "bind") {
      const lot = w.adventure.estates[n];
      if (!lot || w.coins < lot.price + (needsStarter(w) ? 5 : 0) || w.scrolls)
        return;
      if (
        !remaining(lot.item) ||
        lot.expires <= t ||
        (remaining(lot.item) === 1) !== (action === "bind")
      )
        return;
      const owner = w.buyers.find((b) => b.name === lot.seller);
      if (lot.seller && !owner) return;
      if (owner) owner.coins += lot.price;
      transfer(
        lot.item,
        lot.item.book!.owner,
        player,
        t,
        "Secondhand · " + lot.price + " coins",
      );
      w.coins -= lot.price;
      items.push({ ...lot.item, spent: lot.price });
      w.adventure.estates.splice(n, 1);
      return;
    }
    if (action === "source") {
      const owner = w.buyers[n],
        find = owner?.finds?.base;
      if (
        !find ||
        w.scrolls ||
        find.level <= 1 ||
        find.level < catalogue[find.base].level
      )
        return;
      const cost = catalogue[find.base].cost + find.level;
      if (w.coins < cost + (hasStarter(w) ? 0 : 5)) return;
      w.coins -= cost;
      owner.coins += cost;
      const purchased = register(
        w,
        {
          base: find.base,
          level: find.level,
          mods: [],
          spent: cost,
          book: find.book,
        },
        owner.name,
        t,
      );
      transfer(
        purchased,
        owner.name,
        player,
        t,
        "Base purchase · " + cost + " coins",
      );
      items.push(purchased);
      delete owner.finds!.base;
      return;
    }
    if (action === "buy" && available(w, n)) {
      const { level, cost } = catalogue[bases[n]];
      if (w.scrolls) w.scrolls--;
      else w.coins -= cost;
      items.push(
        register(
          w,
          { base: bases[n], level, spent: cost, mods: [] },
          player,
          t,
          "Town base · " + cost + " coins",
        ),
      );
    }
    return;
  }
  if (action === "return" && !it && w.listings[n]) {
    w.item = w.listings.splice(n, 1)[0].item;
    logItem(w.item, t, "Withdrawn");
    return;
  }
  if (action === "exchange") {
    buyOrbs(w, n, 1);
    return;
  }
  if (!it || it.locked || it.book?.owner !== player) return;
  if (action === "discard" && !remaining(it)) {
    delete w.item;
    w.adventure.destroyed++;
    recover(w);
    return;
  }
  if (action === "use") {
    const orb = orbs[n];
    if (!orb || !w.stock[orb.id] || !accepts(it, orb)) return;
    const oldUnits = w.legacyStock[orb.id] ?? 0;
    const legacy = oldUnits > 0;
    const next = applyOrb(it, orb, () => random(w), legacy);
    const spent = next.spent - it.spent;
    if (legacy) w.legacyStock[orb.id] = oldUnits - 1;
    w.stock[orb.id] = w.stock[orb.id]! - 1;
    w.item = next;
    w.market.craftCost += spent;
    logItem(
      next,
      t,
      orb.name +
        " · " +
        spent +
        " · " +
        next.mods.map((m) => bonus(m) + " T" + m.tier).join(", "),
    );
    return;
  }
  if (!remaining(it) || !it.mods.length) return;
  if (
    action === "list" &&
    Number.isSafeInteger(n) &&
    n > 0 &&
    w.listings.length < capacity[w.market.stage] &&
    w.coins >= fee(n)
  ) {
    chargeListing(w, it, n);
    w.listings.push({ item: it, price: n, since: t });
  } else if (action === "sell") {
    const amount = vendor(it);
    w.coins += amount;
    const msg =
      "Merchant · #" +
      it.book.id +
      " " +
      itemName(it) +
      " · +" +
      amount +
      " coins";
    note(w, msg);
    w.market.sales.push(new Date(t).toISOString() + " · " + msg);
  } else if (action === "deliver") {
    const result = qualification(w, it);
    if (!result) return;
    const { b, change, o } = result;
    transfer(it, player, b.name, t, "Guild · " + o.reward + " coins");
    equip(w, b, it, change, t);
    w.market.guild += o.reward;
    w.coins += o.reward;
    const msg =
      "Contract · #" +
      it.book.id +
      " " +
      itemName(it) +
      " · +" +
      o.reward +
      " coins";
    note(w, msg);
    w.market.sales.push(new Date(t).toISOString() + " · " + msg);
  } else return;
  delete w.item;
  recover(w);
}

// Identically priced bases share a row. A purchase always targets a real
// seller, and the next seller takes their place only after that sale.
export function fieldOffers(w: World) {
  const groups = new Map<
    string,
    { index: number; base: Base; level: number; count: number; cost: number }
  >();
  w.buyers.forEach((buyer, index) => {
    const f = buyer.finds?.base;
    if (!f || f.level <= 1 || f.level < catalogue[f.base].level) return;
    const key = f.base + "/" + f.level;
    const row = groups.get(key);
    if (row) row.count++;
    else
      groups.set(key, {
        index,
        base: f.base,
        level: f.level,
        cost: catalogue[f.base].cost + f.level,
        count: 1,
      });
  });
  return [...groups.values()].sort(
    (a, b) =>
      b.level - a.level || a.cost - b.cost || a.base.localeCompare(b.base),
  );
}
