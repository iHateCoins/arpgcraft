import { resistValue, speedPercent } from "./affixes.ts";
import type { Finds } from "./adventure.ts";
import { catalogue, required, type Item } from "./items.ts";
export const skills = {
  Cleave: {
    color: "red",
    weapon: "blade",
    archetype: "Ravager",
    options: ["Drive", "Keen", "Tempo"],
  },
  "Ash arc": {
    color: "green",
    weapon: "blade",
    archetype: "Duelist",
    options: ["Cinders", "Keen", "Tempo"],
  },
  Starfall: {
    color: "blue",
    weapon: "wand",
    archetype: "Seer",
    options: ["Depth", "Tempo", "Keen"],
  },
  "Coal storm": {
    color: "red",
    weapon: "wand",
    archetype: "Kindler",
    options: ["Depth", "Cinders", "Tempo"],
  },
  "Shield bash": {
    color: "red",
    weapon: "blade",
    archetype: "Warden",
    options: ["Drive", "Bulwark", "Tempo"],
  },
  "Spirit call": {
    color: "blue",
    weapon: "wand",
    archetype: "Binder",
    options: ["Depth", "Bulwark", "Cinders"],
  },
} as const;
export const supports = {
  Drive: "red",
  Keen: "green",
  Tempo: "green",
  Cinders: "red",
  Depth: "blue",
  Bulwark: "blue",
} as const;
type Skill = keyof typeof skills;
type Support = keyof typeof supports;
export type Buyer = {
  name: string;
  skill: Skill;
  links: Support[];
  level: number;
  coins: number;
  gear: Item[];
  thrift: number;
  xp?: number;
  cleared?: number;
  trial?: number;
  deaths?: number;
  setback?: {
    region: number;
    level: number;
    score: number;
    resist: number;
    stat: "FireRes" | "ColdRes" | "LightningRes";
    stage: "trial" | "boss";
  };

  veteran?: number;
  finds?: Finds;
};
export const skillNames = Object.keys(skills) as Skill[];
export const population = 500;
const roots =
  "Alder Ash Briar Cinder Crow Dawn Dusk Ember Fen Flint Frost Glen Hart Ivy Jade Lark Moss Oak Pine Reed Rose Sable Sage Snow Thorn".split(
    " ",
  );
const endings =
  "arrow bloom brook crest fall fern flame glade hearth light mark mist peak ridge rune shade song stone vale wing".split(
    " ",
  );

// One independent socket group. The active socket is always first.
export function sockets(b: Buyer) {
  return [
    { name: b.skill, color: skills[b.skill].color, role: "Active" },
    ...b.links.map((name) => ({
      name,
      color: supports[name],
      role: "Support",
    })),
  ];
}
export function generate(seed: number, prior: Buyer[] = []) {
  let state = (seed ^ 0x85ebca6b) >>> 0;
  const random = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pick = (n: number) => Math.floor(random() * n);
  const names = roots.flatMap((a) => endings.map((b) => a + b));
  const taken = new Set(prior.map((b) => b.name));
  const free = names.filter((n) => !taken.has(n));
  return Array.from({ length: population }, (_, i): Buyer => {
    const old = prior[i];
    const skill =
      old?.skill ?? (i === 0 ? "Cleave" : skillNames[pick(skillNames.length)]);
    const options: Support[] = [...skills[skill].options];
    const links: Support[] = [];
    const size = 1 + pick(3);
    while (links.length < size)
      links.push(...options.splice(pick(options.length), 1));
    return {
      name: old?.name ?? free.splice(pick(free.length), 1)[0],
      skill,
      links,
      level: old?.level ?? 1 + pick(5),
      coins: old?.coins ?? 18 + pick(32),
      gear: old?.gear ?? [],
      thrift: 0.8 + random() * 0.4,
    };
  });
}
export function evaluate(b: Buyer, gear = b.gear) {
  const v = {
    Might: 0,
    Focus: 0,
    Life: 0,
    Haste: 0,
    Mana: 0,
    Guard: 0,
    Ember: 0,
    Resolve: 0,
    Precision: 0,
    FireRes: 0,
    ColdRes: 0,
    LightningRes: 0,
  };
  const weapon = skills[b.skill].weapon;
  let hit = 3,
    block = 3;
  let strengthOfGear = 0;
  const seen = new Map<string, number>();
  for (const item of gear) {
    const d = catalogue[item.base];
    if (required(item) > b.level) return null;
    const count = (seen.get(d.slot) ?? 0) + 1;
    if (count > (d.slot === "ring" ? 2 : 1)) return null;
    seen.set(d.slot, count);
    if (d.slot === "blade" || d.slot === "wand") {
      if (d.slot !== weapon) return null;
      hit = d.power;
    }
    if (d.slot === "shield") block = d.power;
    strengthOfGear += d.power - 3;
    for (const m of item.mods) {
      const resistance =
        m.stat === "FireRes" ||
        m.stat === "ColdRes" ||
        m.stat === "LightningRes";
      v[m.stat] += resistance ? resistValue(m.value) : m.value;
      strengthOfGear += m.value;
    }
  }
  // Innate attributes let specialists equip their own weapons. A heavy shield
  // may depend on strength from other pieces. Never count its own bonus.
  const strength = b.level + (weapon === "blade" ? 3 : 0) + v.Might;
  const intellect = b.level + (weapon === "wand" ? 3 : 0) + v.Focus;
  for (const item of gear) {
    const d = catalogue[item.base];
    if (d.level < 3) continue;
    const attr = d.slot === "wand" ? "Focus" : "Might";
    const inherent = attr === "Focus" ? intellect : strength;
    if (inherent - (item.mods.find((m) => m.stat === attr)?.value ?? 0) < 5)
      return null;
  }
  const has = (s: Support) => Number(b.links.includes(s));
  const caster = weapon === "wand";
  const guard = block + v.Guard * (1 + 0.45 * has("Bulwark"));
  const element =
    v.Ember *
    (0.35 +
      has("Cinders") +
      Number(b.skill === "Ash arc" || b.skill === "Coal storm"));
  const primary = caster ? v.Focus : v.Might * (1 + 0.5 * has("Drive"));
  const speed = 1 + v.Haste * (speedPercent / 100 + 0.04 * has("Tempo"));
  const critical = 1 + v.Precision * (0.035 + 0.055 * has("Keen"));
  const extra =
    b.skill === "Shield bash"
      ? guard
      : b.skill === "Spirit call"
        ? v.Life * 0.6
        : b.skill === "Starfall"
          ? v.Mana * 0.45
          : 0;
  const offense = (hit + primary + element + extra) * speed * critical;
  const hp = 10 + v.Life + b.level;
  const resists = {
    FireRes: Math.min(75, v.FireRes),
    ColdRes: Math.min(75, v.ColdRes),
    LightningRes: Math.min(75, v.LightningRes),
  };
  const resistTotal = resists.FireRes + resists.ColdRes + resists.LightningRes;
  const defense = hp * (1 + guard * 0.08) + resistTotal * 0.22;
  const sustain =
    5 +
    Math.min(10, v.Resolve) +
    (caster ? Math.min(15, v.Mana) * (1 + 0.6 * has("Depth")) : 0);
  const fit = offense + defense * 0.6 + sustain;
  const gearScore = Math.max(
    0,
    Math.floor(
      strengthOfGear +
        Math.min(
          strengthOfGear,
          Math.max(
            0,
            fit -
              (3 +
                (b.skill === "Shield bash" ? 3 : 0) +
                (10 + b.level) * 1.24 * 0.6 +
                5),
          ),
        ),
    ),
  );
  const score = fit + (b.setback ? resists[b.setback.stat] * 0.7 : 0);
  return {
    offense,
    defense,
    sustain,
    score,
    gearScore,
    hp,
    armour: guard,
    resists,
    physical: caster ? 0 : offense,
    spell: caster ? offense : 0,
  };
}

export function priceLimit(b: Buyer, gain: number) {
  return Math.min(b.coins, (12 + gain * 2) * b.thrift);
}

export function upgrade(b: Buyer, item: Item, price: number, gift = false) {
  if (price > b.coins || (!gift && price < 1) || required(item) > b.level)
    return null;
  const slot = catalogue[item.base].slot;
  const matching = b.gear.filter((g) => catalogue[g.base].slot === slot);
  const duplicate =
    item.relic === undefined
      ? undefined
      : b.gear.find((g) => g.relic === item.relic);
  const choices = duplicate
    ? [duplicate]
    : matching.length < (slot === "ring" ? 2 : 1)
      ? [undefined]
      : matching;
  const before = evaluate(b)?.score ?? 0;
  let best: { gear: Item[]; old: Item | undefined; gain: number } | null = null;
  for (const old of choices) {
    const gear = b.gear.filter((g) => g !== old).concat(item);
    const next = evaluate(b, gear);
    if (!next) continue;
    const gain = next.score - before;
    if (gain > 0 && price <= priceLimit(b, gain) && (!best || gain > best.gain))
      best = { gear, old, gain };
  }
  return best;
}
