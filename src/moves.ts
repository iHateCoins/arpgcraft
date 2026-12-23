import type { ClassName, skillNames } from "./characters.ts";

// Every champion is a small puppet: body, cape and two jointed parts cut from the original art
// by tools/rigs.py. A move is two poses. The body coils into `ready` before the blow, snaps to
// `hit` on contact, then settles. Angles are degrees, clockwise, and distances are art pixels.
type Skill = (typeof skillNames)[number];
export type Joint = { turn: number; x: number; y: number };
export type Pose = { lean: number; squash: number; x: number; y: number; turn: number; a: Joint; b: Joint; draw: number };
type Sketch = { lean?: number; squash?: number; x?: number; y?: number; turn?: number; a?: [number, number?, number?]; b?: [number, number?, number?]; draw?: number };
export type Move = { ready: Pose; hit: Pose; ghost: boolean };
const joint = ([turn, x = 0, y = 0]: [number, number?, number?] = [0]): Joint => ({ turn, x, y });
const pose = (s: Sketch): Pose => ({ lean: s.lean ?? 0, squash: s.squash ?? 0, x: s.x ?? 0, y: s.y ?? 0, turn: s.turn ?? 0, a: joint(s.a), b: joint(s.b), draw: s.draw ?? 0 });
const move = (ready: Sketch, hit: Sketch, ghost = false): Move => ({ ready: pose(ready), hit: pose(hit), ghost });
export const rest = pose({});

/** Row in the parts sheet and the two joints. Knight: sword, shield. Rogue: near and far dagger. */
export const rigs: Record<ClassName, { row: number; a: [number, number]; b: [number, number]; under?: "a" | "b"; limb?: { from: [number, number]; to: [number, number]; width: number; colors: [string, string, string] } }> = {
  Knight: { row: 0, a: [106, 64], b: [106, 64], limb: { from: [98, 50], to: [127, 67], width: 8, colors: ["#1a1214", "#5f6f80", "#93a3b2"] } },
  Sorcerer: { row: 1, a: [141, 77], b: [0, 0] },
  Ranger: { row: 2, a: [62, 58], b: [101, 58] },
  Rogue: { row: 3, a: [121, 64], b: [67, 44], under: "a" },
  Battlemage: { row: 4, a: [108, 92], b: [0, 0] },
  Monk: { row: 5, a: [106, 46], b: [70, 66], under: "a", limb: { from: [100, 46], to: [112, 46], width: 11, colors: ["#2a160f", "#b5733f", "#dd9d62"] } },
};

// Two or three beats per skill, played in turn so a long fight never loops one swing.
export const moves: Record<Skill, Move[]> = {
  Cleave: [
    move({ lean: -10, x: -8, turn: -4, a: [-96, -4, -8], b: [0, 6] }, { lean: 20, x: 44, turn: 5, a: [34, 6, 4], b: [0, -12] }),
    move({ lean: 4, x: -4, squash: 0.06, a: [58, -4, 6], b: [0, 4] }, { lean: 12, x: 42, turn: -3, a: [-58, 8, -6], b: [0, -8] }),
  ],
  "Ash arc": [
    move({ lean: -8, x: -6, squash: 0.08, a: [72, -10, 10] }, { lean: 14, x: 40, y: -5, turn: -5, a: [-74, 10, -8], b: [0, -10, 4] }),
    move({ lean: -14, x: -8, a: [-118, -8, -10] }, { lean: 24, x: 46, turn: 6, a: [46, 8, 6], b: [0, -12] }),
  ],
  "Shield bash": [
    move({ lean: -8, x: -12, squash: 0.08, a: [22, -8, 4], b: [-6, -10, 2] }, { lean: 22, x: 56, turn: 4, a: [30, -14, 6], b: [7, 25, -2] }),
    move({ lean: -10, x: -10, squash: 0.05, b: [0, -8, 12] }, { lean: 14, x: 52, y: -6, turn: -4, a: [24, -10, 6], b: [-12, 22, -16] }),
  ],
  Starfall: [
    move({ lean: -9, squash: 0.03, a: [-13, -6, 3] }, { lean: 6, y: -5, squash: -0.05, a: [7, 4, -24] }),
    move({ lean: -5, squash: 0.05, a: [9, 0, 6] }, { lean: 9, a: [24, 12, -14] }),
  ],
  "Coal storm": [
    move({ lean: -12, a: [-26, -10, -8] }, { lean: 15, x: 6, a: [38, 16, -8] }),
    move({ lean: -7, squash: 0.05, a: [-8, -2, 5] }, { lean: 5, y: -4, squash: -0.04, a: [12, 5, -22] }),
  ],
  "Spirit call": [
    move({ lean: -6, a: [16, -8, 2] }, { lean: 8, y: -3, a: [-18, 12, -15] }),
    move({ lean: -8, a: [-20, -4, -4] }, { lean: 11, x: 4, a: [26, 14, -11] }),
  ],
  "Rune cleave": [
    move({ lean: -17, x: -10, turn: -6, a: [-88, -14, -26] }, { lean: 26, x: 40, turn: 7, squash: 0.05, a: [66, 12, 6] }),
    move({ lean: -9, x: -8, turn: -3, a: [-54, -18, -4] }, { lean: 20, x: 46, turn: 3, a: [38, 18, -4] }),
  ],
  "Ember sweep": [
    move({ lean: 5, x: -8, squash: 0.09, a: [96, -16, 2] }, { lean: 7, x: 42, y: -6, turn: -6, a: [-34, 16, -14] }),
    move({ lean: -13, x: -8, turn: -4, a: [-72, -16, -14] }, { lean: 22, x: 42, turn: 5, a: [54, 16, 2] }),
  ],
  "Piercing shot": [
    move({ lean: -5, turn: -1, draw: 1 }, { lean: 5, x: -4, a: [-6, -5, -1], draw: -1 }),
  ],
  "Flame volley": [
    move({ lean: -7, turn: -9, draw: 1 }, { lean: 3, x: -5, turn: -5, a: [-10, -6, -3], draw: -1 }),
    move({ lean: -3, turn: 2, squash: 0.06, draw: 1 }, { lean: 6, x: -4, squash: 0.04, a: [-6, -5, -1], draw: -1 }),
  ],
  "Twin strike": [
    move({ lean: -7, x: -4, a: [-62, -4, -2], b: [22] }, { lean: 20, x: 42, turn: 5, a: [14, 8, 2], b: [34, 0, 2] }),
    move({ lean: -10, x: -4, turn: -3, a: [16], b: [38, -5, -2] }, { lean: 24, x: 48, turn: 6, a: [38, -4, 4], b: [-112, 16, 6] }),
    move({ lean: -12, x: -8, squash: 0.06, a: [-78, -4, -6], b: [-140, 6, -4] }, { lean: 25, x: 50, turn: 6, a: [6, 10, 2], b: [-84, 18, 8] }),
  ],
  "Shadow step": [
    move({ lean: -12, x: -14, squash: 0.13, a: [18, -4, 2], b: [18] }, { lean: 26, x: 104, turn: 4, a: [-30, 10, -2], b: [-104, 16, 4] }, true),
    move({ lean: -8, x: -12, squash: 0.15, a: [-52, 0, -4], b: [30] }, { lean: 20, x: 98, y: -8, turn: 7, a: [28, 8, 6], b: [26, 0, 0] }, true),
  ],
  "Storm palm": [
    move({ lean: -11, x: -8, squash: 0.05, a: [-10, -20, 4], b: [6, -4, 2] }, { lean: 22, x: 40, turn: 4, a: [4, 17, 0], b: [-8, -8, 2] }),
    move({ lean: -7, x: -5, a: [44, -14, 6], b: [4] }, { lean: 16, x: 36, y: -4, turn: -3, a: [-30, 9, -3], b: [10, -4] }),
  ],
  "Sun wheel": [
    move({ lean: -6, x: -5, a: [30, -10, 6], b: [-100, 14, -8] }, { lean: 14, x: 34, turn: 3, a: [16, 2, 6], b: [170, 24, -10] }),
    move({ lean: -9, x: -6, a: [-26, -8, 0], b: [58, 4, -6] }, { lean: 18, x: 38, turn: 5, a: [28, -4, 8], b: [-24, 34, -8] }),
  ],
};
/** After a won fight each class salutes in its own way. */
export const triumph: Record<ClassName, Pose> = {
  Knight: pose({ y: -2, squash: -0.03, a: [-74, 2, -20], b: [0, -6, 6] }),
  Sorcerer: pose({ squash: -0.03, a: [0, 0, -22] }),
  Ranger: pose({ lean: -3, turn: -5, a: [14, 6, 12], draw: -1 }),
  Rogue: pose({ lean: -6, a: [-96, 0, -8], b: [40] }),
  Battlemage: pose({ lean: -5, squash: -0.03, a: [-46, -4, -30] }),
  Monk: pose({ lean: -3, squash: 0.02, a: [-32, -24, -2], b: [-83, 12, -14] }),
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixJoint = (a: Joint, b: Joint, t: number): Joint => ({ turn: mix(a.turn, b.turn, t), x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) });
export const blend = (a: Pose, b: Pose, t: number): Pose => ({
  lean: mix(a.lean, b.lean, t), squash: mix(a.squash, b.squash, t), x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), turn: mix(a.turn, b.turn, t),
  a: mixJoint(a.a, b.a, t), b: mixJoint(a.b, b.b, t), draw: mix(a.draw, b.draw, t),
});
const out = (n: number) => 1 - (1 - Math.min(1, Math.max(0, n))) ** 3;
const soft = (n: number) => { const t = Math.min(1, Math.max(0, n)); return t * t * (3 - 2 * t); };
/** The pose `since` ms after contact, or while coiling by `ready` for the next blow. */
export function act(now: Move, next: Move, ready: number, since: number, length: number): Pose {
  const coil = blend(rest, next.ready, soft(ready));
  if (since < 0 || since >= length) return coil;
  const t = since / length;
  if (t < 0.2) return blend(now.ready, now.hit, 0.45 + 0.55 * out(t / 0.2));
  if (t < 0.42) return now.hit;
  // Flow from the blow straight into the next wind-up.
  return blend(now.hit, coil, soft((t - 0.42) / 0.58));
}
