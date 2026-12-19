import type { World } from "./game.ts";
import type { Base, Item, Mod } from "./items.ts";
import { itemName } from "./items.ts";
import {
  effectiveness,
  roleOf,
  evaluate,
  upgrade,
  type Buyer,
} from "./characters.ts";
import { register, equip } from "./trade.ts";

export const hour = 30_000,
  cooldown = 24 * hour,
  muster = 2 * hour,
  partySize = 10;
export const regions = [
  {
    name: "Borderlands",
    trial: "Wolf Den",
    boss: "Gorath",
    stat: "FireRes",
    level: 3,
    gs: 14,
    drop: "Cinderheart",
    base: "Glass pendant",
    power: "Life",
    limit: 5,
  },
  {
    name: "Forgotten Mines",
    trial: "Broken Shaft",
    boss: "The Iron Widow",
    stat: "LightningRes",
    level: 6,
    gs: 38,
    drop: "Widow’s Coil",
    base: "Copper ring",
    power: "Haste",
    limit: 9,
  },
  {
    name: "Hollow Woods",
    trial: "White Thicket",
    boss: "Veyra the Pale",
    stat: "ColdRes",
    level: 10,
    gs: 84,
    drop: "Winterhide",
    base: "Hide gloves",
    power: "Guard",
    limit: 15,
  },
  {
    name: "Fallen Keep",
    trial: "Blackstone Gate",
    boss: "The Hollow King",
    stat: "LightningRes",
    level: 17,
    gs: 190,
    drop: "Crown of Storms",
    base: "Iron coif",
    power: "Precision",
    limit: 29,
  },
  {
    name: "Ashen Wastes",
    trial: "Cinder Pass",
    boss: "Mordren",
    stat: "FireRes",
    level: 30,
    gs: 500,
    drop: "Ashwalker",
    base: "Trail boots",
    power: "Ember",
    limit: 48,
  },
  {
    name: "Shattered Citadel",
    trial: "The Last Stair",
    boss: "The Crownless",
    stat: "ColdRes",
    level: 50,
    gs: 1350,
    drop: "Eternal Night",
    base: "Copper ring",
    power: "Life",
    limit: 81,
  },
] as const satisfies readonly {
  name: string;
  trial: string;
  boss: string;
  stat: "FireRes" | "ColdRes" | "LightningRes";
  level: number;
  gs: number;
  drop: string;
  base: Base;
  power: Mod["stat"];
  limit: number;
}[];
type Member = { name: string; gear: string[]; loot?: string };
type Report = {
  time: number;
  won: boolean;
  left: number;
  resist: number;
  party: Member[];
};
export function createRealm(seed: number) {
  return {
    seed: (seed ^ 0x87ce1bf3) >>> 0,
    revision: 0,
    raids: regions.map(() => ({
      queue: [] as string[],
      due: 0,
      ready: 0,
      wins: 0,
      losses: 0,
      drops: 0,
      first: null as Report | null,
      last: null as Report | null,
    })),
  };
}
export type Realm = ReturnType<typeof createRealm>;
function roll(r: Realm) {
  r.seed = (Math.imul(1664525, r.seed) + 1013904223) >>> 0;
  return r.seed / 4294967296;
}
export function frontier(realm: Realm) {
  const index = realm.raids.findIndex((r) => !r.wins);
  return index < 0 ? regions.length : index;
}
export function fieldLevel(b: Buyer) {
  const n = b.cleared ?? 0;
  return Math.min(regions[n]?.limit ?? 100, b.level + 2 * n);
}
export function nextRaid(realm: Realm) {
  let next = Infinity;
  for (const r of realm.raids) if (r.due) next = Math.min(next, r.due);
  return next;
}
export function lose(b: Buyer, i: number, stage: "trial" | "boss") {
  const v = evaluate(b)!;
  const stat = regions[i].stat;
  b.xp = Math.max(0, (b.xp ?? 0) - (20 + b.level));
  b.deaths = (b.deaths ?? 0) + 1;
  b.setback = {
    region: i,
    stage,
    level: b.level,
    score: v.gearScore,
    stat,
    resist: v.resists[stat],
  };
}
export const retryScore = (score: number) => Math.ceil((score * 11) / 10);
export function recovered(b: Buyer) {
  const s = b.setback;
  if (!s) return true;
  const v = evaluate(b);
  return (
    !!v &&
    (b.level > s.level ||
      v.gearScore >= retryScore(s.score) ||
      v.resists[s.stat] >= s.resist + 15)
  );
}
// Fight strength combines damage and survival. An undersized group has to
// cover more of the boss's health per person.
function strength(b: Buyer, i: number) {
  const v = evaluate(b)!,
    r = regions[i];
  const defense =
    (((v.hp + v.ward * 1.2) / (10 + r.level)) *
      (1 + v.mitigation / (35 + r.level * 2))) /
    (1 - v.evasion) /
    (1 - v.resists[r.stat] / 100);
  const attack = (v.armed ? v.offense : v.offense * 0.35) / (4 + r.level * 1.6);
  return (
    0.32 * Math.sqrt(attack) +
    0.4 * Math.sqrt(defense) +
    0.3 * Math.sqrt(v.gearScore / r.gs)
  );
}
export function qualifies(b: Buyer, i: number) {
  const n = b.cleared ?? 0;
  if (
    b.setback ||
    n < i ||
    (n === i && b.trial !== i) ||
    b.level < regions[i].level
  )
    return false;
  return (evaluate(b)?.gearScore ?? 0) >= regions[i].gs;
}
function schedule(w: World, i: number, time: number) {
  const r = w.realm.raids[i];
  const eligible = w.buyers.filter((b) => qualifies(b, i));
  const names = new Set(eligible.map((b) => b.name));
  r.queue = r.queue.filter((n) => names.has(n));
  const present = new Set(r.queue);
  for (const b of eligible) if (!present.has(b.name)) r.queue.push(b.name);
  const fresh = new Set(
    eligible.filter((b) => (b.cleared ?? 0) === i).map((b) => b.name),
  );
  // Stable partition keeps both FIFO lanes intact across repeated musters.
  r.queue.sort((a, b) => Number(fresh.has(b)) - Number(fresh.has(a)));
  if (!r.queue.length) r.due = 0;
  else if (r.ready > time) r.due = r.ready;
  else if (r.queue.length >= partySize) r.due = time;
  else if (!r.due) r.due = time + muster;
}
export function encounters(w: World, time: number) {
  let changed = false;
  for (const b of w.buyers) {
    if (!b.gear.length) continue;
    if (b.setback) {
      if (!recovered(b)) continue;
      delete b.setback;
      changed = true;
    }
    const i = b.cleared ?? 0,
      r = regions[i];
    if (
      !r ||
      b.trial === i ||
      b.level < r.level - 1 ||
      (evaluate(b)?.gearScore ?? 0) < Math.ceil(r.gs * 0.6)
    )
      continue;
    if (strength(b, i) * (0.95 + roll(w.realm) * 0.1) >= 0.78) b.trial = i;
    else lose(b, i, "trial");
    changed = true;
  }
  for (let i = 0; i <= Math.min(frontier(w.realm), regions.length - 1); i++)
    schedule(w, i, time);
  return changed;
}

function award(w: World, b: Buyer, i: number, time: number) {
  const r = regions[i];
  const mods: Mod[] = [
    r.power,
    r.stat,
    "Life" === r.power ? "Guard" : "Life",
  ].map((stat) => ({
    stat: stat as Mod["stat"],
    value: Math.ceil((r.level + 3) * (0.7 + 0.6 * roll(w.realm))),
    tier: 10,
  }));
  const item: Item = {
    base: r.base,
    unique: r.drop,
    relic: i,
    level: r.level,
    mods,
    spent: 0,
  };
  register(w, item, b.name, time, "Defeated " + r.boss, 0);
  const change = upgrade(b, item, 0, true);
  if (change) equip(w, b, item, change, time);
  else w.adventure.destroyed++;
  return r.drop + (change ? " · equipped" : " · discarded");
}

export function fight(
  w: World,
  i: number,
  time: number,
  random = () => roll(w.realm),
) {
  const raid = w.realm.raids[i],
    region = regions[i];
  if (!raid.due || time < raid.due || time < raid.ready) return;
  const roster = new Map(w.buyers.map((b) => [b.name, b]));
  const party: Buyer[] = [];
  while (party.length < partySize && raid.queue.length) {
    const b = roster.get(raid.queue.shift()!);
    if (b && qualifies(b, i)) party.push(b);
  }
  raid.due = 0;
  if (!party.length) return;
  // The second piece removes the single-item penalty in proportion to its fit.
  function kit(b: Buyer) {
    if (b.gear.length === 1) return 0.68;
    if (b.gear.length > 2) return 1;
    return (
      0.68 +
      (0.32 *
        Math.min(...b.gear.map((it) => effectiveness(roleOf(b), it.base)))) /
        100
    );
  }
  const power =
    party.reduce((sum, b) => sum + strength(b, i) * kit(b), 0) / party.length;
  const damage =
    (power * (0.93 + 0.14 * random())) /
    (1.04 + 0.035 * (partySize - party.length));
  const won = damage >= 1;
  const report: Report = {
    time,
    won,
    left: won ? 0 : Math.max(1, Math.round(100 * (1 - damage))),
    resist: Math.round(
      party.reduce((sum, b) => sum + evaluate(b)!.resists[region.stat], 0) /
        party.length,
    ),
    party: [],
  };
  // Draw each member's chance separately, before generating any item values.
  const rewards = party.map(() => won && random() < 0.05);
  for (const [j, b] of party.entries()) {
    const member: Member = {
      name: b.name,
      gear: b.gear.map(
        (g) =>
          itemName(g) +
          (g.book ? " #" + g.book.id : "") +
          (g.crafted ? " ✦" : ""),
      ),
    };
    report.party.push(member);
    if (!won) {
      lose(b, i, "boss");
      continue;
    }
    if ((b.cleared ?? 0) === i) {
      b.cleared = i + 1;
      delete b.trial;
    }
    if (rewards[j]) {
      raid.drops++;
      member.loot = award(w, b, i, time);
    }
  }
  if (won) {
    raid.wins++;
    raid.first ??= report;
  } else raid.losses++;
  raid.last = report;
  raid.ready = time + cooldown;
  w.realm.revision++;
  schedule(w, i, time);
}
