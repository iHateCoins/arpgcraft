import { type Workshop, role } from "./run.ts";
import {
  actions,
  canAddDismantle,
  blank,
  decision,
  fits,
  rarities,
  validRule,
  match,
  value,
  type Rule,
} from "./loot.ts";
import { bases, itemName, stats, type Base, type Item } from "./items.ts";
import { affixes, bonus } from "./affixes.ts";
import { rarity } from "./orbs.ts";
import { equipmentIcon } from "./art.ts";
const button = (a: string, label: string, disabled = false) =>
  `<button data-act="${a}" ${disabled ? "disabled" : ""}>${label}</button>`;
const label = (r: Rule) =>
  [
    r.quality !== "Any" && r.quality,
    r.base !== "Any" && itemName({ base: r.base as Base }),
    r.fit !== "Any" && r.fit + " fit",
    r.min > 1 && "Level ≥ " + r.min,
    r.max < 100 && "Level ≤ " + r.max,
    r.stat !== "Any" && affixes[r.stat as keyof typeof affixes].name,
    r.tier && "T" + r.tier + " or better",
    r.count && r.count + "+ modifiers",
  ]
    .filter(Boolean)
    .join(" · ") || "All eligible gear";
export function panel(w: Workshop) {
  return `<h2>Loot filter</h2><p>First match wins on a successful return. Unmatched items and uniques stay safe.</p>
<div class="pair">${button("rules-toggle", w.filters ? "Pause filter" : "Enable filter")}${button("rules-preview", "Preview")}</div>
${!w.filters ? "<p>Paused · Everything will be kept.</p>" : ""}
${w.rules.map((r, i) => `<section class="rule"><button data-act="rules-edit ${i}"><b>${i + 1} · ${r.action}${r.enabled ? "" : " · Off"}</b><small>${label(r)}</small></button><div class="pair">${button("rules-up " + i, "↑ Up", !i)}${button("rules-down " + i, "↓ Down", i === w.rules.length - 1)}${button("rules-switch " + i, r.enabled ? "Disable" : "Enable")}</div></section>`).join("")}
${w.rules.length ? "" : button("rules-starter", "Use defaults · Sell unusable Normal gear and dismantle unusable Magic and Rare gear")}
${canAddDismantle(w.rules) ? button("rules-dismantle", "Add auto-dismantle for unusable Magic and Rare gear") : ""}
${button("rules-edit " + w.rules.length, "+ Add rule")}`;
}
export function editor(w: Workshop, i: number) {
  const r = w.rules[i] ?? blank();
  const select = (
    key: keyof Rule,
    name: string,
    options: readonly (string | number)[],
    title: (n: string) => string = (n) => n,
  ) =>
    `<label>${name}<select name="${key}">${options.map((n) => `<option value="${n}" ${r[key] === n ? "selected" : ""}>${title(String(n))}</option>`).join("")}</select></label>`;
  const level = (key: "min" | "max", name: string) =>
    `<label>${name}<input type="number" inputmode="numeric" name="${key}" min="1" max="100" required value="${r[key]}"></label>`;
  return `<h2>Rule ${i + 1}</h2><small>All selected conditions must match.</small>
 <div class="editor">
 ${select("action", "Action", actions)}${select("quality", "Rarity", ["Any", ...rarities])}
 ${select("base", "Base", ["Any", ...bases], (n) => (n === "Any" ? n : itemName({ base: n as Base })))}
 ${select("fit", "Class fit", fits)}
 ${level("min", "Min item level")}${level("max", "Max item level")}
 ${select("stat", "Affix", ["Any", ...stats], (n) => (n === "Any" ? n : affixes[n as keyof typeof affixes].name))}
 ${select("tier", "Affix tier", [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], (n) => (n === "0" ? "Any" : "T" + n + " or better"))}
 ${select("count", "Min modifiers", [0, 1, 2, 3, 4, 5, 6])}
 </div><small>Unusable gear includes other armor styles and weapons or offhands your class cannot equip. T1 is strongest.</small>
 <p role="alert" id="invalid"></p>${button("rules-save " + i, "Save rule")}${w.rules[i] ? button("rules-delete " + i, "Delete rule") : ""}${button("rules", "Back to filter")}`;
}
export function readEditor(dialog: HTMLDialogElement, old = blank()) {
  const r = { ...old };
  for (const el of dialog.querySelectorAll<
    HTMLInputElement | HTMLSelectElement
  >(".editor [name]")) {
    if (!el.value || !el.checkValidity()) return;
    const key = el.name as keyof Rule;
    Object.assign(r, {
      [key]: typeof old[key] === "number" ? Number(el.value) : el.value,
    });
  }
  return validRule(r) ? r : undefined;
}
const samples: Item[] = [
  { base: "Cinder blade", spent: 0, level: 1, mods: [] },
  {
    base: "Linen robe",
    spent: 0,
    level: 1,
    mods: [{ stat: "Life", value: 3, tier: 10 }],
  },
  {
    base: "Bronze edge",
    level: 3,
    spent: 0,
    rare: true,
    mods: [
      { stat: "Might", value: 7, tier: 9 },
      { stat: "Precision", value: 4, tier: 10 },
      { stat: "Haste", value: 1, tier: 10 },
    ],
  },
];
export function previewRules(w: Workshop) {
  const job = role(w.hero!);
  const items = w.recent ?? samples;
  const rows = items.map((it) => {
    const action = decision(it, job, w.rules);
    const index = w.rules.findIndex((r) => match(it, r, job));
    const source = it.unique
      ? "Protected"
      : index < 0
        ? "Default"
        : "Rule " + (index + 1);
    return {
      action,
      coins: action === "Sell" ? value(it) : 0,
      html: `<div class="preview">${equipmentIcon(it)}<span>${itemName(it)}<small>${rarity(it)} · Lv ${it.level}</small></span><b>${action}<small>${source}</small></b></div><small>${it.mods.map((m) => bonus(m) + " T" + m.tier).join(" · ")}</small>`,
    };
  });
  return `<h2>Filter preview</h2><p>${w.recent ? "Last successful haul" : "Example drops"} · ${job}</p><small>Read only. ${w.filters ? "" : "Filter paused. Showing results if enabled."}</small>
 <p class="result">${rows.reduce((s, r) => s + r.coins, 0)} gold from sales · ${rows.filter((r) => r.action === "Dismantle").length} to dismantle</p>
 ${rows.map((r) => r.html).join("")}
 ${button("rules", "Back to filter")}`;
}
