import type { Impression, Receipt } from "./store.ts";
import { historyText } from "./affixes.ts";
import type { World } from "./game.ts";
import {
  upgrade,
  classes,
  effectiveness,
  roleOf,
  capacityFor,
  fittedSlot,
  evaluate,
  type Buyer,
} from "./characters.ts";
import {
  bases,
  starters,
  armorTraits,
  catalogue,
  draw,
  type Base,
  type Item,
} from "./items.ts";
import { glyphHistory,rarity, orbs } from "./orbs.ts";

export const player = "Artificer";
export type RecordBook = {
  id: number;
  owner: string;
  left: number;
  fees?: number;
  events: [number, string][];
};
export type Lot = {
  item: Item;
  price: number;
  expires: number;
  seller?: string;
};
export type Listing = {
  item: Item;
  price: number;
  since?: number;
  comments?: Impression[];
  seen?: string[];
  watch?: string[];
};
export const fee = (price: number) => Math.ceil(price / 100);
export const tax = (price: number) => Math.floor(price / 20);
export const capacity = [5, 10, 20, 35, 50, 75, 100, 150];
export const expansion = [250, 1000, 5000, 15000, 50000, 150000, 500000];
export function market(now: number) {
  return {
    now,
    serial: 0,
    stage: 0,
    fees: 0,
    taxes: 0,
    guild: 0,
    between: 0,
    self: 0,
    found: 0,
    expired: 0,
    receipts: [] as Receipt[],
    sales: [] as string[],
    samples: [] as { time: number; counts: number[]; prices: number[] }[],
    purchases: [] as string[],
    craftCost: 0,
  };
}
export function logItem(it: Item, t: number, event: string) {
  it.book!.events.push([t, event]);
}
export function register(
  w: World,
  it: Item,
  owner: string,
  t: number,
  event = "Legacy equipment",
  left = 2,
) {
  if (!it.book) {
    it.book = { id: ++w.market.serial, owner, left, events: [] };
    logItem(it, t, event + " · " + owner);
  }
  return it;
}
export function remaining(it: Item) {
  return it.relic !== undefined ? 0 : (it.book?.left ?? 2);
}
export function transfer(
  it: Item,
  from: string,
  to: string,
  t: number,
  reason: string,
) {
  const book = it.book;
  if (!book || book.owner !== from || !remaining(it) || from === to)
    throw Error("Invalid transfer");
  book.left--;
  book.owner = to;
  logItem(it, t, reason + " · " + from + " → " + to);
}
export function trace(it: Item) {
  if (!it.book) return "";
  const b = it.book;
  return (
    '<details data-owner="item' +
    b.id +
    '"><summary>#' +
    b.id +
    " · " +
    (it.relic !== undefined
      ? "Account-bound"
      : b.left
        ? b.left + (b.left === 1 ? " transfer left" : " transfers left")
        : "Bound") +
    "</summary>" +
    b.events
      .map(
        ([t, e]) =>
          "<p>" +
          new Date(t).toLocaleString() +
          " · " +
          historyText(glyphHistory(e,"craft")) +
          "</p>",
      )
      .join("") +
    "</details>"
  );
}
export function sample(w: World, t: number) {
  const counts = orbs.map((o) =>
    w.buyers.reduce((n, b) => n + (b.finds?.orbs[o.id] ?? 0), 0),
  );
  const prices = orbs.map((o) => o.cost);
  const list = w.market.samples;
  const last = list.at(-1);
  if (
    last &&
    counts.every((n, i) => n === last.counts[i] && prices[i] === last.prices[i])
  )
    return;
  list.push({ time: t, counts, prices });
  if (list.length > 288) list.shift();
}
// Never pass a build into the generator. A drop is born fully rolled.
export function discover(level: number, random: () => number): Item {
  const eligible = bases.filter((base) => catalogue[base].level <= level);
  // Preserve the share of chest drops as we add hybrid variants.
  const regular = eligible.filter((x) => armorTraits[x]?.length !== 2);
  const roll = random() * regular.length;
  let base = regular[Math.floor(roll)];
  if (
    catalogue[base].slot === "body" &&
    catalogue[base].level === 1 &&
    roll % 1 >= 0.5
  ) {
    const pair: Partial<Record<Base, Base>> = {
      "Quilted coat": "Runebound mail",
      "Leather jerkin": "Brigand vest",
      "Linen robe": "Mistweave garb",
    };
    base = pair[base] ?? base;
  }
  const it: Item = {
    base,
    level,
    spent: 0,
    mods: [],
  };
  const r = random();
  if (r < 0.989) return it;
  if (r >= 0.9999) {
    it.unique = "Emberfall";
    it.mods = [
      { stat: "Life", value: 5, tier: 10 },
      { stat: "Ember", value: 5, tier: 10 },
      { stat: "Haste", value: 5, tier: 10 },
    ];
    return it;
  }
  it.rare = r >= 0.999;
  const size = it.rare
    ? 4 + Math.floor(random() * 3)
    : 1 + Math.floor(random() * 2);
  while (it.mods.length < size)
    it.mods.push(draw(it, random, it.rare ? "rare" : "magic"));
  return it;
}
function cancel(w: World, b: Buyer, it: Item) {
  if (
    w.order?.name === b.name &&
    fittedSlot(catalogue[bases[w.contract]].slot) ===
      fittedSlot(catalogue[it.base].slot)
  )
    w.claimed = true;
}
export function equip(
  w: World,
  b: Buyer,
  it: Item,
  change: NonNullable<ReturnType<typeof upgrade>>,
  time: number,
) {
  b.gear = change.gear;
  cancel(w, b, it);
  if (change.old) dispose(w, b, change.old, time);
}
export function dispose(
  w: World,
  b: Buyer,
  it: Item,
  time: number,
  exit = false,
) {
  register(w, it, b.name, time);
  const a = w.adventure;
  if (!remaining(it)) {
    a.destroyed++;
    return;
  }
  a.seed = (Math.imul(a.seed, 1664525) + 1013904223) >>> 0;
  const roll = a.seed / 4294967296;
  const merit = Math.min(
    1,
    it.mods.reduce((s, m) => s + m.value, 0) / (8 + b.level),
  );
  if (roll < (exit ? 0.75 : 0.96 - 0.52 * merit)) {
    a.destroyed++;
    return;
  }
  if (roll >= (exit ? 0.9 : 0.99 - 0.04 * merit)) {
    const offset = a.seed % w.buyers.length;
    for (let i = 0; i < w.buyers.length; i++) {
      const recipient = w.buyers[(i + offset) % w.buyers.length];
      if (recipient.level >= b.level) continue;
      const change = upgrade(recipient, it, 0, true);
      if (!change) continue;
      transfer(it, b.name, recipient.name, time, "Gift");
      a.gifts++;
      equip(w, recipient, it, change, time);
      return;
    }
  }
  const price = Math.max(
    5,
    Math.round(
      (4 + it.mods.reduce((s, m) => s + m.value, 0)) * (exit ? 0.65 : 1.2),
    ),
  );
  if (exit) a.liquidated++;
  logItem(it, time, "Offered for " + price + " coins");
  a.estates.push({
    item: it,
    price,
    expires: time + 86400000,
    seller: exit ? undefined : b.name,
  });
}
export function handleFind(w: World, b: Buyer, it: Item, time: number) {
  register(w, it, b.name, time, "Discovered");
  w.market.found++;
  if (!it.mods.length) {
    const pack = b.finds!;
    if (!pack.base || pack.base.level < it.level!) {
      if (pack.base) w.adventure.destroyed++;
      pack.base = { base: it.base, level: it.level!, book: it.book };
    } else w.adventure.destroyed++;
    return;
  }
  const change = upgrade(b, it, 0, true);
  if (change) {
    w.market.self++;
    equip(w, b, it, change, time);
  } else dispose(w, b, it, time);
}
export function expire(w: World, t: number) {
  const lots = w.adventure.estates;
  if (!lots.some((l) => l.expires <= t)) return;
  w.adventure.estates = lots.filter((l) => l.expires > t);
  w.market.expired += lots.length - w.adventure.estates.length;
}
export function orderFor(w: World) {
  const buyers = w.buyers;
  let first = (w.contract * 43) % buyers.length;
  if (w.contract % 2) {
    const offset = buyers.findIndex(
      (_, i) => buyers[(first + i) % buyers.length].setback,
    );
    if (offset >= 0) first = (first + offset) % buyers.length;
  }
  for (let i = 0; i < buyers.length; i++) {
    const b = buyers[(first + i) % buyers.length];
    const spec = classes[roleOf(b)];
    const defense = spec.defenses[first % spec.defenses.length];
    const body = starters.find(
      (x) =>
        armorTraits[x]?.length === spec.primary.length &&
        effectiveness(roleOf(b), x) === 100,
    )!;
    const hands = spec.hands.map((h) =>
      bases.indexOf(starters.find((x) => catalogue[x].slot === h)!),
    );
    const slots = [
      ...new Set([...hands, bases.indexOf(body), 6, 8, 9, 10, 11, 12]),
    ];
    const matching = (n: number) =>
      b.gear.filter(
        (g) =>
          fittedSlot(catalogue[g.base].slot) ===
          fittedSlot(catalogue[bases[n]].slot),
      );
    const missing = slots.filter(
      (n) => matching(n).length < capacityFor(catalogue[bases[n]].slot),
    );
    if (!missing.length && !evaluate(b)) continue;
    const ordered = missing.length
      ? missing
      : slots.slice().sort((x, y) => {
          const contribution = (n: number) =>
            Math.max(
              ...matching(n).map(
                (g) =>
                  evaluate(b)!.score -
                  (evaluate(
                    b,
                    b.gear.filter((it) => it !== g),
                  )?.score ?? 0),
              ),
            );
          return contribution(x) - contribution(y);
        });
    const index = b.setback
      ? (ordered.find(
          (n) =>
            catalogue[bases[n]].slot === "body" ||
            [2, 6, 10, 11, 12, 13, 16].includes(n),
        ) ?? 11)
      : ordered[missing.length ? first % missing.length : 0];
    w.contract = index;
    const slot = catalogue[bases[index]].slot;
    const stat =
      b.setback?.stat ??
      (slot === "body"
        ? defense
        : slot === "shield"
          ? "Guard"
          : slot === "book"
            ? "Ward"
            : slot === "quiver"
              ? "Dodge"
              : hands.includes(index)
                ? spec.primary[first % spec.primary.length]
                : slot === "gloves"
                  ? "Haste"
                  : "Life");
    w.order = {
      name: b.name,
      stat,
      minimum: b.level >= 4 ? 2 : 1,
      rare: b.level >= 6,
      gain: Math.max(0.1, Math.floor(b.level / 6)),
      reward: 22 + Math.max(0, b.level - 3) * 4,
    };
    w.claimed = false;
    return;
  }
  w.order = undefined;
  w.claimed = true;
}
export function qualification(w: World, it: Item) {
  const o = w.order;
  if (
    !o ||
    it.book?.owner !== player ||
    w.claimed ||
    !remaining(it) ||
    it.base !== bases[w.contract] ||
    rarity(it) !== (o.rare ? "Rare" : "Magic")
  )
    return;
  if (!it.mods.some((m) => m.stat === o.stat && m.value >= o.minimum)) return;
  const b = w.buyers.find((x) => x.name === o.name);
  if (!b) return;
  const change = upgrade(b, it, 0, true);
  if (change && change.gain >= o.gain) return { b, change, o };
}
