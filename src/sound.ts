// Short synthesized effects. No audio files, and nothing plays before the first tap.
export type Cue =
  | "tap"
  | "craft"
  | "rare"
  | "refuse"
  | "hit"
  | "crit"
  | "hurt"
  | "drop"
  | "haul"
  | "arrival"
  | "ignite"
  | "fell"
  | "reveal";
type Voice = {
  at?: number; // seconds after the cue starts
  from: number; // Hz
  to?: number;
  length: number;
  gain: number;
  shape?: OscillatorType;
};
type Burst = { at?: number; length: number; gain: number; tone: number };
export const cues: Record<
  Cue,
  { voices?: Voice[]; noise?: Burst[]; gap: number }
> = {
  // A fingertip on wood.
  tap: {
    voices: [{ from: 330, to: 190, length: 0.045, gain: 0.045 }],
    noise: [{ length: 0.018, gain: 0.03, tone: 1200 }],
    gap: 50,
  },
  // Hammer on an anvil, brighter for rare results.
  craft: {
    voices: [
      { from: 1250, length: 0.45, gain: 0.16 },
      { from: 2890, length: 0.28, gain: 0.07 },
      { from: 180, to: 70, length: 0.12, gain: 0.3 },
    ],
    noise: [{ length: 0.04, gain: 0.2, tone: 3500 }],
    gap: 60,
  },
  rare: {
    voices: [
      { from: 1250, length: 0.6, gain: 0.15 },
      { from: 180, to: 70, length: 0.14, gain: 0.3 },
      { at: 0.12, from: 784, length: 0.5, gain: 0.12, shape: "triangle" },
      { at: 0.22, from: 1175, length: 0.7, gain: 0.12, shape: "triangle" },
    ],
    noise: [{ length: 0.05, gain: 0.22, tone: 3500 }],
    gap: 60,
  },
  refuse: {
    voices: [{ from: 150, to: 95, length: 0.14, gain: 0.2, shape: "triangle" }],
    gap: 120,
  },
  // Fast builds land many hits a second, so these stay quiet and spaced out.
  hit: {
    voices: [{ from: 210, to: 80, length: 0.08, gain: 0.13 }],
    noise: [{ length: 0.05, gain: 0.09, tone: 1800 }],
    gap: 110,
  },
  crit: {
    voices: [
      { from: 320, to: 75, length: 0.16, gain: 0.26 },
      { from: 1760, to: 1320, length: 0.14, gain: 0.07, shape: "triangle" },
    ],
    noise: [{ length: 0.09, gain: 0.2, tone: 2600 }],
    gap: 140,
  },
  hurt: {
    voices: [{ from: 115, to: 48, length: 0.13, gain: 0.24 }],
    noise: [{ length: 0.06, gain: 0.07, tone: 500 }],
    gap: 200,
  },
  drop: {
    voices: [
      { from: 1568, length: 0.12, gain: 0.07, shape: "triangle" },
      { at: 0.05, from: 2093, length: 0.16, gain: 0.06, shape: "triangle" },
    ],
    gap: 180,
  },
  haul: {
    voices: [
      { from: 523, length: 0.35, gain: 0.12, shape: "triangle" },
      { at: 0.1, from: 659, length: 0.35, gain: 0.12, shape: "triangle" },
      { at: 0.2, from: 784, length: 0.6, gain: 0.13, shape: "triangle" },
    ],
    gap: 300,
  },
  // A low horn and a distant drum before a boss or Elite.
  arrival: {
    voices: [
      { from: 98, to: 92, length: 1.3, gain: 0.2, shape: "sawtooth" },
      { at: 0.05, from: 147, to: 139, length: 1.2, gain: 0.09, shape: "sawtooth" },
      { from: 70, to: 38, length: 0.5, gain: 0.32 },
      { at: 0.55, from: 70, to: 38, length: 0.5, gain: 0.26 },
    ],
    noise: [{ length: 0.1, gain: 0.08, tone: 240 }],
    gap: 800,
  },
  ignite: {
    voices: [{ from: 90, to: 260, length: 0.6, gain: 0.14, shape: "sawtooth" }],
    noise: [{ length: 0.8, gain: 0.24, tone: 900 }, { at: 0.12, length: 0.6, gain: 0.14, tone: 2600 }],
    gap: 600,
  },
  fell: {
    voices: [
      { from: 120, to: 30, length: 1.1, gain: 0.36 },
      { at: 0.35, from: 294, length: 1, gain: 0.1, shape: "triangle" },
      { at: 0.35, from: 440, length: 1.1, gain: 0.09, shape: "triangle" },
    ],
    noise: [{ length: 0.3, gain: 0.26, tone: 420 }],
    gap: 800,
  },
  reveal: {
    voices: [
      { from: 659, length: 0.5, gain: 0.1, shape: "triangle" },
      { at: 0.12, from: 988, length: 0.6, gain: 0.1, shape: "triangle" },
      { at: 0.24, from: 1319, length: 0.9, gain: 0.11, shape: "triangle" },
      { at: 0.36, from: 1976, length: 1.1, gain: 0.05 },
    ],
    gap: 500,
  },
};
// Schedule one cue on any audio graph, live or offline.
export function render(ctx: BaseAudioContext, out: AudioNode, cue: Cue, start: number) {
  const fade = (gain: number, at: number, length: number) => {
    const node = ctx.createGain();
    node.gain.setValueAtTime(0.0001, at);
    node.gain.exponentialRampToValueAtTime(gain, at + 0.004);
    node.gain.exponentialRampToValueAtTime(0.0001, at + length);
    node.connect(out);
    return node;
  };
  for (const v of cues[cue].voices ?? []) {
    const at = start + (v.at ?? 0),
      osc = ctx.createOscillator();
    osc.type = v.shape ?? "sine";
    osc.frequency.setValueAtTime(v.from, at);
    if (v.to) osc.frequency.exponentialRampToValueAtTime(v.to, at + v.length);
    osc.connect(fade(v.gain, at, v.length));
    osc.start(at);
    osc.stop(at + v.length + 0.02);
  }
  for (const n of cues[cue].noise ?? []) {
    const at = start + (n.at ?? 0);
    const size = Math.ceil(ctx.sampleRate * n.length);
    const buffer = ctx.createBuffer(1, size, ctx.sampleRate),
      data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    source.buffer = buffer;
    filter.type = "bandpass";
    filter.frequency.value = n.tone;
    source.connect(filter);
    filter.connect(fade(n.gain, at, n.length));
    source.start(at);
  }
}

const key = "artificer-sound";
let ctx: AudioContext | undefined,
  out: GainNode | undefined;
let enabled = true;
try {
  enabled = localStorage.getItem(key) !== "off";
} catch {
  // Private windows can refuse storage. Sound still works for this visit.
}
const last: Partial<Record<Cue, number>> = {};
export const soundOn = () => enabled;
export const audio = () => ctx;
/** Fall silent while the game is out of sight. */
export function rest(away: boolean) {
  if (!ctx) return;
  if (away) void ctx.suspend().catch(() => {});
  else wake();
}
// Call from a tap. Phones only allow audio that begins with one.
export function wake() {
  if (!enabled) return;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      out = ctx.createGain();
      out.gain.value = 0.85;
      out.connect(ctx.destination);
    }
    if (ctx.state !== "running") void ctx.resume().catch(() => {});
  } catch {
    // No audio support. The game stays silent.
  }
}
export function toggleSound() {
  enabled = !enabled;
  try {
    localStorage.setItem(key, enabled ? "on" : "off");
  } catch {
    // Keep the choice for this visit only.
  }
  if (enabled) wake();
  else void ctx?.suspend().catch(() => {});
}
export function play(cue: Cue, now = performance.now()) {
  if (!enabled || !ctx || !out || ctx.state !== "running") return false;
  if (now - (last[cue] ?? -Infinity) < cues[cue].gap) return false;
  last[cue] = now;
  render(ctx, out, cue, ctx.currentTime);
  return true;
}
