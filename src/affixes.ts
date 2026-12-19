import { stats, type Mod } from "./items.ts";

// The keys also occur in saved gear, outstanding orders and historical rolls.
type Stat = Mod["stat"];
export const affixes: Record<Stat, { name: string; effect: string }> = {
  Dexterity: {
    name: "Dexterity",
    effect: "Increases damage for Rangers, Rogues and Monks.",
  },
  Ward: {
    name: "Ward",
    effect: "Absorbs incoming damage. Body armor scales with attribute match.",
  },
  Dodge: {
    name: "Dodge Rating",
    effect:
      "Helps avoid incoming damage. Body armor scales with attribute match.",
  },
  FireRes: {
    name: "Fire Resistance",
    effect: "Reduces fire damage in encounters, up to 75%.",
  },
  ColdRes: {
    name: "Cold Resistance",
    effect: "Reduces cold damage in encounters, up to 75%.",
  },
  LightningRes: {
    name: "Lightning Resistance",
    effect: "Reduces lightning damage in encounters, up to 75%.",
  },
  Might: {
    name: "Strength",
    effect: "Increases damage for Knights, Battlemages and Rogues.",
  },
  Focus: {
    name: "Intelligence",
    effect: "Increases damage for Sorcerers, Battlemages and Monks.",
  },
  Life: {
    name: "Maximum Life",
    effect: "Improves survivability. Spirit Call also gains damage from life.",
  },
  Haste: {
    name: "Attack and Cast Speed",
    effect: "Makes attacks and spells faster. Tempo increases this bonus.",
  },
  Mana: {
    name: "Maximum Mana",
    effect:
      "Helps spellcasters sustain spells. Starfall also gains damage from mana.",
  },
  Guard: {
    name: "Armour",
    effect: "Reduces incoming damage and increases Shield Bash damage.",
  },
  Ember: {
    name: "Fire Damage",
    effect:
      "Adds fire damage to attacks and spells. Ash Arc, Coal Storm and Cinders amplify it.",
  },
  Resolve: {
    name: "Life Recovery",
    effect:
      "Helps all builds recover during combat. Only the first 10 points count toward sustain.",
  },
  Precision: {
    name: "Critical Strike Rating",
    effect:
      "Increases average damage from critical strikes. Keen increases this bonus.",
  },
};

export const speedPercent = 5;

export const resistValue = (n: number) => Math.min(45, n * 3);
export function bonus(mod: Mod) {
  return effectiveBonus(mod, 1);
}
export function effectiveBonus({ stat, value }: Mod, scale: number) {
  const effective = (n: number) => Number((n * scale).toFixed(2));
  const name = affixes[stat].name;
  if (stat.endsWith("Res"))
    return "+" + effective(resistValue(value)) + "% to " + name;
  if (stat === "Haste")
    return effective(value * speedPercent) + "% increased " + name;
  if (stat === "Ember") return "Adds " + effective(value) + " Fire Damage";
  return "+" + effective(value) + " to " + name;
}

export function rollRange(stat: Stat, min: number, max: number) {
  if (stat.endsWith("Res"))
    return resistValue(min) + "–" + resistValue(max) + "%";
  return stat === "Haste"
    ? min * speedPercent + "–" + max * speedPercent + "%"
    : min + "–" + max;
}

// Translate old craft records on display without rewriting their saved text.
export function historyText(event: string) {
  return event.replace(
    /\b(\w+) \+(\d+) T(\d+)\b/g,
    (original, key, value, tier) => {
      const stat = stats.find((s) => s === key);
      return stat
        ? bonus({ stat, value: Number(value) }) + " T" + tier
        : original;
    },
  );
}
