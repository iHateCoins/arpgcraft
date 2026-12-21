import { resistValue, speedPercent } from "./affixes.ts";
import type { Finds } from "./adventure.ts";
import {
  catalogue,
  foundation,
  required,
  bodyDefense,
  armorTraits, armorStyle, type ArmorStyle,
  type Slot,
  type Base,
  type Item,
} from "./items.ts";
export const classes = {
  Knight: {
    primary: ["Might"],
    hands: ["blade", "shield"],
    weapons: "Sword & shield",
    defenses: ["Guard"],
  },
  Sorcerer: {
    primary: ["Focus"],
    hands: ["wand", "book"],
    weapons: "Wand & spellbook",
    defenses: ["Ward"],
  },
  Battlemage: {
    primary: ["Focus", "Might"],
    hands: ["axe"],
    weapons: "Spirit battle axe",
    defenses: ["Ward", "Guard"],
  },
  Ranger: {
    primary: ["Dexterity"],
    hands: ["bow", "quiver"],
    weapons: "Bow & quiver",
    defenses: ["Dodge"],
  },
  Rogue: {
    primary: ["Dexterity", "Might"],
    hands: ["dagger", "dagger"],
    weapons: "Dual daggers",
    defenses: ["Dodge", "Guard"],
  },
  Monk: {
    primary: ["Focus", "Dexterity"],
    hands: ["staff"],
    weapons: "War staff",
    defenses: ["Dodge", "Ward"],
  },
} as const;
export type ClassName = keyof typeof classes;
export const classNames = Object.keys(classes) as ClassName[];
export const skills = {
  Cleave: {
    color: "red",
    role: "Knight",
    archetype: "Ravager",
    options: ["Drive", "Keen", "Tempo", "Aegis", "Mending", "Surety"],
  },
  "Ash arc": {
    color: "green",
    role: "Knight",
    archetype: "Duelist",
    options: ["Cinders", "Keen", "Tempo", "Aegis", "Mending", "Surety"],
  },
  Starfall: {
    color: "blue",
    role: "Sorcerer",
    archetype: "Seer",
    options: ["Depth", "Tempo", "Keen", "Aegis", "Mending", "Surety"],
  },
  "Coal storm": {
    color: "red",
    role: "Sorcerer",
    archetype: "Kindler",
    options: ["Depth", "Cinders", "Tempo", "Aegis", "Mending", "Surety"],
  },
  "Shield bash": {
    color: "red",
    role: "Knight",
    archetype: "Warden",
    options: ["Drive", "Bulwark", "Tempo", "Aegis", "Mending", "Surety"],
  },
  "Spirit call": {
    color: "blue",
    role: "Sorcerer",
    archetype: "Binder",
    options: ["Depth", "Bulwark", "Cinders", "Aegis", "Mending", "Surety"],
  },
  "Rune cleave": {
    role: "Battlemage",
    color: "red",
    archetype: "Runebreaker",
    options: ["Drive", "Depth", "Keen", "Aegis", "Mending", "Surety"],
  },
  "Ember sweep": {
    role: "Battlemage",
    color: "blue",
    archetype: "Emberguard",
    options: ["Cinders", "Bulwark", "Tempo", "Aegis", "Mending", "Surety"],
  },
  "Piercing shot": {
    role: "Ranger",
    color: "green",
    archetype: "Marksman",
    options: ["Keen", "Tempo", "Bulwark", "Aegis", "Mending", "Surety"],
  },
  "Flame volley": {
    role: "Ranger",
    color: "green",
    archetype: "Firebrand",
    options: ["Cinders", "Tempo", "Keen", "Aegis", "Mending", "Surety"],
  },
  "Twin strike": {
    role: "Rogue",
    color: "green",
    archetype: "Cutthroat",
    options: ["Drive", "Keen", "Tempo", "Aegis", "Mending", "Surety"],
  },
  "Shadow step": {
    role: "Rogue",
    color: "green",
    archetype: "Shade",
    options: ["Bulwark", "Tempo", "Keen", "Aegis", "Mending", "Surety"],
  },
  "Storm palm": {
    role: "Monk",
    color: "blue",
    archetype: "Tempest",
    options: ["Depth", "Tempo", "Keen", "Aegis", "Mending", "Surety"],
  },
  "Sun wheel": {
    role: "Monk",
    color: "green",
    archetype: "Dawnkeeper",
    options: ["Bulwark", "Cinders", "Depth", "Aegis", "Mending", "Surety"],
  },
} as const;
export const supports = {
  Drive: "red",
  Keen: "green",
  Tempo: "green",
  Cinders: "red",
  Depth: "blue",
  Bulwark: "blue",
  Aegis: "blue",
  Mending: "green",
  Surety: "red",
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
export const roleOf = (b: Buyer) => skills[b.skill].role;
const byRole = classNames.map((name) =>
  skillNames.filter((n) => skills[n].role === name),
);
export function pickSkill(random: () => number) {
  const options = byRole[Math.floor(random() * byRole.length)];
  return options[Math.floor(random() * options.length)];
}
const hands = new Set<Slot>(classNames.flatMap((n) => [...classes[n].hands]));
export const classArmor: Record<ClassName, ArmorStyle> = {
  Knight: "Plate", Battlemage: "Chain", Sorcerer: "Cloth",
  Monk: "Cloth", Rogue: "Leather", Ranger: "Leather",
};
export function runCompatible(role: ClassName, base: Base) {
  if (armorStyle[base]) return armorStyle[base] === classArmor[role];
  const slot = catalogue[base].slot;
  return !hands.has(slot) || classes[role].hands.some((h) => h === slot);
}
// The archived marketplace uses its original fit and trading rules.
export function compatible(role: ClassName, base: Base) {
  const slot = catalogue[base].slot;
  return !hands.has(slot) || classes[role].hands.some((h) => h === slot);
}
// Count the wearer's primary attributes, never the affixes rolled on the item.
export function effectiveness(role: ClassName, base: Base) {
  const traits = armorTraits[base];
  if (!traits) return compatible(role, base) ? 100 : 0;
  const primary = classes[role].primary;
  const matches = primary.filter((stat) => traits.includes(stat)).length;
  return matches === primary.length ? 100 : matches === 1 ? 66 : 33;
}
export function fittedSlot(slot: Slot) {
  return slot === "shield" || slot === "book" || slot === "quiver"
    ? "offhand"
    : slot;
}
export const capacityFor = (slot: Slot) =>
  slot === "ring" || slot === "dagger" ? 2 : 1;
export function migrateClasses(buyers: Buyer[], seed: number, client?: string) {
  const generated = generate(seed);
  for (const [i, b] of buyers.entries()) {
    if (
      !generated[i] ||
      b.name === client ||
      b.gear.length ||
      b.trial !== undefined ||
      b.cleared ||
      b.setback
    )
      continue;
    b.skill = generated[i].skill;
    b.links = generated[i].links;
  }
}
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
    const skill = old?.skill ?? (i === 0 ? "Cleave" : pickSkill(random));
    const options: Support[] = skills[skill].options.slice(0, 3);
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
  const v = measure(b, gear, false);
  if (!v) return null;
  // Scale only the chest's marginal gear score, including its interactions
  // with the rest of the build. Combat stats already use scaled rolls.
  let total = v.rawScore;
  if (v.partial) {
    const without =
      measure(
        b,
        gear.filter((it) => it !== v.partial),
        true,
      )?.rawScore ?? 0;
    const maximum = measure(b, gear, true)?.rawScore ?? total;
    total = without + (maximum - without) * v.fraction;
  }
  return { ...v, gearScore: Math.floor(total + 1e-9) };
}
export function evaluateRun(b: Buyer) {
  const v = measure(b, b.gear, true, true);
  return v && { ...v, gearScore: Math.floor(v.rawScore + 1e-9) };
}
function measure(b: Buyer, gear: Item[], full: boolean, expedition = false) {
  const v = {
    Dexterity: 0,
    Ward: 0,
    Dodge: 0,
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
  const role = roleOf(b),
    spec = classes[role];
  const armored = spec.defenses.some((x) => x === "Guard"),
    warded = spec.defenses.some((x) => x === "Ward"),
    agile = spec.defenses.some((x) => x === "Dodge");
  let quantity = 0,
    find = 0;
  let hit = 3,
    block = 3;
  let strengthOfGear = 0,
    xpStrength = 0;
  let partial: Item | undefined,
    fraction = 1;
  const bodyStats = { Guard: 0, Ward: 0, Dodge: 0 };
  const seen = new Map<string, number>();
  for (const item of gear) {
    const d = catalogue[item.base];
    if (expedition ? !runCompatible(role, item.base) : required(item) > b.level) return null;
    // Keep old shield provenance until a spellbook replaces it. No usable stats.
    if (
      !compatible(role, item.base) &&
      !(role === "Sorcerer" && d.slot === "shield" && b.gear.includes(item))
    )
      return null;
    const slot = fittedSlot(d.slot);
    const count = (seen.get(slot) ?? 0) + 1;
    if (count > capacityFor(d.slot)) return null;
    seen.set(slot, count);
    if (role === "Sorcerer" && d.slot === "shield") continue;
    const base = foundation(item);
    if (hands.has(d.slot)) {
      if (d.slot === "shield") block = base.rating;
      else if (d.slot === "book") v.Ward += base.rating;
      else hit += base.damage;
    }
    const body = d.slot === "body";
    const scale = body && !full ? effectiveness(role, item.base) / 100 : 1;
    if (scale < 1) {
      partial = item;
      fraction = scale;
    }
    if (base.defense && d.slot !== "shield" && d.slot !== "book")
      bodyStats[base.defense] += base.rating * scale;
    let power = base.damage + base.rating;
    quantity += base.quantity * scale;
    find += base.find * scale;
    for (const m of base.implicit ? [base.implicit, ...item.mods] : item.mods) {
      const value =
        (m.stat.endsWith("Res") ? resistValue(m.value) : m.value) * scale;
      if (
        body &&
        (m.stat === "Guard" || m.stat === "Dodge" || m.stat === "Ward")
      )
        bodyStats[m.stat] += value;
      else v[m.stat] += value;
      power += m.value;
    }
    strengthOfGear += power * scale;
    if (item.relic === undefined) xpStrength += power * scale;
  }
  // Innate attributes let specialists equip their own weapons. A heavy shield
  // may depend on strength from other pieces. Never count its own bonus.
  const attributes = {
    Might: b.level + v.Might,
    Focus: b.level + v.Focus,
    Dexterity: b.level + v.Dexterity,
  };
  for (const stat of spec.primary) attributes[stat] += 3;
  if (!expedition) for (const item of gear) {
    const d = catalogue[item.base];
    const grade = foundation(item).grade;
    const need = !hands.has(d.slot) ? 0 : grade >= 2 ? [0, 0, 15, 26, 37, 48, 59][grade] : d.level >= 3 ? 5 : 0;
    if (!need || !compatible(role, item.base)) continue;
    const needs = d.slot === "shield" ? (["Might"] as const) : spec.primary;
    for (const attr of needs)
      if (
        attributes[attr] -
          (item.mods.find((m) => m.stat === attr)?.value ?? 0) <
        need
      )
        return null;
  }
  const has = (s: Support) => Number(b.links.includes(s));
  const caster = warded;
  const boost = 1 + 0.45 * has("Bulwark");
  const guard =
    (armored ? block + v.Guard * boost : 0) + bodyStats.Guard * boost;
  const ward = ((warded ? v.Ward : 0) + bodyStats.Ward) * boost;
  const dodge = ((agile ? v.Dodge : 0) + bodyStats.Dodge) * boost;
  // Ward absorbs an opening hit. Dodge is expected avoidance rather than a second random roll.
  const evasion = dodge / (dodge + 25 + b.level);
  const mitigation = guard + (armored ? 0 : 3);
  const element =
    v.Ember *
    (0.35 +
      has("Cinders") +
      Number(b.skill === "Ash arc" || b.skill === "Coal storm"));
  const primary =
    spec.primary.reduce<number>(
      (sum, stat) =>
        sum + v[stat] * (stat === "Might" ? 1 + 0.5 * has("Drive") : 1),
      0,
    ) / Math.sqrt(spec.primary.length);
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
  const defense =
    ((hp + ward * 1.2) * (1 + mitigation * 0.08)) / (1 - evasion) +
    resistTotal * 0.22;
  const sustain =
    5 +
    Math.min(10, v.Resolve) +
    (caster ? Math.min(15, v.Mana) * (1 + 0.6 * has("Depth")) : 0);
  const fit = offense + defense * 0.6 + sustain;
  const rawScore = Math.max(
    0,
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
  );
  const score = fit + (b.setback ? resists[b.setback.stat] * 0.7 : 0);
  return {
    rolls: v,
    quantity,
    find,
    baseHit: hit + primary + element + extra,
    offense,
    defense,
    sustain,
    score,
    rawScore,
    xpStrength,
    partial,
    fraction,
    hp,
    armed: seen.has(spec.hands[0]),
    armour: guard,
    ward,
    dodge,
    evasion,
    mitigation,
    attributes,
    resists,
    physical: role === "Sorcerer" ? 0 : caster ? offense / 2 : offense,
    spell: caster ? (role === "Sorcerer" ? offense : offense / 2) : 0,
  };
}

export function priceLimit(b: Buyer, gain: number) {
  return Math.min(b.coins, (12 + gain * 2) * b.thrift);
}

export function upgrade(b: Buyer, item: Item, price: number, gift = false) {
  if (price > b.coins || (!gift && price < 1) || required(item) > b.level)
    return null;
  const slot = catalogue[item.base].slot;
  if (!compatible(roleOf(b), item.base)) return null;
  const matching = b.gear.filter(
    (g) => fittedSlot(catalogue[g.base].slot) === fittedSlot(slot),
  );
  const duplicate =
    item.relic === undefined
      ? undefined
      : b.gear.find((g) => g.relic === item.relic);
  const choices = duplicate
    ? [duplicate]
    : matching.length < capacityFor(slot)
      ? [undefined]
      : matching;
  const before = measure(b, b.gear, false)?.score ?? 0;
  let best: { gear: Item[]; old: Item | undefined; gain: number } | null = null;
  for (const old of choices) {
    const gear = b.gear.filter((g) => g !== old).concat(item);
    const next = measure(b, gear, false);
    if (!next) continue;
    const gain = next.score - before;
    if (gain > 0 && price <= priceLimit(b, gain) && (!best || gain > best.gain))
      best = { gear, old, gain };
  }
  return best;
}
