import { beat, type Encounter } from "./combat.ts";
import { activeZone, plates as fullPlates } from "./campaign.ts";
import { skills } from "./characters.ts";
import { act, blend, moves, rest, rigs, triumph, type Pose as Puppet } from "./moves.ts";
import { profile, role, type Workshop } from "./run.ts";
import { creatureArt, heroArt, place, skillColors, swing, type Pose } from "./side.ts";

// The stage draws a fight. It reads the simulation after every tick and never writes to it.
// Each fighter is one still image. Bending its rows at the art's own resolution gives it weight
// and keeps the pixels crisp. Extra poses can replace the bend later without touching the rest.

const images = new Map<string, HTMLImageElement>();
// The style sheet already knows where each picture lives, also in the single-file copy.
function picture(name: string) {
  let img = images.get(name);
  if (!img) {
    const probe = document.createElement("div");
    probe.hidden = true;
    probe.innerHTML = name === "Rigs" ? `<i class="puppets"></i>` : name.startsWith("bg") ? `<div class="region${name.slice(2)}"><i class="vista"></i></div>` : `<i class="sprite art${name}"></i>`;
    document.body.append(probe);
    const found = getComputedStyle(probe.querySelector("i")!).backgroundImage.match(/url\("?(.*?)"?\)/);
    probe.remove();
    img = new Image();
    if (found) img.src = found[1];
    images.set(name, img);
  }
  return img;
}
type Enemy = Encounter["enemies"][number];
type Skill = keyof typeof skills;
const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const ease = (n: number) => 1 - (1 - clamp(n)) ** 3;

type Actor = {
  key: number; art: string; foe: boolean; boss: boolean; rank: number;
  x: number; y: number; tx: number; ty: number; away: number; size: number;
  hp: number; max: number; shown: number; plates: number;
  ready: number; struck: number; hurt: number; heavy: boolean; died: number; phase: number;
  burn: boolean; toxic: boolean; blood: boolean; chill: boolean; stun: boolean; blaze: boolean;
  lit: number;
};
type Mote = { x: number; y: number; vx: number; vy: number; g: number; born: number; life: number; size: number; color: string; glow: boolean };
type Note = { key: number; total: number; crit: boolean; x: number; y: number; vx: number; born: number; text: string; size: number; color: string };
type Effect = { skill: Skill; x: number; y: number; r: number; born: number; second: boolean };
const kinds = { physical: "#ff8f7d", fire: "#ffa24d", cold: "#9be2ff", lightning: "#d9b8ff" } as const;
const airs = [["#ffb35c", 1], ["#ff9d4a", 1], ["#b9ffd0", -1], ["#cfe3ff", -1], ["#ff8a3c", 1], ["#e3b8ff", 1]] as const;

export class Stage {
  private ctx: CanvasRenderingContext2D;
  private pad = document.createElement("canvas");
  private actors: Actor[] = [];
  private motes: Mote[] = [];
  private notes: Note[] = [];
  private effects: Effect[] = [];
  private shots: { shot: Encounter["shots"][number]; x: number }[] = [];
  private clock = 0;
  private last = 0;
  private hold = 0;
  private shake = 0;
  private push = 0;
  private dim = 0;
  private W = 0;
  private H = 0;
  private seen = { swings: -1, taken: 0, ward: 0, dodged: 0, riposte: 0, crit: 0, healed: 0 };
  private skill: Skill;
  private region: number;
  private boss: boolean;
  private calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private wardAt = -9999;
  private interval = 10;
  private ended = "";
  private endedAt = 0;
  private job: ReturnType<typeof role>;
  private beat = 0;
  private trail: { x: number; y: number; art: HTMLCanvasElement; born: number; scale: number; turn: number }[] = [];
  private doll = document.createElement("canvas");
  constructor(private canvas: HTMLCanvasElement, w: Workshop) {
    this.ctx = canvas.getContext("2d")!;
    const z = activeZone(w);
    this.skill = w.hero!.skill;
    this.region = z.region;
    this.job = role(w.hero!);
    picture("Rigs");
    this.boss = !!(z.boss || z.elite);
    picture("bg" + z.region);
    const v = profile(w.hero!)!;
    this.interval = v.interval;
    const hero = this.actor(-1, String(heroArt(role(w.hero!))), false, v.hp);
    hero.x = -0.2;
    hero.tx = 0.23;
    hero.y = hero.ty = 0.9;
    this.actors.push(hero);
    this.sync(w);
    requestAnimationFrame(this.frame);
  }
  private actor(key: number, art: string, foe: boolean, max: number): Actor {
    return { key, art, foe, boss: false, rank: 0, x: 1.2, y: 0.88, tx: 0, ty: 0.88, away: 1, size: 0.4, hp: max, max, shown: 1, plates: 0,
      ready: 0, struck: -9999, hurt: -9999, heavy: false, died: 0, phase: 0, burn: false, toxic: false, blood: false, chill: false, stun: false, blaze: false, lit: -9999 };
  }
  /** Read the fight after the simulation moves. */
  sync(w: Workshop) {
    const f = w.fight;
    if (!f) return;
    const a = f.arena, log = a.log, z = activeZone(w), hero = this.actors[0], now = this.clock;
    const art = String(creatureArt(z.region, z.index, z.classic));
    const crit = a.criticalAt > this.seen.crit;
    this.seen.crit = a.criticalAt;
    // Enemies that left the simulation fall here.
    for (const m of this.actors) if (m.foe && !m.died && !a.enemies.some((e) => e.id === m.key)) this.fell(m, m.hp, crit);
    a.enemies.forEach((e: Enemy, i) => {
      let m = this.actors.find((x) => x.key === e.id && x.foe && !x.died);
      const spot = place(z.pack, Math.min(i, z.pack - 1), e.x);
      if (!m) {
        m = this.actor(e.id, art, true, z.hp);
        m.x = spot.x + 0.12;
        m.hp = e.hp;
        m.boss = this.boss;
        m.shown = e.hp / z.hp;
        this.actors.push(m);
      }
      m.rank = i;
      m.tx = spot.x;
      m.ty = spot.y;
      m.away = spot.away;
      m.size = this.boss ? 0.52 : z.pack === 3 ? 0.31 : z.pack === 2 ? 0.35 : 0.42;
      if (e.hp < m.hp) {
        const direct = e.impact !== undefined && f.elapsed - e.impact <= 1;
        this.struck(m, m.hp - e.hp, direct, direct && crit, i > 0, e);
      }
      m.hp = e.hp;
      if (m.plates && !e.plates) this.shards(m);
      m.plates = e.plates ?? 0;
      m.burn = e.ailment > 0 && !["Twin strike", "Shadow step"].includes(this.skill);
      m.toxic = e.ailment > 0 && !m.burn;
      m.blood = !!e.bleeding;
      m.chill = !!e.chill;
      m.stun = e.stun > 0;
      m.blaze = z.trait === "mane" && e.hp * 2 <= z.hp;
      const phase = (beat(f.turn, e) + i * 6) % 20;
      if (phase < m.phase && e.x <= 44 && !e.stun) m.struck = now;
      m.phase = phase;
      m.ready = e.x <= 44 && !e.stun ? clamp((phase - 12) / 8) : 0;
    });
    // Champion
    const swings = log.hits + log.misses;
    if (this.seen.swings >= 0 && swings > this.seen.swings) {
      hero.struck = now;
      this.beat++;
    }
    this.seen.swings = swings;
    const target = a.enemies[0];
    hero.ready = target && target.x <= 46 ? clamp(1 - (a.next - f.elapsed) / Math.min(5, this.interval * 0.5)) : 0;
    const top = this.head(hero);
    if (f.taken > this.seen.taken) {
      const n = f.taken - this.seen.taken;
      hero.hurt = now;
      hero.heavy = n > hero.max * 0.12;
      if (hero.heavy) this.jolt(7);
      this.note(top.x, top.y, "−" + n, hero.heavy ? 25 : 19, kinds[log.last], -1);
      this.burst(hero.x, hero.y - 0.2, kinds[log.last], hero.heavy ? 12 : 6, -1);
    }
    if (log.absorbed > this.seen.ward) {
      this.wardAt = now;
      this.burst(hero.x + 0.12, hero.y - 0.22, "#9fdcff", 5, 1);
    }
    if (log.dodged > this.seen.dodged) this.note(top.x, top.y, "Dodge", 17, "#d5efc4", -1);
    if (log.riposte > this.seen.riposte) {
      this.jolt(10);
      if (target) this.burst(place(z.pack, 0, target.x).x, 0.68, "#8effd2", 22, 1);
      hero.struck = now;
    }
    Object.assign(this.seen, { taken: f.taken, ward: log.absorbed, dodged: log.dodged, riposte: log.riposte });
    hero.hp = f.hp;
    hero.burn = a.wounded.fire > 0;
    hero.blood = a.wounded.physical > 0;
    this.shots = a.shots.map((shot) => this.shots.find((s) => s.shot === shot) ?? { shot, x: 0 });
  }
  /** Play the last moment. The outcome is already decided and saved. */
  finish(won: boolean) {
    this.ended = won ? "won" : "lost";
    this.endedAt = this.clock;
    this.shots = [];
    if (won) for (const m of this.actors) { if (m.foe && !m.died) this.fell(m, m.hp, true); }
    else { this.actors[0].died = this.clock; this.jolt(9); }
  }
  private fell(m: Actor, n: number, heavy: boolean) {
    this.struck(m, n, true, heavy, false);
    m.hp = 0;
    m.died = this.clock;
    this.jolt(m.boss ? 14 : 4);
    if (!this.calm) this.hold = m.boss ? 170 : 40;
    const lift = m.size * 0.55;
    for (let i = 0; i < (m.boss ? 90 : 26); i++)
      this.mote(m.x + (Math.random() - 0.5) * m.size * 0.8, m.y - Math.random() * lift, (Math.random() - 0.4) * 0.12, -0.05 - Math.random() * 0.2, -0.05, 500 + Math.random() * 800, 2 + Math.random() * 3, i % 3 ? "#ffb868" : "#fff0c9", true);
  }
  private struck(m: Actor, n: number, direct: boolean, crit: boolean, second: boolean, e?: Enemy) {
    const top = this.head(m);
    if (!direct) {
      this.note(top.x + 0.03, top.y + 0.05, String(n), 14, e?.bleeding && !e.ailment ? "#ff8478" : m.toxic ? "#b6f56a" : "#ffb15e", 0.4);
      return;
    }
    m.hurt = this.clock;
    m.heavy = crit;
    // A fast build lands several blows a second. Space the flashes and add up its numbers.
    if (this.clock - m.lit > 230) m.lit = this.clock;
    this.effects.push({ skill: this.skill, x: m.x - m.size * 0.2, y: m.y - m.size * 0.28, r: Math.min(0.2, m.size * (crit ? 0.5 : 0.42)), born: this.clock, second });
    const recent = this.notes.find((o) => o.key === m.key && o.total && this.clock - o.born < 260);
    if (recent) {
      recent.total += n;
      recent.crit ||= crit;
      recent.text = recent.total + (recent.crit ? "!" : "");
      if (recent.crit) { recent.size = Math.max(recent.size, second ? 19 : 27); recent.color = "#ffd95e"; }
    } else this.note(top.x, top.y, String(n) + (crit ? "!" : ""), second ? (crit ? 19 : 16) : crit ? 27 : 20, crit ? "#ffd95e" : "#fff6e4", 0.6, m.key, n, crit);
    this.burst(m.x - m.size * 0.15, m.y - m.size * 0.28, skillColors[this.skill], crit ? 15 : 6, 1);
    if (crit && this.interval > 4) {
      this.jolt(5);
      this.push = 1;
      if (!this.calm) this.hold = Math.max(this.hold, 45);
    } else if (crit) this.jolt(2);
  }
  private shards(m: Actor) {
    this.burst(m.x, m.y - m.size * 0.3, "#d3e4ec", 18, 0);
    this.note(m.x, m.y - m.size * 0.7, "Plating broken", 14, "#d3e4ec", 0.2);
  }
  private head = (m: Actor) => ({ x: m.x, y: m.y - m.size * (m.foe ? (m.boss ? 0.62 : 0.6) : 0.86) });
  private jolt(n: number) { if (!this.calm) this.shake = Math.max(this.shake, n); }
  private note(x: number, y: number, text: string, size: number, color: string, side: number, key = -2, total = 0, crit = false) {
    if (this.notes.length > 11) this.notes.shift();
    // Lift older numbers out of the way of a new one.
    for (const o of this.notes) if (Math.abs(o.x - x) < 0.17 && this.clock - o.born < 500) o.y -= (size * 0.62) / (this.H || 400);
    this.notes.push({ key, total, crit, x: x + (Math.random() - 0.5) * 0.05, y, vx: side * (0.03 + Math.random() * 0.05), born: this.clock, text, size, color });
  }
  private burst(x: number, y: number, color: string, n: number, side: number) {
    if (this.calm) return;
    for (let i = 0; i < n; i++)
      this.mote(x, y, side * Math.random() * 0.5 + (Math.random() - 0.5) * 0.5, (Math.random() - 0.7) * 0.6, 1.3, 180 + Math.random() * 280, 1.5 + Math.random() * 2.5, i % 3 ? color : "#fffbe9", true);
  }
  private mote(x: number, y: number, vx: number, vy: number, g: number, life: number, size: number, color: string, glow: boolean) {
    if (this.motes.length > 260) this.motes.shift();
    this.motes.push({ x, y, vx, vy, g, born: this.clock, life, size, color, glow });
  }
  private frame = (now: number) => {
    if (!this.canvas.isConnected) return;
    requestAnimationFrame(this.frame);
    const dt = Math.min(50, now - (this.last || now));
    this.last = now;
    this.advance(dt);
  };
  /** Move the picture on by some milliseconds. Tests film the stage through this. */
  advance(dt: number) {
    if (this.hold > 0) { this.hold -= dt; dt *= 0.08; }
    this.clock += dt;
    this.shake *= Math.exp(-dt / 70);
    this.push *= Math.exp(-dt / 130);
    this.dim += ((this.ended ? 1 : 0) - this.dim) * clamp(dt / 400);
    for (const m of this.actors) {
      const k = 1 - Math.exp(-dt / (m.foe ? 95 : 150));
      m.x += (m.tx - m.x) * k;
      m.y += (m.ty - m.y) * k;
      m.shown += (m.hp / m.max - m.shown) * (1 - Math.exp(-dt / 130));
    }
    for (const s of this.shots) s.x += (Math.min(100, s.shot.x + 7) - s.x) * (1 - Math.exp(-dt / 55));
    const t = dt / 1000;
    for (const p of this.motes) { p.x += p.vx * t; p.y += p.vy * t; p.vy += p.g * t; }
    this.motes = this.motes.filter((p) => this.clock - p.born < p.life);
    this.notes = this.notes.filter((p) => this.clock - p.born < 850);
    this.effects = this.effects.filter((p) => this.clock - p.born < 260);
    this.actors = this.actors.filter((m) => !m.died || !m.foe || this.clock - m.died < (m.boss ? 1500 : 620));
    if (!this.calm) this.air(dt);
    this.draw();
  }
  private air(dt: number) {
    const [color, way] = airs[this.region];
    if (Math.random() < dt / 170) this.mote(Math.random(), way > 0 ? 0.95 : 0.1 + Math.random() * 0.3, 0.02 + Math.random() * 0.03, -0.05 * way - Math.random() * 0.03 * way, 0, 3500, 1 + Math.random() * 1.6, color, true);
    for (const m of this.actors) {
      if (m.died) continue;
      const at = () => [m.x + (Math.random() - 0.5) * m.size * 0.6, m.y - Math.random() * m.size * 0.5] as const;
      if ((m.burn || m.blaze) && Math.random() < dt / (m.blaze ? 28 : 65)) { const [x, y] = at(); this.mote(x, y - (m.blaze ? m.size * 0.1 : 0), -0.02, -0.16 - Math.random() * 0.14, -0.1, 420 + Math.random() * 300, 2 + Math.random() * 3, Math.random() < 0.5 ? "#ff7a22" : "#ffc04a", true); }
      if (m.toxic && Math.random() < dt / 95) { const [x, y] = at(); this.mote(x, y, 0, -0.08, 0, 600, 2 + Math.random() * 2.5, "#9eea4c", false); }
      if (m.blood && Math.random() < dt / 110) { const [x, y] = at(); this.mote(x, y, 0, 0.03, 0.8, 380, 2 + Math.random() * 1.6, "#d8291f", false); }
      if (m.chill && Math.random() < dt / 120) { const [x, y] = at(); this.mote(x, y, 0.01, 0.05, 0.02, 800, 1.5 + Math.random() * 2, "#cdf2ff", true); }
    }
  }
  private draw() {
    const { canvas, ctx } = this, ratio = Math.min(2, devicePixelRatio || 1);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W) return;
    if (canvas.width !== Math.round(W * ratio) || canvas.height !== Math.round(H * ratio)) {
      canvas.width = Math.round(W * ratio);
      canvas.height = Math.round(H * ratio);
    }
    this.W = W;
    this.H = H;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = "#0c0a10";
    ctx.fillRect(0, 0, W, H);
    const s = this.clock / 1000, jx = this.shake * Math.sin(this.clock * 0.09), jy = this.shake * 0.6 * Math.cos(this.clock * 0.117);
    const zoom = 1 + 0.018 * this.push + 0.05 * this.dim * (this.boss ? 1 : 0.4);
    ctx.save();
    ctx.translate(W / 2 + jx, H * 0.7 + jy);
    ctx.scale(zoom, zoom);
    ctx.translate(-W / 2, -H * 0.7);
    this.backdrop(s);
    for (const m of [...this.actors].filter((a) => a.foe).sort((a, b) => b.rank - a.rank)) this.fighter(m, s);
    this.fighter(this.actors[0], s);
    this.flying();
    for (const e of this.effects) this.effect(e);
    this.sparks();
    ctx.restore();
    // A dark edge holds the eye on the fight.
    const edge = ctx.createRadialGradient(W / 2, H * 0.62, H * 0.3, W / 2, H * 0.55, H * 0.86);
    edge.addColorStop(0, "transparent");
    edge.addColorStop(1, `rgba(7,5,10,${0.74 + 0.2 * this.dim})`);
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, W, H);
    for (const m of this.actors) if (m.foe && !m.boss && !m.died) this.bar(m);
    this.numbers();
  }
  private backdrop(s: number) {
    const { ctx, W, H } = this, img = picture("bg" + this.region);
    if (!img.complete || !img.naturalWidth) return;
    const side = Math.max(W, H) * 1.05, sway = this.calm ? 0 : Math.sin(s * 0.22) * W * 0.012;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, (W - side) / 2 + sway, H - side + side * 0.02, side, side);
    // Mist drifts between the scenery and the fighters.
    for (let i = 0; i < 3; i++) {
      const x = ((s * (0.012 + i * 0.006) + i * 0.41) % 1.6 - 0.3) * W, y = H * (0.66 + i * 0.07);
      const fog = ctx.createRadialGradient(0, 0, 0, 0, 0, W * 0.42);
      fog.addColorStop(0, "rgba(196,204,226,.11)");
      fog.addColorStop(1, "rgba(196,204,226,0)");
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.24);
      ctx.fillStyle = fog;
      ctx.fillRect(-W / 2, -W / 2, W, W);
      ctx.restore();
    }
  }
  private pose(m: Actor, s: number): Pose {
    const since = this.clock - m.struck, hurt = this.clock - m.hurt;
    const length = m.foe ? (m.boss ? 520 : 430) : clamp(this.interval * 92, 150, 440);
    const p = swing(this.calm ? 0 : m.ready, this.calm ? -1 : since, length, (m.boss ? 0.13 : 0.1) * this.W);
    if (this.calm) return p;
    const idle = Math.sin(s * (m.foe ? 3.4 : 2.5) + m.key * 1.7);
    p.lean += idle * 1.6;
    p.squash += idle * 0.014;
    // Enemies bound in, champions stride in.
    const walk = m.foe ? m.away : clamp((m.tx - m.x) * 5);
    if (walk > 0.05 && !m.died) {
      p.dy -= Math.abs(Math.sin(s * 9 + m.key)) * 9 * Math.min(1, walk * 2);
      p.turn += Math.sin(s * 9 + m.key) * 0.05 * Math.min(1, walk * 2);
    }
    if (hurt < 260) {
      const h = (1 - hurt / 260) ** 2 * (m.heavy ? 1.6 : 0.8);
      p.dx -= h * 9;
      p.lean -= h * 11;
      p.squash += h * 0.04;
    }
    if (m.stun) p.lean = Math.sin(s * 7) * 5 - 5;
    return p;
  }
  private fighter(m: Actor, s: number) {
    if (!m.foe) return this.champion(m, s);
    const img = picture(m.art), { ctx, W, H } = this;
    if (!img.complete || !img.naturalWidth) return;
    const w = img.naturalWidth, h = img.naturalHeight, room = 34, p = this.pose(m, s), facing = m.foe ? -1 : 1;
    const fallen = m.died ? clamp((this.clock - m.died) / (m.boss ? 1400 : m.foe ? 560 : 900)) : 0;
    const pad = this.pad;
    pad.width = w + room * 2;
    pad.height = h + room;
    const c = pad.getContext("2d")!;
    c.imageSmoothingEnabled = false;
    const height = h * (1 - p.squash);
    // Bend from the ankles up, one art pixel at a time.
    for (let row = 0; row < height; row++) {
      const up = 1 - row / height;
      const wave = this.calm ? 0 : Math.sin(row * 0.09 - s * 4 + m.key) * 0.9 * up;
      const shift = Math.round((p.lean * up ** 1.5 + wave) * facing);
      c.drawImage(img, 0, Math.floor(row / (1 - p.squash)), w, 1, room + shift, pad.height - Math.floor(height) + row, w, 1);
    }
    const flash = this.clock - (m.foe ? m.lit : m.hurt);
    const wash = (color: string, amount: number) => { c.globalCompositeOperation = "source-atop"; c.globalAlpha = amount; c.fillStyle = color; c.fillRect(0, 0, pad.width, pad.height); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; };
    if (m.chill) wash("#8fdcff", 0.3);
    if (m.toxic) wash("#7fc93a", 0.13);
    if (m.burn) wash("#ff7a2a", 0.12);
    if (m.blaze) wash("#ff8a26", 0.13 + 0.07 * Math.sin(s * 11));
    // One short flash per blow. Fast attacks can never hold a fighter white.
    if (flash < 70) wash(m.foe ? "#fff" : "#ff5a48", m.foe ? (m.heavy ? 0.6 : 0.36) : 0.45);
    // A slain enemy burns away in embers, upper parts first.
    if (fallen && m.foe) for (let by = 0; by < pad.height; by += 4) for (let bx = 0; bx < pad.width; bx += 4) {
      const grain = Math.abs(Math.sin(bx * 12.9898 + by * 78.233) * 43758.5453) % 1;
      if (grain * 0.75 + (by / pad.height) * 0.4 < fallen * 1.2) c.clearRect(bx, by, 4, 4);
    }
    if (fallen) wash(m.foe ? "#ffb15a" : "#1a1420", m.foe ? 0.25 + fallen * 0.5 : fallen * 0.65);
    const scale = (m.size * W * (m.foe ? 1 : 1.02)) / (m.foe ? Math.max(w, h * 1.05) : 184);
    const x = m.x * W + p.dx * facing + (m.foe ? 0 : fallen * W * 0.16), y = m.y * H;
    // Shadow stays on the ground while the body moves.
    const wide = w * scale * 0.44 * (1 - Math.min(0.3, -p.dy / 60));
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, wide);
    shade.addColorStop(0, `rgba(5,3,8,${0.75 * (1 - fallen)})`);
    shade.addColorStop(1, "rgba(5,3,8,0)");
    ctx.save();
    ctx.translate(x, y - 2);
    ctx.scale(1, 0.2);
    ctx.fillStyle = shade;
    ctx.fillRect(-wide, -wide, wide * 2, wide * 2);
    ctx.restore();
    ctx.save();
    ctx.translate(x, y + p.dy);
    ctx.rotate(p.turn * facing + (fallen && !m.foe ? -1.35 * ease(fallen * 1.25) : 0));
    ctx.imageSmoothingEnabled = false;
    if (m.blaze || (m.burn && !m.foe)) { ctx.shadowColor = "#ff6a1c"; ctx.shadowBlur = 16 + 5 * Math.sin(s * 9); }
    if (m.ready > 0.35 && m.foe && this.boss) { ctx.shadowColor = "#ff3b26"; ctx.shadowBlur = 22 * m.ready; }
    ctx.drawImage(pad, (-pad.width / 2) * scale, -pad.height * scale, pad.width * scale, pad.height * scale);
    ctx.restore();
    if (!m.foe) this.ward(x, y - 82 * scale, w * scale * 0.55);
  }
  /** Pose the champion's parts, then bend the whole figure like any other fighter. */
  private champion(m: Actor, s: number) {
    const sheet = picture("Rigs"), { ctx, W, H } = this;
    if (!sheet.complete || !sheet.naturalWidth) return;
    const cell = 184, rig = rigs[this.job], kit = moves[this.skill], tall = picture(m.art).naturalHeight || cell;
    const since = this.clock - m.struck, hurt = this.clock - m.hurt, calm = this.calm;
    const length = clamp(this.interval * 96, 170, 620);
    const now = kit[(this.beat + kit.length - 1) % kit.length], next = kit[this.beat % kit.length];
    let p: Puppet = calm ? rest : act(now, next, m.ready, since, length);
    if (this.ended === "won" && !calm) p = blend(p, triumph[this.job], ease((this.clock - this.endedAt - 260) / 420));
    const idle = calm ? 0 : Math.sin(s * 2.5), stride = calm || m.died ? 0 : clamp((m.tx - m.x) * 5);
    let lean = p.lean + idle * 1.4, squash = p.squash + idle * 0.012, dx = p.x, dy = p.y, turn = p.turn;
    if (stride > 0.05) { dy -= Math.abs(Math.sin(s * 9)) * 7 * stride; turn += Math.sin(s * 9) * 2.5 * stride; }
    if (hurt < 280 && !calm) { const h = (1 - hurt / 280) ** 2 * (m.heavy ? 1.7 : 0.8); dx -= h * 9; lean -= h * 12; squash += h * 0.05; }
    const fallen = m.died ? clamp((this.clock - m.died) / 900) : 0;
    // Room for a weapon raised overhead or swung wide.
    const side = 76, over = 84, doll = this.doll;
    if (doll.width !== cell + side * 2) {
      doll.width = cell + side * 2;
      doll.height = cell + over + 20;
    }
    const c = doll.getContext("2d")!;
    c.clearRect(0, 0, doll.width, doll.height);
    c.imageSmoothingEnabled = false;
    const part = (col: number, [px, py]: [number, number], j: { turn: number; x: number; y: number }) => {
      c.save();
      c.translate(side + px + j.x, over + py + j.y);
      c.rotate((j.turn * Math.PI) / 180);
      c.drawImage(sheet, col * cell, rig.row * cell, cell, cell, -px, -py, cell, cell);
      c.restore();
    };
    // The cape ripples column by column and trails behind a lunge.
    const drift = calm ? 0 : Math.min(9, Math.abs(p.x) * 0.14 + stride * 6);
    for (let x = 0; x < 80; x += 2) {
      const free = 1 - x / 80, lift = calm ? 0 : Math.round((Math.sin(s * 4.2 + x * 0.075) * (2.4 + drift * 0.35) - drift * 0.8) * free ** 1.3);
      c.drawImage(sheet, cell + x, rig.row * cell, 2, cell, side + x, over + lift, 2, cell);
    }
    const idleArm = { a: { ...p.a, turn: p.a.turn + idle * 1.6, y: p.a.y - idle * 0.8 }, b: { ...p.b, turn: p.b.turn - idle, y: p.b.y + idle * 0.6 } };
    if (this.job === "Ranger") {
      c.drawImage(sheet, 0, rig.row * cell, cell, cell, side, over, cell, cell);
      this.bow(c, side, over, p, part);
    } else {
      if (rig.under === "a" && !rig.limb) part(2, rig.a, idleArm.a);
      if (this.job === "Battlemage" && p.a.turn < -40) part(2, rig.a, idleArm.a);
      c.drawImage(sheet, 0, rig.row * cell, cell, cell, side, over, cell, cell);
      // An arm joins the shoulder to a hand that has left its resting place.
      if (rig.limb) {
        const { from, to, width, colors } = rig.limb, r = (idleArm.a.turn * Math.PI) / 180, vx = to[0] - rig.a[0], vy = to[1] - rig.a[1];
        const hx = rig.a[0] + idleArm.a.x + vx * Math.cos(r) - vy * Math.sin(r), hy = rig.a[1] + idleArm.a.y + vx * Math.sin(r) + vy * Math.cos(r);
        const steps = Math.max(1, Math.ceil(Math.hypot(hx - from[0], hy - from[1]) / 1.5));
        for (const [grow, color, up] of [[2, colors[0], 0], [0, colors[1], 0], [-width * 0.55, colors[2], -width * 0.18]] as [number, string, number][])
          for (let i = 0; i <= steps; i++) {
            const k = (width + grow) / 2, x = side + from[0] + ((hx - from[0]) * i) / steps, y = over + from[1] + ((hy - from[1]) * i) / steps + up;
            c.fillStyle = color;
            c.fillRect(Math.round(x - k), Math.round(y - k * 0.72), Math.round(k * 2), Math.round(k * 1.44));
            c.fillRect(Math.round(x - k * 0.72), Math.round(y - k), Math.round(k * 1.44), Math.round(k * 2));
          }
        if (rig.under === "a") part(2, rig.a, idleArm.a);
      }
      if (rig.under !== "a" && !(this.job === "Battlemage" && p.a.turn < -40)) part(2, rig.a, idleArm.a);
      if (this.job !== "Sorcerer" && this.job !== "Battlemage") part(3, rig.b, idleArm.b);
    }
    const pad = this.pad, foot = over + tall, height = foot * (1 - squash);
    pad.width = doll.width + 60;
    pad.height = Math.ceil(foot * 1.12);
    const d = pad.getContext("2d")!;
    d.imageSmoothingEnabled = false;
    // Rows that lean by the same whole pixel are drawn as one strip.
    const lead = (row: number) => Math.round(lean * clamp((height - row) / tall, 0, 1.5) ** 1.5), base = pad.height - Math.floor(height);
    for (let row = 0; row < height; ) {
      const slide = lead(row);
      let end = row + 1;
      while (end < height && lead(end) === slide) end++;
      const from = row / (1 - squash), deep = Math.min(foot - from, (end - row) / (1 - squash));
      d.drawImage(doll, 0, from, doll.width, deep, 30 + slide, base + row, doll.width, end - row);
      row = end;
    }
    const wash = (color: string, amount: number) => { d.globalCompositeOperation = "source-atop"; d.globalAlpha = amount; d.fillStyle = color; d.fillRect(0, 0, pad.width, pad.height); d.globalAlpha = 1; d.globalCompositeOperation = "source-over"; };
    if (m.burn) wash("#ff7a2a", 0.12);
    if (hurt < 70) wash("#ff5a48", 0.4);
    if (fallen) wash("#1a1420", fallen * 0.65);
    const scale = (m.size * W * 1.02) / cell, x = m.x * W + dx * scale + fallen * W * 0.16, y = m.y * H;
    const wide = cell * scale * 0.42, shade = ctx.createRadialGradient(0, 0, 0, 0, 0, wide);
    shade.addColorStop(0, `rgba(5,3,8,${0.75 * (1 - fallen)})`);
    shade.addColorStop(1, "rgba(5,3,8,0)");
    ctx.save();
    ctx.translate(x, y - 2);
    ctx.scale(1, 0.2);
    ctx.fillStyle = shade;
    ctx.fillRect(-wide, -wide, wide * 2, wide * 2);
    ctx.restore();
    // Shadow step leaves copies of the champion along the dash.
    if (now.ghost && since < length * 0.5 && !calm && (!this.trail.length || Math.abs(this.trail.at(-1)!.x - x) > 12)) {
      const art = document.createElement("canvas");
      art.width = pad.width;
      art.height = pad.height;
      const g = art.getContext("2d")!;
      g.drawImage(pad, 0, 0);
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = "#6f4bd8cc";
      g.fillRect(0, 0, art.width, art.height);
      this.trail.push({ x, y: y + dy * scale, art, born: this.clock, scale, turn });
    }
    ctx.imageSmoothingEnabled = false;
    this.trail = this.trail.filter((t) => this.clock - t.born < 240);
    const paint = (image: HTMLCanvasElement, at: number, base: number, k: number, angle: number) => {
      ctx.save();
      ctx.translate(at, base);
      ctx.rotate((angle * Math.PI) / 180 + (fallen ? -1.35 * ease(fallen * 1.25) : 0));
      ctx.drawImage(image, (-image.width / 2) * k, -image.height * k, image.width * k, image.height * k);
      ctx.restore();
    };
    for (const t of this.trail) {
      ctx.globalAlpha = 0.5 * (1 - (this.clock - t.born) / 240);
      paint(t.art, t.x, t.y, t.scale, t.turn);
    }
    ctx.globalAlpha = 1;
    if (m.burn) { ctx.shadowColor = "#ff6a1c"; ctx.shadowBlur = 16 + 5 * Math.sin(s * 9); }
    paint(pad, x, y + dy * scale, scale, turn);
    ctx.shadowBlur = 0;
    // A crystal answers its caster.
    if (this.job === "Sorcerer" && !m.died) {
      const r = (p.a.turn * Math.PI) / 180, vx = 6, vy = -62, glow = 0.25 + 0.6 * Math.max(m.ready, since < 300 ? 1 - since / 300 : 0);
      const gx = x + (rig.a[0] - cell / 2 + p.a.x + vx * Math.cos(r) - vy * Math.sin(r) + lean * 1.2) * scale, gy = y - (tall - rig.a[1] - p.a.y - (vx * Math.sin(r) + vy * Math.cos(r))) * scale;
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, 46 * scale);
      g.addColorStop(0, `rgba(170,232,255,${glow})`);
      g.addColorStop(1, "rgba(60,140,255,0)");
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = g;
      ctx.fillRect(gx - 60, gy - 60, 120, 120);
      ctx.restore();
    }
    this.ward(x, y - 82 * scale, cell * scale * 0.55);
  }
  /** The string follows the hand. `draw` runs from loosed (-1) through half drawn (0) to full (1). */
  private bow(c: CanvasRenderingContext2D, ox: number, oy: number, p: Puppet, part: (col: number, at: [number, number], j: { turn: number; x: number; y: number }) => void) {
    const loosed = p.draw < -0.25, pull = p.draw * 5;
    const nock = loosed ? [134 + Math.sin(this.clock * 0.12) * 3 * (1 + p.draw), 62] : [99 - pull, 58];
    c.strokeStyle = "#8d7348";
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(ox + 130, oy + 7);
    c.lineTo(ox + nock[0], oy + nock[1]);
    c.lineTo(ox + 138, oy + 118);
    c.stroke();
    if (!loosed) part(3, [101, 58], { turn: 0, x: -pull, y: 0 });
    part(2, [62, 58], { turn: p.a.turn, x: p.a.x - (loosed ? 0 : pull), y: p.a.y });
  }
  private ward(x: number, y: number, r: number) {
    const t = (this.clock - this.wardAt) / 380;
    if (t < 0 || t >= 1) return;
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(0.86, 1);
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(0, 0, r * 0.55, 0, 0, r);
    g.addColorStop(0, "rgba(90,180,255,0)");
    g.addColorStop(0.85, `rgba(120,200,255,${0.42 * (1 - t)})`);
    g.addColorStop(1, "rgba(190,235,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 7);
    ctx.fill();
    ctx.strokeStyle = `rgba(210,242,255,${0.9 * (1 - t)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.93, -0.9 - t * 0.5, 0.9 + t * 0.5);
    ctx.stroke();
    ctx.restore();
  }
  private bar(m: Actor) {
    const { ctx, W, H } = this, w = m.size * W * 0.6, x = m.x * W - w / 2, y = (m.y - m.size * 0.64) * H;
    ctx.globalAlpha = 1 - m.away * 0.7;
    ctx.fillStyle = "#0b070ce0";
    ctx.fillRect(x - 1.5, y - 1.5, w + 3, 8);
    ctx.fillStyle = "#f4d9b0";
    ctx.fillRect(x, y, w * clamp(m.shown), 5);
    ctx.fillStyle = m.toxic ? "#86c938" : m.burn ? "#ef7a2a" : "#c9382c";
    ctx.fillRect(x, y, w * clamp(m.hp / m.max), 5);
    for (let i = 0; i < Math.min(fullPlates, m.plates); i++) {
      ctx.fillStyle = "#d5e6ee";
      ctx.beginPath();
      const cx = x + 5 + i * 12, cy = y - 8;
      ctx.moveTo(cx, cy - 5); ctx.lineTo(cx + 5, cy); ctx.lineTo(cx, cy + 5); ctx.lineTo(cx - 5, cy);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  private flying() {
    const { ctx, W, H } = this, color = skillColors[this.skill], arrow = this.skill === "Piercing shot" || this.skill === "Flame volley";
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    for (const s of this.shots) {
      const x = (0.32 + s.x * 0.0066) * W, y = 0.68 * H;
      for (const spread of this.skill === "Flame volley" ? [-1, 0, 1] : [0]) {
        const yy = y + spread * Math.min(20, s.x * 0.5), len = arrow ? 34 : 46;
        const g = ctx.createLinearGradient(x - len, yy, x, yy);
        g.addColorStop(0, "transparent");
        g.addColorStop(1, color);
        ctx.strokeStyle = g;
        ctx.lineWidth = arrow ? 3 : 9;
        ctx.beginPath(); ctx.moveTo(x - len, yy); ctx.lineTo(x, yy); ctx.stroke();
        ctx.fillStyle = "#fffdf0";
        ctx.shadowColor = color;
        ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.arc(x, yy, arrow ? 2.4 : 6, 0, 7); ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
    ctx.restore();
  }
  private effect(e: Effect) {
    const { ctx, W, H } = this, t = (this.clock - e.born) / 260, r = e.r * W, color = skillColors[e.skill], fade = 1 - t;
    ctx.save();
    ctx.translate(e.x * W, e.y * H);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = fade * (e.second ? 0.5 : 0.9) * (this.interval > 4 ? 1 : 0.6);
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    // A crescent is wide in the middle and tapers to both tips.
    const crescent = (from: number, to: number, flip = 1) => {
      const end = from + (to - from) * ease(t * 1.9), begin = from + (to - from) * clamp(t * 1.2 - 0.5), mid = (end + begin) / 2;
      ctx.beginPath();
      for (let i = 0; i <= 14; i++) { const a = begin + ((end - begin) * i) / 14; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.8 * flip); }
      for (let i = 14; i >= 0; i--) { const a = begin + ((end - begin) * i) / 14, k = 1 - 0.17 * Math.cos(((a - mid) / (end - begin || 1)) * Math.PI); ctx.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * 0.8 * k * flip); }
      ctx.fillStyle = color; ctx.fill();
      ctx.globalAlpha *= 0.4; ctx.fillStyle = "#fffaf0"; ctx.fill();
    };
    const ring = (k: number, width: number) => { ctx.strokeStyle = color; ctx.lineWidth = width * fade; ctx.beginPath(); ctx.ellipse(0, 0, r * k, r * k * 0.7, 0, 0, 7); ctx.stroke(); };
    const orb = (k: number) => { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * k); g.addColorStop(0, "#fff8dc"); g.addColorStop(0.3, color); g.addColorStop(1, "transparent"); ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2); };
    const bolt = (dx: number, dy: number) => {
      ctx.lineJoin = "miter";
      for (const [width, c] of [[7, color], [2.5, "#fff"]] as const) {
        ctx.strokeStyle = c; ctx.lineWidth = width * fade; ctx.beginPath(); ctx.moveTo(dx, dy);
        for (let i = 1; i <= 7; i++) { const k = i / 7, off = i === 7 ? 0 : Math.sin(e.born + i * 12.9) * 15; ctx.lineTo(dx * (1 - k) + (dy ? off : 0), dy * (1 - k) + (dy ? 0 : off)); }
        ctx.stroke();
      }
    };
    switch (e.skill) {
      case "Twin strike": crescent(-2.2, 0.75, Math.floor(e.born) % 2 ? 1 : -1); break;
      case "Shadow step": ctx.rotate(-0.5); ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.2 * ease(t * 3), 4 * fade, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#fff"; ctx.fill(); break;
      case "Starfall": bolt(-r * 0.3, -H * 0.62); orb(0.7); break;
      case "Storm palm": bolt(-r * 1.6, 0); orb(0.55); break;
      case "Shield bash": ring(0.35 + 0.75 * ease(t), 7); orb(0.45); break;
      case "Coal storm": case "Flame volley": orb(0.5 + 0.55 * ease(t)); ring(0.3 + 0.7 * ease(t), 3); break;
      case "Spirit call": orb(0.6); ring(0.3 + 0.6 * ease(t), 3); break;
      case "Sun wheel": ring(0.4 + 0.5 * ease(t), 5); for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.fillStyle = color; ctx.fillRect(r * (0.3 + 0.4 * t), -1.5, r * 0.28 * fade, 3); } break;
      case "Piercing shot": ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.1 * ease(t * 3), 3 * fade, 0, 0, 7); ctx.fill(); break;
      default: crescent(-2.5, 0.95);
    }
    ctx.restore();
  }
  private sparks() {
    const { ctx, W, H } = this;
    for (const p of this.motes) {
      const k = 1 - (this.clock - p.born) / p.life;
      ctx.globalCompositeOperation = p.glow ? "lighter" : "source-over";
      ctx.globalAlpha = Math.min(1, k * 1.7);
      ctx.fillStyle = p.color;
      const size = p.size * (0.4 + 0.6 * k);
      ctx.fillRect(p.x * W - size / 2, p.y * H - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
  private numbers() {
    const { ctx, W, H } = this;
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    for (const n of this.notes) {
      const t = (this.clock - n.born) / 850, pop = this.calm ? 1 : t < 0.1 ? 0.6 + t * 7 : Math.max(1, 1.3 - (t - 0.1) * 2.4);
      ctx.globalAlpha = clamp((1 - t) * 2.4);
      ctx.font = `700 ${Math.round(n.size * pop)}px Georgia, serif`;
      const half = ctx.measureText(n.text).width / 2 + 5, x = clamp((n.x + n.vx * t) * W, half, W - half), y = Math.max(74, n.y * H - 44 * ease(t));
      ctx.strokeStyle = "#150a0be8";
      ctx.lineWidth = 4;
      ctx.strokeText(n.text, x, y);
      ctx.fillStyle = n.color;
      ctx.fillText(n.text, x, y);
    }
    ctx.globalAlpha = 1;
  }
}
