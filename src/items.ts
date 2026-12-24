// Original early-game tuning. Higher bands remain out of the town shop
// until adventurers can supply them.
export const bases = [
  "Cinder blade",
  "Yew wand",
  "Ash buckler",
  "Bronze edge",
  "Willow rod",
  "Oak shield",
  "Iron coif",
  "Quilted coat",
  "Hide gloves",
  "Trail boots",
  "Braided belt",
  "Copper ring",
  "Glass pendant",
  "Ash spellbook",
  "Spirit battle axe",
  "Elm bow",
  "Hide quiver",
  "Iron dagger",
  "Oak war staff",
  "Linen robe",
  "Leather jerkin",
  "Star grimoire",
  "Runic spirit axe",
  "Yew longbow",
  "Hawk quiver",
  "Fang dagger",
  "Sun war staff",
  "Astral robe",
  "Forest jerkin",
  "Runebound mail",
  "Brigand vest",
  "Mistweave garb",
  "Greathelm",
  "Gauntlets",
  "Sabatons",
  "Steel cuirass",
  "Mail mitts",
  "Linked greaves",
  "Hauberk",
  "Silk cowl",
  "Handwraps",
  "Slippers",
  "Hunter hood",
  "Studded girdle",
  "Runner sash",
  "Ember cord",
  "Garnet ring",
  "Iron band",
  "Falcon ring",
  "Bone talisman",
  "Cinder locket",
  "Wolf tooth",
] as const;
export type Base = (typeof bases)[number];
export const stats = [
  "Might",
  "Focus",
  "Life",
  "Haste",
  "Mana",
  "Guard",
  "Ember",
  "Resolve",
  "Precision",
  "FireRes",
  "ColdRes",
  "LightningRes",
  "Dexterity",
  "Ward",
  "Dodge",
] as const;
type Stat = (typeof stats)[number];
export type Side = "Prefix" | "Suffix";
export type Slot =
  | "book"
  | "axe"
  | "bow"
  | "quiver"
  | "dagger"
  | "staff"
  | "amulet"
  | "ring"
  | "belt"
  | "boots"
  | "gloves"
  | "body"
  | "helm"
  | "blade"
  | "wand"
  | "shield";
export type Mod = { stat: Stat; value: number; tier?: number };
export type Item = {
  make?: number;
  unique?: string;
  base: Base;
  rare?: boolean;
  mods: Mod[];
  spent: number;
  level?: number;
};
export const catalogue: Record<
  Base,
  { slot: Slot; level: number; power: number }
> = {
  "Cinder blade": { slot: "blade", level: 1, power: 3 },
  "Yew wand": { slot: "wand", level: 1, power: 3 },
  "Ash buckler": { slot: "shield", level: 1, power: 3 },
  "Bronze edge": { slot: "blade", level: 3, power: 6 },
  "Willow rod": { slot: "wand", level: 3, power: 6 },
  "Oak shield": { slot: "shield", level: 3, power: 6 },
  "Iron coif": { slot: "helm", level: 1, power: 3 },
  "Quilted coat": { slot: "body", level: 1, power: 3 },
  "Hide gloves": { slot: "gloves", level: 1, power: 3 },
  "Trail boots": { slot: "boots", level: 1, power: 3 },
  "Braided belt": { slot: "belt", level: 1, power: 3 },
  "Copper ring": { slot: "ring", level: 1, power: 3 },
  "Ash spellbook": { slot: "book", level: 1, power: 3 },
  "Spirit battle axe": { slot: "axe", level: 1, power: 3 },
  "Elm bow": { slot: "bow", level: 1, power: 3 },
  "Hide quiver": { slot: "quiver", level: 1, power: 3 },
  "Iron dagger": { slot: "dagger", level: 1, power: 3 },
  "Oak war staff": { slot: "staff", level: 1, power: 3 },
  "Linen robe": { slot: "body", level: 1, power: 3 },
  "Leather jerkin": { slot: "body", level: 1, power: 3 },
  "Star grimoire": { slot: "book", level: 3, power: 6 },
  "Runic spirit axe": { slot: "axe", level: 3, power: 6 },
  "Yew longbow": { slot: "bow", level: 3, power: 6 },
  "Hawk quiver": { slot: "quiver", level: 3, power: 6 },
  "Fang dagger": { slot: "dagger", level: 3, power: 6 },
  "Sun war staff": { slot: "staff", level: 3, power: 6 },
  "Astral robe": { slot: "body", level: 3, power: 6 },
  "Forest jerkin": { slot: "body", level: 3, power: 6 },
  "Runebound mail": { slot: "body", level: 1, power: 3 },
  "Brigand vest": { slot: "body", level: 1, power: 3 },
  "Mistweave garb": { slot: "body", level: 1, power: 3 },
  "Greathelm": { slot: "helm", level: 1, power: 3 },
  "Gauntlets": { slot: "gloves", level: 1, power: 3 },
  "Sabatons": { slot: "boots", level: 1, power: 3 },
  "Steel cuirass": { slot: "body", level: 3, power: 6 },
  "Mail mitts": { slot: "gloves", level: 1, power: 3 },
  "Linked greaves": { slot: "boots", level: 1, power: 3 },
  "Hauberk": { slot: "body", level: 3, power: 6 },
  "Silk cowl": { slot: "helm", level: 1, power: 3 },
  "Handwraps": { slot: "gloves", level: 1, power: 3 },
  "Slippers": { slot: "boots", level: 1, power: 3 },
  "Hunter hood": { slot: "helm", level: 1, power: 3 },
  "Glass pendant": { slot: "amulet", level: 1, power: 3 },
  "Studded girdle": { slot: "belt", level: 1, power: 3 },
  "Runner sash": { slot: "belt", level: 1, power: 3 },
  "Ember cord": { slot: "belt", level: 1, power: 3 },
  "Garnet ring": { slot: "ring", level: 1, power: 3 },
  "Iron band": { slot: "ring", level: 1, power: 3 },
  "Falcon ring": { slot: "ring", level: 1, power: 3 },
  "Bone talisman": { slot: "amulet", level: 1, power: 3 },
  "Cinder locket": { slot: "amulet", level: 1, power: 3 },
  "Wolf tooth": { slot: "amulet", level: 1, power: 3 },
};
// Belts, rings and amulets differ by one bonus that belongs to the base.
export const innates: Partial<Record<Base, Stat>> = {
  "Braided belt": "Life",
  "Copper ring": "Precision",
  "Glass pendant": "Life",
  "Studded girdle": "Resolve",
  "Runner sash": "Haste",
  "Ember cord": "FireRes",
  "Garnet ring": "FireRes",
  "Iron band": "Life",
  "Falcon ring": "Haste",
  "Bone talisman": "Resolve",
  "Cinder locket": "Ember",
  "Wolf tooth": "Precision",
};
// The bonus stays small. It steers a build in the early acts and rolled modifiers outgrow it later.
const innateValue: Partial<Record<Stat, number>> = {
  Life: 1, Resolve: 1, Haste: 1, Ember: 1, Precision: 1, FireRes: 3,
};
// Every variety in a slot, original first. Their art shares one picture.
export const varieties = (slot: Slot) => bases.filter((b) => innates[b] && catalogue[b].slot === slot);
export const families: Record<
  Stat,
  { side: Side; weights: Record<"blade" | "wand" | "shield", number> }
> = {
  Dexterity: { side: "Prefix", weights: { blade: 0, wand: 0, shield: 0 } },
  Ward: { side: "Suffix", weights: { blade: 0, wand: 0, shield: 0 } },
  Dodge: { side: "Suffix", weights: { blade: 0, wand: 0, shield: 0 } },
  Might: { side: "Prefix", weights: { blade: 5, wand: 1, shield: 2 } },
  Focus: { side: "Prefix", weights: { blade: 1, wand: 5, shield: 2 } },
  Life: { side: "Prefix", weights: { blade: 2, wand: 2, shield: 5 } },
  Haste: { side: "Suffix", weights: { blade: 5, wand: 3, shield: 1 } },
  Mana: { side: "Suffix", weights: { blade: 1, wand: 5, shield: 2 } },
  Ember: { side: "Prefix", weights: { blade: 3, wand: 3, shield: 1 } },
  Resolve: { side: "Suffix", weights: { blade: 1, wand: 2, shield: 4 } },
  Precision: { side: "Suffix", weights: { blade: 4, wand: 2, shield: 1 } },
  FireRes: { side: "Suffix", weights: { blade: 0, wand: 0, shield: 2 } },
  ColdRes: { side: "Suffix", weights: { blade: 0, wand: 0, shield: 2 } },
  LightningRes: { side: "Suffix", weights: { blade: 0, wand: 0, shield: 2 } },
  Guard: { side: "Suffix", weights: { blade: 2, wand: 0, shield: 5 } },
};
const bands = [
  { tier: 10, level: 1, required: 1, min: 1, max: 5, weight: 100 },
  { tier: 9, level: 3, required: 3, min: 6, max: 8, weight: 45 },
  { tier: 8, level: 6, required: 5, min: 9, max: 12, weight: 22 },
  { tier: 1, level: 82, required: 82, min: 83, max: 100, weight: 2 },
  { tier: 2, level: 65, required: 65, min: 63, max: 82, weight: 3 },
  { tier: 3, level: 49, required: 49, min: 47, max: 62, weight: 4 },
  { tier: 4, level: 35, required: 35, min: 35, max: 46, weight: 5 },
  { tier: 5, level: 24, required: 24, min: 25, max: 34, weight: 6 },
  { tier: 6, level: 16, required: 16, min: 18, max: 24, weight: 7 },
  { tier: 7, level: 10, required: 10, min: 13, max: 17, weight: 8 },
];
export function bestTier(it: Item) {
  return Math.min(
    ...bands
      .filter((b) => b.level <= (it.level ?? catalogue[it.base].level))
      .map((b) => b.tier),
  );
}
export function band(m: Mod) {
  const row = bands.find((b) => b.tier === (m.tier ?? 10));
  if (!row) throw Error("Unknown tier");
  return row;
}
// New families keep their own weights and share the same tier ladder.
export type ArmorStyle = "Plate" | "Chain" | "Leather" | "Cloth";
export const armorStyle: Partial<Record<Base, ArmorStyle>> = {
  "Greathelm": "Plate",
  "Quilted coat": "Plate",
  "Gauntlets": "Plate",
  "Sabatons": "Plate",
  "Steel cuirass": "Plate",
  "Iron coif": "Chain",
  "Runebound mail": "Chain",
  "Mail mitts": "Chain",
  "Linked greaves": "Chain",
  "Hauberk": "Chain",
  "Silk cowl": "Cloth",
  "Linen robe": "Cloth",
  "Handwraps": "Cloth",
  "Slippers": "Cloth",
  "Astral robe": "Cloth",
  "Mistweave garb": "Cloth",
  "Hunter hood": "Leather",
  "Leather jerkin": "Leather",
  "Hide gloves": "Leather",
  "Trail boots": "Leather",
  "Forest jerkin": "Leather",
  "Brigand vest": "Leather",
};
export function bodyDefense(base: Base): "Guard" | "Dodge" | "Ward" {
  if (armorStyle[base] === "Cloth") return "Ward";
  if (armorStyle[base] === "Leather") return "Dodge";
  return "Guard";
}
const hybrid = { Life: 5, FireRes: 2, ColdRes: 2, LightningRes: 2 };
const profiles = {
  "Runebound mail": { ...hybrid, Might: 4, Focus: 4, Guard: 4, Ward: 4 },
  "Brigand vest": { ...hybrid, Might: 4, Dexterity: 4, Guard: 4, Dodge: 4 },
  "Mistweave garb": { ...hybrid, Focus: 4, Dexterity: 4, Ward: 4, Dodge: 4 },
  book: {
    Focus: 6,
    Life: 3,
    Mana: 5,
    Ember: 2,
    Ward: 6,
    Resolve: 3,
    Haste: 2,
    FireRes: 2,
    ColdRes: 2,
    LightningRes: 2,
  },
  axe: {
    Might: 5,
    Focus: 5,
    Life: 2,
    Ember: 4,
    Haste: 3,
    Precision: 3,
    Guard: 3,
    Ward: 3,
  },
  bow: {
    Dexterity: 6,
    Life: 2,
    Ember: 3,
    Might: 1,
    Haste: 5,
    Precision: 5,
    Dodge: 3,
    Resolve: 1,
  },
  quiver: {
    Dexterity: 5,
    Life: 4,
    Ember: 3,
    Haste: 4,
    Precision: 4,
    Dodge: 4,
    ColdRes: 2,
    FireRes: 2,
    LightningRes: 2,
  },
  dagger: {
    Dexterity: 5,
    Might: 4,
    Life: 2,
    Ember: 3,
    Precision: 6,
    Haste: 5,
    Dodge: 3,
    Guard: 2,
  },
  staff: {
    Focus: 4,
    Dexterity: 4,
    Mana: 3,
    Life: 2,
    Ember: 2,
    Haste: 4,
    Precision: 3,
    Ward: 4,
    Dodge: 4,
  },
  Ward: {
    Focus: 5,
    Dexterity: 2,
    Mana: 4,
    Life: 5,
    Ward: 6,
    Resolve: 3,
    FireRes: 2,
    ColdRes: 2,
    LightningRes: 2,
  },
  Dodge: {
    Dexterity: 5,
    Might: 3,
    Life: 5,
    Ember: 1,
    Dodge: 6,
    Haste: 2,
    FireRes: 2,
    ColdRes: 2,
    LightningRes: 2,
  },
} satisfies Record<string, Partial<Record<Stat, number>>>;
function profileFor(base: Base): Partial<Record<Stat, number>> | undefined {
  const slot = catalogue[base].slot;
  if (armorStyle[base]) {
    if (armorStyle[base] === "Chain") return profiles["Runebound mail"];
    if (
      base === "Runebound mail" ||
      base === "Brigand vest" ||
      base === "Mistweave garb"
    )
      return profiles[base];
    const key = bodyDefense(base);
    if (key !== "Guard") return profiles[key];
  }
  if (
    slot === "book" ||
    slot === "axe" ||
    slot === "bow" ||
    slot === "quiver" ||
    slot === "dagger" ||
    slot === "staff"
  )
    return profiles[slot];
}
export function pool(item: Item, rarity: "magic" | "rare" = "magic") {
  const base = catalogue[item.base],
    level = item.level ?? base.level;
  if (!Number.isInteger(level) || level < base.level)
    throw Error("Invalid item level");
  const profile = profileFor(item.base);
  return stats.flatMap((stat) => {
    const { side, weights } = families[stat];
    const group =
      base.slot === "blade" || base.slot === "wand" || base.slot === "shield"
        ? base.slot
        : null;
    const affinity = profile
      ? profile[stat]
      : stat === "Dexterity"
        ? ["gloves", "boots", "ring", "amulet", "belt"].includes(base.slot)
          ? 3
          : 0
        : stat === "Dodge"
          ? base.slot === "boots"
            ? 5
            : 0
          : stat === "Ward"
            ? base.slot === "gloves"
              ? 5
              : 0
            : group
              ? weights[group]
              : ["ring", "amulet"].includes(base.slot)
                ? 3
                : ["gloves", "boots"].includes(base.slot)
                  ? weights.blade
                  : weights.shield;
    if (!affinity || item.mods.some((m) => m.stat === stat)) return [];
    const count = item.mods.filter(
      (m) => families[m.stat].side === side,
    ).length;
    if (count >= (rarity === "magic" ? 1 : 3)) return [];
    return bands
      .filter((b) => b.level <= level)
      .map((b) => ({ ...b, stat, weight: b.weight * affinity }));
  });
}
export function draw(
  item: Item,
  random: () => number,
  rarity: "magic" | "rare" = "magic",
  side?: Side,
): Mod {
  const options = pool(item, rarity).filter(
    (o) => !side || families[o.stat].side === side,
  );
  let target = random() * options.reduce((s, o) => s + o.weight, 0);
  for (const o of options) {
    target -= o.weight;
    if (target < 0)
      return {
        stat: o.stat,
        tier: o.tier,
        value: o.min + Math.floor(random() * (o.max - o.min + 1)),
      };
  }
  throw Error("No eligible modifier");
}

// Keep existing base keys for save files, recipe pools and contracts.
// Only introductory item-level 1 gear belongs to the Worn set.
const worn: Partial<Record<Base, string>> = {
  "Cinder blade": "Worn Blade",
  "Yew wand": "Worn Wand",
  "Ash buckler": "Worn Buckler",
  "Iron coif": "Worn Coif",
  "Quilted coat": "Worn Cuirass",
  "Hide gloves": "Worn Gloves",
  "Trail boots": "Worn Boots",
  "Braided belt": "Worn Belt",
  "Copper ring": "Worn Ring",
  "Greathelm": "Worn Greathelm",
  "Gauntlets": "Worn Gauntlets",
  "Sabatons": "Worn Sabatons",
  "Mail mitts": "Worn Mail Mitts",
  "Linked greaves": "Worn Linked Greaves",
  "Silk cowl": "Worn Silk Cowl",
  "Handwraps": "Worn Handwraps",
  "Slippers": "Worn Slippers",
  "Hunter hood": "Worn Hunter Hood",
  "Glass pendant": "Worn Pendant",
  "Ash spellbook": "Worn Spellbook",
  "Spirit battle axe": "Worn Spirit Axe",
  "Elm bow": "Worn Bow",
  "Hide quiver": "Worn Quiver",
  "Iron dagger": "Worn Dagger",
  "Oak war staff": "Worn War Staff",
  "Linen robe": "Worn Robe",
  "Leather jerkin": "Worn Jerkin",
  "Runebound mail": "Worn Rune Mail",
  "Brigand vest": "Worn Vest",
  "Mistweave garb": "Worn Mist Garb",
  "Studded girdle": "Worn Girdle",
  "Runner sash": "Worn Sash",
  "Ember cord": "Worn Ember Cord",
  "Garnet ring": "Worn Garnet Ring",
  "Iron band": "Worn Iron Band",
  "Falcon ring": "Worn Falcon Ring",
  "Bone talisman": "Worn Bone Talisman",
  "Cinder locket": "Worn Cinder Locket",
  "Wolf tooth": "Worn Wolf Tooth",
};
export const starters = bases.filter((base) => catalogue[base].level === 1);
type Identity = Pick<Item, "base" | "level" | "make">;
export function isWorn(it: Identity) {
  return (it.level ?? catalogue[it.base].level) === 1 && !!worn[it.base];
}
export function baseName(it: Identity) {
  return isWorn(it) ? worn[it.base]! : it.base === "Quilted coat" ? "Cuirass" : it.base;
}
export function itemName(it: Identity & Pick<Item, "unique">) {
  return (
    it.unique ?? (it.make === undefined ? baseName(it) : foundation(it).name)
  );
}

// A make is rolled once on discovery and never consumes an explicit affix.
export const grades = ["Hearth", "Ironwood", "Thorn", "Oath", "Ember", "Crown"];
export const gradeAt = (level: number) =>
  [4, 12, 22, 32, 42, 52].filter((min) => level >= min).length;
export function foundation(it: Identity) {
  const d = catalogue[it.base],
    slot = d.slot;
  const grade = it.make === undefined ? 0 : gradeAt(it.level ?? 1);
  const high = d.power - 3;
  const hand = [
    "blade",
    "axe",
    "staff",
    "bow",
    "wand",
    "quiver",
    "dagger",
    "book",
    "shield",
  ].includes(slot);
  const defense: "Guard" | "Dodge" | "Ward" | null =
    armorStyle[it.base] ? bodyDefense(it.base) : slot === "shield" ? "Guard" : slot === "book" ? "Ward" : null;
  const variant = it.make ?? 0;
  const rating =
    (slot === "shield"
      ? d.power
      : slot === "body" || slot === "book"
        ? high
        : 0) +
    (defense
      ? Math.floor(
          grade * (slot === "body" ? 1.6 : 0.85) +
            (variant === 1 && grade ? 1 : 0),
        )
      : 0);
  const damage =
    hand && !defense
      ? high + grade * (slot === "axe" || slot === "staff" ? 3 : 2)
      : 0;
  const amount = Math.ceil(grade / 2);
  const implicit: Mod | undefined =
    grade && variant < 2
      ? {
          stat:
            variant === 0
              ? hand
                ? "Ember"
                : slot === "body"
                  ? "Haste"
                  : "Life"
              : hand
                ? "Precision"
                : slot === "body"
                  ? "Precision"
                  : slot === "ring"
                    ? "LightningRes"
                    : slot === "amulet"
                      ? "FireRes"
                      : "ColdRes",
          value: amount,
        }
      : undefined;
  const nature = innates[it.base];
  const innate: Mod | undefined = nature && { stat: nature, value: innateValue[nature]! };
  const quantity = grade && variant === 2 ? grade + 2 : 0;
  const find = grade && variant === 3 ? grade * 2 + 3 : 0;
  const name = grade
    ? grades[grade - 1] +
      " " +
      ["Vanguard", "Watch", "Scout", "Seeker"][variant] +
      " " +
      baseName(it)
    : baseName(it);
  return {
    name,
    grade,
    damage,
    defense,
    rating,
    style: armorStyle[it.base],
    implicit,
    innate,
    quantity,
    find,
  };
}
