import {nextDepth} from "./campaign.ts";
import {
  count,
  emptyJournal,
  observe,
  restoreJournal,
  salvage,
  study,
  type Journal,
} from "./journal.ts";
import {
  jobs,
  allowed,
  options,
  validLink,
  owns,
  nodes,
  linkCount,
  blocker,
  possible,
  validTree,
  startingStock,
  rank,
  emptyTree,
  capacity,
  deposit,
  collect,
  type NodeId,
  type Exclusions,
  type Tree,
} from "./tree.ts";
export { validLink } from "./tree.ts";
import {
  decision,
  creditGlyph,
  destroy,
  infuse,
  price,
  finds,
  uniqueBase,
  uniqueNames,
  recover,
  relics,
  rollDrop,
  starterRules,
  validRule,
  validReceipts,
  value,
  type Rule,
  type Receipt,
} from "./loot.ts";
export { value } from "./loot.ts";
import {
  encounter,
  step,
  checkLog,
  checkArena,
  type Encounter,
  type RecordStats,
} from "./combat.ts";
import {
  classNames,
  classes,
  skills,
  skillNames,
  skillScale,
  opening,
  runCompatible,
  evaluateRun as evaluate,
  roleOf,
  type Build,
} from "./characters.ts";
import {
  bases,
  catalogue,
  starters,
  stats,
  innates,
  varieties,
  band,
  itemName,
  type Base,
  type Item,
} from "./items.ts";
import { accepts, applyOrb, orbs, rarity } from "./orbs.ts";

import { zones, regions, activeZone, maxTier } from "./campaign.ts";
export { zones } from "./campaign.ts";
export type Piece = Item & { id: number; starter: boolean };
type Candidate = Pick<Build, "name" | "skill" | "links">;
export type Hero = Candidate & {
  level: number;
  gear: Piece[];
  training?: number;
};
type Haul = { items: Piece[]; gold: number; glyphs: number[] };
export type Fight = Haul & {
  classic?: boolean;
  materials: number[];
  target: number;
  arena: Encounter;
  hp: number;
  foe: number;
  elapsed: number;
  kills: number;
  turn: number;
  remainder: number;
  dealt: number;
  taken: number;
};
export type Keepsake = { origin?: number; gear: Item[]; purchases?: NodeId[] };
export function keepsake(w: Workshop): Keepsake {
  return {
    origin: w.draft,
    gear: w.hero!.gear.map(({ base, level, mods, rare, unique, make }) => ({
      base,
      level,
      mods: mods.map((m) => ({ ...m })),
      spent: 0,
      ...(rare ? { rare } : {}),
      ...(unique ? { unique } : {}),
      ...(make !== undefined ? { make } : {}),
    })),
    ...(w.purchases ? { purchases: [...w.purchases] } : {}),
  };
}
type Legend = Candidate & { tier: number; snapshot: Keepsake };
type Report = {
  tier?: number;
  snapshot?: Keepsake;
  materials?: number[];
  receipts?: Receipt[];
  remaining?: number;
  log?: RecordStats;
  skill?: Build["skill"];
  links?: Build["links"];
  support?: Build["links"][number];
  name: string;
  zone: number;
  dead: boolean;
  lostGold?: number;
  lostStored?: number;
  items: string[];
  gold: number;
  glyphs: number[];
  elapsed: number;
  kills: number;
  dealt: number;
  taken: number;
};
export type Workshop = {
  journal: Journal;
  format: "artificer-run/5";
  victories: string[];
  tier?: number;
  legends?: Legend[];
  purchases?: NodeId[];
  tree: Tree;
  draft: number;
  overflow: Piece[];
  graduates: string[];
  lootSeed: number;
  filters: boolean;
  rules: Rule[];
  materials: number[];
  seed: number;
  serial: number;
  offers: Candidate[];
  hero?: Hero;
  zone: number;
  stash: Piece[];
  recent?: Item[];
  gold: number;
  stock: number[];
  fight?: Fight;
  report?: Report;
  latest?: Report;
  hall: Report[];
};
function random(w: Workshop) {
  w.seed = (Math.imul(w.seed, 1664525) + 1013904223) >>> 0;
  return w.seed / 4294967296;
}
function pick<T>(w: Workshop, a: readonly T[]) {
  return a[Math.floor(random(w) * a.length)];
}
const names = [
  "Aldric",
  "Eira",
  "Corvin",
  "Neris",
  "Seren",
  "Taran",
  "Veyla",
  "Orin",
  "Brann",
  "Iona",
  "Lyra",
  "Kael",
  "Mirren",
  "Edrin",
  "Rowan",
  "Sable",
  "Fen",
  "Runa",
];
function offer(w: Workshop) {
  w.draft = w.seed;
  const rng = w;
  const pool = jobs(w.tree),
    people = [...names];
  // Draw the first support for everyone before adding links, preserving the draft.
  const candidates = Array.from({ length: 3 }, () => {
    const job = pool.splice(Math.floor(random(rng) * pool.length), 1)[0];
    const skill = pick(rng, allowed(w.tree, job));
    const links = options(w.tree, skill);
    const core = links.filter(
      (s) => !["Aegis", "Mending", "Surety"].includes(s),
    );
    return {
      name: people.splice(Math.floor(random(rng) * people.length), 1)[0],
      skill,
      links: [pick(rng, core.length ? core : links)],
    };
  });
  for (const c of candidates)
    while (c.links.length < linkCount(w.tree))
      c.links.push(
        pick(
          rng,
          options(w.tree, c.skill).filter((s) => !c.links.includes(s)),
        ),
      );
  return candidates;
}
export function invest(w: Workshop, id: NodeId) {
  const node = nodes.find((n) => n[0] === id);
  if (!node || blocker(w, id)) return false;
  w.gold -= node[3];
  count(w, "spent", node[3]);
  if (!w.gold) count(w, "poor");
  w.tree.owned.push(id);
  w.purchases?.push(id);
  collect(w);
  return true;
}
export function configure(w: Workshop, excluded: Exclusions) {
  if (!w.hero || w.fight || w.report || !possible({ ...w.tree, excluded }))
    return false;
  w.tree.excluded = {
    classes: [...excluded.classes],
    skills: [...excluded.skills],
    supports: [...excluded.supports],
  };
  return true;
}
function clearInventory(w: Workshop) {
  w.stock = startingStock(w.tree);
  w.materials.fill(0);
  w.gold = 0;
  w.stash = [];
  w.overflow = [];
  delete w.recent;
}
function endRun(w: Workshop) {
  w.journal.rolls = {};
  clearInventory(w);
  delete w.hero;
  delete w.purchases;
  w.zone = 0;
  w.offers = offer(w);
}
// Pre-M19 victories prove a Normal clear only. Replaying a tier never stacks unlocks.
export function unlocked(w: Workshop) {
  let top = w.victories.length > (w.legends?.length ?? 0) ? 1 : 0;
  for (const l of w.legends ?? []) {
    if (!Number.isInteger(l.tier) || l.tier < 0 || l.tier > top)
      throw Error("Invalid victory order");
    if (l.tier === top && top < maxTier) top++;
  }
  return top;
}
export function selectDifficulty(w: Workshop, n: number) {
  if (
    w.hero ||
    w.fight ||
    w.report ||
    !w.offers.length ||
    !Number.isInteger(n) ||
    n < 0 ||
    n > unlocked(w)
  )
    return false;
  w.tier = n;
  return true;
}
export function graduate(w: Workshop) {
  if (w.zone !== zones.length || !w.hero || w.fight || w.report) return false;
  const { name, skill, links } = w.hero;
  (w.legends ??= []).push({
    name,
    skill,
    links: [...links],
    tier: w.tier ?? 0,
    snapshot: keepsake(w),
  });
  w.victories.push(name);
  count(w, "retired");
  endRun(w);
  return true;
}
export function rotate(w: Workshop, id: number) {
  const i = w.overflow.findIndex((it) => it.id === id);
  if (w.fight || i < 0 || !w.stash.length) return false;
  const [item] = w.overflow.splice(i, 1);
  w.overflow.push(w.stash.shift()!);
  w.stash.push(item);
  return true;
}
export function startRun(seed: number, tree = emptyTree()): Workshop {
  const w: Workshop = {
    journal: emptyJournal(),
    format: "artificer-run/5",
    victories: [],
    tree,
    draft: 0,
    overflow: [],
    graduates: [],
    lootSeed: (seed ^ 0x7afcbe71) >>> 0,
    filters: true,
    rules: starterRules(),
    materials: regions.map(() => 0),
    seed: seed >>> 0,
    serial: 0,
    offers: [],
    zone: 0,
    stash: [],
    gold: 0,
    stock: startingStock(tree),
    hall: [],
  };
  w.offers = offer(w);
  return w;
}
function piece(
  w: Pick<Workshop, "serial">,
  base: Base,
  starter = false,
): Piece {
  const id = ++w.serial;
  return {
    id,
    starter,
    base,
    level: catalogue[base].level,
    spent: 0,
    mods: [],
  };
}
export function recruit(w: Workshop, i: number) {
  const c = w.offers[i];
  if (w.hero || !c || w.report) return false;
  w.hero = starterHero(c, w);
  count(w, "hired");
  count(w, "hire" + role(c));
  w.purchases = [];
  w.offers = [];
  return true;
}
export const role = (h: Candidate) => skills[h.skill].role;
// Preview uses a private ID counter so opening a candidate never changes the run.
export function starterHero(
  c: Candidate,
  w: Pick<Workshop, "serial"> & Partial<Pick<Workshop, "tree">> = { serial: 0 },
): Hero {
  const gear = classes[skills[c.skill].role].hands.map((slot) =>
    piece(
      w,
      starters.find((b) => catalogue[b].slot === slot)!,
      true,
    ),
  );
  const training = w.tree?.owned.includes("edge")
    ? 2
    : w.tree?.owned.includes("lining")
      ? 1
      : 0;
  return { ...c, level: 1, gear, ...(training ? { training } : {}) };
}
type Combat = NonNullable<ReturnType<typeof evaluate>>;
// Five skills already scale inside evaluate. Keep these bonuses local to expeditions.
export const techniques: Record<
  Build["skill"],
  { text: string; bonus: (v: Combat) => number }
> = {
  Cleave: {
    text: "Sweep your sword through the front line.",
    bonus: (v) => Math.floor(v.rolls.Might / 3),
  },
  "Ash arc": {
    text: "Cut a fiery arc through the nearest foes.",
    bonus: () => 1,
  },
  Starfall: {
    text: "Call down a star that bursts on impact.",
    bonus: () => 0,
  },
  "Coal storm": {
    text: "Launch a burning coal at the lead enemy.",
    bonus: () => 1,
  },
  "Shield bash": {
    text: "Every third successful bash staggers for 1s. Bosses resist another stagger for 4s.",
    bonus: () => 0,
  },
  "Spirit call": {
    text: "Send a spirit that restores 1 life on impact.",
    bonus: () => 1,
  },
  "Rune cleave": {
    text: "Carve a broad arc with your spirit axe.",
    bonus: (v) => Math.floor(v.ward / 3),
  },
  "Ember sweep": {
    text: "Sweep a burning axe through the pack.",
    bonus: (v) => 1 + Math.floor(v.rolls.Ember / 2),
  },
  "Piercing shot": {
    text: "Fire one arrow through every enemy in its path.",
    bonus: (v) => Math.floor(v.rolls.Precision / 2),
  },
  "Flame volley": {
    text: "Fire a cluster of arrows that land as one hit on the lead enemy.",
    bonus: (v) => 1 + Math.floor(v.rolls.Ember / 2),
  },
  "Twin strike": {
    text: "Strike once with both daggers together.",
    bonus: (v) => Math.floor(v.rolls.Haste / 3),
  },
  "Shadow step": {
    text: "Ambush the lead enemy from long range.",
    bonus: (v) => 1 + Math.floor(v.dodge / 3),
  },
  "Storm palm": {
    text: "Send a shock from your staff to a second foe.",
    bonus: (v) => Math.floor(v.rolls.Focus / 3),
  },
  "Sun wheel": {
    text: "Spin your staff through the pack and recover 1 life on the primary hit.",
    bonus: (v) => 1 + Math.floor(v.rolls.Dexterity / 3),
  },
};
function legalSet(skill: Build["skill"], links: Build["links"]) {
  return (
    Array.isArray(links) &&
    links.length <= 5 &&
    new Set(links).size === links.length &&
    links.every((s) => validLink(skill, s))
  );
}
export function profile(h: Hero, gear = h.gear) {
  if (!legalSet(h.skill, h.links)) return null;
  if (
    gear.some(
      (it) => !runCompatible(role(h), it.base),
    )
  )
    return null;
  const b = { ...h, gear };
  const v = evaluate(b);
  if (!v) return null;
  const has = (s: Build["links"][number]) => h.links.includes(s),
    spec = classes[roleOf(b)];
  const armed = spec.hands.every(
    (slot) =>
      gear.filter((it) => catalogue[it.base].slot === slot).length >=
      spec.hands.filter((s) => s === slot).length,
  );
  const lining = h.training
    ? Math.min(130, 55 + Math.floor(v.rolls.Life * 3))
    : 0;
  const edge =
    h.training === 2
      ? Math.min(
          22,
          9 +
            Math.floor(spec.primary.reduce((n, k) => n + v.rolls[k], 0) * 0.75),
        )
      : 0;
  const scale = skillScale(h.skill,h.level);
  const links = 1 + .18*h.links.filter(s=>["Drive","Depth","Cinders"].includes(s)).length +
    .15*Number(has("Sunder")) + .08*Number(has("Rime"));
  const raw = 6 + v.baseHit - v.element + h.level +
    (spec.hands.length===1 ? Math.floor(h.level*.48 + Math.max(0,h.level-9)*.9) : 0) +
    (h.skill==="Shadow step" ? 0 : techniques[h.skill].bonus(v));
  // Preserve the opening hit, then scale only positive growth. Flat fire never rounds away.
  const attack = edge + Number(has("Surety")) + Math.round(
    (raw*scale + 10*Math.max(0,1-scale) + (h.skill==="Shadow step" ? techniques[h.skill].bonus(v) : 0))*links + v.element*Math.max(1,scale*links));
  // Speed has diminishing marginal value. Tempo multiplies the final rate.
  const interval =
    (has("Tempo") ? 8 : 9) / Math.pow(1 + v.rolls.Haste * 0.05, 0.86);
  const critRaw = (has("Keen") ? 0.26 : 0.08) + v.rolls.Precision * 0.02;
  const accuracyRaw = (has("Surety") ? 1 : 0.95) + v.rolls.Precision * 0.01;
  const crit = Math.min(0.8, critRaw),
    accuracy = Math.min(1, accuracyRaw);
  const hp =
    lining + opening(roleOf(b), h.level) + Math.round(5 * v.hp + v.sustain + (has("Bulwark") ? 12 : 0));
  const reduction = 1 / (1 + v.mitigation * 0.06);
  return {
    attack,
    lining,
    edge,
    interval,
    hp,
    reduction,
    armed,
    score: v.gearScore,
    ward:
      Math.round(
        v.ward *
          (5 +
            (spec.defenses.some((k) => k === "Ward")
              ? Math.max(0, h.level - 10) * 0.155
              : 0)),
      ) +
      8 * Number(has("Aegis")),
    dodge: v.evasion,
    regen:
      Math.round((35 * v.rolls.Resolve) / (35 + v.rolls.Resolve)) +
      Number(has("Mending")),
    accuracy,
    accuracyRaw,
    crit,
    critRaw,
    rawResist: {
      fire: v.rolls.FireRes,
      cold: v.rolls.ColdRes,
      lightning: v.rolls.LightningRes,
    },
    quantity: v.quantity,
    find: v.find,
    attributes: v.attributes,
    dps: (10 / interval) * attack * accuracy * (1 + crit),
    resist: {
      fire: v.resists.FireRes,
      cold: v.resists.ColdRes,
      lightning: v.resists.LightningRes,
    },
  };
}
// One rough number for damage and survival together. It only ranks gear.
export function strength(v: NonNullable<ReturnType<typeof profile>>) {
  const { fire, cold, lightning } = v.resist;
  const taken = v.reduction / 2 + (3 - (fire + cold + lightning) / 100) / 6;
  return (
    (Math.max(1, v.dps) * (v.hp + v.ward + 10 * v.regen)) /
    taken /
    (1 - v.dodge)
  );
}
// Percent gained by equipping a find in its best slot. Zero when it is no upgrade.
export function improvement(h: Hero, it: Piece) {
  const now = profile(h),
    slot = catalogue[it.base].slot;
  if (!now) return 0;
  const options = [
    [...h.gear, it],
    ...h.gear
      .filter((g) => catalogue[g.base].slot === slot)
      .map((old) => [...h.gear.filter((g) => g !== old), it]),
  ].flatMap((gear) => profile(h, gear) ?? []);
  const best = Math.max(0, ...options.map((v) => strength(v) / strength(now)));
  return Math.min(9999, Math.max(0, Math.round((best - 1) * 100)));
}
export function preview(w: Workshop, id: number, replace?: number) {
  if (w.fight || !w.hero) return null;
  const it = w.stash.find((it) => it.id === id);
  if (!it) return null;
  if (
    replace !== undefined &&
    !w.hero.gear.some(
      (g) =>
        g.id === replace && catalogue[g.base].slot === catalogue[it.base].slot,
    )
  )
    return null;
  return profile(w.hero, [...w.hero.gear.filter((g) => g.id !== replace), it]);
}
export function equip(w: Workshop, id: number, replace?: number) {
  if (!preview(w, id, replace)) return false;
  const gear = w.hero!.gear;
  const [item] = w.stash.splice(
    w.stash.findIndex((g) => g.id === id),
    1,
  );
  if (replace !== undefined)
    w.stash.push(
      ...gear.splice(
        gear.findIndex((g) => g.id === replace),
        1,
      ),
    );
  gear.push(item);
  count(w, "equip");
  collect(w);
  return true;
}
export function remove(w: Workshop, id: number) {
  if (w.fight || !w.hero || !w.hero.gear.some((g) => g.id === id)) return false;
  const gear = w.hero.gear.filter((g) => g.id !== id);
  if (!profile(w.hero, gear)) return false;
  deposit(
    w,
    w.hero.gear.find((g) => g.id === id)!,
  );
  w.hero.gear = gear;
  return true;
}
export function craft(w: Workshop, id: number, index: number) {
  const target =
      w.stash.find((g) => g.id === id) ?? w.hero?.gear.find((g) => g.id === id),
    orb = orbs[index];
  if (!target || w.fight || !orb || !w.stock[index] || !accepts(target, orb))
    return false;
  const next = applyOrb(target, orb, () => random(w));
  Object.assign(target, next);
  const saved = owns(w, index < 3 ? "spark" : "golden") && lootRandom(w) < 0.1;
  if (!saved) w.stock[index]--;
  else target.spent -= orb.cost;
  count(w, "orb" + index);
  if (saved) count(w, "preserved");
  study(w, target, index === 2 || index === 5);
  return true;
}
export function buy(w: Workshop, i: number) {
  if (w.fight || i < 0 || i >= 3 || !orbs[i] || w.gold < orbs[i].cost)
    return false;
  w.gold -= orbs[i].cost;
  w.stock[i]++;
  return true;
}
function lootRandom(w: Workshop) {
  w.lootSeed = (Math.imul(w.lootSeed, 1664525) + 1013904223) >>> 0;
  return w.lootSeed / 4294967296;
}
export function dismantle(w: Workshop, id: number) {
  const unique = w.stash.find((it) => it.id === id)?.unique;
  const result = destroy(w, id, () => lootRandom(w));
  if (result !== null) {
    salvage(w, result);
    if (unique) count(w, "uniqueBreak");
    delete w.journal.rolls[id];
    collect(w);
  }
  return result;
}
export function temper(w: Workshop, id: number, i: number) {
  const ok = infuse(w, id, i, () => random(w));
  if (ok && owns(w, "master") && lootRandom(w) < 0.2) w.materials[i]++;
  if (ok) {
    count(w, "temper");
    count(w, "temper" + i);
    study(
      w,
      [...w.stash, ...w.hero!.gear, ...w.overflow].find((it) => it.id === id)!,
      true,
    );
  }
  return ok;
}
export const shopCost = (w: Workshop) => (owns(w, "bargain") ? 7 : price);
export function purchase(w: Workshop, base: Base) {
  if (
    w.fight ||
    w.stash.length >= capacity(w) ||
    !starters.includes(base) ||
    (w.hero && !runCompatible(role(w.hero), base)) ||
    w.gold < shopCost(w)
  )
    return false;
  const it = piece(w, base);
  it.spent = shopCost(w);
  w.gold -= it.spent;
  w.stash.push(it);
  return true;
}
function dropCount(w: Workshop) {
  const [min, max] = regions[zones[w.zone].region].loot;
  const count =
    Number(owns(w, "scout")) +
    min +
    Math.floor(lootRandom(w) * (max - min + 1));
  const bonus =
    (count *
      (w.hero ? profile(w.hero)!.quantity + 5 * rank(w, "quantity") : 0)) /
    100;
  return (
    count + Math.floor(bonus) + (bonus % 1 && lootRandom(w) < bonus % 1 ? 1 : 0)
  );
}
export function discardStarter(w: Workshop, id: number) {
  const index = w.stash.findIndex((it) => it.id === id && it.starter);
  if (index < 0 || w.fight || w.report || !w.hero || !profile(w.hero)?.armed)
    return false;
  w.stash.splice(index, 1);
  collect(w);
  return true;
}
export function sell(w: Workshop, id: number) {
  const i = w.stash.findIndex((g) => g.id === id);
  if (w.fight || i < 0 || !value(w.stash[i])) return false;
  if (w.stash[i].unique) count(w, "soldUnique");
  delete w.journal.rolls[id];
  w.gold += value(w.stash.splice(i, 1)[0]);
  collect(w);
  return true;
}
export const bulkEligible = (it: Piece) => !it.unique && !it.starter && value(it) > 0;

// Validate the entire original selection before collect() can refill from overflow.
export function processStash(w: Workshop, ids: number[], action: "sell" | "dismantle") {
  if (!w.hero || w.fight || w.report || !ids.length || new Set(ids).size !== ids.length ||
      (action !== "sell" && action !== "dismantle")) return null;
  const available = new Set(w.stash.filter(bulkEligible).map(it => it.id));
  if (ids.some(id => !available.has(id))) return null;
  const gold = w.gold, stock = w.stock.slice();
  for (const id of ids) {
    if (action === "sell") sell(w, id);
    else dismantle(w, id);
  }
  return { gold: w.gold - gold, glyphs: w.stock.map((v,i) => v - stock[i]) };
}

export function deploy(w: Workshop) {
  const v = w.hero && profile(w.hero);
  if (!v?.armed || w.fight || w.report || !zones[w.zone]) return false;
  const drops = dropCount(w);
  w.fight = {
    hp: v.hp,
    arena: encounter(v.ward),
    materials: [],
    target: drops,
    foe: activeZone(w).hp,
    items: [],
    gold: 0,
    glyphs: [],
    elapsed: 0,
    kills: 0,
    turn: 0,
    remainder: 0,
    dealt: 0,
    taken: 0,
  };
  return true;
}
function loot(w: Workshop, f: Fight) {
  const rng = () => lootRandom(w);
  const choose = <T>(list: readonly T[]) =>
    list[Math.floor(rng() * list.length)];
  f.gold += 2 + Math.floor(rng() * 3);
  if (
    !f.glyphs.length ||
    rng() < (w.zone < 9 ? 0.4 : 0.28) * (1 + 0.05 * rank(w, "glyphs"))
  )
    f.glyphs.push(
      choose(
        w.zone >= 9
          ? [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 4, 5, 6, 7, 8]
          : [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 4],
      ),
    );
  if (f.kills === 1 && owns(w, "cache")) f.glyphs.push(choose([0, 1, 2, 3, 4]));
  const { region, boss } = zones[w.zone];
  if (
    rng() <
      (owns(w, "prospect") ? 0.26 : 0.16) * (1 + 0.05 * rank(w, "region")) ||
    (!f.materials.length && f.kills === activeZone(w).count)
  )
    f.materials.push(region);
  const due = Math.ceil((f.target * f.kills) / activeZone(w).count);
  while (f.items.length < due) {
    if (
      boss &&
      !f.items.length &&
      rng() < 0.05 * (1 + 0.1 * rank(w, "treasure"))
    ) {
      const ring = piece(w, "Copper ring");
      ring.unique = relics[region];
      ring.mods = [
        { stat: "Life", value: 5, tier: 10 },
        { stat: "Haste", value: 4, tier: 10 },
        { stat: "FireRes", value: 5, tier: 10 },
      ];
      if (region > 0) {
        ring.level = w.zone + 2;
        ring.mods = [
          { stat: "Life", value: 12, tier: 8 },
          {
            stat: (
              [
                "Guard",
                "LightningRes",
                "ColdRes",
                "Guard",
                "FireRes",
                "Ward",
              ] as const
            )[region],
            value: region >= 3 ? 24 : 17,
            tier: region >= 3 ? 6 : 7,
          },
          { stat: "Haste", value: 8, tier: 9 },
        ];
      }
      f.items.push(ring);
      continue;
    }
    if (
      region === 0 && (boss || zones[w.zone].elite) && f.items.length === 1 &&
      rng() < 0.05 * (1 + 0.1 * rank(w, "treasure"))
    ) {
      const find = choose(finds),
        it = piece(w, find.base);
      it.unique = find.name;
      it.mods = find.mods.map((m) => ({ ...m }));
      f.items.push(it);
      continue;
    }
    const high =
      w.zone > 0 && (f.items.length === 0 || rng() < (region ? 0.5 : 0.15));
    const pool = high
      ? bases.filter((b) => catalogue[b].level === 3)
      : starters;
    // Pick the kind of gear first, so extra varieties never crowd out weapons and armor.
    const plain = pool.filter((b) => !innates[b] || varieties(catalogue[b].slot)[0] === b);
    let base = choose(
      rng() < 0.8 ? plain.filter((b) => runCompatible(role(w.hero!), b)) : plain,
    );
    if (innates[base]) base = choose(varieties(catalogue[base].slot));
    const it = piece(w, base);
    if (w.zone >= 2) it.level = w.zone + 2;
    if (it.level! >= 4) it.make = (w.lootSeed >>> 8) % 4;
    rollDrop(
      it,
      w.zone,
      rng,
      owns(w, "relic"),
      profile(w.hero!)!.find + 10 * rank(w, "find"),
      zones[w.zone].elite && !f.items.length,
    );
    f.items.push(it);
  }
}
function finish(w: Workshop, f: Fight, dead: boolean) {
  const hero = w.hero!;
  if (!dead && !zones[w.zone].boss) {
    const rng = () => lootRandom(w);
    const normal = zones[w.zone].normalCount;
    const factor = 1.67 * normal / activeZone(w).count;
    f.gold = Math.round(f.gold * factor);
    const extra = Math.round(f.glyphs.length * .65);
    for(let i=0;i<extra;i++) f.glyphs.push(f.glyphs[Math.floor(rng()*f.glyphs.length)]);
    if(zones[w.zone].elite) f.glyphs.push(3+Math.floor(rng()*6));
  }
  if (!dead)
    f.gold += 3 * Number(owns(w, "purse")) + 5 * Number(owns(w, "windfall"));
  if (!dead && w.tier) f.gold += Math.ceil(f.gold * w.tier * 0.1);
  const { elapsed, kills, dealt, taken, gold, glyphs } = f;
  const report: Report = {
    ...(w.tier ? { tier: w.tier } : {}),
    ...(dead ? { snapshot: keepsake(w) } : {}),
    ...(dead && activeZone(w).boss
      ? { remaining: Math.ceil((100 * f.foe) / activeZone(w).hp) }
      : {}),
    materials: f.materials,
    name: hero.name,
    skill: hero.skill,
    links: [...hero.links],
    support: hero.links[0],
    log: f.arena.log,
    zone: w.zone,
    dead,
    items: [...f.items, ...(dead ? hero.gear : [])].map(itemName),
    gold,
    glyphs,
    elapsed,
    kills,
    dealt,
    taken,
  };
  observe(w, f, dead, profile(hero)!.hp);
  w.report = report;
  w.latest = report;
  delete w.fight;
  if (dead) {
    report.lostGold = w.gold;
    report.lostStored = w.stash.length + w.overflow.length;
    w.hall.unshift(report);
    endRun(w);
  } else {
    w.gold += gold;
    for (const g of glyphs) w.stock[g]++;
    for (const i of f.materials) w.materials[i]++;
    w.recent = f.items.map(({ base, level, mods, rare, unique, make }) => ({
      ...(make !== undefined ? { make } : {}),
      base,
      level,
      spent: 0,
      mods: mods.map((m) => ({ ...m })),
      ...(rare ? { rare } : {}),
      ...(unique ? { unique } : {}),
    }));
    report.receipts = f.items.map((it) => {
      const action = decision(it, role(hero), w.filters ? w.rules : []);
      const gain = action === "Keep" ? improvement(hero, it) : 0;
      const coins = action === "Sell" ? value(it) : 0;
      const glyph =
        action === "Dismantle" ? recover(it, () => lootRandom(w), w) : -1;
      if (action === "Dismantle") salvage(w, glyph);
      if (action === "Keep") deposit(w, it);
      w.gold += coins;
      const doubled = creditGlyph(w, glyph, () => lootRandom(w));
      return {
        name: itemName(it),
        quality: rarity(it),
        ...(gain ? { gain } : {}),
        action,
        coins,
        glyph,
        ...(doubled ? { doubled } : {}),
      };
    });
    w.zone=nextDepth(w.zone);
    hero.level=w.zone+1;
  }
}
// A tick is 100 ms of foreground combat. UI supplies only active time.
export function advanceRun(w: Workshop, ms: number) {
  const f = w.fight;
  if (!f || !Number.isFinite(ms) || ms <= 0) return;
  const z = activeZone(w),
    v = profile(w.hero!)!;
  f.remainder += ms;
  while (f.remainder >= 100) {
    f.remainder -= 100;
    f.elapsed++;
    f.turn++;
    step(
      f,
      w.hero!,
      v,
      z,
      () => random(w),
      () => loot(w, f),
    );
    if (!f.hp || f.kills === z.count) return finish(w, f, !f.hp);
  }
}
export function readRun(raw: string): Workshop {
  const w: Workshop = JSON.parse(raw, (k, v) => {
    if (
      ["__proto__", "constructor", "prototype"].includes(k) ||
      (typeof v === "string" && /[<>&"']/.test(v))
    )
      throw Error("Invalid data");
    return v;
  });
  if (
    ["artificer-run/1", "artificer-run/2", "artificer-run/3"].includes(w.format)
  ) {
    w.tree = emptyTree();
    delete w.purchases;
    w.draft = w.seed;
    w.overflow = w.stash.splice(20);
    w.graduates = [];
  }
  const migrating = [
    "artificer-run/1",
    "artificer-run/2",
    "artificer-run/3",
    "artificer-run/4",
  ].includes(w.format);
  if (migrating) {
    const move = (n: number) => (n >= 2 ? n + 7 : n);
    if (
      !Number.isInteger(w.zone) ||
      w.zone > 5 ||
      w.zone < 0 ||
      (w.hero && w.hero.level !== w.zone + 1)
    )
      throw Error("Invalid preview");
    w.zone = move(w.zone);
    if (w.hero) w.hero.level = w.zone + 1;
    for (const r of [...w.hall, w.report, w.latest])
      if (r) r.zone = move(r.zone);
    w.victories = [];
  }
  const legacy = (w.format as string) === "artificer-run/1";
  if (legacy || (w.format as string) === "artificer-run/2") {
    w.format = "artificer-run/5";
    w.lootSeed = (w.seed ^ 0x7afcbe71) >>> 0;
    w.filters = true;
    w.rules = [];
    w.materials = [0, 0];
    if (w.fight) {
      w.fight.materials = [];
      w.fight.target = Math.max(w.fight.items.length, dropCount(w));
    }
  }
  if (["artificer-run/3", "artificer-run/4"].includes(w.format))
    w.format = "artificer-run/5";
  if (w.materials?.length === 2 && migrating) w.materials.push(0, 0, 0, 0);
  const regional = (v: number[]) =>
    Array.isArray(v) &&
    v.every((i) => Number.isInteger(i) && i >= 0 && i < regions.length);

  const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
  const valid = (h: Candidate) =>
    names.includes(h.name) &&
    skillNames.includes(h.skill) &&
    Array.isArray(h.links) &&
    h.links.length >= 1 &&
    h.links.length <= linkCount(w.tree) &&
    legalSet(h.skill, h.links);
  const indices = (g: number[]) =>
    Array.isArray(g) && g.every((i) => nat(i) && i < orbs.length);
  const purchases = (a?: NodeId[]) =>
    a === undefined ||
    (Array.isArray(a) &&
      new Set(a).size === a.length &&
      a.every((id) => w.tree.owned.includes(id)));
  const validSnapshot = (s: Keepsake) =>
    !!s &&
    (s.origin === undefined || nat(s.origin)) &&
    purchases(s.purchases) &&
    Array.isArray(s.gear) &&
    s.gear.length <= 10 &&
    s.gear.every(
      (it) =>
        bases.includes(it.base) &&
        nat(it.level!) &&
        it.level! <= 61 &&
        (it.make === undefined || (nat(it.make) && it.make < 4)) &&
        (!it.unique || uniqueNames.includes(it.unique)) &&
        Array.isArray(it.mods) &&
        it.mods.every(
          (m) => stats.includes(m.stat) && nat(m.value) && nat(m.tier ?? 10),
        ),
    );
  const report = (r: Report) =>
    (r.tier === undefined || (nat(r.tier) && r.tier <= maxTier)) &&
    (r.snapshot === undefined || validSnapshot(r.snapshot)) &&
    (r.remaining === undefined ||
      (r.dead &&
        zones[r.zone]?.boss &&
        nat(r.remaining) &&
        r.remaining <= 100)) &&
    (r.materials === undefined || regional(r.materials)) &&
    (r.receipts === undefined || validReceipts(r.receipts)) &&
    (!r.log ||
      (checkLog(r.log) &&
        skillNames.includes(r.skill!) &&
        validLink(r.skill!, r.support!) &&
        (!r.links || (r.links.length && legalSet(r.skill!, r.links))))) &&
    names.includes(r.name) &&
    nat(r.zone) &&
    r.zone < zones.length &&
    r.items.every((s) => typeof s === "string") &&
    indices(r.glyphs) &&
    (r.lostStored === undefined || (r.dead && nat(r.lostStored))) &&
    (r.lostGold === undefined || (r.dead && nat(r.lostGold))) &&
    [r.kills, r.elapsed, r.gold, r.dealt, r.taken].every(nat);
  const f = w.fight,
    h = w.hero;
  if (f) {
    if (f.classic !== undefined && typeof f.classic !== "boolean")
      throw Error("Invalid encounter");
    if (f.arena && !f.arena.wounds) {
      // A fight begun before M21 can hold enemies tougher than today's.
      const { hp } = activeZone(w);
      f.foe = Math.min(f.foe, hp);
      for (const e of f.arena.enemies ?? []) e.hp = Math.min(e.hp, hp);
    }
    if (f.arena) {
      f.arena.wounds ??= { fire: 0, physical: 0 };
      f.arena.wounded ??= { fire: 0, physical: 0 };
      f.arena.surge ??= false;
    }
    if (f.arena?.charge === undefined) {
      if (w.zone >= 2 && w.zone <= 9) f.classic = true;
      if (f.arena) {
        f.arena.charge = 0;
        f.arena.log.riposte = 0;
      }
    }
  }
  if (
    w.format !== "artificer-run/5" ||
    !Array.isArray(w.victories) ||
    !w.victories.every((n) => names.includes(n)) ||
    !validTree(w.tree) ||
    (w.legends !== undefined &&
      (!Array.isArray(w.legends) ||
        w.legends.length > w.victories.length ||
        !w.legends.every(
          (l, i) =>
            valid(l) &&
            validSnapshot(l.snapshot) &&
            l.name === w.victories[w.victories.length - w.legends!.length + i],
        ))) ||
    (w.tier !== undefined && !nat(w.tier)) ||
    (w.tier ?? 0) > unlocked(w) ||
    !purchases(w.purchases) ||
    !nat(w.draft) ||
    !Array.isArray(w.overflow) ||
    w.stash.length > capacity(w) ||
    !Array.isArray(w.graduates) ||
    !w.graduates.every((n) => names.includes(n)) ||
    !nat(w.lootSeed) ||
    typeof w.filters !== "boolean" ||
    !Array.isArray(w.rules) ||
    !w.rules.every(validRule) ||
    !Array.isArray(w.materials) ||
    w.materials.length !== regions.length ||
    !w.materials.every(nat) ||
    ![w.serial, w.seed, w.zone, w.gold].every(nat) ||
    w.zone > zones.length ||
    !Array.isArray(w.stock) ||
    w.stock.length !== orbs.length ||
    !w.stock.every(nat) ||
    !w.hall.every(report) ||
    (w.report && !report(w.report)) ||
    (w.latest && !report(w.latest)) ||
    (w.recent !== undefined &&
      (!Array.isArray(w.recent) ||
        w.recent.length > 56 ||
        !w.recent.every(
          (it) =>
            bases.includes(it.base) &&
            nat(it.level!) &&
            it.level! >= catalogue[it.base].level &&
            it.level! <= 61 &&
            (it.make === undefined || (nat(it.make) && it.make < 4)) &&
            (!it.unique || uniqueNames.includes(it.unique)) &&
            Array.isArray(it.mods) &&
            it.mods.every(
              (m) =>
                stats.includes(m.stat) && nat(m.value) && nat(m.tier ?? 10),
            ),
        ))) ||
    !Array.isArray(w.stash) ||
    !Array.isArray(w.offers) ||
    !w.offers.every(
      (c) =>
        valid(c) &&
        c.links.length === linkCount(w.tree) &&
        jobs(w.tree).includes(role(c)) &&
        allowed(w.tree, role(c)).includes(c.skill) &&
        c.links.every((s) => options(w.tree, c.skill).includes(s)),
    ) ||
    new Set(w.offers.map(role)).size !== w.offers.length ||
    w.offers.length !== (h ? 0 : 3) ||
    (!h && w.zone !== 0) ||
    (h &&
      ((h.training !== undefined &&
        !(
          (h.training === 1 && owns(w, "lining")) ||
          (h.training === 2 && owns(w, "edge"))
        )) ||
        !Array.isArray(h.gear) ||
        !valid(h) ||
        h.level !== w.zone + 1)) ||
    (f &&
      (!h ||
        w.report ||
        !zones[w.zone] ||
        ![
          f.hp,
          f.foe,
          f.turn,
          f.elapsed,
          f.kills,
          f.dealt,
          f.taken,
          f.gold,
        ].every(nat) ||
        !regional(f.materials) ||
        !nat(f.target) ||
        f.target < 3 ||
        f.target > 56 ||
        !Array.isArray(f.items) ||
        f.items.length > f.target ||
        typeof f.remainder !== "number" ||
        !f.hp ||
        !f.foe ||
        f.kills >= activeZone(w).count ||
        !indices(f.glyphs) ||
        !(f.remainder >= 0 && f.remainder < 100)))
  )
    throw Error("Invalid expedition");
  const ids = new Set<number>();
  for (const it of [
    ...w.overflow,
    ...w.stash,
    ...(h?.gear ?? []),
    ...(f?.items ?? []),
  ]) {
    if (
      !nat(it.id) ||
      !it.id ||
      typeof it.starter !== "boolean" ||
      !nat(it.level!) ||
      it.level! < catalogue[it.base]?.level ||
      it.level! > 61 ||
      (it.make !== undefined &&
        (!nat(it.make) ||
          it.make > 3 ||
          it.level! < 4 ||
          it.starter ||
          !!it.unique)) ||
      it.id > w.serial ||
      ids.has(it.id) ||
      !bases.includes(it.base) ||
      (it.unique !== undefined &&
        (!uniqueNames.includes(it.unique) || it.base !== uniqueBase(it.unique))) ||
      !nat(it.spent) ||
      !it.mods.every(
        (m) =>
          stats.includes(m.stat) &&
          nat(m.value) &&
          nat(m.tier ?? 1) &&
          m.value >= band(m).min &&
          m.value <= band(m).max,
      )
    )
      throw Error("Invalid equipment");
    ids.add(it.id);
  }
  if (h && (!profile(h) || (f && !profile(h)?.armed)))
    throw Error("Invalid gear");
  if (w.report && !w.latest) w.latest = w.report;
  if (w.fight && w.hero) {
    const f = w.fight;
    if (!f.arena && legacy) {
      const v = profile(w.hero)!;
      f.arena = encounter(Math.max(0, f.hp - v.hp));
      f.hp = Math.min(v.hp, f.hp);
      f.arena.log.damage.physical = f.taken;
    }
    if (!checkArena(f, activeZone(w))) throw Error("Invalid encounter");
  }
  // Older backups between runs can still contain the previous champion’s gear.
  if (!h) clearInventory(w);
  restoreJournal(w);
  return w;
}
