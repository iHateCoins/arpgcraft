type Kind = "physical" | "fire" | "cold" | "lightning";
export const regions = [
  {
    name: "Borderlands",
    boss: "Gorath",
    foes: ["Ash wolf", "Iron warg", "Bloodfang"],
    loot: [3, 5],
    paths:
      "Cinder Road|The Broken Watch|Red Pasture|Charcoal Ford|The Tollhouse|Wolfpine Hill|The Old Cairns|Blighted Trail|Fang Pass|Wolf Den",
    power: "Riposte",
    hint: "Claw, pounce, fire breath. Prevent damage to build a riposte. Survive the breath to strike back. Below half life Gorath hits 25% harder.",
  },
  {
    name: "Forgotten Mines",
    boss: "The Iron Widow",
    foes: ["Cinder hound", "Forge hound", "Wire spider"],
    loot: [5, 8],
    paths:
      "Ember Shaft|Lower Foundry|Tarnished Rails|Copper Vein|The Bellows|Sump Crossing|Silk Galleries|The Dynamo|Iron Web|The Brood Engine",
    power: "Arc discharge",
    hint: "Every third attack doubles as lightning. Bring Lightning Resistance and Ward.",
  },
  {
    name: "Hollow Woods",
    boss: "Veyra the Pale",
    foes: ["Mire shade", "Frost wisp", "Pale keeper"],
    loot: [7, 10],
    paths:
      "Thorn Verge|Stag Hollow|The Sallow Fen|Whispering Oak|Root Chapel|Ghost Orchard|White Bramble|Wintermere|The Still Glade|Mirror Pool",
    power: "Winter veil",
    hint: "Below half life, Veyra halves your recovery, Ward included. Resist cold and bring extra life.",
  },
  {
    name: "Fallen Keep",
    boss: "The Hollow King",
    foes: ["Tarnished guard", "Oathbreaker", "Grave knight"],
    loot: [10, 15],
    paths:
      "Broken Causeway|Guardhouse|Pike Yard|The Dry Moat|Chapel of Dust|West Rampart|The Ossuary|Silent Barracks|Hall of Banners|Empty Throne",
    power: "Sundering blow",
    hint: "Every fourth blow ignores half your Guard. Bring life, Ward or Dodge.",
  },
  {
    name: "Ashen Wastes",
    boss: "Mordren",
    foes: ["Coal drake", "Cinderwing", "Ash wyrm"],
    loot: [12, 20],
    paths:
      "Salt Road|Scoria Field|Basalt Teeth|The Glass Dunes|Pyre Ridge|Sulphur Wells|Black Caldera|Magma Run|The Red Stair|Mouth of the Sun",
    power: "Inferno",
    hint: "Fire hits grow stronger as Mordren loses life. Raise Fire Resistance and attack speed.",
  },
  {
    name: "Shattered Citadel",
    boss: "The Crownless",
    foes: ["Void sentinel", "Star revenant", "Crown bearer"],
    loot: [15, 25],
    paths:
      "Split Bridge|The Outer Seal|Fallen Spires|Storm Archive|Veiled Cloister|The Broken Choir|Astral Vault|Spiral of Glass|Last Ascent|The Crownless",
    power: "Three judgments",
    hint: "Fire above two thirds life, cold below it, then lightning in the final third. Each phase hits harder.",
  },
] as const;
const patterns: Kind[][] = [
  ["physical", "physical", "fire"],
  ["fire", "lightning", "cold", "fire"],
  ["cold", "physical", "cold"],
  ["physical", "lightning", "physical"],
  ["fire", "physical", "fire"],
  ["fire", "cold", "lightning"],
];
const bossKinds: Kind[][] = [
  ["physical", "physical", "fire"],
  ["physical", "fire", "lightning"],
  ["cold"],
  ["physical"],
  ["fire"],
  ["fire", "cold", "lightning"],
];
export const zones = regions.flatMap((r, region) =>
  r.paths.split("|").map((name, index) => {
    const boss = index === 9,
      group = Math.floor(index / 3),
      stage = region * 10 + index;
    const pattern: Kind[] =
      stage === 8
        ? ["physical", "physical", "fire"]
        : boss
          ? bossKinds[region]
          : stage === 0
            ? ["physical"]
            : stage === 1
              ? ["physical", "fire"]
              : stage === 11
                ? ["fire", "physical", "lightning", "fire"]
                : group === 0
                  ? patterns[region]
                  : [
                      patterns[region][group - 1],
                      patterns[region][group],
                      patterns[region][group],
                    ];
    const pack = boss || stage === 8 ? 1 : region === 0 ? 2 : 3;
    const count =
      boss || stage === 8
        ? 1
        : stage === 0
          ? 5
          : stage === 11
            ? 7
            : region === 0
              ? 6 + group * 2
              : (region + 1 + group) * 3;
    const hp = boss
      ? [3350, 18500, 70000, 81500, 148000, 215000][region]
      : region === 0
        ? [43, 53, 76, 94, 122, 152, 165, 203, 1850][stage]
        : Math.round(54 + stage * 10 + stage * stage * 1.65);
    const hit = boss
      ? [55, 58, 110, 122, 168, 192][region]
      : region === 0
        ? [6, 8, 10, 12, 14, 17, 20, 23, 33][stage]
        : Math.round(7 + stage * 0.48 + Math.max(0, stage - 15) ** 1.5 * 0.16);
    const hint = boss
      ? r.hint
      : stage === 8
        ? "Guard blunts two bites. Fire Resistance softens the breath. Survive all three to return triple the damage prevented."
        : stage === 0
          ? "Light physical attacks. Your first clear brings gear and glyphs."
          : "Prepare for " + [...new Set(pattern)].join(" and ") + " damage.";
    return {
      region,
      index,
      name,
      boss,
      enemy: stage === 8 ? "Fang Alpha" : boss ? r.boss : r.foes[group],
      count,
      hp,
      hit,
      pack,
      pattern,
      hint,
    };
  }),
);
export const maxTier = 3;
export const difficultyName = (tier = 0) => (tier ? "NG+" + tier : "Normal");
export type Zone = (typeof zones)[number] & {
  route?: Route;
  classic?: boolean;
  tier?: number;
  hazard?: Kind;
};
// The regional roll belongs to the draft. Previewing the map never advances either random stream.
function challenge(z: Zone, tier: number, draft: number): Zone {
  let x = Math.imul(draft ^ ((z.region + 1) * 0x9e3779b9), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 16), 0xc2b2ae35);
  const hazard = (["fire", "cold", "lightning"] as const)[(x >>> 0) % 3];
  const surge =
    z.boss && tier >= 2
      ? " Every fifth boss strike deals 25% more damage."
      : "";
  const fury = tier >= 3 ? " Enemies below a quarter life hit 15% harder." : "";
  return {
    ...z,
    tier,
    hazard,
    hp: Math.round(z.hp * (1 + 0.06 * tier)),
    hit: Math.round(z.hit * (1 + 0.04 * tier)),
    hint:
      z.hint +
      " Every fourth strike deals " +
      hazard +
      " damage." +
      surge +
      fury,
  };
}
export const threats = (z: Zone) => [
  ...new Set(z.hazard ? [...z.pattern, z.hazard] : z.pattern),
];
export type Route = "Hunt" | "Elite" | "Vein" | "Forge camp";
export const depths = [0,2,4,6,8,9];
export const stages = zones.filter(z => depths.includes(z.index));
export const clearedStops = (depth:number) => stages.filter(z => z.region*10+z.index < depth).length;
export const nextDepth = (depth:number) => depth + (depth%10 < 8 ? 2 : 1);
export const rewards: Record<Route,string> = {
  Hunt: "Full haul of equipment",
  Elite: "Guaranteed rare and an advanced glyph",
  Vein: "3 extra regional materials · 25% fewer items",
  "Forge camp": "2 basic glyphs and a free reroll until departure",
};
export function choices(zone:number, draft:number): Route[] {
  const i = zone%10;
  if (![2,4,6,8].includes(i)) return [];
  let seed = Math.imul(draft ^ Math.imul(zone+1,0x9e3779b9),0x85ebca6b);
  seed ^= seed >>> 16;
  return [seed & 1 ? "Hunt" : "Forge camp", i===8 || (zone>10 && seed%3===0) ? "Elite" : "Vein"];
}
function routeZone(z:Zone, route:Route):Zone {
  const alpha = z.region===0 && z.index===8;
  const elite = route==="Elite";
  const camp = route==="Forge camp";
  const base = alpha && !elite ? zones[7] : z;
  const pattern = [...base.pattern];
  if (route==="Vein") {
    const extra = (["fire","cold","lightning","physical"] as Kind[]).find(k=>!pattern.includes(k));
    if(extra) pattern.push(extra);
  }
  const hp = elite && !alpha ? Math.round(base.hp * base.count * .72) :
    Math.round(base.hp * (camp ? 1 : 1.18));
  const hit = Math.round(base.hit * (z.region===0 ? .85 : 1.13) * (elite ? 1.72 : camp ? 1.22 : route==="Vein" ? 1.85 : 1.6));
  return {...z,route,pattern,hp:alpha && elite ? z.hp : hp,hit:alpha && elite ? z.hit : hit,
    enemy:elite && !alpha ? "Elite " + z.enemy : base.enemy,
    pack:elite ? 1 : base.pack, count:elite ? 1 : camp ? Math.ceil(base.count*.8) : base.count,
    hint:elite ? alpha ? z.hint : "Every third strike deals 50% extra damage." :
      "Prepare for " + [...new Set(pattern)].join(" and ") + " damage."};
}

export function activeZone(w: {
  route?: Route;
  zone: number;
  tier?: number;
  draft?: number;
  fight?: { classic?: boolean };
}): Zone {
  const i = w.zone;
  let z:Zone = zones[i];
  if (!z) return z;
  const route = w.route ?? choices(i,w.draft ?? 0)[0];
  if (route) z = routeZone(z,route);
  else if(z.index===0 && z.region>0) z = routeZone(z,"Hunt");
  if (z && w.tier) return challenge(z, w.tier, w.draft ?? 0);
  if (!z || !w.fight?.classic || i < 2 || i > 9) return z;
  return {
    ...z,
    classic: true,
    enemy: i === 8 ? "Bloodfang" : z.enemy,
    pack: i === 8 ? 2 : z.pack,
    count: i === 8 ? 10 : z.count,
    hp: i === 9 ? 6300 : Math.round(54 + i * 10 + i * i * 1.65),
    hit: [6, 8, 8, 8, 9, 12, 14, 16, 18, 38][i],
  };
}
export const riposteScale = 3;

export const duel = (z: Zone) => !z.classic && z.region === 0 && (z.boss || (z.index===8 && (!z.route || z.route==="Elite")));
export const moves = ["Claw", "Pounce", "Fire breath"] as const;
export function attack(z: Zone, life: number, n: number, id = 0) {
  let kind = z.pattern[(id + n - 1) % z.pattern.length],
    power = 1,
    pierce = 0;
  if (duel(z)) {
    power = [0.8, 1.1, 1.85][(n - 1) % 3];
    if (z.boss && life <= 0.5) power *= 1.25;
  } else if (z.route==="Elite" && n%3===0) power=1.5;
  else if (z.boss)
    switch (z.region) {
      case 0:
        if (life <= 0.5) {
          power = 1.6;
          pierce = 0.45;
        }
        break;
      case 1:
        if (n % 3 === 0) power = 2;
        break;
      case 3:
        if (n % 4 === 0) pierce = 0.5;
        break;
      case 4:
        power = 2 - life;
        break;
      case 5: {
        const phase = life > 2 / 3 ? 0 : life > 1 / 3 ? 1 : 2;
        kind = z.pattern[phase];
        power = 1 + phase * 0.25;
        break;
      }
    }
  if (z.hazard && n % 4 === 0) {
    kind = z.hazard;
    pierce = 0;
  }
  if (z.boss && (z.tier ?? 0) >= 2 && n % 5 === 0) power *= 1.25;
  if ((z.tier ?? 0) >= 3 && life < 0.25) power *= 1.15;
  return { kind, power, pierce };
}
