// Fixed play policy, using the same public actions, appraisal and settlement as the UI.
import {
  start,
  advance,
  act,
  fieldOffers,
  vendor,
  buyOrbs,
} from "../src/game.ts";
import { orbs, applyOrb } from "../src/orbs.ts";
import { estimatedMedian } from "../src/appraisal.ts";
import { bases, starters } from "../src/items.ts";
import { retrieve } from "../src/stash.ts";
import { fee, tax, capacity } from "../src/trade.ts";
import assert from "node:assert/strict";

const day = 86400000;
export function season(seed, days = 60, pace = 75) {
  const w = start(0, seed);
  let made = 0,
    upgraded = 0,
    rare = 0,
    field = 0,
    recoveries = 0;
  const spend = (index) => {
    if (!buyOrbs(w, index, 1)) return false;
    act(w, "use", index);
    assert(!w.stock[orbs[index].id]);
    return true;
  };
  for (let d = 0; d < days; d++) {
    for (let j = 0; j < pace; j++) {
      const now = d * day + Math.floor((j * 2700000) / pace);
      advance(w, now);
      if (
        w.listings.length >= capacity[w.market.stage] &&
        now - w.listings[0].since >= 600000
      ) {
        act(w, "return", 0);
        act(w, "sell");
      }
      const base = starters[(j + d * pace) % starters.length];
      if (!w.scrolls && w.coins >= 60) {
        const offer = fieldOffers(w).find(
          (x) => x.base === base && x.cost + 35 <= w.coins,
        );
        if (offer) {
          act(w, "source", offer.index);
          field++;
        }
      }
      if (!w.stash[0].items.length) act(w, "buy", bases.indexOf(base));
      const blank = w.stash[0].items[0];
      if (!blank) continue;
      retrieve(w, 0, blank.book.id);
      if (w.coins >= 40 && j % 2 === 0 && spend(4)) rare++;
      else {
        assert(spend(0));
        if (w.coins >= orbs[1].cost + 5 && j % 3 !== 0 && spend(1)) upgraded++;
      }
      made++;
      const price = estimatedMedian(w.item, w.buyers);
      if (price - tax(price) - fee(price) > vendor(w.item))
        act(w, "list", price);
      if (w.item) act(w, "sell");
      if (w.scrolls === 2) recoveries++;
    }
    advance(w, (d + 1) * day);
  }
  const sales = w.market.receipts;
  return {
    seed,
    days,
    pace,
    made,
    field,
    upgraded,
    rare,
    sold: sales.length,
    profit: sales.reduce((s, x) => s + x.profit, 0),
    coins: w.coins,
    recoveries,
    peak: Math.max(...w.buyers.map((b) => b.level)),
    first: w.realm.raids.map((r) =>
      r.first ? Math.ceil(r.first.time / day) : null,
    ),
  };
}

// Matched, independent quotes, not realized sales. Same equipped buyers for every path.
export function benchmark(n = 420) {
  const w = start(0, 77);
  advance(w, 3600000);
  const paths = [[0], [0, 1], [0, 2], [0, 1, 3], [4], [4, 5]];
  return paths.map((path) => {
    let state = 55;
    const rand = () =>
      (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
    let sum = 0,
      positive = 0,
      merchants = 0,
      cost = 0;
    for (let i = 0; i < n; i++) {
      let it = {
        base: starters[i % starters.length],
        level: 1,
        spent: 5,
        mods: [],
        book: { owner: "Artificer", left: 2 },
      };
      for (const id of path) it = applyOrb(it, orbs[id], rand);
      const p = estimatedMedian(it, w.buyers);
      const net = p - tax(p) - fee(p) - it.spent;
      sum += net;
      positive += Number(net > 0);
      merchants += vendor(it) - it.spent;
      cost = it.spent;
    }
    return {
      path: path.map((i) => orbs[i].id).join("+"),
      cost,
      meanQuoteMargin: +(sum / n).toFixed(2),
      positivePct: Math.round((100 * positive) / n),
      meanMerchantMargin: +(merchants / n).toFixed(2),
    };
  });
}
if (import.meta.main) {
  const [days, pace, seed] = process.argv.slice(2).map(Number);
  if (process.argv[2] === "day") {
    for (const pace of [20, 75, 200]) {
      const a = Array.from({ length: 10 }, (_, i) => season(i + 1, 1, pace));
      console.log(
        pace,
        JSON.stringify(
          Object.fromEntries(
            [
              "made",
              "sold",
              "coins",
              "field",
              "rare",
              "upgraded",
              "recoveries",
            ].map((k) => [k, a.reduce((s, r) => s + r[k], 0) / 10]),
          ),
        ),
        a.filter((r) => r.first[0]).length,
      );
    }
  } else if (days) console.log(JSON.stringify(season(seed, days, pace)));
  else console.table(benchmark());
}
