import {
  blocker,
  training,
  paths,
  startingStock,
  provisionRanks,
  provisions,
  branches,
  jobs,
  linkCount,
  lists,
  nodes,
  owns,
  possible,
  slots,
  type Exclusions,
  type NodeId,
} from "./tree.ts";
import type { Workshop } from "./run.ts";
import { orbs } from "./orbs.ts";
import { coin, coinIcon, equipmentIcon, icon, materialIcon, orbIcon, salvage, skillIcon, supportIcon } from "./art.ts";
import type { Base } from "./items.ts";
import { skills } from "./characters.ts";

const seals = [
  "M16 2L20 12L30 16L20 20L16 30L12 20L2 16L12 12Z M16 10L16 22M10 16H22",
  "M4 14L10 4H22L28 14L16 29Z M4 14H28M10 4L13 14L16 29L19 14L22 4",
  "M4 10L11 17L16 5L21 17L28 10L25 24H7ZM7 27H25M7 21H25",
  "M5 26L25 6M7 5L27 25M4 20L12 28M20 28L28 20M7 5L8 11M7 5L13 6M25 6L19 7M25 6L24 12",
  "M2 16Q16 -2 30 16Q16 34 2 16ZM16 10L20 16L16 22L12 16Z",
  "M10 4H22M12 4V12L5 24Q4 28 9 28H23Q28 28 27 24L20 12V4M9 18H23M16 20V26M13 23H19",
];
const seal = (i: number) =>
  `<svg width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 32 32" aria-hidden="true"><path d="${seals[i]}"/></svg>`;
const action = (key: string, text: string, style = "", disabled = false) =>
  `<button class="${style}" data-act="${key}" ${disabled ? "disabled" : ""}>${text}</button>`;
// Ranked paths store base costs. Always display the final price used by invest.
const researchNode = (id: NodeId) => nodes.find((n) => n[0] === id)!;

type Star = { chain: NodeId[]; name: string; at: [number, number]; art: () => string };
const gear = (base: Base, level = 1) => () => equipmentIcon({ base, level, make: level > 3 ? 0 : undefined });
const orb = (id: Parameters<typeof orbIcon>[0]) => () => orbIcon(id);
const one = (id: NodeId, x: number, y: number, art: () => string): Star => ({ chain: [id], name: researchNode(id)[2], at: [x, y], art });
const ranked = (key: (typeof training)[number][0], x: number, y: number, art: () => string): Star => {
  const i = training.findIndex((row) => row[0] === key);
  return { chain: paths[i].map((row) => row[0]) as NodeId[], name: training[i][2], at: [x, y], art };
};
const kitAt: [number, number][] = [[62, 62], [180, 96], [298, 62], [112, 236], [248, 236], [112, 384], [248, 384]];
/** One constellation per branch. Positions follow a chart 360 wide. Ranks share a star. */
export const charts: Star[][] = [
  [
    one("spark", 180, 62, orb("awaken")), one("focus", 84, 196, () => materialIcon(1)),
    one("golden", 272, 224, orb("ignite")), one("master", 132, 352, () => materialIcon(5)),
  ],
  [
    one("scrap", 180, 62, () => salvage(10)), one("salvage", 78, 172, () => salvage(11)), one("rare", 280, 188, gear("Garnet ring", 50)),
    ranked("extract", 60, 312, orb("add")), ranked("refine", 138, 432, orb("reroll")),
    one("distill", 292, 324, () => materialIcon(5)), ranked("echoes", 246, 454, orb("extend")),
  ],
  [
    one("purse", 180, 62, () => coinIcon), one("bargain", 82, 188, () => icon(14)), one("chest", 276, 172, () => salvage(11)),
    one("windfall", 116, 328, orb("extend")), one("vault", 288, 316, () => icon(15)),
  ],
  [
    one("link2", 180, 62, () => supportIcon("Aegis")), one("lining", 78, 170, gear("Leather jerkin", 30)), one("link3", 262, 178, () => supportIcon("Tempo")),
    one("edge", 66, 306, gear("Cinder blade", 50)), one("link4", 296, 306, () => supportIcon("Keen")), one("link5", 208, 414, () => supportIcon("Drive")),
    one("support1", 180, 650, () => supportIcon("Bulwark")), one("skill1", 88, 764, () => skillIcon("Shadow step")), one("support2", 290, 738, () => supportIcon("Sunder")),
    one("skill2", 60, 902, () => skillIcon("Storm palm")), one("class1", 186, 876, gear("Greathelm", 30)), one("class2", 298, 942, gear("Greathelm", 50)),
  ],
  [
    one("scout", 180, 210, gear("Yew longbow", 30)), ranked("quantity", 180, 62, () => salvage(10)), ranked("find", 58, 118, gear("Garnet ring", 50)),
    ranked("glyphs", 302, 118, orb("reroll")), one("prospect", 88, 318, () => materialIcon(2)), one("relic", 280, 318, gear("Cinder locket", 50)),
    one("cache", 60, 454, () => salvage(11)), ranked("region", 172, 444, () => materialIcon(4)), ranked("treasure", 298, 454, gear("Oak shield", 50)),
  ],
  provisions.map(([key, name], i) => ({ chain: provisionRanks[i].map((row) => row[0]) as NodeId[], name, at: kitAt[i], art: orb(key) })),
];
const short = ["Forge", "Salvage", "Gold", "Recruits", "Loot", "Kit"];
const purposes = [
  "Keep more glyphs and get more from materials.",
  "Recover more glyphs from unwanted gear.",
  "Expand storage and earn more gold.",
  "Shape future recruits. Living champions keep their builds.",
  "Find more gear and materials.",
  "Extra starting glyphs for every future champion.",
];
type State = "owned" | "ready" | "saving" | "locked";
const nextOf = (w: Workshop, s: Star) => s.chain.find((id) => !owns(w, id));
function state(w: Workshop, s: Star): State {
  const id = nextOf(w, s);
  if (!id) return "owned";
  const n = researchNode(id);
  return n[4] && !owns(w, n[4]) ? "locked" : w.gold >= n[3] ? "ready" : "saving";
}
const starOf = (id: NodeId) => {
  for (const [branch, stars] of charts.entries()) {
    const star = stars.find((s) => s.chain.includes(id));
    if (star) return { branch, star };
  }
  throw new Error(id);
};
/** Where to look first: the highest star that can be bought now, then the cheapest goal in reach. */
function suggest(w: Workshop, i: number) {
  const now = charts[i].filter((s) => state(w, s) === "ready").sort((a, b) => a.at[1] - b.at[1]);
  const soon = charts[i].filter((s) => state(w, s) === "saving").sort((a, b) => researchNode(nextOf(w, a)!)[3] - researchNode(nextOf(w, b)!)[3]);
  return (now[0] ?? soon[0] ?? charts[i][0]).chain[0];
}
function plate(w: Workshop, id: NodeId) {
  const { star } = starOf(id), next = nextOf(w, star), count = star.chain.filter((k) => owns(w, k)).length;
  const n = researchNode(next ?? star.chain.at(-1)!), msg = next ? blocker(w, next) : "", how = state(w, star);
  const kind = next && n[1] === 5 ? orbs.findIndex((o) => o.id === provisions[charts[5].indexOf(star)][0]) : -1;
  return `<section class="plate ${how}" aria-live="polite"><div class="plate-art">${star.art()}</div><div><h3>${star.name}</h3>
 ${star.chain.length > 1 ? `<small>Rank ${count} of ${star.chain.length}${kind >= 0 ? ` · Kits start with ${startingStock(w.tree)[kind]}` : ""}</small>` : ""}<p>${n[5]}</p></div>
 ${!next ? `<p class="done">✓ ${star.chain.length > 1 ? "All ranks learned" : "Learned"}</p>` : msg ? `<p class="blocked"><span>${msg}</span><b>${coin(n[3])}</b></p>` : action("invest " + next, `Learn ${star.chain.length > 1 ? "rank " + (count + 1) : "it"} ${coin(n[3])}`, "primary")}</section>`;
}
/** `lit` is an upgrade bought a moment ago. Its star ignites once. */
export function treePage(w: Workshop, i: number, picked?: NodeId, lit?: NodeId) {
  const stars = charts[i], pick = picked && starOf(picked).branch === i ? picked : suggest(w, i), chosen = starOf(pick).star;
  const tall = Math.max(...stars.map((s) => s.at[1])) + 92, kindled = lit && starOf(lit).star;
  const links = stars.flatMap((s) => {
    const parent = researchNode(s.chain[0])[4];
    if (!parent) return [];
    const from = starOf(parent).star, [x1, y1] = from.at, [x2, y2] = s.at, bend = (x2 - x1) * 0.12;
    const has = owns(w, parent), mine = owns(w, s.chain[0]);
    const path = `M${x1} ${y1}Q${(x1 + x2) / 2 + (y2 - y1) * 0.08} ${(y1 + y2) / 2 - bend} ${x2} ${y2}`;
    return [`<path d="${path}" pathLength="100" class="${mine ? "lit" : has ? "open" : "dark"} ${kindled === s ? "kindle" : ""}"/>`];
  });
  const counts = charts.map((c) => { const all = c.flatMap((s) => s.chain); return [all.filter((id) => owns(w, id)).length, all.length]; });
  const ready = charts.map((c) => c.some((s) => state(w, s) === "ready"));
  return `<section class="study sky-${i}"><h2>Arcane Research <small>${w.tree.owned.length} / ${nodes.length}</small></h2>
 <div class="signs">${branches.map((name, j) => `<button data-act="branch ${j}" aria-label="${name}, ${counts[j][0]} of ${counts[j][1]} learned${ready[j] ? ", upgrade affordable" : ""}" aria-pressed="${i === j}">${seal(j)}<b>${short[j]}</b><small>${counts[j].join("/")}</small>${ready[j] ? '<i class="spark"></i>' : ""}</button>`).join("")}</div>
 <div class="chart"><p class="purpose"><b>${branches[i]}</b>${purposes[i]}</p>
 <div class="stars" style="aspect-ratio:360/${tall}"><svg viewBox="0 0 360 ${tall}" aria-hidden="true">${links.join("")}</svg>
 ${i === 3 ? `<div class="chart-note" style="top:${(100 * 564) / tall}%"><b>Exclusions</b>${action("exclusions", `Choose what never to recruit · ${jobs(w.tree).length} classes eligible`)}</div>` : ""}
 ${stars.map((s) => {
   const how = state(w, s), next = nextOf(w, s), count = s.chain.filter((id) => owns(w, id)).length, many = s.chain.length > 1;
   const arc = many ? `<svg class="ranks" viewBox="0 0 72 72" aria-hidden="true">${s.chain.map((_, k) => `<circle cx="36" cy="36" r="33.500" pathLength="${s.chain.length * 10}" stroke-dasharray="8.200 ${s.chain.length * 10 - 8.2}" stroke-dashoffset="${-(k * 10 + 0.9)}" class="${k < count ? "full" : ""}"/>`).join("")}</svg>` : "";
   return `<button data-act="node ${next ?? s.chain.at(-1)}" class="star ${how} ${count ? "begun" : ""} ${s === chosen ? "picked" : ""} ${kindled === s ? "kindle" : ""}" style="left:${s.at[0] / 3.6}%;top:${(100 * s.at[1]) / tall}%"
 aria-label="${s.name}${many ? `, ${count} of ${s.chain.length}` : ""}, ${how === "owned" ? "learned" : how === "locked" ? "locked" : `${researchNode(next!)[3]} gold`}"><span class="orbit"><span class="emblem">${s.art()}</span>${arc}</span><b>${s.name}</b><small>${how === "owned" ? "Learned" : coin(researchNode(next!)[3])}</small></button>`;
 }).join("")}</div></div>${plate(w, pick)}</section>`;
}
/* Exclusions */
export function exclusionView(w: Workshop) {
  const t = w.tree;
  return `<h2>Recruitment</h2><small>${linkCount(t)} support slots · Three different classes required</small>
 <p>${w.hero ? "Choose exclusions for future recruits. Your champion keeps their current build." : "These recruits are locked. Choose a champion to edit exclusions for the next group."}</p>
 ${(["classes", "skills", "supports"] as const)
   .map((key) => {
     const count = slots(t, key);
     return (
       `<h3>${key} · ${count} ${count === 1 ? "slot" : "slots"}</h3>` +
       (count
         ? `<div class="exclude">${lists[key]
             .map((s) => {
               const checked = (t.excluded[key] as string[]).includes(s);
               return `<label><input type="checkbox" name="${key}" value="${s}" ${checked ? "checked" : ""} ${!w.hero ? "disabled" : ""}><span>${s}${key === "skills" ? "<small>" + skills[s as keyof typeof skills].role + "</small>" : ""}</span></label>`;
             })
             .join("")}</div>`
         : "<small>Unlock a slot in Recruitment.</small>")
     );
   })
   .join("")}
 <p id="eligible"></p>${w.hero && t.owned.some((n) => /^(class|skill|support)/.test(n)) ? action("applyExclusions", "Save for future recruits", "primary") : ""}
 ${action("branch 3", "Back to research")}`;
}
export function exclusionDraft(w: Workshop, el: HTMLDialogElement) {
  const selected = (name: string) =>
    Array.from(
      el.querySelectorAll<HTMLInputElement>(
        'input[name="' + name + '"]:checked',
      ),
      (e) => e.value,
    );
  const excluded = {
    classes: selected("classes"),
    skills: selected("skills"),
    supports: selected("supports"),
  } as Exclusions;
  const t = { ...w.tree, excluded },
    ok = possible(t);
  const remaining = jobs(t);
  const save = el.querySelector<HTMLButtonElement>(
    '[data-act="applyExclusions"]',
  );
  if (save) save.disabled = !ok;
  el.querySelector("#eligible")!.textContent = ok
    ? "Eligible · " + remaining.join(", ")
    : remaining.length < 3
      ? "Leave at least three classes with enough compatible supports."
      : "You selected more exclusions than you own.";
  return excluded;
}
