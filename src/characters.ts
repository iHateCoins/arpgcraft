import { resistValue, speedPercent } from "./affixes.ts";
import {
  catalogue,
  foundation,
  armorStyle,
  type ArmorStyle,
  type Slot,
  type Base,
  type Item,
  type Mod,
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
    options: ["Drive", "Keen", "Tempo", "Rend", "Sunder", "Aegis", "Mending", "Surety"],
  },
  "Ash arc": {
    color: "green",
    role: "Knight",
    archetype: "Duelist",
    options: ["Cinders", "Keen", "Tempo", "Sunder", "Aegis", "Mending", "Surety"],
  },
  Starfall: {
    color: "blue",
    role: "Sorcerer",
    archetype: "Seer",
    options: ["Depth", "Tempo", "Keen", "Rime", "Aegis", "Mending", "Surety"],
  },
  "Coal storm": {
    color: "red",
    role: "Sorcerer",
    archetype: "Kindler",
    options: ["Depth", "Cinders", "Tempo", "Sunder", "Aegis", "Mending", "Surety"],
  },
  "Shield bash": {
    color: "red",
    role: "Knight",
    archetype: "Warden",
    options: ["Drive", "Bulwark", "Tempo", "Sunder", "Rend", "Aegis", "Mending", "Surety"],
  },
  "Spirit call": {
    color: "blue",
    role: "Sorcerer",
    archetype: "Binder",
    options: ["Depth", "Bulwark", "Cinders", "Rime", "Aegis", "Mending", "Surety"],
  },
  "Rune cleave": {
    role: "Battlemage",
    color: "red",
    archetype: "Runebreaker",
    options: ["Drive", "Depth", "Keen", "Rend", "Aegis", "Mending", "Surety"],
  },
  "Ember sweep": {
    role: "Battlemage",
    color: "blue",
    archetype: "Emberguard",
    options: ["Cinders", "Bulwark", "Tempo", "Sunder", "Aegis", "Mending", "Surety"],
  },
  "Piercing shot": {
    role: "Ranger",
    color: "green",
    archetype: "Marksman",
    options: ["Keen", "Tempo", "Bulwark", "Rend", "Sunder", "Aegis", "Mending", "Surety"],
  },
  "Flame volley": {
    role: "Ranger",
    color: "green",
    archetype: "Firebrand",
    options: ["Cinders", "Tempo", "Keen", "Sunder", "Aegis", "Mending", "Surety"],
  },
  "Twin strike": {
    role: "Rogue",
    color: "green",
    archetype: "Cutthroat",
    options: ["Drive", "Keen", "Tempo", "Rend", "Aegis", "Mending", "Surety"],
  },
  "Shadow step": {
    role: "Rogue",
    color: "green",
    archetype: "Shade",
    options: ["Bulwark", "Tempo", "Keen", "Rend", "Aegis", "Mending", "Surety"],
  },
  "Storm palm": {
    role: "Monk",
    color: "blue",
    archetype: "Tempest",
    options: ["Depth", "Tempo", "Keen", "Rime", "Aegis", "Mending", "Surety"],
  },
  "Sun wheel": {
    role: "Monk",
    color: "green",
    archetype: "Dawnkeeper",
    options: ["Bulwark", "Cinders", "Depth", "Sunder", "Aegis", "Mending", "Surety"],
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
  Rend: "red",
  Rime: "blue",
  Sunder: "red",
} as const;
type Skill = keyof typeof skills;
type Support = keyof typeof supports;
export type Build = {
  name: string;
  skill: Skill;
  links: Support[];
  level: number;
  gear: Item[];
};
// Hit damage multiplier per skill from level 15. Rebalance here first,
// then run npm run balance.
// Bonuses phase in. Reduced growth uses a fixed anchor to avoid losing damage.
export const skillPower: Record<Skill, number> = {
  Cleave: 1.88,
  "Ash arc": 1.52,
  Starfall: 1.63,
  "Coal storm": 1.14,
  "Shield bash": 0.91,
  "Spirit call": 0.77,
  "Rune cleave": 1.25,
  "Ember sweep": 0.97,
  "Piercing shot": 0.86,
  "Flame volley": 0.81,
  "Twin strike": 0.7,
  "Shadow step": 0.42,
  "Storm palm": 1.51,
  "Sun wheel": 0.84,
};
export const skillScale = (skill: Skill, level: number) =>
  skillPower[skill] < 1 ? skillPower[skill] : 1 + (skillPower[skill] - 1) * Math.min(1, (level - 1) / 14);
// Light armor pays off later in a run. Extra life carries those classes through the first acts
// and fades out by level 21.
export const openingLife: Record<ClassName, number> = {
  Knight: 0, Battlemage: 14, Ranger: 21, Rogue: 30, Monk: 26, Sorcerer: 32,
};
export const opening = (role: ClassName, level: number) =>
  Math.round(openingLife[role] * Math.min(1, Math.max(0, (21 - level) / 11)));
export const skillNames = Object.keys(skills) as Skill[];
export const roleOf = (b: Pick<Build, "skill">) => skills[b.skill].role;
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
// Whether a rolled modifier can ever change this class's combat numbers.
// Body armor adds its own defense to any class that can wear it.
export function useful(role: ClassName, stat: Mod["stat"], slot: Slot) {
  const { primary, defenses } = classes[role];
  switch (stat) {
    case "Might":
    case "Focus":
    case "Dexterity":
      return primary.some((s) => s === stat);
    case "Guard":
    case "Ward":
    case "Dodge":
      return slot === "body" || defenses.some((s) => s === stat);
    case "Mana":
      return defenses.some((s) => s === "Ward");
    default:
      return true;
  }
}
export const dodgeCap = 0.75;
export function fittedSlot(slot: Slot) {
  return slot === "shield" || slot === "book" || slot === "quiver"
    ? "offhand"
    : slot;
}
export const capacityFor = (slot: Slot) =>
  slot === "ring" || slot === "dagger" ? 2 : 1;
// Combine rolls, bases and supports into the raw numbers a champion fights with.
export function evaluateRun(b: Build) {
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
  let strengthOfGear = 0;
  const bodyStats = { Guard: 0, Ward: 0, Dodge: 0 };
  const seen = new Map<string, number>();
  for (const item of b.gear) {
    const d = catalogue[item.base];
    if (!runCompatible(role, item.base)) return null;
    const slot = fittedSlot(d.slot);
    const count = (seen.get(slot) ?? 0) + 1;
    if (count > capacityFor(d.slot)) return null;
    seen.set(slot, count);
    const base = foundation(item);
    if (hands.has(d.slot)) {
      if (d.slot === "shield") block = base.rating;
      else if (d.slot === "book") v.Ward += base.rating;
      else hit += base.damage;
    }
    const body = d.slot === "body";
    if (base.defense && d.slot !== "shield" && d.slot !== "book")
      bodyStats[base.defense] += base.rating;
    let power = base.damage + base.rating;
    quantity += base.quantity;
    find += base.find;
    for (const m of [base.innate, base.implicit, ...item.mods]) {
      if (!m) continue;
      const value = m.stat.endsWith("Res") ? resistValue(m.value) : m.value;
      if (
        body &&
        (m.stat === "Guard" || m.stat === "Dodge" || m.stat === "Ward")
      )
        bodyStats[m.stat] += value;
      else v[m.stat] += value;
      if (useful(role, m.stat, d.slot)) power += m.value;
    }
    strengthOfGear += power;
  }
  const attributes = {
    Might: b.level + v.Might,
    Focus: b.level + v.Focus,
    Dexterity: b.level + v.Dexterity,
  };
  for (const stat of spec.primary) attributes[stat] += 3;
  const has = (s: Support) => Number(b.links.includes(s));
  const caster = warded;
  const boost = 1 + 0.45 * has("Bulwark");
  const guard =
    (armored ? block + v.Guard * boost : 0) + bodyStats.Guard * boost;
  const ward = ((warded ? v.Ward : 0) + bodyStats.Ward) * boost;
  const dodge = ((agile ? v.Dodge : 0) + bodyStats.Dodge) * boost;
  // Ward absorbs an opening hit. Dodge is expected avoidance rather than a second random roll.
  const evasion = Math.min(dodgeCap, dodge / (dodge + 25 + b.level));
  const mitigation = guard + (armored ? 0 : 3);
  // Each point always adds at least one damage, as the modifier text promises.
  const element =
    v.Ember *
    (1 +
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
  return {
    rolls: v,
    quantity,
    find,
    element,
    baseHit: hit + primary + element + extra,
    sustain,
    gearScore: Math.floor(rawScore + 1e-9),
    hp,
    ward,
    dodge,
    evasion,
    mitigation,
    attributes,
    resists,
  };
}
