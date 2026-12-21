import {
  blocker,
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
import { skills } from "./characters.ts";

const seals = [
  "M16 2L20 12L30 16L20 20L16 30L12 20L2 16L12 12Z M16 10L16 22M10 16H22",
  "M4 14L10 4H22L28 14L16 29Z M4 14H28M10 4L13 14L16 29L19 14L22 4",
  "M4 10L11 17L16 5L21 17L28 10L25 24H7ZM7 27H25M7 21H25",
  "M5 26L25 6M7 5L27 25M4 20L12 28M20 28L28 20M7 5L8 11M7 5L13 6M25 6L19 7M25 6L24 12",
  "M2 16Q16 -2 30 16Q16 34 2 16ZM16 10L20 16L16 22L12 16Z",
];
const seal = (i: number) =>
  `<svg width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 32 32" aria-hidden="true"><path d="${seals[i]}"/></svg>`;
const action = (key: string, text: string, style = "") =>
  `<button class="${style}" data-act="${key}">${text}</button>`;
function twig(w: Workshop, id: NodeId): string {
  const n = nodes.find((n) => n[0] === id)!;
  const children = nodes.filter((c) => c[4] === id);
  const status = owns(w, id)
    ? "owned"
    : n[4] && !owns(w, n[4])
      ? "locked"
      : w.gold >= n[3]
        ? "ready"
        : "saving";
  return `<li class="${status}">${action("node " + id, `<span>${n[2]}</span><small>${status === "owned" ? "✓ Owned" : (status === "locked" ? "Locked · " : "") + "◈ " + n[3]}</small>`)}${children.length ? `<ul>${children.map((c) => twig(w, c[0])).join("")}</ul>` : ""}</li>`;
}
export function treeView(w: Workshop, i: number) {
  const branch = nodes.filter((n) => n[1] === i);
  return `<section class="tree"><h2>Artificer tree</h2>
 <div class="balance">◈ ${w.gold} gold · ${w.tree.owned.length} of ${nodes.length} owned</div>
 <small>Upgrades are permanent. Unspent gold is lost on death or retirement.</small>
 <div class="seals">${branches.map((name, j) => `<button data-act="branch ${j}" aria-label="${name}" aria-pressed="${i === j}">${seal(j)}<small>${["Forge", "Salvage", "Gold", "Recruits", "Loot"][j]}</small></button>`).join("")}</div>
 <h3>${branches[i]}</h3>
 <small>${["Conserve glyphs and refine regional materials.", "Recover more glyphs from unwanted gear.", "Expand storage and earn more gold.", "Shape future recruits. Living champions keep their builds.", "Find more gear and materials."][i]}</small>
 ${i === 3 ? action("exclusions", `Exclusions · ${jobs(w.tree).length} classes eligible`) : ""}
 <div class="trunk"></div><ul class="roots ${i === 3 ? "recruitment" : ""}">${branch
   .filter((n) => !n[4])
   .map((n) => twig(w, n[0]))
   .join(
     i === 3 ? '</ul><h3>Exclusion slots</h3><ul class="roots limits">' : "",
   )}</ul>
 <small>Tap a node for details. All purchases are permanent.</small></section>`;
}
export function nodeView(w: Workshop, id: NodeId) {
  const n = nodes.find((n) => n[0] === id)!,
    msg = blocker(w, id);
  return `<section class="tree">${seal(n[1])}<h3>${branches[n[1]]}</h3><h2>${n[2]}</h2><p>${n[5]}</p>
 ${msg ? `<p class="balance">${msg} · ◈ ${n[3]}</p>` : `<p class="balance">◈ ${w.gold} → ${w.gold - n[3]} gold</p><p>This purchase is permanent. No refunds.</p>${action("invest " + id, "Spend " + n[3] + " gold", "primary")}`}
 ${action("branch " + n[1], "Back to tree")}</section>`;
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
 ${action("branch 3", "Back to tree")}`;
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
