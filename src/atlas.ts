import { activeZone, clearedStops, depths, regions, traits, zones, difficultyName } from "./campaign.ts";
import { materials } from "./loot.ts";
import { creature, sprite } from "./side.ts";
import { materialIcon } from "./art.ts";
import { landscapes } from "./pages.ts";
import { role, type Workshop } from "./run.ts";

// Coordinates follow the painting, which is treated as 800 by 1000.
const W = 800, H = 1000, view = { w: 320, h: 290 };
type Point = [number, number];
/** The window each region fills when opened, and its six stops along the painted road. */
export const places: { at: Point; stops: Point[] }[] = [
  { at: [80, 680], stops: [[112, 908], [160, 886], [207, 850], [257, 856], [312, 846], [361, 806]] },
  { at: [430, 535], stops: [[486, 778], [515, 740], [565, 737], [614, 724], [657, 704], [674, 648]] },
  { at: [45, 385], stops: [[314, 614], [264, 601], [216, 573], [184, 530], [137, 502], [110, 446]] },
  { at: [440, 250], stops: [[464, 448], [516, 464], [556, 432], [602, 414], [648, 392], [690, 344]] },
  { at: [60, 105], stops: [[312, 358], [262, 332], [203, 312], [264, 274], [215, 238], [198, 178]] },
  { at: [455, 15], stops: [[488, 227], [544, 213], [566, 170], [612, 150], [658, 124], [620, 66]] },
];
// Kept clear of the edges so every name fits.
const seals: Point[] = [[256, 836], [640, 640], [128, 440], [676, 342], [198, 172], [620, 96]];
const curve = (points: Point[]) =>
  points.map(([x, y], i) => {
    if (!i) return `M${x} ${y}`;
    const a = points[i - 2] ?? points[i - 1], b = points[i - 1], d = points[i + 1] ?? [x, y];
    return `C${b[0] + (x - a[0]) / 6} ${b[1] + (y - a[1]) / 6} ${x - (d[0] - b[0]) / 6} ${y - (d[1] - b[1]) / 6} ${x} ${y}`;
  }).join("");
const spot = ([x, y]: Point, [ox, oy]: Point, w: number, h: number) =>
  `left:${(100 * (x - ox)) / w}%;top:${(100 * (y - oy)) / h}%`;
const act = (action: string, style: string, place: string, label: string, body: string) =>
  `<button data-act="${action}" class="${style}" style="${place}" aria-label="${label}">${body}</button>`;

/** `region` -1 shows the whole realm. `pick` is a stop within the open region. */
export function atlas(w: Workshop, region?: number, pick?: number) {
  const done = clearedStops(w.zone), here = Math.min(5, Math.floor(w.zone / 10));
  const open = region === undefined || Number.isNaN(region) ? here : region;
  const title = `<p class="tally">${w.tier ? difficultyName(w.tier) + " · " : ""}${done} of 36 stops cleared</p>`;
  if (open < 0) {
    const roads = places.map((p, i) => {
      const n = Math.max(0, Math.min(6, done - i * 6));
      return `<path d="${curve(p.stops)}" class="way"/>${n > 1 ? `<path d="${curve(p.stops.slice(0, n))}" class="walked"/>` : ""}`;
    }).join("");
    return `<div class="atlas-page"><h2>The Realm</h2>${title}
    <div class="atlas realm"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${roads}</svg>
    ${regions.map((r, i) => act(`road ${i}`, `seal ${i < here || done === 36 ? "done" : i === here ? "here" : "ahead"}`, spot(seals[i], [0, 0], W, H), `${r.name}, ${Math.max(0, Math.min(6, done - i * 6))} of 6 cleared`,
      `<i>${creature(i, 9)}</i><b>${r.name}</b>`)).join("")}</div>
    <p class="tip">Tap a region to see its road.</p></div>`;
  }
  const { at, stops } = places[open], n = Math.max(0, Math.min(6, done - open * 6));
  const chosen = pick === undefined || Number.isNaN(pick) ? Math.min(5, n) : pick;
  const z = activeZone({ zone: open * 10 + depths[chosen], draft: w.draft, tier: w.tier });
  const state = (k: number) => (k < n ? "done" : k === n && open === here ? "here" : "ahead");
  const pins = stops.map((p, k) => {
    const s = zones[open * 10 + depths[k]];
    return act(`road ${open} ${k}`, `pin ${state(k)} ${s.boss ? "lair" : s.elite ? "elite" : ""} ${k === chosen ? "picked" : ""}`, spot(p, at, view.w, view.h), `${s.name}, ${state(k) === "done" ? "cleared" : state(k) === "here" ? "next stop" : "ahead"}`,
      `${s.boss ? `<i>${creature(open, 9)}</i>` : `<b>${k < n ? "✓" : k + 1}</b>`}${state(k) === "here" && w.hero ? sprite(role(w.hero)) : ""}`);
  }).join("");
  const zoom = `background-size:${(100 * W) / view.w}% auto;background-position:${(100 * at[0]) / (W - view.w)}% ${(100 * at[1]) / (H - view.h)}%`;
  return `<div class="atlas-page"><h2>${regions[open].name}</h2>${title}
  <div class="atlas near" style="${zoom}"><svg viewBox="${at[0]} ${at[1]} ${view.w} ${view.h}" aria-hidden="true"><path d="${curve(stops)}" class="way"/>${n ? `<path d="${curve(stops.slice(0, Math.min(6, n + 1)))}" class="walked"/>` : ""}</svg>${pins}</div>
  <div class="legs">${open ? `<button data-act="road ${open - 1}" aria-label="Previous region">‹</button>` : "<span></span>"}<button data-act="road -1">Whole realm</button>${open < 5 ? `<button data-act="road ${open + 1}" aria-label="Next region">›</button>` : "<span></span>"}</div>
  <section class="waypoint"><small>${z.boss ? "Boss" : z.elite ? "Elite" : "Stop " + (chosen + 1)} · Level ${open * 10 + depths[chosen] + 1}${chosen < n ? " · Cleared" : ""}</small><h3>${z.name}</h3>
  <p>${z.boss || z.elite ? z.enemy : z.count + " × " + z.enemy} · ${z.hint}</p>${z.trait ? `<p class="trait"><b>${traits[z.trait].name}</b> ${traits[z.trait].text}</p>` : ""}
  ${open <= here ? `<p class="aside">${landscapes[open]}</p>` : ""}<p class="found">${materialIcon(open)} Found here · ${materials[open].name}</p></section></div>`;
}
