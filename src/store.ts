import { compatible, roleOf, upgrade, type Buyer } from "./characters.ts";
import { itemName, catalogue, required, type Item } from "./items.ts";
import { rarity } from "./orbs.ts";
import { fee, tax, logItem, type Listing } from "./trade.ts";
import type { World } from "./game.ts";

export type Impression = {
  time: number;
  price: number;
  buyer: string;
  level: number;
  archetype: string;
  text: string;
};

// Sample by viewer and item, never by price. Browsing consumes no gameplay RNG.
function voice(name: string, id: number) {
  let hash = id;
  for (const ch of name) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  return hash >>> 0;
}

export function observe(
  l: Listing,
  b: Buyer,
  time: number,
  affordableUpgrade: boolean,
) {
  const { item, price } = l;
  const seen = (l.seen ??= []);
  const first = !seen.includes(b.name);
  if (first) seen.push(b.name);
  const watching =
    !affordableUpgrade &&
    price > b.coins &&
    !!upgrade({ ...b, coins: price }, item, price);
  if (watching) {
    const list = (l.watch ??= []);
    if (!list.includes(b.name)) list.push(b.name);
  } else if (l.watch?.includes(b.name))
    l.watch = l.watch.filter((n) => n !== b.name);

  if (!first || affordableUpgrade || !item.book || required(item) > b.level)
    return;

  const slot = catalogue[item.base].slot;
  if (!compatible(roleOf(b), item.base)) return;
  const hash = voice(b.name, item.book.id);
  if (
    hash %
      ([
        "blade",
        "wand",
        "bow",
        "axe",
        "staff",
        "dagger",
        "book",
        "shield",
        "quiver",
      ].includes(slot)
        ? 16
        : 40) !==
    0
  )
    return;
  const notes = (l.comments ??= []);
  if (
    notes.some((n) => n.buyer === b.name) ||
    time - (notes[0]?.time ?? -Infinity) < 45000
  )
    return;
  const pick = (a: string, c: string) => (hash & 256 ? a : c);
  let text: string;
  if (watching)
    text = pick(
      "I could use this. I'll need to save up.",
      "I'd buy this if I had the coins.",
    );
  else {
    const improvement = upgrade(b, item, 0, true);
    if (!improvement) {
      if (!b.gear.some((g) => catalogue[g.base].slot === slot)) return;
      text = pick(
        "I'll keep what I'm wearing.",
        "This wouldn't improve my gear.",
      );
    } else if (improvement.gain < 3)
      text = pick(
        "Too much for such a small upgrade.",
        "A little better, but too expensive for me.",
      );
    else
      text = pick(
        "This would help, but the price puts me off.",
        "I'd consider it at a lower price.",
      );
  }
  notes.unshift({
    time,
    price,
    buyer: b.name,
    archetype: roleOf(b),
    level: b.level,
    text,
  });
  if (notes.length > 5) notes.pop();
}

export function feesPaid(item: Item) {
  const book = item.book;
  if (!book) return 0;
  return (
    book.fees ??
    book.events.reduce(
      (n, [, e]) =>
        n + Number(/^(?:Listed|Repriced) · .* · fee (\d+)$/.exec(e)?.[1] ?? 0),
      0,
    )
  );
}
export function chargeListing(
  w: World,
  item: Item,
  price: number,
  edit = false,
) {
  const cost = fee(price);
  w.coins -= cost;
  w.market.fees += cost;
  item.book!.fees = feesPaid(item) + cost;
  logItem(
    item,
    w.market.now,
    (edit ? "Repriced" : "Listed") + " · " + price + " coins · fee " + cost,
  );
}
export function reprice(w: World, l: Listing, price: number) {
  if (
    !w.listings.includes(l) ||
    !l.item.book ||
    price === l.price ||
    !Number.isSafeInteger(price) ||
    price < 1 ||
    price > 99999999 ||
    w.coins < fee(price)
  )
    return false;
  chargeListing(w, l.item, price, true);
  l.price = price;
  l.watch = [];
  l.seen = [];
  return true;
}
export function receipt(l: Listing, b: Buyer, time: number, old?: Item) {
  const { item, price } = l;
  const fees = feesPaid(item);
  return {
    time,
    id: item.book!.id,
    base: item.base,
    itemLevel: item.level ?? catalogue[item.base].level,
    rarity: rarity(item),
    mods: item.mods.map((m) => ({ ...m })),
    buyer: b.name,
    skill: b.skill,
    level: b.level,
    archetype: roleOf(b),
    replaced: old ? itemName(old) : undefined,
    price,
    fees,
    tax: tax(price),
    spent: item.spent,
    profit: price - tax(price) - fees - item.spent,
  };
}
export type Receipt = ReturnType<typeof receipt>;
