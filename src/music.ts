import { audio, soundOn } from "./sound.ts";

// Every loop shares one key, one tempo and one 16-bar round, so layers come and go on a common
// clock. See tools/score.py, which composes and performs all of it.
const PAD = 0.25;
export const round = (16 * 4 * 60) / 76;
const files = {
  passage: new URL("./audio/passage.m4a", import.meta.url).href,
  hearth: new URL("./audio/hearth.m4a", import.meta.url).href,
  road: new URL("./audio/road.m4a", import.meta.url).href,
  den: new URL("./audio/den.m4a", import.meta.url).href,
  mane: new URL("./audio/mane.m4a", import.meta.url).href,
  fallen: new URL("./audio/fallen.m4a", import.meta.url).href,
  triumph: new URL("./audio/triumph.m4a", import.meta.url).href,
};
type Piece = keyof typeof files;
type Layer = "passage" | "hearth" | "road" | "den" | "mane";
export type Scene = "crossing" | "workshop" | "approach" | "road" | "elite" | "boss" | "frenzy" | "grave";
/** How loud each layer plays, and what to have ready for whatever comes next. */
export const scenes: Record<Scene, { mix: Partial<Record<Layer, number>>; next: Piece[] }> = {
  crossing: { mix: { passage: 1 }, next: ["hearth"] },
  workshop: { mix: { hearth: 1 }, next: ["road", "fallen"] },
  // The workshop on the eve of a boss or Elite.
  approach: { mix: { hearth: 1 }, next: ["road", "den", "mane", "fallen", "triumph"] },
  road: { mix: { road: 1 }, next: ["hearth", "fallen"] },
  elite: { mix: { road: 1, den: 0.55 }, next: ["hearth", "fallen"] },
  boss: { mix: { road: 0.95, den: 0.9 }, next: ["mane", "hearth", "fallen", "triumph"] },
  frenzy: { mix: { road: 0.95, den: 0.95, mane: 0.9 }, next: ["hearth", "fallen", "triumph"] },
  grave: { mix: {}, next: ["fallen", "passage"] },
};
const rounds = (p: Piece) => (p === "hearth" ? 2 : 1);

const key = "artificer-music", levels = ["Full", "Soft", "Off"] as const;
let level = 0;
try {
  level = Math.max(0, levels.indexOf(localStorage.getItem(key) as (typeof levels)[number]));
} catch {
  // Private windows can refuse storage. The choice still works for this visit.
}
export const musicLevel = () => levels[level];
const loudness = () => [0.45, 0.2, 0][level];

const buffers = new Map<Piece, Promise<AudioBuffer | undefined>>();
const playing = new Map<Layer, { source: AudioBufferSourceNode; gain: GainNode }>();
let scene: Scene | undefined, bus: GainNode | undefined, epoch = 0, hush = 0, waiting = 0;

async function load(ctx: AudioContext, name: Piece) {
  try {
    const url = files[name];
    let data: ArrayBuffer;
    if (url.startsWith("data:")) {
      const raw = atob(url.slice(url.indexOf(",") + 1));
      data = Uint8Array.from(raw, (c) => c.charCodeAt(0)).buffer;
    } else {
      const reply = await fetch(url);
      if (!reply.ok) throw new Error(url);
      data = await reply.arrayBuffer();
    }
    // Decoding at the recorded rate takes a third less memory than the phone's own 48 kHz.
    return await new OfflineAudioContext(2, 1, 32000).decodeAudioData(data).catch(() => ctx.decodeAudioData(data.slice(0)));
  } catch {
    // The game plays on without this layer, and asks for it again next time.
    buffers.delete(name);
  }
}
const fetchPiece = (ctx: AudioContext, name: Piece) => {
  if (!buffers.has(name)) buffers.set(name, load(ctx, name));
  return buffers.get(name)!;
};
function fade(node: GainNode, to: number, now: number, secs: number) {
  node.gain.cancelScheduledValues(now);
  node.gain.setTargetAtTime(to, now, secs / 3);
}
/** Bring the mix in line with the current scene. Safe to call as often as you like. */
export function tune() {
  const ctx = audio();
  if (!ctx || !soundOn() || !scene) return;
  if (!bus) {
    bus = ctx.createGain();
    bus.gain.value = loudness();
    bus.connect(ctx.destination);
    epoch = ctx.currentTime;
  }
  if (levels[level] === "Off") return;
  const { mix, next } = scenes[scene], now = ctx.currentTime;
  if (now < hush) {
    // Let a farewell or a victory finish before the fire is heard again.
    clearTimeout(waiting);
    waiting = setTimeout(tune, (hush - now) * 1000 + 30) as unknown as number;
  } else
    for (const name of Object.keys(mix) as Layer[]) {
      const target = mix[name]!, live = playing.get(name);
      if (live) {
        fade(live.gain, target, now, 0.9);
        continue;
      }
      void fetchPiece(ctx, name).then((buffer) => {
        if (!buffer || playing.has(name) || scene === undefined || scenes[scene].mix[name] === undefined || ctx.currentTime < hush || levels[level] === "Off") return;
        const source = ctx.createBufferSource(), gain = ctx.createGain(), at = ctx.currentTime + 0.03;
        source.buffer = buffer;
        source.loop = true;
        source.loopStart = PAD;
        source.loopEnd = PAD + rounds(name) * round;
        gain.gain.value = 0;
        source.connect(gain);
        gain.connect(bus!);
        source.start(at, PAD + ((at - epoch) % (rounds(name) * round)));
        fade(gain, scenes[scene].mix[name]!, at, name === "hearth" || name === "passage" ? 2.4 : 0.35);
        playing.set(name, { source, gain });
      });
    }
  for (const [name, { source, gain }] of playing)
    if (mix[name] === undefined) {
      fade(gain, 0, now, 1.1);
      source.stop(now + 2);
      playing.delete(name);
    }
  for (const name of next) void fetchPiece(ctx, name);
  // Phones have little memory to spare, so let go of music that is far away.
  for (const name of buffers.keys()) if (!(name in mix) && !next.includes(name)) buffers.delete(name);
}
export function setScene(to: Scene) {
  if (scene === to) return;
  scene = to;
  tune();
}
/** Play a short piece on its own, with everything else silent beneath it. */
export function sting(name: "fallen" | "triumph") {
  const ctx = audio();
  if (!ctx || !bus || !soundOn() || levels[level] === "Off" || ctx.state !== "running") return;
  const now = ctx.currentTime;
  hush = now + (name === "fallen" ? 9 : 7.5);
  for (const { source, gain } of playing.values()) {
    fade(gain, 0, now, 0.5);
    source.stop(now + 1.2);
  }
  playing.clear();
  clearTimeout(waiting);
  waiting = setTimeout(tune, (hush - now) * 1000 + 30) as unknown as number;
  void fetchPiece(ctx, name).then((buffer) => {
    if (!buffer || ctx.currentTime > now + 1.5) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(bus!);
    source.start();
  });
}
export function cycleMusic() {
  level = (level + 1) % levels.length;
  try {
    localStorage.setItem(key, levels[level]);
  } catch {
    // Keep the choice for this visit only.
  }
  const ctx = audio();
  if (ctx && bus) fade(bus, loudness(), ctx.currentTime, 0.4);
  if (levels[level] === "Off") {
    for (const { source } of playing.values()) source.stop(ctx!.currentTime + 0.6);
    playing.clear();
    buffers.clear();
  } else tune();
}
/** What is sounding now, for tests. */
export const nowPlaying = () => ({ scene, layers: [...playing.keys()], ready: [...buffers.keys()] });
