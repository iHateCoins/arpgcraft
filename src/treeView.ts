import {
  blocker,
  training,
  paths,
  rank,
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
import { orbIcon } from "./art.ts";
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
const action = (key: string, text: string, style = "") =>
  `<button class="${style}" data-act="${key}">${text}</button>`;
// Ranked paths store base costs. Always display the final price used by invest.
const researchNode = (id: NodeId) => nodes.find(n => n[0] === id)!;
function twig(w: Workshop, id: NodeId): string {
  const n = researchNode(id);
  const children = nodes.filter(
    (c) =>
      c[4] === id && !paths.some((path) => path.some((row) => row[0] === c[0])),
  );
  const status = owns(w, id)
    ? "owned"
    : n[4] && !owns(w, n[4])
      ? "locked"
      : w.gold >= n[3]
        ? "ready"
        : "saving";
  return `<li class="${status}">${action("node " + id, `<span>${n[2]}</span><small>${status === "owned" ? "✓ Owned" : (status === "locked" ? "Locked · " : "") + "◈ " + n[3]}</small>`)}${children.length ? `<ul>${children.map((c) => twig(w, c[0])).join("")}</ul>` : ""}</li>`;
}
function kit(w: Workshop) {
  const stock = startingStock(w.tree);
  return `<div class="kit-list">${provisions
    .map(([key, name], i) => {
      const ranks = provisionRanks[i],
        rank = ranks.filter(([id]) => owns(w, id)).length;
      const next = ranks[rank] && researchNode(ranks[rank][0]),
        index = orbs.findIndex((o) => o.id === key);
      return action(
        "node " + (next ?? ranks[rank - 1])[0],
        orbIcon(key) +
          `<span>${name}<small>${orbs[index].name} × ${stock[index]}</small></span><strong>${rank}/${ranks.length}<small>${next ? "◈ " + next[3] : "Max"}</small></strong>`,
        "item",
      );
    })
    .join("")}</div>`;
}
export function treeView(w: Workshop, i: number) {
  const branch = nodes.filter((n) => n[1] === i);
  return `<section class="tree"><h2>Arcane Research</h2>
 <div class="balance">◈ ${w.gold} gold · ${w.tree.owned.length} of ${nodes.length} owned</div>
 <small>Upgrades are permanent. Unspent gold is lost on death or retirement.</small>
 <div class="seals">${branches.map((name, j) => `<button data-act="branch ${j}" aria-label="${name}" aria-pressed="${i === j}">${seal(j)}<small>${["Forge", "Salvage", "Gold", "Recruits", "Loot", "Kit"][j]}</small></button>`).join("")}</div>
 <h3>${branches[i]}</h3>
 <small>${["Conserve glyphs and refine regional materials.", "Recover more glyphs from unwanted gear.", "Expand storage and earn more gold.", "Shape future recruits. Living champions keep their builds.", "Find more gear and materials.", "Starting glyphs for your next champion. Each rank adds one. Unused supplies expire at run end."][i]}</small>
 ${i === 3 ? action("exclusions", `Exclusions · ${jobs(w.tree).length} classes eligible`) : ""}
 ${
   i === 5
     ? kit(w)
     : `<div class="trunk"></div><ul class="roots ${i === 3 ? "recruitment" : ""}">${branch
         .filter((n) => !n[4])
         .map((n) => twig(w, n[0]))
         .join(
           i === 3
             ? '</ul><h3>Exclusion slots</h3><ul class="roots limits">'
             : "",
         )}</ul>`
 }
 ${
   i === 1 || i === 4
     ? `<h3>Advanced training</h3><div class="training">${training
         .map(([key, branch, name], j) => {
           if (i !== branch) return "";
           const count = rank(w, key),
             path = paths[j],
             node = researchNode((path[count] ?? path[count - 1])[0]);
           const parent = nodes.find((p) => p[0] === node[4]);
           const note =
             count === path.length
               ? "Max"
               : parent && !owns(w, parent[0])
                 ? "Requires " + parent[2]
                 : "◈ " + node[3];
           return action(
             "node " + node[0],
             `<b>${name} · ${count}/${path.length}</b><small>${note}</small>`,
           );
         })
         .join("")}</div>`
     : ""
 }
 <small>Tap a node for details. All purchases are permanent.</small></section>`;
}
const notes = [
  "The trial pieces are piling up faster than I can label them.",
  "Even a broken inscription has something to teach us.",
  "A light purse lends remarkable clarity to the accounts.",
  "The Ministry lists their crimes. I keep a separate list of their talents.",
  "Half our early specimens went out with the sweepings.",
  "I pack each kit as if I were going myself.",
];
export function nodeView(w: Workshop, id: NodeId) {
  const n = researchNode(id),
    msg = blocker(w, id);
  return `<section class="tree">${seal(n[1])}<h3>${branches[n[1]]}</h3><h2>${n[2]}</h2><p>${n[5]}</p><p class="aside">${notes[n[1]]}</p>
 ${msg ? `<p class="balance">${msg} · ◈ ${n[3]}</p>` : `<p class="balance">◈ ${w.gold} → ${w.gold - n[3]} gold</p><p>This purchase is permanent. No refunds.</p>${action("invest " + id, "Spend " + n[3] + " gold", "primary")}`}
 ${action("branch " + n[1], "Back to research")}</section>`;
}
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
