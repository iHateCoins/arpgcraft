import { classes, skills, type Buyer } from "./characters.ts";
import type { Hero } from "./run.ts";
import { profile } from "./run.ts";
type Skill = Buyer["skill"];
type Support = Buyer["links"][number];
const names = {
  Might: "Strength",
  Focus: "Intelligence",
  Dexterity: "Dexterity",
  Guard: "Armour",
  Ward: "Ward",
  Dodge: "Dodge Rating",
} as const;
export function description(skill: Skill, support: Support) {
  const job = skills[skill].role,
    spec = classes[job];
  const defenses = spec.defenses.map((k) => names[k]).join(" and ");
  const effects = {
    Aegis: "Begin each zone with 8 additional Ward.",
    Mending: "Recover 1 extra life every 2 seconds.",
    Surety: "Gain 1 damage per hit and 100% accuracy.",
    Drive:
      "Adds 18% damage and makes Strength contribute 50% more to your hit.",
    Depth: "Adds 18% damage. Mana adds extra life through sustain.",
    Cinders: "Adds 18% damage, strengthens Fire Damage and ignites targets.",
    Tempo: "12.5% more attacks or casts per second after gear bonuses.",
    Keen: "Raises the chance to deal double damage. Critical Strike Rating raises both accuracy and critical chance.",
    Bulwark: "Adds 12 life and boosts your " + defenses + " by 45%.",
  };
  return {
    job,
    weapon: spec.weapons,
    primary: spec.primary.map((k) => names[k]).join(" and "),
    effect: effects[support],
  };
}
export function supportChanges(h: Hero, omit?: Support) {
  const v = profile(h)!,
    base = profile({
      ...h,
      links: omit ? h.links.filter((s) => s !== omit) : [],
    })!;
  const rows = [
    ["Hit", base.attack, v.attack],
    ["Life", base.hp, v.hp],
    ["Ward", base.ward, v.ward],
    ["Recovery / 2s", base.regen, v.regen],
    [
      "Accuracy",
      Math.round(base.accuracy * 100) + "%",
      Math.round(v.accuracy * 100) + "%",
    ],
    [
      "Dodge",
      Math.round(base.dodge * 100) + "%",
      Math.round(v.dodge * 100) + "%",
    ],
    [
      "Guard",
      Math.round(100 * (1 - base.reduction)) + "%",
      Math.round(100 * (1 - v.reduction)) + "%",
    ],
    [
      "Hit interval",
      (base.interval / 10).toFixed(3) + "s",
      (v.interval / 10).toFixed(3) + "s",
    ],
    [
      "Crit chance",
      Math.round(100 * base.crit) + "%",
      Math.round(100 * v.crit) + "%",
    ],
  ] as const;
  return rows.filter(([, a, b]) => a !== b);
}
