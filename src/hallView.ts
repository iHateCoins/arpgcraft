// The Hall of Remembrance: a wall of niches, and a memorial for each champion.
import { zones, difficultyName } from "./campaign.ts";
import { skills } from "./characters.ts";
import { exile } from "./journalView.ts";
import { equipmentIcon } from "./art.ts";
import { sprite, creature } from "./side.ts";
import type { Workshop } from "./run.ts";

type Fallen = Workshop["hall"][number];
export type Rest = {
  name: string;
  skill?: Fallen["skill"];
  tier: number;
  victor: boolean;
  snapshot?: Fallen["snapshot"];
  /** Only the fallen leave a report of their last fight. */
  report?: Fallen;
};
/** Everyone remembered, victors first, newest first in each group. Old saves know some victors by name alone. */
export function remembered(w: Pick<Workshop, "hall" | "victories" | "legends">): Rest[] {
  const legends = w.legends ?? [];
  const nameless = w.victories.slice(0, w.victories.length - legends.length);
  return [
    ...[...legends].reverse().map((l) => ({ name: l.name, skill: l.skill, tier: l.tier, victor: true, snapshot: l.snapshot })),
    ...[...nameless].reverse().map((name) => ({ name, tier: 0, victor: true })),
    ...w.hall.map((r) => ({ name: r.name, skill: r.skill, tier: r.tier ?? 0, victor: false, snapshot: r.snapshot, report: r })),
  ];
}
/** The run that went furthest, once there are two to compare. */
export function furthest(all: Rest[]) {
  const fallen = all.filter((r) => r.report);
  if (fallen.length < 2) return undefined;
  const depth = (r: Rest) => r.tier * zones.length + r.report!.zone;
  return fallen.reduce((a, b) => (depth(b) > depth(a) ? b : a));
}
/** One bare niche always waits. */
export const niches = (fallen: number) => Math.max(9, Math.ceil((fallen + 1) / 3) * 3);

const btn = (act: string, text: string, cls = "", label = "") =>
  `<button data-act="${act}" class="${cls}" ${label ? `aria-label="${label}"` : ""}>${text}</button>`;
const place = (region: number) => `style="--place:var(--bg${region})"`;
const candle = (height: number, side = "") => `<i class="candle ${side}" style="--wax:${height}px" aria-hidden="true"></i>`;
const stop = (r: Rest) => `${r.tier ? difficultyName(r.tier) + " · s" : "S"}top ${r.report!.zone + 1}`;
const figure = (r: Rest) => (r.skill ? sprite(skills[r.skill].role) : "");
const bar = (back: string, heading: string, more = "") =>
  `<div class="bench-bar">${back}<span>${heading}</span>${more || "<i></i>"}</div>`;

export function hallPage(w: Workshop) {
  const all = remembered(w), victors = all.filter((r) => r.victor), fallen = all.filter((r) => !r.victor), best = furthest(all);
  const [first, ...others] = victors;
  const niche = (r: Rest, i: number) => {
    const title = r === best ? `Furthest · ${stop(r).replace("Stop", "stop")}` : r.victor ? difficultyName(r.tier) : r.tier ? stop(r) : `Fell at stop ${r.report!.zone + 1}`;
    return btn("rest " + all.indexOf(r),
      `<i class="alcove" ${place(r.report ? zones[r.report.zone].region : 5)}>${figure(r)}${candle(r.victor ? 26 : Math.max(8, 30 - 4 * i))}</i><b>${r.name}</b><small>${title}</small>`,
      `niche ${r.victor ? "crowned" : ""} ${r === best ? "best" : ""} ${i ? "" : "newest"}`);
  };
  const row = (text: string) => `<h3 class="hall-line">${text}</h3>`;
  return `<div class="hall">${bar(btn("leaveHall", "‹ Back"), "Hall of Remembrance")}
 <section class="shrine">${candle(30)}${candle(19)}${first
    ? btn("rest 0", `<i class="alcove" ${place(5)}>${figure(first)}</i>`, "great crowned", `${first.name}, who broke the Crownless`)
    : '<div class="great"><i class="alcove bare"></i></div>'}${candle(19)}${candle(30)}</section>
 <div class="shrine-words">${first
    ? `<b>${first.name} broke the Crownless</b><small>${first.skill ? skills[first.skill].role + " · " : ""}${difficultyName(first.tier)}</small>`
    : "<b>The Crownless still stands</b><small>This place is kept for whoever ends it</small>"}</div>
 ${others.length ? `${row("Victors before")}<div class="niches few">${others.map(niche).join("")}</div>` : ""}
 ${row(fallen.length ? `The fallen · ${fallen.length}` : "No one has fallen yet")}<div class="niches">${fallen.map(niche).join("")}${'<span class="niche"><i class="alcove bare"></i></span>'.repeat(niches(fallen.length) - fallen.length)}</div>
 ${w.graduates.length ? `<p class="returned"><b>Returned from the Foundry</b>${w.graduates.join(" · ")}</p>` : ""}</div>`;
}
const lower = (s: string) => s[0].toLowerCase() + s.slice(1);
export function memorialPage(w: Workshop, at: number) {
  const all = remembered(w), r = all[at], f = r.report, z = f && zones[f.zone];
  const past = r.skill && r.snapshot?.origin !== undefined ? exile(r.name, r.skill, r.snapshot.origin) : undefined;
  const about = [r.skill && skills[r.skill].role, r.skill, past && "Age " + past.age].filter(Boolean).join(" · ");
  const gear = r.snapshot?.gear ?? [];
  const end = f && z
    ? { face: creature(z.region, z.index), title: "Taken by " + z.enemy.replace(/^The /, "the "),
        note: `At ${z.name}${f.remaining !== undefined ? `, with ${f.remaining}% life left` : z.count > 1 ? `, ${f.kills} of ${z.count} slain` : ""}` }
    : { face: figure(r), title: "Broke the Crownless", note: `Walked the whole road on ${difficultyName(r.tier)} and lived` };
  const tallies: [string, string][] = f
    ? [[`${f.zone + 1} / ${zones.length}`, r.tier ? "Road · " + difficultyName(r.tier) : "Road"], [f.dealt.toLocaleString("en"), "Damage"], [Math.round(f.elapsed / 10) + "s", "Time"],
       ...(f.lostGold !== undefined ? [[(f.lostGold + f.gold).toLocaleString("en"), "Gold lost"] as [string, string]] : [])]
    : [];
  const page = `<div class="hall memorial ${r.victor ? "crowned" : ""}">${bar(btn("hallWall", "‹ Hall"), "", f ? btn("lastFight " + at, "The fight") : "")}
 <section class="shrine">${candle(46)}${candle(28)}<div class="great"><i class="alcove" ${place(z ? z.region : 5)}>${figure(r)}</i></div>${candle(52)}${candle(34)}</section>
 <h1>${r.name}</h1><p class="about">${about}</p>
 ${past ? `<div class="epitaph"><q>${past.quote}</q><p><b>${past.job}, sent east for ${lower(past.charge)}.</b> ${past.truth}</p></div>` : ""}
 <div class="ending"><i ${place(z ? z.region : 5)}>${end.face}</i><div><b>${end.title}</b><small>${end.note}</small></div></div>
 ${tallies.length ? `<div class="tallies">${tallies.map(([n, k]) => `<span><b>${n}</b><small>${k}</small></span>`).join("")}</div>` : ""}
 ${gear.length
    ? btn("worn " + at, `<small>${r.victor ? "Worn on the last day" : "Buried with"} ›</small><span>${gear.map((it) => equipmentIcon(it)).join("")}</span>`, "grave-goods")
    : f?.items.length ? `<p class="returned"><b>Buried with</b>${f.items.join(" · ")}</p>` : ""}</div>`;
  const turn = (by: number, text: string) => btn("rest " + ((at + by + all.length) % all.length), text);
  return { page, panel: all.length > 1 ? `<div class="dock forge-panel"><div class="turns">${turn(-1, "‹ Previous")}${turn(1, "Next ›")}</div></div>` : "" };
}
