import { activeZone, duel } from "./campaign.ts";
import { skills, type ClassName } from "./characters.ts";
import { role, zones, type Workshop } from "./run.ts";
const palette = {
  Knight: ["#ad3928", "#a5b6c1", "#ffd789"],
  Ranger: ["#498456", "#6c805e", "#cdf597"],
  Monk: ["#bc6940", "#c7895c", "#fff1bd"],
  Sorcerer: ["#3f5593", "#839bd3", "#93faff"],
  Battlemage: ["#70529c", "#9889c8", "#ffbfee"],
  Rogue: ["#8f334e", "#5b5e77", "#ffc08d"],
};
export function sprite(c: ClassName) {
  const [cape, metal, glow] = palette[c];
  const steel = c === "Knight" || c === "Battlemage";
  const weapon = {
    Knight:
      '<path fill="#d7f6ff" d="M27 2h2v15h-3V5h1z"/><path fill="#7194ab" d="M28 5h1v12h-1z"/>',
    Sorcerer:
      '<path fill="currentColor" d="M27 5h2v2h2v3h-2v2h-3v-2h-2V7h3z"/><path fill="white" d="M27 7h2v2h-2z"/>',
    Ranger:
      '<path fill="#dd9957" d="M23 5h2v2h2v3h2v4h2v10h-2v4h-2v2h-3v-2h2v-4h2V14h-2V9h-3z"/><path stroke="#ebd8a9" d="M24 6v23"/>',
    Rogue:
      '<path fill="#cedbec" d="M29 10h2v4h-1v3h-4v-3h3zM5 18h2v4h3v3H7v-1H5z"/>',
    Battlemage:
      '<path fill="#ae9bc0" d="M22 5h3v2h5v-2h2v9h-3v-3h-5v2h-3V6h1z"/><path fill="currentColor" d="M30 6h2v7h-2z"/>',
    Monk: '<path fill="#ddae63" d="M26 1h2v30h-2z"/><path fill="currentColor" d="M25 3h4v4h-4z"/>',
  }[c];
  return `<svg class="sprite" viewBox="0 0 32 34" shape-rendering="crispEdges" aria-hidden="true" style="color:${glow}">
 <path fill="#131421" d="M10 14h11v4h3v5h-2v6h2v3h-7v-6h-3v6H7v-3h2v-9z"/>
 <path fill="${cape}" d="M12 12h6v8h-4v6h-4v2H2v-2h2v-4h3v-5h2v-3h3z"/>
 <path fill="#16111f" opacity=".5" d="M12 16h2v6h-3v3H6v-2h3v-4h3z"/>
 <path fill="${metal}" d="M12 15h10v7H12zM10 26h4v3h-4zM18 26h4v3h-4z"/>
 <path fill="#1b1924" opacity=".55" d="M12 17h6v3h4v2H12z"/>
 <path fill="#eeae53" d="M12 22h10v1H12zM17 21h2v3h-2z"/>
 <g class="helm">
 <path fill="${steel ? metal : cape}" d="M14 4h6v2h2v2h2v6h-3v2h-9v-2h-2V9h2V6h2z"/>
 <path fill="#1a1722" d="M15 9h9v4h-2v2h-6v-2h-2V9z"/>
 <path fill="currentColor" d="M16 10h3v1h-3zM21 10h2v1h-2z"/>
 ${steel ? '<path fill="#e5e1ce" d="M13 7h10v2H13zM19 5h2v10h-2z"/><path fill="' + cape + '" d="M8 3h3V1h7v3h-6v2H8z"/>' : c === "Sorcerer" ? '<path fill="#5167aa" d="M8 1h8v2h3v3h2v2H7V7h4V4H8z"/>' : '<path fill="' + metal + '" d="M13 6h7v1h-7z"/>'}
 </g>
 <path fill="${cape}" d="M11 14h11v3H11z"/>
 <g class="strike"><path fill="#955b37" d="M26 10h2v15h-2z"/>${weapon}
 <path fill="#e6b966" d="M24 17h7v1h-7z"/><path fill="${metal}" d="M21 19h7v3h-7z"/></g>
 <path fill="${metal}" d="M10 17h5v6h-5z"/><path fill="#fce1a0" d="M10 17h5v1h-5z"/>
 ${c === "Knight" ? '<path fill="#d7a65e" d="M7 17h10v8h-2v2h-6v-2H7z"/><path fill="#813328" d="M8 18h8v6h-2v2h-4v-2H8z"/><path fill="#ffe595" d="M11 19h2v5h-2z"/>' : ""}</svg>`;
}
const wolf = `<svg viewBox="0 0 42 30" class="wolf" shape-rendering="crispEdges"><path fill="#171624" d="M5 10V3h2v2h2v2h4V3h2v3h2v4h13v2h5V9h3V7h3v9h-3v2h-5v6h3v3h-6v-3h-2v-5H16v6h-2v3H9v-3h3v-7H7v-2H1v-4h3v-2z"/><path fill="#64535a" d="M5 10h3V8h6v2h5v2h11v2h-9v2h-4v-2h-3v3h-3v-3H9v-3H5z"/><path fill="#ff6132" d="M6 10h4v2H6z"/><path fill="#ffdcac" d="M5 16h2v2H5zM8 16h1v3H8z"/></svg>`;
// Draw once, then scroll the layers as encounters advance.
export function landscape(canvas: HTMLCanvasElement, region = 0) {
  const ctx = canvas.getContext("2d")!;
  let n = 38;
  const rand = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
  };
  const sky = ctx.createLinearGradient(0, 0, 0, 150);
  sky.addColorStop(0, "#172335");
  sky.addColorStop(0.5, "#aa7165");
  sky.addColorStop(0.72, "#ffb263");
  sky.addColorStop(1, "#221622");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 660, 200);
  for (let i = 0; i < 165; i++)
    box(rand() * 660, rand() * 85, 1, 1, "#ffdfb79a");
  ctx.fillStyle = "#fff3cb";
  ctx.beginPath();
  ctx.arc(224, 57, 15, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 75; i++)
    box(rand() * 660, rand() * 77, rand() * 80, rand() * 3, "#edb48f25");
  for (const [k, col] of [
    "#654957",
    "#483749",
    "#2d2937",
    "#161921",
  ].entries()) {
    for (let x = 0; x < 660; x++) {
      const y =
        85 +
        15 * k +
        Math.sin(x / 37 + k) * 12 +
        Math.cos(x / 15) * 3 +
        rand() * 3;
      box(x, y, 1, 170 - y, col);
      if (rand() < 0.09) {
        const h = rand() * (k + 1) * 10 + 12;
        for (let j = 0; j < h; j += 2) {
          const r = Math.floor(j * 0.18 + rand() * 2);
          box(x - r, y - h + j, 2 * r + 1, 3, col);
        }
      }
    }
  }
  if (region === 1) {
    // Fractured slate walls, receding timbers and hanging brass lanterns.
    const light = ctx.createLinearGradient(0, 0, 0, 165);
    light.addColorStop(0, "#080a12");
    light.addColorStop(0.58, "#294458");
    light.addColorStop(1, "#071321");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 660, 170);
    for (let k = 0; k < 3; k++) {
      for (let x = 0; x < 660; x += 2) {
        const d =
          25 +
          14 * Math.cos(x / 28 + k) +
          Math.abs(9 - (x % 18)) * 2 +
          rand() * 5;
        box(x, 0, 2, d * (1.6 - k * 0.5), ["#17283a", "#101622", "#090b13"][k]);
        box(
          x,
          165 - d * (1.4 - k * 0.38),
          2,
          d * 1.4,
          ["#203242", "#12202d", "#0e131e"][k],
        );
      }
    }
    for (let x = 4; x < 660; x += 124) {
      box(x, 19, 14, 145, "#18151a");
      box(x + 12, 32, 2, 120, "#735143");
      box(x, 18, 125, 13, "#211b1c");
      box(x, 31, 124, 2, "#56392d");
      for (let y = 0; y < 31; y++) {
        box(x + 12 + y, 61 - y, 9, 2, "#231c1b");
        box(x + 118 - y, 61 - y, 9, 2, "#231c1b");
      }
      for (const y of [58, 120]) box(x - 2, y, 18, 6, "#0f1016");
      box(x + 62, 31, 2, 23, "#1a1612");
      const glow = ctx.createRadialGradient(x + 63, 59, 0, x + 63, 59, 42);
      glow.addColorStop(0, "#ffa32ad9");
      glow.addColorStop(1, "#ff630000");
      ctx.fillStyle = glow;
      ctx.fillRect(x + 20, 16, 86, 86);
      box(x + 58, 54, 10, 12, "#472417");
      box(x + 60, 56, 6, 8, "#ffcd67");
      box(x + 62, 57, 2, 6, "#fff2ab");
    }
    for (let i = 0; i < 85; i++)
      box(rand() * 660, 42 + rand() * 110, 1, 1, "#f9d8aead");
  }
  if (region >= 2) {
    const [skyTop, horizon, far, near, glow] = [
      [],
      [],
      ["#081427", "#74b3a5", "#23504d", "#0c2026", "#b6fff2"],
      ["#211936", "#d79774", "#594055", "#211b31", "#ffd899"],
      ["#390f20", "#ff923d", "#902d25", "#290f1a", "#ffda62"],
      ["#100e2c", "#a98ce1", "#524678", "#211932", "#89faff"],
    ][region];
    const air = ctx.createLinearGradient(0, 0, 0, 165);
    air.addColorStop(0, skyTop);
    air.addColorStop(0.76, horizon);
    air.addColorStop(1, near);
    ctx.fillStyle = air;
    ctx.fillRect(0, 0, 660, 165);
    for (let i = 0; i < 190; i++) box(rand() * 660, rand() * 120, 1, 1, glow);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(210, 53, region === 4 ? 30 : 19, 0, Math.PI * 2);
    ctx.fill();
    if (region === 5) {
      ctx.fillStyle = skyTop;
      ctx.beginPath();
      ctx.arc(210, 53, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const layer of [0, 1]) {
      const shade = layer ? near : far;
      for (let x = -10; x < 670; x += 24 + Math.floor(rand() * 28)) {
        const y = Math.floor(24 + rand() * 72 + layer * 30);
        if (region === 2) {
          box(x, y, 6, 165 - y, shade);
          for (let i = 0; i < 8; i++)
            box(x - 2 * i, y + i * 7, 4 + 4 * i, 10, shade);
          for (let i = 0; i < 6; i++)
            box(x + rand() * 32, rand() * 80 + 70, 2, 2, glow);
        } else if (region === 4) {
          for (let i = y; i < 165; i += 3)
            box(x - (i - y) * 0.55, i, 3 + (i - y) * 1.4, 4, shade);
          for (let i = 0; i < 6; i++)
            box(x + rand() * 32, rand() * 90 + 70, 1, 3, glow);
        } else {
          const lift = region === 5 ? Math.floor(rand() * 42) : 0;
          box(x, y, 21, 165 - y - lift, shade);
          for (let i = 0; i < 3; i++) box(x + i * 8, y - 6, 5, 7, shade);
          if (region === 5)
            for (let i = 0; i < 12; i++)
              box(x + i * 0.8, y - i * 2, 21 - i * 1.6, 3, shade);
          for (let i = y + 10; i < 150 - lift; i += 17)
            box(x + 8, i, 3, 7, glow);
        }
      }
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = 37 + rand() * 560;
    box(x, 143, 2, 22, "#180e0a");
    box(x - 1, 142, 4, 5, "#ffbf4f");
    const g = ctx.createRadialGradient(x, 144, 0, x, 144, 21);
    g.addColorStop(0, "#ff922b9a");
    g.addColorStop(1, "#ff7e2300");
    ctx.fillStyle = g;
    ctx.fillRect(x - 21, 123, 42, 42);
  }
  box(0, 163, 660, 37, "#211a20");
  for (let i = 0; i < 1200; i++)
    box(rand() * 660, 163 + rand() * 32, rand() * 10, rand() * 3, "#db977529");
}
export function creature(region: number, boss: boolean) {
  if (!region) return wolf;
  const [metal, light] = [
    ["", ""],
    ["#b28869", "#ff972b"],
    ["#80a89c", "#adffea"],
    ["#89788d", "#f6be73"],
    ["#b84929", "#ffd757"],
    ["#967aad", "#99eafa"],
  ][region];
  const dark = "#171323";
  const bodies = [
    "",
    '<path d="M5 25L9 14L18 10L11 10L4 18L8 7L22 9L32 4L40 10L38 18L32 20L40 27L30 23L26 16L16 18L13 27L13 17Z"/><path fill="' +
      metal +
      '" d="M23 10L32 6L38 11L32 14ZM9 15L16 11L10 18L6 24ZM26 14L34 16L36 21Z"/><path fill="' +
      light +
      '" d="M13 13H17V15H13ZM19 12H21V14H19ZM27 10H34V12H27Z"/>',
    '<path d="M3 18L9 5L15 10L19 2L29 5L35 16L29 14L39 27L26 23L24 29L17 24L10 28L14 17Z"/><path fill="' +
      metal +
      '" d="M10 15L20 4L27 6L19 7L14 15ZM20 16L26 13L34 24L25 20L23 26Z"/><path fill="' +
      light +
      '" d="M15 10H20V12H15ZM5 18H8V21H5ZM34 10H36V12H34Z"/>',
    '<path d="M12 27L16 13L12 10L17 8V3H27V9L34 11L39 28L29 24V29H24V21H20V28Z"/><path fill="' +
      metal +
      '" d="M16 8L18 4H26V7ZM15 12H29L24 19H18ZM27 10H33V15H27ZM5 4L14 19L12 21L4 8ZM9 21L16 16L17 18L10 23Z"/><path fill="' +
      light +
      '" d="M16 8H23V10H16ZM20 13H23V17H20Z"/>',
    '<path d="M1 17L9 9L8 4L17 10L22 3L38 1L31 11L41 13L32 21L40 25L25 24L21 29L17 20L7 17L4 20Z"/><path fill="' +
      metal +
      '" d="M15 13L24 5L34 3L24 10L34 13L21 17ZM4 16L10 11L15 13ZM24 20L32 17L29 21Z"/><path fill="' +
      light +
      '" d="M8 13H12V15H8ZM21 12L26 7L24 13ZM13 17H16V20H13Z"/>',
    '<path d="M6 23L11 8L16 12L22 3L28 10L35 6L32 16L39 28L25 23L21 30L17 22L9 27L14 16Z"/><path fill="' +
      metal +
      '" d="M12 11L20 15L15 21ZM24 13L33 9L27 16L34 24L24 20L21 26Z"/><path fill="' +
      light +
      '" d="M17 10H24V12H17ZM21 14L24 17L21 21L18 17ZM4 9H6V12H4ZM36 4H38V7H36Z"/>',
  ];
  return `<svg class="wolf" viewBox="0 -5 42 35" shape-rendering="crispEdges" fill="${dark}">${bodies[region]}${boss ? `<path fill="${light}" d="M13 -4L18 0L21 -5L24 0L29 -4L27 2H15Z"/>` : ""}</svg>`;
}
export function battlefield(w: Workshop) {
  const color = { red: "#ff9c49", blue: "#72daff", green: "#c2efa0" }[
    skills[w.hero!.skill].color
  ];
  const pack = Array.from(
    { length: activeZone(w).pack },
    (_, i) =>
      `<div class="beast ${zones[w.zone].boss || duel(activeZone(w)) ? "boss" : ""}" style="--rank:${i}"><small></small>${zones[w.zone].region === 1 && zones[w.zone].index < 2 ? wolf : creature(zones[w.zone].region, zones[w.zone].boss)}</div>`,
  ).join("");
  return `<div class="battle region${zones[w.zone].region}"><canvas width="660" height="200"></canvas><div class="fighter">${sprite(role(w.hero!))}</div>${pack}<span class="projectiles" data-skill="${w.hero!.skill}" aria-hidden="true" style="color:${color}"></span><i id="hit"></i><i id="hurt"></i></div>`;
}
