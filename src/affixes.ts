import type { Mod } from "./items.ts";

// The keys also occur in saved gear.
type Stat = Mod["stat"];
export const affixes: Record<Stat, { name: string }> = {
  Dexterity: { name: "Dexterity" },
  Ward: { name: "Ward" },
  Dodge: { name: "Dodge Rating" },
  FireRes: { name: "Fire Resistance" },
  ColdRes: { name: "Cold Resistance" },
  LightningRes: { name: "Lightning Resistance" },
  Might: { name: "Strength" },
  Focus: { name: "Intelligence" },
  Life: { name: "Maximum Life" },
  Haste: { name: "Attack and Cast Speed" },
  Mana: { name: "Maximum Mana" },
  Guard: { name: "Armour" },
  Ember: { name: "Fire Damage" },
  Resolve: { name: "Life Recovery" },
  Precision: { name: "Critical Strike Rating" },
};

export const speedPercent = 5;

export const resistValue = (n: number) => Math.min(45, n * 3);
export function bonus({ stat, value }: Mod) {
  const name = affixes[stat].name;
  if (stat.endsWith("Res")) return "+" + resistValue(value) + "% to " + name;
  if (stat === "Haste") return value * speedPercent + "% increased " + name;
  if (stat === "Ember") return "Adds " + value + " Fire Damage";
  return "+" + value + " to " + name;
}
