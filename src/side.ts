import { activeZone, duel } from "./campaign.ts";
import { skills, type ClassName } from "./characters.ts";
import { role, type Workshop } from "./run.ts";

const heroes: Record<ClassName, number> = {
  Knight: 0, Sorcerer: 1, Ranger: 2, Rogue: 3, Battlemage: 4, Monk: 5,
};
// Each row contains three enemy groups followed by the regional boss.
const foes = [
  [6,16,17,7], [18,19,8,9], [10,20,21,11],
  [22,23,12,13], [24,25,14,15], [26,27,28,29],
];
export function sprite(kind: ClassName) {
  return `<span class="sprite strike art${heroes[kind]}" aria-hidden="true"></span>`;
}
export function creature(region: number, index: number, classic = false) {
  const alpha = region === 0 && index === 8 && !classic;
  const id = alpha ? 30 : foes[region][Math.floor(index / 3)];
  return `<span aria-hidden="true" class="wolf art${id}"></span>`;
}
// Keep all three slots visible while enemies approach their melee positions.
export function enemyLeft(pack: number, rank: number, x: number) {
  const distance = Math.max(0, x - 16 - rank * 13);
  if (pack === 3) return 37 + 18 * rank + Math.min(6, distance * .17);
  if (pack === 2) return 36 + 23 * rank + Math.min(14, distance * .38);
  return 39 + distance * .51;
}
const skillColors: Record<keyof typeof skills, string> = {
  Cleave: "#ffe1a3", "Ash arc": "#ff9851", Starfall: "#a5dfff",
  "Coal storm": "#ff723a", "Shield bash": "#ffdb79", "Spirit call": "#82ffdf",
  "Rune cleave": "#d5a1ff", "Ember sweep": "#ffb052", "Piercing shot": "#e7ffc4",
  "Flame volley": "#ff9844", "Twin strike": "#c9ff85", "Shadow step": "#c59aff",
  "Storm palm": "#7adfff", "Sun wheel": "#ffde60",
};
export function battlefield(w: Workshop) {
  const z = activeZone(w);
  const skill = w.hero!.skill;
  const color = skillColors[skill];
  const pack = Array.from(
    { length: z.pack },
    (_, i) =>
      `<div hidden class="beast ${z.boss || z.route==="Elite" || duel(z) ? "boss" : ""}" style="--rank:${i}"><small></small>${creature(z.region, z.index, z.classic || (z.region===0 && z.index===8 && !duel(z)))}<i class="skill-impact" aria-hidden="true"></i></div>`,
  ).join("");
  return `<div data-skill="${skill}" style="--skill:${color}" class="battle region${z.region} pack${z.pack}"><div class="vista"></div><div class="fighter">${sprite(role(w.hero!))}</div>${pack}<span class="projectiles" data-skill="${w.hero!.skill}" aria-hidden="true" style="color:${color}"></span><i id="hit"></i><i id="hurt"></i></div>`;
}
