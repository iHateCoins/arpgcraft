type Kind = "physical" | "fire" | "cold" | "lightning";
export const regions = [
  {
    name: "Borderlands",
    boss: "Gorath",
    foes: ["Ash wolf", "Iron warg", "Bloodfang"],
    loot: [3, 5],
    paths:
      "Cinder Road|The Broken Watch|Red Pasture|Charcoal Ford|The Tollhouse|Wolfpine Hill|The Old Cairns|Blighted Trail|Fang Pass|Wolf Den",
    power: "Blood frenzy",
    hint: "Every third strike deals fire damage. At half life he hits 60% harder and pierces 45% of Guard. Bring life, Guard and Fire Resistance.",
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
    hint: "Below half life, Veyra halves your recovery. Resist cold and bring extra life.",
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
    const pack = boss ? 1 : region === 0 ? 2 : 3;
    const count = boss
      ? 1
      : stage === 0
        ? 5
        : stage === 11
          ? 7
          : region === 0
            ? 6 + group * 2
            : (region + 1 + group) * 3;
    const hp = boss
      ? [6300, 20500, 46000, 79000, 126000, 190000][region]
      : stage === 0
        ? 43
        : stage === 1
          ? 53
          : Math.round(54 + stage * 10 + stage * stage * 1.65);
    const hit = boss
      ? [38, 49, 54, 60, 66, 76][region]
      : stage === 0
        ? 6
        : stage === 1
          ? 8
          : stage >= 5 && stage <= 8
            ? [12, 14, 16, 18][stage - 5]
            : Math.round(7 + stage * 0.48);
    const hint = boss
      ? r.hint
      : stage === 8
        ? "Bloodfangs mix bites and fire. Gorath breathes fire every third strike."
        : stage === 0
          ? "Light physical attacks. Your first clear brings gear and glyphs."
          : "Prepare for " + [...new Set(pattern)].join(" and ") + " damage.";
    return {
      region,
      index,
      name,
      boss,
      enemy: boss ? r.boss : r.foes[group],
      count,
      hp,
      hit,
      pack,
      pattern,
      hint,
    };
  }),
);
export type Zone = (typeof zones)[number];
export function attack(z: Zone, life: number, n: number, id = 0) {
  let kind = z.pattern[(id + n - 1) % z.pattern.length],
    power = 1,
    pierce = 0;
  if (z.boss)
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
  return { kind, power, pierce };
}
