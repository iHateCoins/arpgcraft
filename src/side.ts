import { activeZone } from "./campaign.ts";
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
export const heroArt = (kind: ClassName) => heroes[kind];
export function creatureArt(region: number, index: number, classic = false) {
  if (region === 0 && !classic && index === 4) return 30;
  if (region === 0 && !classic && index === 6) return 16;
  return foes[region][Math.floor(index / 3)];
}
export function sprite(kind: ClassName) {
  return `<span class="sprite strike art${heroes[kind]}" aria-hidden="true"></span>`;
}
export function creature(region: number, index: number, classic = false) {
  return `<span aria-hidden="true" class="wolf art${creatureArt(region, index, classic)}"></span>`;
}
export type Pose = { lean: number; squash: number; dx: number; dy: number; turn: number };
const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const ease = (n: number) => 1 - (1 - clamp(n)) ** 3;

/** Where a fighter stands in the swing. `ready` builds before the blow and `since` counts ms after it. */
export function swing(ready: number, since: number, length: number, reach: number): Pose {
  const p: Pose = { lean: 0, squash: 0, dx: 0, dy: 0, turn: 0 };
  if (since >= 0 && since < length) {
    const t = since / length;
    // Out fast, a short hold at full stretch, then a slower return.
    const out = t < 0.16 ? ease(t / 0.16) : t < 0.34 ? 1 : 1 - ease((t - 0.34) / 0.66);
    p.lean = 22 * out;
    p.dx = reach * out;
    p.dy = -5 * Math.sin(Math.PI * clamp(t / 0.34));
    p.squash = -0.05 * out;
    p.turn = 0.07 * out;
  } else if (ready > 0) {
    const r = ready * ready;
    p.lean = -13 * r;
    p.dx = -reach * 0.16 * r;
    p.squash = 0.07 * r;
    p.turn = -0.05 * r;
  }
  return p;
}
/** Screen position of each rank as a share of the stage, with the front rank nearest the viewer. */
export function place(pack: number, rank: number, x: number) {
  const away = clamp((x - 16 - rank * 13) / 32);
  const home = pack === 3 ? [0.56, 0.74, 0.89][rank] : pack === 2 ? [0.59, 0.83][rank] : 0.69;
  return { x: home + away * 0.5, y: 0.885 - rank * 0.045, away };
}

export const skillColors: Record<keyof typeof skills, string> = {
  Cleave: "#ffe1a3", "Ash arc": "#ff9851", Starfall: "#a5dfff",
  "Coal storm": "#ff723a", "Shield bash": "#ffdb79", "Spirit call": "#82ffdf",
  "Rune cleave": "#d5a1ff", "Ember sweep": "#ffb052", "Piercing shot": "#e7ffc4",
  "Flame volley": "#ff9844", "Twin strike": "#c9ff85", "Shadow step": "#c59aff",
  "Storm palm": "#7adfff", "Sun wheel": "#ffde60",
};
/** The stage paints itself. Labels and boss moments sit above the canvas. */
export function battlefield(w: Workshop, title: string) {
  const z = activeZone(w);
  return `<div class="battle region${z.region}"><canvas role="img" aria-label="${w.hero!.name} fights ${z.enemy}"></canvas><div class="stage-title">${title}</div></div>`;
}
