import { attack, duel, moves, plates, riposteScale, type Zone } from "./campaign.ts";
import type { Build } from "./characters.ts";
import type { Fight, Hero, profile } from "./run.ts";
import { wears } from "./loot.ts";
type Stats = NonNullable<ReturnType<typeof profile>>;

type Skill = Build["skill"];
type Damage = "physical" | "fire" | "cold" | "lightning";
type Enemy = {
  id: number;
  hp: number;
  x: number;
  ailment: number;
  power: number;
  stun: number;
  staggeredAt?: number;
  impact?: number;
  pulse?: number;
  plates?: number;
  chill?: number;
  lag?: number;
  bleed?: number;
  bleeding?: number;
};
type Shot = { x: number; power: number; passed: number[] };
export const kinds = ["physical", "fire", "cold", "lightning"] as const;
// Shared by combat and the skill inspector. Ratios apply before rounding.
export const splashRules: Partial<Record<Skill, {ratio:number; radius:number; single:boolean}>> = {
  Cleave: {ratio: .60, radius: 18, single: true},
  "Ash arc": {ratio: .35, radius: 18, single: true},
  "Rune cleave": {ratio: .50, radius: 32, single: false},
  "Storm palm": {ratio: .65, radius: 80, single: true},
  Starfall: {ratio: .55, radius: 32, single: false},
  "Flame volley": {ratio: .45, radius: 80, single: false},
  "Ember sweep": {ratio: .35, radius: 32, single: false},
  "Sun wheel": {ratio: .35, radius: 32, single: false},
};
// Ward returns every 2 seconds, so it keeps pace with Dodge in long fights.
export const wardRate = 0.03;
export const wardRecharge = (max: number, weakened = false) =>
  max ? Math.max(1, Math.round(max * wardRate * (weakened ? 0.5 : 1))) : 0;
export const pierceRatio = .7;
// Damage a champion keeps taking after a scorching or rending bite, per second.
export const scorchRatio = 0.4;
export const rendRatio = 0.13;
export const woundTicks = 30;
// Support effects. Bleeding stacks to three. Chill delays one beat in six, one in twelve for bosses.
export const bleedRatio = 0.1;
export const chillTicks = 25;
export const lagEvery = (boss: boolean) => (boss ? 12 : 6);
// An enemy attacks on its own clock once chill has delayed it.
export const beat = (turn: number, e?: { lag?: number }) => Math.max(0, turn - (e?.lag ?? 0));
export const pulseDamage = (hit: number) => Math.max(1, Math.round(hit * .08));
export const projectile = (skill: Skill) =>
  ["Coal storm", "Spirit call", "Piercing shot", "Flame volley"].includes(skill);
export function reach(skill: Skill) {
  switch (skill) {
    case "Starfall":
    case "Coal storm":
    case "Spirit call":
    case "Piercing shot":
    case "Flame volley":
    case "Shadow step":
      return 85;
    case "Storm palm":
    case "Sun wheel":
    case "Rune cleave":
    case "Ember sweep":
      return 43;
    default:
      return 27;
  }
}
export function ailments(h: Hero) {
  const skill = h.skill;
  const toxin = skill === "Twin strike" || skill === "Shadow step";
  const burns =
    h.links.includes("Cinders") ||
    [
      "Ash arc",
      "Coal storm",
      "Ember sweep",
      "Flame volley",
      "Sun wheel",
    ].includes(skill);
  return { toxin, burns };
}
export function record() {
  return {
    riposte: 0,
    hits: 0,
    misses: 0,
    criticals: 0,
    dodged: 0,
    healed: 0,
    largest: 0,
    largestKind: "physical" as Damage,
    absorbed: 0,
    secondary: 0,
    ongoing: 0,
    staggered: 0,
    burned: 0,
    bled: 0,
    plated: 0,
    chilled: 0,
    damage: { physical: 0, fire: 0, cold: 0, lightning: 0 },
    blocked: { physical: 0, fire: 0, cold: 0, lightning: 0 },
    last: "physical" as Damage,
    events: [] as string[],
  };
}
export type RecordStats = ReturnType<typeof record>;
export function encounter(ward: number) {
  return {
    enemies: [] as Enemy[],
    shots: [] as Shot[],
    ward,
    next: 0,
    charge: 0,
    wounds: { fire: 0, physical: 0 },
    wounded: { fire: 0, physical: 0 },
    surge: false,
    shotsFired: 0,
    criticalAt: 0,
    log: record(),
  };
}
export type Encounter = ReturnType<typeof encounter>;
function wave(f: Fight, z: Zone) {
  const a = f.arena;
  const size = Math.min(z.pack, z.count - f.kills);
  for (let i = 0; i < size; i++)
    a.enemies.push({
      id: f.kills + i,
      hp: i === 0 ? f.foe : z.hp,
      x: 48 + i * 18,
      ailment: 0,
      power: 0,
      stun: 0,
      ...(z.trait === "plating" ? { plates } : {}),
    });
  a.next = f.elapsed + 3;
}
function damageAfterDefense(
  v: Stats,
  kind: Damage,
  pierce: number,
  raw: number,
) {
  const factor =
    kind === "physical"
      ? v.reduction + (1 - v.reduction) * pierce
      : 1 - v.resist[kind] / 100;
  return Math.max(1, Math.round(raw * factor));
}
export function forecast(z: Zone, v: Stats, life = 1) {
  let charge = 0;
  const hits = moves.map((name, i) => {
    const { kind, power, pierce, ember } = attack(z, life, i + 1);
    const raw = Math.round(z.hit * power),
      extra = Math.round(z.hit * ember);
    const damage =
      damageAfterDefense(v, kind, pierce, raw) +
      (extra ? damageAfterDefense(v, "fire", 0, extra) : 0);
    charge += raw + extra - damage;
    return { name, kind, damage };
  });
  return { hits, counter: charge * riposteScale };
}
export function step(
  f: Fight,
  h: Hero,
  v: Stats,
  z: Zone,
  random: () => number,
  drop: () => void,
) {
  const a = f.arena,
    log = a.log,
    skill = h.skill;
  if (!a.enemies.length) wave(f, z);
  const event = (msg: string) => {
    log.events.unshift(msg);
    log.events.length = Math.min(6, log.events.length);
  };
  const heal = (by: number) => {
    const gain = Math.max(0, Math.min(v.hp - f.hp, by));
    f.hp += gain;
    log.healed += gain;
  };
  if (f.elapsed % 20 === 0) {
    const weakened = z.boss && z.region === 2 && f.foe <= z.hp / 2;
    heal(weakened ? Math.floor(v.regen / 2) : v.regen);
    if (a.ward < v.ward)
      a.ward = Math.min(v.ward, a.ward + wardRecharge(v.ward, weakened));
  }
  const delayed = new Set<Enemy>();
  for (const [i, e] of a.enemies.entries()) {
    e.x = Math.max(16 + i * 13, e.x - 3);
    if (e.stun) e.stun--;
    if (e.chill) {
      e.chill--;
      if (e.x <= 44 && f.elapsed % lagEvery(z.boss) === 0) {
        e.lag = (e.lag ?? 0) + 1;
        delayed.add(e);
        log.chilled++;
      }
    }
  }
  // Burns and bleeding wear down life directly. Recovery is the answer.
  for (const kind of ["fire", "physical"] as const) {
    if (!a.wounded[kind]) continue;
    a.wounded[kind]--;
    if (a.wounded[kind] % 10 === 0) {
      const lost = Math.min(f.hp, a.wounds[kind]);
      f.hp -= lost;
      f.taken += lost;
      log.damage[kind] += lost;
      log[kind === "fire" ? "burned" : "bled"] += lost;
      log.last = kind;
      event((kind === "fire" ? "Burning" : "Bleeding") + " · −" + lost);
      if (!f.hp) return;
    }
    if (!a.wounded[kind]) a.wounds[kind] = 0;
  }
  const hurt = (
    e: Enemy,
    n: number,
    source: "direct" | "secondary" | "ongoing",
  ) => {
    const hit = Math.min(e.hp, Math.max(1, Math.round(n)));
    e.hp -= hit;
    f.dealt += hit;
    if (source !== "direct") log[source] += hit;
  };
  const { toxin, burns } = ailments(h);
  const has = (s: Hero["links"][number]) => h.links.includes(s);
  const stagger = (e: Enemy, name: string) => {
    if (z.boss && e.staggeredAt !== undefined && f.elapsed - e.staggeredAt < 40) return;
    e.staggeredAt = f.elapsed;
    e.stun = 10;
    event(name + " · stagger");
  };
  const strike = (e: Enemy, full: number, secondary = false) => {
    if (e.hp <= 0) return;
    let n = full;
    if (e.plates) {
      n = Math.max(1, full / 2);
      log.plated += Math.round(full - n);
      e.plates = Math.max(0, e.plates - (has("Sunder") ? 2 : 1));
      if (!e.plates) event("Plating broken");
    }
    e.impact = f.elapsed;
    if (!secondary && full >= v.attack * 2) a.criticalAt = f.elapsed;
    hurt(e, n, secondary ? "secondary" : "direct");
    if (toxin || burns) {
      const packet = pulseDamage(n);
      e.power = toxin
        ? Math.min(packet * 3, e.power + packet)
        : Math.max(e.power, packet);
      // Fast reapplications must never postpone the next damage pulse.
      e.ailment =
        e.ailment > 0 && e.ailment % 10 < 5 ? 20 + (e.ailment % 10) : 25;
    }
    if (has("Rend")) {
      const packet = Math.max(1, Math.round(n * bleedRatio));
      e.bleed = Math.min(packet * 3, (e.bleed ?? 0) + packet);
      e.bleeding =
        (e.bleeding ?? 0) > 0 && e.bleeding! % 10 < 5 ? 20 + (e.bleeding! % 10) : 25;
    }
    if (has("Rime")) e.chill = chillTicks;
    if (secondary) return;
    if (a.surge) {
      a.surge = false;
      event("Packbreaker · the whole pack");
      for (const other of a.enemies) if (other !== e) strike(other, full, true);
    }
    if (wears(h, "Cairnbreaker") && log.hits % 5 === 0) {
      stagger(e, "Cairnbreaker");
      e.plates = 0;
    }
    if (skill === "Spirit call" || skill === "Sun wheel") heal(1);
    if (
      skill === "Shield bash" &&
      log.hits % 3 === 0
    )
      stagger(e, "Shield bash");
    const splash = splashRules[skill];
    if (!splash) return;
    for (const other of a.enemies) {
      if (other === e || other.hp <= 0 || Math.abs(other.x - e.x) > splash.radius)
        continue;
      strike(other, n * splash.ratio, true);
      if (splash.single) break;
    }
  };
  const target = a.enemies[0];
  while (target.hp > 0 && f.elapsed >= a.next && target.x <= reach(skill)) {
    // Keep the fractional deadline, but never bank attacks while closing distance.
    a.next = (f.elapsed - a.next >= 1 ? f.elapsed : a.next) + v.interval;
    if (random() >= v.accuracy) {
      log.misses++;
      event(skill + " missed");
    } else {
      const crit = random() < v.crit;
      log.hits++;
      if (crit) {
        log.criticals++;
        event("Critical · " + skill);
      }
      const power = v.attack * (crit ? 2 : 1);
      if (projectile(skill)) {
        a.shots.push({ x: 0, power, passed: [] });
        a.shotsFired++;
      } else strike(target, power);
    }
  }
  for (const bolt of a.shots) {
    bolt.x += 14;
    for (const e of a.enemies) {
      if (!e.hp || bolt.passed.includes(e.id) || e.x > bolt.x) continue;
      strike(e, bolt.power, !!bolt.passed.length);
      bolt.passed.push(e.id);
      if (skill !== "Piercing shot") {
        bolt.x = 100;
        break;
      }
      bolt.power *= pierceRatio;
    }
  }
  a.shots = a.shots.filter((s) => s.x < 90);
  for (const e of a.enemies) {
    if (e.ailment && e.hp) {
      e.ailment--;
      if (e.ailment % 10 === 0) {
        const amount = Math.min(e.hp, e.power);
        e.pulse = f.elapsed;
        hurt(e, e.power, "ongoing");
        event((toxin ? "Poison" : "Burn") + " · " + amount);
      }
      if (!e.ailment) e.power = 0;
    }
    if (e.bleeding && e.hp) {
      e.bleeding--;
      if (e.bleeding % 10 === 0) {
        const amount = Math.min(e.hp, e.bleed ?? 0);
        e.pulse = f.elapsed;
        hurt(e, e.bleed ?? 0, "ongoing");
        event("Bleed · " + amount);
      }
      if (!e.bleeding) e.bleed = 0;
    }
    if (!e.hp) {
      f.kills++;
      if (wears(h, "Packbreaker")) a.surge = true;
      drop();
    }
  }
  a.enemies = a.enemies.filter((e) => e.hp);
  if (!a.enemies.length) {
    a.shots = [];
    f.foe = z.hp;
    f.turn = 0;
    return;
  }
  f.foe = a.enemies[0].hp;
  for (const [i, e] of a.enemies.entries()) {
    // The tick that adds a delay repeats the last beat, so nothing lands on it.
    if (delayed.has(e)) continue;
    const turn = beat(f.turn, e);
    if (e.x > 44 || (turn + i * 6) % 20 !== 0) continue;
    const cycle = duel(z),
      move = Math.floor(turn / 20) - 1;
    const skipped = e.stun || (v.dodge && random() < v.dodge);
    if (skipped) {
      if (e.stun) {
        log.staggered++;
        event("Stagger stopped an attack");
      } else {
        log.dodged++;
        event("Dodged");
      }
      if (!cycle) continue;
    }
    const { kind, power, pierce, ember } = attack(
      z,
      e.hp / z.hp,
      Math.floor((turn + i * 6) / 20),
      e.id,
    );
    const roll = (i === 0 ? 1 : 0.55) * (0.85 + random() * 0.3);
    const main = Math.max(1, Math.round(z.hit * power * roll)),
      extra = Math.round(z.hit * ember * roll),
      raw = main + extra;
    const direct = skipped ? 0 : damageAfterDefense(v, kind, pierce, main);
    const fire = skipped || !extra ? 0 : damageAfterDefense(v, "fire", 0, extra);
    const damage = direct + fire;
    if (!skipped) {
      log.blocked[kind] += main - direct;
      log.blocked.fire += extra - fire;
    }
    const absorbed = Math.min(a.ward, damage);
    a.ward -= absorbed;
    log.absorbed += absorbed;
    const taken = Math.min(f.hp, damage - absorbed);
    log.last = kind;
    if (taken > (log.largest ?? 0)) {
      log.largest = taken;
      log.largestKind = kind;
    }
    // Ward soaks the main hit first, so any fire riding on it reaches life last.
    const seared = Math.min(taken, fire);
    log.damage[kind] += taken - seared;
    log.damage.fire += seared;
    f.hp -= taken;
    f.taken += taken;
    if (!skipped)
      event(
        (cycle ? moves[move % 3] : z.enemy) +
          " · " +
          kind +
          " −" +
          taken +
          (absorbed ? " · Ward " + absorbed : ""),
      );
    if (!f.hp) return;
    const wound =
      z.trait === "scorch" && kind === "fire" ? scorchRatio
        : z.trait === "rend" && kind === "physical" ? rendRatio : 0;
    if (wound && taken && (kind === "fire" || kind === "physical")) {
      const packet = Math.max(1, Math.round(taken * wound));
      // The strongest burn applies. Bleeding stacks to three.
      a.wounds[kind] = kind === "fire" ? Math.max(a.wounds.fire, packet)
        : Math.min(packet * 3, a.wounds.physical + packet);
      a.wounded[kind] = a.wounded[kind] % 10 && a.wounded[kind] > 0 ? 20 + (a.wounded[kind] % 10) : woundTicks;
    }
    if (cycle) {
      a.charge += raw - taken;
      if (move % 3 === 2) {
        const counter = Math.min(e.hp, a.charge * riposteScale);
        a.charge = 0;
        if (counter) {
          e.hp -= counter;
          f.foe = e.hp;
          f.dealt += counter;
          log.riposte += counter;
          event("Riposte · " + counter);
          if (!e.hp) {
            f.kills++;
            drop();
            a.enemies = [];
            a.shots = [];
            return;
          }
        }
      }
    }
  }
}
export function checkLog(log: RecordStats) {
  const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
  return (
    (log.largestKind === undefined || kinds.includes(log.largestKind)) &&
    kinds.includes(log.last) &&
    Array.isArray(log.events) &&
    log.events.length <= 6 &&
    log.events.every((s) => typeof s === "string") &&
    kinds.every((k) => nat(log.damage[k]) && nat(log.blocked[k])) &&
    Object.entries(record()).every(
      ([key, value]) =>
        typeof value !== "number" ||
        (["riposte", "largest", "burned", "bled", "plated", "chilled"].includes(key) && !(key in log)) ||
        nat(log[key as keyof RecordStats] as number),
    )
  );
}
export function checkArena(f: Fight, z: Zone) {
  const a = f.arena;
  const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
  return (
    checkLog(a.log) &&
    (a.criticalAt === undefined || nat(a.criticalAt)) &&
    Number.isFinite(a.next) &&
    a.next >= 0 &&
    a.next <= Number.MAX_SAFE_INTEGER &&
    [a.ward, a.shotsFired, a.charge, a.wounds?.fire, a.wounds?.physical, a.wounded?.fire, a.wounded?.physical].every(nat) &&
    typeof a.surge === "boolean" &&
    Array.isArray(a.enemies) &&
    a.enemies.length <= z.pack &&
    a.enemies.length + f.kills <= z.count &&
    a.enemies.every(
      (e) =>
        (e.staggeredAt === undefined || nat(e.staggeredAt)) &&
        (e.pulse === undefined || nat(e.pulse)) &&
        [e.impact, e.plates, e.chill, e.lag, e.bleed, e.bleeding].every((n) => n === undefined || nat(n)) &&
        [e.id, e.hp, e.x, e.ailment, e.power, e.stun].every(nat) &&
        e.hp > 0 &&
        e.hp <= z.hp &&
        e.x <= 100,
    ) &&
    Array.isArray(a.shots) &&
    a.shots.length <= 64 &&
    a.shots.every(
      (s) =>
        nat(s.x) &&
        s.x < 90 &&
        Number.isFinite(s.power) &&
        s.power > 0 &&
        Array.isArray(s.passed) &&
        s.passed.every(nat),
    )
  );
}
