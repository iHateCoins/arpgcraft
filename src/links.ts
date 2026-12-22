import { classes, skills, type Build } from "./characters.ts";
import type { Hero } from "./run.ts";
import { profile } from "./run.ts";
import { bleedRatio } from "./combat.ts";
type Skill = Build["skill"];
type Support = Build["links"][number];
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
    Aegis: "+8 maximum Ward, applied after Ward scaling. Ward returns during fights.",
    Mending: "+1 life recovered every 2s, even without recovery on gear.",
    Surety: "+1 damage per hit. Accuracy reaches 100%.",
    Drive: "+18% hit damage. Strength on gear contributes 50% more to primary damage.",
    Depth: "+18% hit damage. The first 15 Maximum Mana on gear grant 0.6 extra life each, up to +9.",
    Cinders: "+18% hit damage and +1 base damage per Fire Damage on gear. " +
      (skill === "Spirit call" ? "Hits now burn." : "The skill already burns. Only the strongest burn deals damage."),
    Rend: "Hits cause bleeding. Each hit adds 10% of its damage per second for up to 3s, stacking to three. Plating never stops it.",
    Rime: "+8% hit damage. Hits chill for 2.5s. Chilled enemies attack 17% slower, bosses 8%.",
    Sunder: "+15% hit damage. Hits strip two plates instead of one.",
    Tempo: "12.5% more attacks or casts per second after equipment bonuses.",
    Keen: "+18 percentage points to critical chance, up to 80%. Critical hits deal double damage.",
    Bulwark: "+12 maximum life. Increases " + defenses + " from equipment by 45%" +
      (spec.hands.some(hand => hand === "shield") ? ", excluding the shield’s base Armour." : "."),
  };
  return {
    job,
    weapon: spec.weapons,
    primary: spec.primary.map((k) => names[k]).join(" and "),
    effect: effects[support],
  };
}
const bleedPer = (links: readonly Support[], hit: number) =>
  links.includes("Rend") ? Math.max(1, Math.round(hit * bleedRatio)) : 0;
export function supportChanges(h: Hero, omit?: Support) {
  const v = profile(h)!,
    base = profile({
      ...h,
      links: omit ? h.links.filter((s) => s !== omit) : [],
    })!;
  const rows = [
    ["Hit", base.attack, v.attack],
    ["Bleed / s per hit", bleedPer(omit ? h.links.filter((s) => s !== omit) : [], base.attack), bleedPer(h.links, v.attack)],
    ["Direct DPS", base.dps.toFixed(1), v.dps.toFixed(1)],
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
      +(base.dodge * 100).toFixed(2) + "%",
      +(v.dodge * 100).toFixed(2) + "%",
    ],
    [
      "Physical reduction",
      +(100 * (1 - base.reduction)).toFixed(2) + "%",
      +(100 * (1 - v.reduction)).toFixed(2) + "%",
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
