import { stats, type Mod } from "./items.ts";

// The keys also occur in saved gear, outstanding orders and historical rolls.
type Stat = Mod["stat"];
export const affixes: Record<Stat, { name: string; effect: string }> = {
  Might: {
    name: "Strength",
    effect: "Increases melee damage and helps meet blade and shield requirements.",
  },
  Focus: {
    name: "Intelligence",
    effect: "Increases spell damage and helps meet wand requirements.",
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
    effect: "Helps spellcasters sustain spells. Starfall also gains damage from mana.",
  },
  Guard: {
    name: "Armour",
    effect: "Improves defense and increases Shield Bash damage.",
  },
  Ember: {
    name: "Fire Damage",
    effect: "Adds fire damage to attacks and spells. Ash Arc, Coal Storm and Cinders amplify it.",
  },
  Resolve: {
    name: "Life Recovery",
    effect: "Helps all builds recover during combat. Only the first 10 points count toward sustain.",
  },
  Precision: {
    name: "Critical Strike Rating",
    effect: "Increases average damage from critical strikes. Keen increases this bonus.",
  },
};

export const speedPercent = 5;

export function bonus({ stat, value }: Mod) {
  const name = affixes[stat].name;
  if (stat === "Haste") return value * speedPercent + "% increased " + name;
  if (stat === "Ember") return "Adds " + value + " Fire Damage";
  return "+" + value + " to " + name;
}

export function rollRange(stat: Stat, min: number, max: number) {
  return stat === "Haste"
    ? min * speedPercent + "–" + max * speedPercent + "%"
    : min + "–" + max;
}

// Translate old craft records on display without rewriting their saved text.
export function historyText(event: string) {
  return event.replace(/\b(\w+) \+(\d+) T(\d+)\b/g, (original, key, value, tier) => {
    const stat = stats.find((s) => s === key);
    return stat ? bonus({ stat, value: Number(value) }) + " T" + tier : original;
  });
}
