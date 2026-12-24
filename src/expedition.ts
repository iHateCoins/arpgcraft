import {depths, nextDepth} from "./campaign.ts";
import { stamp, earned } from "./journal.ts";
import { pages, bosses, inscriptions } from "./pages.ts";
import {
  badge,
  journalView,
  prologue,
  dossier,
  exile,
  flavor,
} from "./journalView.ts";
import { Stage } from "./stage.ts";
import { atlas, places } from "./atlas.ts";
import { outlook, sides, type Slot as OutlookSlot } from "./outlook.ts";
import { ailments, beat, forecast, wardRecharge } from "./combat.ts";
import {
  regions,
  attack,
  activeZone,
  threats,
  difficultyName,
  maxTier,
  duel,
  moves,
  riposteScale,
  traits,
  plates,
  type Zone,
} from "./campaign.ts";
import {
  treePage,
  charts,
  exclusionView,
  exclusionDraft,
} from "./treeView.ts";
import { blocker, rank, nodes, capacity, owns, type NodeId } from "./tree.ts";
import {
  invest,
  configure,
  graduate,
  selectDifficulty,
  unlocked,
  rotate,
  shopCost,
  discardStarter,
} from "./run.ts";
import { panel, editor, readEditor, previewRules } from "./rules.ts";
import { eligible, materials, starterRules, canAddDismantle, uniqueText, type Receipt } from "./loot.ts";
import { equipmentSlots, slotNames } from "./equipment.ts";
import { families, type Slot, starters } from "./items.ts";
import { purchase, dismantle, temper, processStash, bulkEligible } from "./run.ts";
import { kinds, type RecordStats } from "./combat.ts";
import "./expedition.css";
import "./combat-art.css";
import "./workshop.css";
import "./rooms.css";
import "./forge.css";
import {
  startRun,
  starterHero,
  type Hero,
  recruit,
  role,
  profile,
  craft,
  equip,
  remove,
  preview,
  buy,
  value,
  sell,
  deploy,
  advanceRun,
  zones,
  readRun,
  type Keepsake,
  type Workshop,
} from "./run.ts";
import { classes, classArmor, runCompatible, skills, useful } from "./characters.ts";
import { catalogue, foundation, itemName } from "./items.ts";
import { bonus } from "./affixes.ts";
import { rarity, orbs, accepts, type Orb } from "./orbs.ts";
import { coin as cost, coinIcon, equipmentIcon, materialIcon, orbIcon, skillIcon, supportIcon } from "./art.ts";
import { creature, sprite, battlefield } from "./side.ts";
import { details } from "./skillView.ts";
import { description } from "./links.ts";
import { play, rest, soundOn, toggleSound, wake } from "./sound.ts";
import { cycleMusic, musicLevel, setScene, sting, tune, type Scene } from "./music.ts";
const key = "artificer-run/20.2";
const main = document.querySelector("main")!,
  dialog = document.querySelector("dialog")!,
  file = document.querySelector("input")!;
const fresh = () => startRun(crypto.getRandomValues(new Uint32Array(1))[0]);
const error = (msg: string) =>
  (document.querySelector("#error")!.textContent = msg);
let blocked = false;
function load() {
  try {
    const data = localStorage.getItem(key);
    if (data) return readRun(data);
  } catch {
    blocked = true;
    error("Save unavailable. Export or reset from the menu. Saving paused.");
  }
  return fresh();
}
let w = load(),
  tab = "Gear",
  selection = 0,
  last = 0;
function save() {
  stamp(w.journal, Date.now());
  if (blocked) return;
  try {
    localStorage.setItem(key, JSON.stringify(w));
    error("");
  } catch {
    error("Browser save unavailable. Export a backup before leaving.");
  }
}
const btn = (action: string, label: string, style = "", disabled = false) =>
  `<button data-act="${action}" class="${style}" ${disabled ? "disabled" : ""}>${label}</button>`;
const head = () =>
  `<header>${btn("menu", "☰", "menu")}<span>The Last Artificer</span>${btn("journal", badge(w.journal), "notebook")}${cost(w.gold)}</header>`;
const pill = (s: string) => `<div class="eyebrow">${s}</div>`;
const link = (c: Workshop["offers"][number]) =>
  `<span class="chip main">${skillIcon(c.skill)}${c.skill}</span>${c.links.map((s) => ` <span class="chip">${supportIcon(s)}${s}</span>`).join("")}`;
function lesson(h: Hero, v: Profile) {
  if (w.zone > 9 || tab !== "Gear" || !v.armed) return "";
  const tip = (text: string, act: string, label: string) =>
    btn(act, `<small>${text}</small>${label} ›`, "lesson");
  const primary = description(h.skill, h.links[0]).primary;
  const weapon = h.gear.find(
    (it) => catalogue[it.base].slot === classes[role(h)].hands[0],
  );
  const spare = w.stash.find((it) => preview(w, it.id));
  const magic = h.gear.find((it) => accepts(it, orbs[1]));
  const armor = h.gear.find((it) => eligible(it, 0));
  const fire = v.resist.fire;
  const guard = Math.round((1 - v.reduction) * 100);
  if (w.zone === 0 && weapon && !weapon.mods.length) {
    if (w.stock[0])
      return tip(
        `An Enchantment Glyph adds a random bonus. ${primary} ${primary.includes(" and ") ? "power" : "powers"} ${h.skill}.`,
        "item " + weapon.id,
        "Enchant " + itemName(weapon),
      );
    return w.gold >= orbs[0].cost
      ? tip(
          "Buy an Enchantment Glyph for your weapon.",
          "guide Glyphs",
          "Open glyphs",
        )
      : tip(
          "Cinder Road can be cleared with starter gear. Your first haul replenishes the forge.",
          "build",
          "Check your skill",
        );
  }
  if (w.zone <= 2 && spare)
    return tip(
      "An empty slot can take this find. Check the stat changes before equipping.",
      "item " + spare.id,
      "Compare " + itemName(spare),
    );
  if (w.zone === 2 && !magic)
    return tip(
      "Your skill and supports stay linked for life. Check which bonuses help your skill.",
      "build",
      "Inspect " + h.skill,
    );
  if (w.zone === 2 && magic && w.stock[1])
    return tip(
      "An Enhancement Glyph adds a second modifier and keeps the first.",
      "item " + magic.id,
      "Improve " + itemName(magic),
    );
  if (w.zone === 2 || w.zone === 3)
    return tip(
      "Stashed gear lasts one run. Sell spare items for gold or dismantle them for a chance at a glyph to use this run.",
      "guide Stash",
      "Review stash",
    );
  if (w.zone === 4 && !w.tree.owned.includes("link2"))
    return tip(
      "Spend gold before you fall. Arcane Research lasts across runs. Second support gives your next recruits another linked ability.",
      "node link2",
      "See Second support",
    );
  if (w.zone === 5)
    return tip(
      `Your hit deals ${v.attack} damage. Look for ${primary} and attack speed to finish fights sooner.`,
      "build",
      "Check skill bonuses",
    );
  if (w.zone === 6 && armor && w.materials[0])
    return tip(
      "Cinder Salt rerolls every modifier on magic gear. It favors life, fire damage and fire resistance.",
      "item " + armor.id,
      "Inspect " + itemName(armor),
    );
  if (w.zone === 8 || w.zone === 6)
    return tip(
      `${traits[w.zone === 6 ? "plating" : "rend"].text} You have ${(10 / v.interval).toFixed(2)} attacks per second, ${guard}% Guard and ${v.regen / 2} life per second.`,
      "guide Stash",
      "Compare equipment",
    );
  if (duel(activeZone(w)))
    return tip(
      `${v.hp} life · ${v.ward} Ward · ${guard}% Guard · ${fire}% Fire Resistance`,
      "plan",
      w.zone === 4 ? "Preview the Fang Alpha" : "Prepare for Gorath",
    );
  return "";
}
function nextLesson() {
  if (
    !w.hall.length ||
    w.latest?.zone === undefined ||
    w.latest.zone > 9 ||
    !w.latest.dead
  )
    return "";
  const next = nodes.find(
    (n) =>
      ["link2", "lining", "edge"].includes(n[0]) &&
      !w.tree.owned.includes(n[0]),
  );
  return next
    ? btn(
        "node " + next[0],
        `<small>Spend gold during your next run to unlock permanent upgrades.</small>${next[2]} · ${next[3]} gold ›`,
        "lesson",
      )
    : "";
}
const kindName = { physical: "Physical", fire: "Fire", cold: "Cold", lightning: "Lightning" };
// What killed them, and what might have helped.
function loss(r: NonNullable<Workshop["report"]>) {
  if (!r.dead || !r.log) return "";
  const { fire, physical } = r.log.damage;
  const total = kinds.reduce((sum, k) => sum + r.log!.damage[k], 0);
  const tip = r.zone > 9 ? "" :
    (r.zone === 4 || r.zone === 9) && r.log.riposte !== undefined
      ? r.log.last === "fire"
        ? "The breath broke through. Try Fire Resistance or Ward to survive it and release your riposte."
        : "The bite got through. Guard, Ward or Dodge can prevent damage and charge a stronger riposte."
      : r.log.bled && r.log.bled * 4 > physical
        ? "Bleeding did much of the harm. It only follows bites that reach life, so Guard, Ward and Life Recovery all help."
      : r.zone === 6 && r.log.plated
        ? "Their plates halve three hits each. Faster attacks, burn, poison and bleeding get through sooner."
      : fire > physical
        ? "Fire bypassed Guard. Cinder Salt can roll Fire Resistance on magic gear."
        : r.zone === 9 && r.remaining !== undefined && r.remaining > 50
          ? "Try increasing hit damage and speed to shorten the fight."
          : "Look for Maximum Life and a defense suited to your class.";
  const split = kinds.filter((k) => r.log!.damage[k]);
  return `<section class="cause"><h3>What went wrong</h3>
 ${r.remaining !== undefined ? `<p><b>${zones[r.zone].enemy} had ${r.remaining}% life left.</b></p>` : ""}
 ${total ? `<div class="split" aria-hidden="true">${split.map((k) => `<i class="${k}" style="flex:${r.log!.damage[k]}"></i>`).join("")}</div><p class="split-key">${split.map((k) => `<span class="${k}">${kindName[k]} ${r.log!.damage[k]}</span>`).join("")}</p>` : ""}
 ${r.log.largest ? `<small>Largest hit · ${r.log.largest} life lost to ${r.log.largestKind}</small>` : ""}${tip ? `<p class="advice">${tip}</p>` : ""}</section>`;
}

function chooseTier() {
  const top = unlocked(w),
    t = w.tier ?? 0;
  if (!top) return "";
  return `<section class="difficulty"><h3>Campaign difficulty</h3><div>${Array.from({ length: top + 1 }, (_, i) => btn("tier " + i, difficultyName(i), i === t ? "primary" : "")).join("")}</div>
 <small>${t ? `+${6 * t}% enemy life · +${4 * t}% damage · +${10 * t}% battle gold<br>Every fourth attack uses the region’s element. The Borderlands begin with ${activeZone(w).hazard}.${t >= 2 ? " Bosses empower every fifth strike." : ""}${t >= 3 ? " Wounded enemies gain damage." : ""}` : "Original campaign · No regional hazards"}</small></section>`;
}
function victoryRecords() {
  const old = w.victories.slice(
    0,
    w.victories.length - (w.legends?.length ?? 0),
  );
  return w.victories.length
    ? `<h3>Vanquishers of the Crownless</h3>${[...(w.legends ?? [])]
        .reverse()
        .map(
          (l) =>
            `<section class="summary">${pill(difficultyName(l.tier))}<h2>${l.name} · ${role(l)}</h2><p>${link(l)}</p>${l.snapshot.origin !== undefined ? dossier(l.name, l.skill, l.snapshot.origin) : ""}${memory(l.snapshot)}</section>`,
        )
        .join("")}${old.length ? "<p>" + old.join(" · ") + "</p>" : ""}`
    : "";
}
// Each calling is shown somewhere it belongs.
const haunts: Record<ReturnType<typeof role>, number> = { Knight: 3, Sorcerer: 5, Ranger: 2, Rogue: 1, Battlemage: 4, Monk: 0 };
const vista = (region: number) => `<i class="vista" style="--place:var(--bg${region})"></i>`;
function offers() {
  const sheets = w.offers.map((c) => profile(starterHero(c, { serial: 0, tree: w.tree }))!);
  const gauge = (label: string, value: (v: Profile) => number, i: number, show: (n: number) => string) => {
    const all = sheets.map(value);
    return `<span class="gauge">${label}<i><i style="width:${Math.round((100 * all[i]) / Math.max(...all))}%"></i></i><b>${show(all[i])}</b></span>`;
  };
  const whole = (n: number) => String(Math.round(n));
  const remembered = w.hall.length + w.graduates.length + w.victories.length;
  return `<section class="banner">${pill("The Borderlands")}<h1>Choose a champion</h1><p>One life. Skill and supports are linked for good.</p></section>
${chooseTier()}<section class="cards">${w.offers.map((c, i) => {
    const past = exile(c.name, c.skill, w.draft);
    return btn("pick " + i, `${vista(haunts[role(c)])}${sprite(role(c))}<span class="who"><b>${c.name}</b><em>${role(c)} · ${past.job}</em><q>${past.truth}</q>
<span class="gauges">${gauge("Life", (v) => v.hp, i, whole)}${gauge("Hit", (v) => v.attack, i, whole)}${gauge("Speed", (v) => 10 / v.interval, i, (n) => n.toFixed(1) + "/s")}</span></span><span class="links">${link(c)}</span>`, "recruit");
  }).join("")}</section>
${nextLesson()}<div class="pair">${btn("branch " + bestBranch(), "Research · " + w.tree.owned.length + " / " + nodes.length)}${btn("branch 5", "Starting kit · " + w.stock.reduce((a, b) => a + b, 0))}</div>${remembered ? btn("hall", "Hall of Remembrance · " + remembered) : ""}`;
}
type Piece = Workshop["stash"][number];
const stats = (v: NonNullable<ReturnType<typeof profile>>) =>
  `<div class="stats">${[
    ["Life", v.hp],
    ["Hit", v.attack],
    ["Guard", Math.round((1 - v.reduction) * 100) + "%"],
    ["Score", v.score],
  ]
    .map(([k, n]) => `<span>${n}<small>${k}</small></span>`)
    .join("")}</div>`;
function properties(it: Piece) {
  const b = foundation(it);
  const values = [
    b.damage ? "+" + b.damage + " hit" : "",
    b.rating ? b.rating + " " + b.defense : "",
    b.innate ? bonus(b.innate) : "",
  ].filter(Boolean);
  const implicit = b.implicit
    ? bonus(b.implicit)
    : b.quantity
      ? "+" + b.quantity + "% item quantity"
      : b.find
        ? "+" + b.find + "% magic find"
        : "None";
  return `<div class="base-info grade${b.grade}"><small>Base properties · Item level ${it.level}${b.style ? " · " + b.style + " armor" : ""}</small><b>${values.join(" · ") || "No innate combat bonus"}</b><small>Implicit · Fixed</small>${implicit}</div>`;
}
// Flag rolls that do nothing for the living champion.
const inert = (it: Piece, m: Piece["mods"][number]) =>
  !!w.hero &&
  !it.unique &&
  runCompatible(role(w.hero), it.base) &&
  !useful(role(w.hero), m.stat, catalogue[it.base].slot);
const mods = (it: Piece) =>
  it.mods
    .map((m) => (inert(it, m) ? `<s>${bonus(m)}</s>` : bonus(m)))
    .join(" · ");
function gearArt(it: Piece) {
  const grade = foundation(it).grade;
  return grade
    ? `<span class="grade-art rank-${grade}" aria-hidden="true">${equipmentIcon(it)}<i>${["", "I", "II", "III", "IV", "V", "VI"][grade]}</i></span>`
    : equipmentIcon(it);
}
const title = (it: Piece) => `<b class="${rarity(it)}">${itemName(it)}</b>`;
const row = (it: Piece) =>
  btn(
    "item " + it.id,
    `${gearArt(it)}<span>${title(it)}<small>${foundation(it).style ? foundation(it).style + " · " : ""}${w.hero && !runCompatible(role(w.hero), it.base) ? "Unusable · " : ""}${(mods(it) ? "Lv " + it.level + " · " + mods(it) : "") || (it.starter ? "Starter · Normal" : "Normal · Level " + it.level)}</small></span><strong>›</strong>`,
    "item",
  );
const marked = new Set<number>();
let stashResult = "";
const markedItems = () => w.stash.filter(it => marked.has(it.id) && bulkEligible(it)).reverse();
const saleTotal = (items: Piece[]) => items.reduce((sum,it) => sum + value(it),0);

function selectionBar() {
  const items = markedItems();
  const total = w.stash.filter(bulkEligible).length;
  if (!total) return "";
  return `<div class="mark-tools">
    <span aria-live="polite">${items.length} selected</span>
    ${btn("markAll","Select all","",items.length===total)}
    ${btn("markNone","Clear","",!items.length)}
    </div><div class="pair">
    ${btn("batch sell","Sell selected"+(items.length ? " · "+cost(saleTotal(items)) : ""),"",!items.length)}
    ${btn("batch dismantle","Dismantle selected","",!items.length)}</div>`;
}
// The chest shows gear at a glance. The list spells out every modifier.
let listed = false,
  picking = false;
try {
  listed = localStorage.getItem("artificer-stash") === "list";
} catch {
  // Private windows can refuse storage. The chest is the default.
}
function stashList(items: Piece[]) {
  const sellable = items.some(bulkEligible);
  const tools = items.length ? `<div class="chest-tools">${btn("stashView", listed ? "Show as chest" : "Show as list")}${sellable && !listed ? btn("picking", picking ? "Done selecting" : "Select to sell", picking ? "active" : "") : ""}</div>` : "";
  const message = stashResult || (!items.length ? "Your stash is empty. Clear a stop to recover loot." : listed ? "Check items to sell or dismantle together." : picking ? "Tap everything you want to part with." : "");
  const bar = listed || picking ? `<div id="stash-actions">${selectionBar()}</div>` : "";
  const lines = () => items.map(it => !bulkEligible(it) ? row(it) :
      `<div class="stash-row"><label><input type="checkbox" data-mark="${it.id}" aria-label="Select ${itemName(it)}, level ${it.level}" ${marked.has(it.id) ? "checked" : ""}></label>${row(it)}</div>`).join("");
  const cell = (it: Piece) => {
    const inside = `${gearArt(it)}<small>Lv ${it.level}</small>`;
    const kind = `cell ${rarity(it)} ${runCompatible(role(w.hero!), it.base) ? "" : "unfit"}`;
    const label = `${rarity(it)} ${itemName(it)}, level ${it.level}${runCompatible(role(w.hero!), it.base) ? "" : `, unusable by ${role(w.hero!)}s`}`;
    return !picking ? `<button class="${kind}" data-act="item ${it.id}" aria-label="${label}">${inside}</button>`
      : bulkEligible(it) ? `<label class="${kind}"><input type="checkbox" data-mark="${it.id}" aria-label="Select ${label}" ${marked.has(it.id) ? "checked" : ""}>${inside}</label>`
      : `<span class="${kind} kept">${inside}</span>`;
  };
  const chest = () => `<div class="chest">${items.map(cell).join("")}${'<span class="cell bare"></span>'.repeat(Math.max(0, 20 - items.length) || (4 - (items.length % 4)) % 4)}</div>`;
  return `<div class="stash-list">${message ? `<p class="tip" role="status">${message}</p>` : ""}${tools}${bar}${listed ? lines() : chest()}</div>`;
}
function updateMarks() {
  const bar = main.querySelector("#stash-actions");
  if (!bar) return;
  bar.innerHTML = selectionBar();
  main.querySelectorAll<HTMLInputElement>("input[data-mark]").forEach(input => {
    input.checked = marked.has(Number(input.dataset.mark));
  });
}
main.addEventListener("change", event => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || !input.dataset.mark) return;
  const id = Number(input.dataset.mark);
  if (input.checked) marked.add(id);
  else marked.delete(id);
  updateMarks();
});
function reviewBatch(action: "sell" | "dismantle") {
  const items = markedItems();
  if (!items.length) return;
  const selling = action === "sell";
  const count = items.length + (items.length === 1 ? " item" : " items");
  modal(`<h2>${selling ? "Sell" : "Dismantle"} ${count}?</h2>
    <p>${selling ? "Receive "+cost(saleTotal(items))+" gold." : "Each item has a chance to return a glyph."} This is permanent.</p>
    <div class="batch-review">${items.map(it=>`<div>${title(it)} · Lv ${it.level}
      ${selling ? cost(value(it)) : ""}<small>${mods(it) || rarity(it)}</small></div>`).join("")}</div>
    ${btn("applyBatch "+action,selling ? "Confirm sale · "+cost(saleTotal(items)) : "Confirm dismantling","primary")}`, "Cancel");
}
type Profile = NonNullable<ReturnType<typeof profile>>;
const traitNote = (z: Zone) =>
  z.trait ? `<p class="trait"><b>${traits[z.trait].name}</b> ${traits[z.trait].text}</p>` : "";
const area = () =>
  (w.tier ? difficultyName(w.tier) + " · " : "") +
  regions[zones[w.zone].region].name +
  " · " +
  (depths.indexOf(zones[w.zone].index)+1) + " / 6";
const eliteReward = "Guaranteed rare item and an advanced glyph";
function protection(v: Profile) {
  const { toxin, burns } = ailments(w.hero!);
  const cap = (raw: number, max: number) =>
    Math.min(max, +raw.toFixed(1)) +
    "%" +
    (raw >= max
      ? " · capped" +
        (raw > max + 0.01 ? " (+" + +(raw - max).toFixed(1) + "%)" : "")
      : "");
  const line = (key: string, val: string | number) =>
    `<div class="change"><span>${key}</span><b>${val}</b></div>`;
  const tick = Math.max(1, Math.round(v.attack * 0.08));
  return `<details class="defenses sheet-stats"><summary>Offense & defense · ${v.armed ? Math.round(v.dps) : 0} hit DPS</summary>
 <h3>Offense</h3>
 ${line("Damage per hit", v.attack)}${line("Attacks or casts / s", (10 / v.interval).toFixed(2))}
 ${line("Accuracy · max 100%", cap(v.accuracyRaw * 100, 100))}
 ${line("Crit · max 80%", cap(v.critRaw * 100, 80))}${line("Critical damage", "×2")}
 ${line("Single target DPS", v.armed ? v.dps.toFixed(1) : "Unarmed")}
 <small>Average direct hits including misses and crits. Excludes travel, ripostes and lingering damage.</small>
 ${line(toxin ? "Poison" : burns ? "Burn" : "Damage over time", toxin || burns ? tick + " / s" : "None")}
 ${toxin || burns ? "<small>From a normal hit. " + (toxin ? "Poison stacks up to three packets." : "The strongest burn applies.") + "</small>" : ""}
 ${line("Strength", v.attributes.Might)}${line("Intelligence", v.attributes.Focus)}${line("Dexterity", v.attributes.Dexterity)}
 ${line("Item quantity", (v.quantity + rank(w, "quantity") * 5).toFixed(1) + "%")}${line("Magic find", (v.find + rank(w, "find") * 10).toFixed(1) + "%")}
 <h3>Defense</h3>${line("Maximum life", v.hp)}${line("Life / s", v.regen / 2 + " · ticks every 2s")}${line("Ward", v.ward + (v.ward ? " · +" + wardRecharge(v.ward) + " every 2s" : ""))}
 ${line("Physical reduction", ((1 - v.reduction) * 100).toFixed(1) + "%")}${line("Dodge · max 75%", (v.dodge * 100).toFixed(1) + "%")}
 <h3>Resistances · max 75%</h3>${(["fire", "cold", "lightning"] as const).map((k) => line(k, cap(v.rawResist[k], 75))).join("")}
 </details>`;
}
function storage() {
  const full = w.stash.length / capacity(w);
  return `<div class="coffer"><h2>Stash</h2><p>${w.stash.length} of ${capacity(w)} spaces · Clears after this run</p><i class="${full >= 0.9 ? "tight" : ""}"><i style="width:${Math.min(100, 100 * full)}%"></i></i></div>${w.overflow.length ? `<details class="defenses"><summary>Overflow · ${w.overflow.length}</summary><p>Items move into free spaces automatically. Tap to swap with ${itemName(w.stash[0])}, the oldest stored item.</p>${w.overflow.map((it) => btn("rotate " + it.id, title(it) + "<small>" + mods(it) + "</small>")).join("")}</details>` : ""}`;
}
const nature = (base: (typeof starters)[number]) => {
  const { innate } = foundation({ base });
  return innate ? `<small>${bonus(innate)}</small>` : "";
};
const shelves = Object.keys(slotNames) as Slot[];
function trader() {
  const price = shopCost(w);
  if (w.stash.length >= capacity(w))
    return '<p class="tip">Stash full. Make room or expand it in Prosperity.</p>';

  const open = new Set(equipmentSlots(w.hero!).flatMap((s) => (s.piece ? [] : [s.slot])));
  const goods = starters.map((base, i) => ({ base, i, slot: catalogue[base].slot })).filter(({ base }) => runCompatible(role(w.hero!), base));
  const trinkets: Slot[] = ["belt", "amulet", "ring"];
  const shelf = (name: string, fits: (slot: Slot) => boolean) => {
    const row = goods.filter((g) => fits(g.slot)).sort((a, b) => shelves.indexOf(a.slot) - shelves.indexOf(b.slot));
    return row.length ? `<h3>${name}</h3><div class="shelf">${row.map(({ base, i, slot }) => {
      const { innate } = foundation({ base });
      return `<button data-act="purchase ${i}" class="ware" ${w.gold < price ? "disabled" : ""} aria-label="Buy ${itemName({ base })} for ${price} gold${open.has(slot) ? ". Fills an empty slot" : ""}">${open.has(slot) ? '<i class="need">Empty slot</i>' : ""}${equipmentIcon({ base })}<b>${itemName({ base }).replace(/^Worn /, "")}</b>${innate ? `<small>${bonus(innate).replace("increased Attack and Cast Speed", "speed").replace("Critical Strike Rating", "Crit Rating")}</small>` : ""}<span class="tag">${cost(price)}</span></button>`;
    }).join("")}</div>` : "";
  };
  return `<div class="merchant"><h2>Town merchant</h2><p>Worn but honest. Everything ${cost(price)}, sent to your stash.</p></div>
 ${shelf("Weapons and armor", (s) => !trinkets.includes(s))}${shelf("Belts, rings and amulets", (s) => trinkets.includes(s))}`;
}
// Glyphs sit in lanes by the gear they work on, so the path from plain to rare reads left to right.
const lanes: { name: string; kind: string; ids: Orb["id"][] }[] = [
  { name: "Normal gear", kind: "Normal", ids: ["awaken", "ignite"] },
  { name: "Magic gear", kind: "Magic", ids: ["add", "reroll", "elevate"] },
  { name: "Rare gear", kind: "Rare", ids: ["extend", "reforge", "remove"] },
];
const becomes: Partial<Record<Orb["id"], string>> = { awaken: "Magic", ignite: "Rare", elevate: "Rare" };
const shortName = (name: string) => name.replace(/ Glyph$/, "");
// The supply being read: o and a glyph number, or m and a material number.
let supply = "o0";
function supplies() {
  const tile = (key: string, art: string, name: string, count: number, extra = "") =>
    `<button data-act="supply ${key}" class="phial ${count ? "" : "none"}" aria-pressed="${supply === key}" aria-label="${name}, ${count} held">${art}<i>${count}</i><b>${shortName(name)}</b>${extra}</button>`;
  const glyph = (id: Orb["id"]) => {
    const i = orbs.findIndex((o) => o.id === id), to = becomes[id];
    return tile("o" + i, orbIcon(id), orbs[i].name, w.stock[i], to ? `<small class="${to}">Becomes ${to.toLowerCase()}</small>` : "");
  };
  const n = Number(supply.slice(1)), isGlyph = supply[0] === "o", o = orbs[n], m = materials[n];
  const kit = [...w.hero!.gear, ...w.stash].filter((it) => (isGlyph ? accepts(it, o) : eligible(it, n)));
  const held = isGlyph ? w.stock[n] : w.materials[n];
  const fits = kit.length
    ? `<div class="takers"><small>${held ? "Tap a piece to use it there" : "Would work on"}</small><div>${kit.map((it) => `<button class="cell ${rarity(it)}" data-act="item ${it.id}" aria-label="${w.hero!.gear.includes(it) ? "Equipped" : "Stashed"} ${itemName(it)}">${gearArt(it)}${w.hero!.gear.includes(it) ? "<em>Worn</em>" : ""}</button>`).join("")}</div></div>`
    : `<p class="takers"><small>None of your gear can take this right now.</small></p>`;
  const panel = isGlyph
    ? `<div class="plate-art">${orbIcon(o.id)}</div><div><h3>${o.name}</h3><p>${o.effect}</p>${kit.length ? "" : `<p class="aside">${inscriptions[n]}</p>`}</div>${fits}
 ${n < 3 ? btn("buy " + n, `Buy one ${cost(o.cost)}`, "primary", w.gold < o.cost) : '<p class="blocked"><span>Not for sale. Found on the road or by dismantling gear.</span></p>'}`
    : `<div class="plate-art">${materialIcon(n)}</div><div><h3>${m.name}</h3><p>Rerolls every modifier on a magic item. ${m.effect}</p><p class="aside">Found in the ${m.region}</p></div>${fits}`;
  return `<div class="workbench"><h2>Glyphs and materials</h2><p>All supplies expire when this run ends</p></div>
 <div class="lanes">${lanes.map((lane) => `<section class="lane ${lane.kind}"><h3>${lane.name}</h3>${lane.ids.map(glyph).join("")}</section>`).join("")}</div>
 <section class="lane both"><h3>Magic or rare gear</h3>${glyph("polish")}</section>
 <h3>Regional materials</h3><div class="shelf ores">${materials.map((x, i) => tile("m" + i, materialIcon(i), x.name, w.materials[i])).join("")}</div>
 ${btn("branch 5", "Better starting kits · Provisioning ›", "log-button")}
 <section class="plate bench-plate" aria-live="polite">${panel}</section>`;
}
function sheet(h: Hero) {
  const slots = equipmentSlots(h);
  const missing = slots.filter((s) => !s.piece);
  const summary =
    missing.length === 0
      ? "Fully equipped"
      : missing.length <= 2
        ? "Missing " + missing.map((m) => m.label).join(" · ")
        : missing.length + " empty slots";
  return `<div class="kit-title"><b>${h.gear.length} / ${slots.length} equipped</b><span>${summary}</span></div>
 <section aria-label="Equipment" class="loadout ${slots.length === 9 ? "twohand" : ""}">
 ${slots
   .map(({ slot, piece, label }) => {
     const base = starters.find((b) => catalogue[b].slot === slot && runCompatible(role(h), b))!;
     const action = piece ? "item " + piece.id : "slot " + slot;
     const grade = piece ? rarity(piece) : "vacant";
     return `<button class="${grade}" data-act="${action}" aria-label="${label}, ${piece ? grade + " " + itemName(piece) : "empty, browse stash"}">
 ${piece ? gearArt(piece) : equipmentIcon({ base })}<b>${label}</b><span>${piece ? "Lv " + piece.level : "+"}</span></button>`;
   })
   .join("")}
 </section><p class="tip">Tap gear to inspect or forge. Tap + to fill a slot.</p>`;
}
function browseSlot(slot: Slot) {
  const items = w.stash.filter((it) => catalogue[it.base].slot === slot);
  const available = items.filter((it) => preview(w, it.id));
  const later = items.filter((it) => !available.includes(it));
  const shelf = starters.flatMap((base, i) => (catalogue[base].slot === slot && runCompatible(role(w.hero!), base) ? [i] : []));
  const price = shopCost(w);
  const full = w.stash.length >= capacity(w);
  return modal(`<h2>${slotNames[slot]} · Empty</h2><h3>In your stash</h3>${available.map(row).join("") || "<p>No matching gear ready to equip.</p>"}
 ${later.length ? "<h3>Unusable by this class</h3>" + later.map(row).join("") : ""}
 ${shelf.map((i) => btn("purchase " + i, "Buy " + itemName({ base: starters[i] }) + " · " + cost(price) + nature(starters[i]), "", full || w.gold < price)).join("")}
 <small>${full ? "Stash full" : "Purchases go to your stash."}</small>`);
}
const icons: Record<string, string> = {
  Gear: "M12 2 20 5v6c0 5-3.4 8.6-8 11-4.6-2.4-8-6-8-11V5zM12 6v12M8 10h8",
  Stash: "M3 10V8c0-2 2-4 4-4h10c2 0 4 2 4 4v2M3 10h18v10H3zM10 9h4v5h-4z",
  Glyphs: "M12 2 21 12 12 22 3 12zM12 7v10M8.5 12 12 9l3.500 3",
  Shop: "M4 9h16l-1.500 12h-13zM8 11V7a4 4 0 0 1 8 0v4",
  Research: "M12 2l2.600 6.600L21 9.300l-4.900 4.300L17.700 21 12 17.200 6.300 21l1.600-7.400L3 9.300l6.400-.7z",
};
// Open research where the gold can be spent, or where recruits grow stronger.
const bestBranch = () => {
  const i = charts.findIndex((c) => c.some((s) => s.chain.some((id) => !blocker(w, id))));
  return study >= 0 ? study : i < 0 ? 3 : i;
};
// Tabs and departure stay under the thumb on every page of the workshop.
function dock(v: Profile) {
  const z = activeZone(w);
  const affordable = nodes.some((n) => !owns(w, n[0]) && (!n[4] || owns(w, n[4])) && n[3] <= w.gold);
  const go = z
    ? btn("depart", v.armed ? "Deploy" : "Weapon missing", "primary", !v.armed)
    : btn("graduate", "Retire", "primary");
  const next = z
    ? `<small>${area()}</small><b>${z.name}</b><small>${z.trait ? traits[z.trait].name : z.boss ? "Boss" : z.elite ? "Elite" : z.count + " × " + z.enemy}</small>`
    : "<small>All six regions clear</small><b>The Crownless has fallen</b>";
  const spot = places[Math.min(5, Math.floor(w.zone / 10))].at;
  return `<div class="dock"><div class="ahead">${`<button data-act="road" class="next-stop" aria-label="Open the map" style="--px:${(100 * spot[0]) / 480}%;--py:${(100 * (spot[1] + 80)) / 900}%"><i></i><span>${next}</span></button>`}${go}</div>
 <nav aria-label="Workshop">${["Gear", "Stash", "Glyphs", "Shop", "Research"].map((s) => btn(s === "Research" ? "branch " + bestBranch() : "tab " + s, `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[s]}"/></svg>${s}${s === "Stash" && w.stash.length ? `<i>${w.stash.length}</i>` : s === "Research" && affordable ? '<i class="spark" aria-label="Upgrade affordable"></i>' : ""}`, (study >= 0 ? s === "Research" : s === tab) ? "active" : "")).join("")}</nav></div>`;
}
function workshop() {
  const h = w.hero!,
    v = profile(h)!,
    z = activeZone(w);
  const list = [...w.stash].reverse();
  const filter = `<div class="pair">${btn("rules", "Loot filter · " + (w.filters ? w.rules.filter((r) => r.enabled).length : "Off"))}${w.rules.length ? btn("rules-preview", "Preview") : ""}</div>`;
  const held = orbs.map((o, i) => (w.stock[i] ? `<span>${orbIcon(o.id)}${w.stock[i]}</span>` : "")).join("");
  const page =
    tab === "Shop"
      ? trader()
      : tab === "Glyphs"
        ? supplies()
        : tab === "Stash"
          ? storage() + stashList(list) + filter
          : `<section class="bench"><div class="bench-hero">${sprite(role(h))}<div>${pill("Level " + h.level + " · " + role(h))}<h1>${h.name}</h1>${btn("build", link(h) + " ⓘ", "build")}</div></div>
 ${btn("tab Glyphs", held || "<small>No glyphs yet. Buy some or recover them on the road.</small>", "tray")}</section>${stats(v)}
 ${z ? lesson(h, v) : ""}${sheet(h)}
 <section class="destination">${z ? `${pill("Next stop")}<h2>${z.name}</h2>${z.elite ? "<p class=elite-note>Elite · "+eliteReward+"</p>" : ""}<p>${z.boss ? "Boss · " + z.enemy : z.count + " × " + z.enemy} · ${z.hint}</p>${traitNote(z)}${z.boss ? `<p class="aside">${bosses[z.region]}</p>` : ""}` : "<h2>The Crownless has fallen</h2><p>All six regions are clear. Sell spare gear, spend gold and set exclusions before retiring.</p>"}</section>
 ${protection(v)}${w.latest ? btn("latest", "Last battle · " + zones[w.latest.zone].name, "log-button") : ""}${filter}`;
  return `<div class="page">${page}</div>`;
}
// Bosses and Elites bring the horns. Below half life a boss brings everything.
function mood(): Scene {
  const z = w.hero && !(w.report?.dead) ? activeZone(w) : undefined;
  if (w.fight && z) return z.boss ? (w.fight.foe * 2 <= z.hp ? "frenzy" : "boss") : z.elite ? "elite" : "road";
  if (w.report) return w.report.dead ? "grave" : "workshop";
  return !w.hero ? "crossing" : z?.boss || z?.elite ? "approach" : "workshop";
}
// Gold runs up or down to its new total whenever a screen is drawn.
// The open branch of research, or -1. `picked` is the star being read and `lit` one just bought.
let study = -1,
  picked: NodeId | undefined,
  lit: NodeId | undefined;
let purse = w.gold,
  counting = 0,
  shownView = "";
function countGold() {
  const coin = main.querySelector<HTMLElement>("header .coin");
  const from = purse, to = w.gold;
  purse = to;
  cancelAnimationFrame(counting);
  if (!coin || from === to || calm()) return;
  coin.classList.add(to > from ? "earned" : "spent");
  const start = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - start) / 600));
    coin.lastElementChild!.textContent = String(Math.round(from + (to - from) * (1 - (1 - t) ** 3)));
    if (t < 1 && coin.isConnected) counting = requestAnimationFrame(step);
  };
  step(start);
}
function screen() {
  if (tab !== "Stash" || study >= 0 || w.fight || w.report || !w.hero) {
    marked.clear();
    picking = false;
  }
  else for (const id of marked) if (!w.stash.some(it=>it.id===id)) marked.delete(id);
  if (dialog.open) shutAt = performance.now();
  dialog.close();
  last = 0;
  if (w.fight || w.report) study = -1;
  const item = w.fight || w.report || study >= 0 ? undefined : onBench();
  if (!item) bench = undefined;
  else if (facing === "compare" && !rivals().length) facing = "forge";
  const spread = item && (facing === "compare" ? comparePage(item) : forgePage(item));
  const view = item ? "item" + item.id + facing : w.fight ? "fight" : w.report ? "report" : study >= 0 ? "Research" + study : w.hero ? tab : "offers";
  // Only this area scrolls. The page itself never does, so the dock cannot drift with it.
  const held = view === shownView ? (main.querySelector(".scroll")?.scrollTop ?? 0) : 0;
  main.innerHTML =
    head() +
    `<div class="scroll">` +
    (spread
      ? spread.page
      : w.fight
      ? fightScreen()
      : w.report
        ? summary(w.report) +
          btn(
            "continue",
            w.report.dead ? "Meet the next recruits" : "Return to workshop",
            "primary onward",
          )
        : study >= 0
          ? treePage(w, study, picked, lit) + (w.hero ? "" : btn("shelve", "Back to the recruits", "primary onward"))
        : w.hero
          ? workshop()
          : offers()) +
    "</div>" +
    (spread?.panel ?? (w.hero && !w.fight && !w.report ? dock(profile(w.hero)!) : ""));
  struck = undefined;
  main.querySelector(".scroll")!.scrollTop = held;
  if (view !== shownView) {
    main.classList.remove("enter");
    void main.offsetWidth;
    main.classList.add("enter");
    main.dataset.view = view;
    shownView = view;
  }
  countGold();
  setScene(mood());
  if (w.fight) {
    raise();
    update();
  }
}
// A dialog that is only being redrawn should not fade in again.
let shutAt = -1000;
// Bring the chosen thing clear of the panel that describes it.
function clear(chosen: string, glide: boolean) {
  const it = main.querySelector(chosen), plate = main.querySelector(".plate");
  if (!it || !plate) return;
  const low = it.getBoundingClientRect().bottom - plate.getBoundingClientRect().top + 14;
  if (low > 0) main.querySelector(".scroll")!.scrollBy({ top: low, behavior: calm() || !glide ? "auto" : "smooth" });
}
const toTop = () => main.querySelector(".scroll")?.scrollTo(0, 0);
function modal(text: string, closeLabel = "Close") {
  if (!dialog.open) dialog.classList.toggle("steady", performance.now() - shutAt < 120);
  dialog.innerHTML = text + btn("close", closeLabel, "subtle");
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
// The item on the anvil. `bench` is its id, `facing` the page shown and `rival` the worn piece it is held against.
let bench: number | undefined,
  facing: "forge" | "compare" = "forge",
  rival: number | undefined,
  // The glyph or material in hand, as o or m and a number. It stays in hand for repeated strikes.
  tool = "",
  struck: { old: string[]; note: string } | undefined,
  returnTo = 0;
const onBench = () => (bench === undefined || !w.hero ? undefined : [...w.hero.gear, ...w.stash].find((it) => it.id === bench));
function openBench(id: number) {
  if (w.overflow.some((it) => it.id === id)) return modal("Check overflow for this item.");
  if (bench === undefined) returnTo = main.querySelector(".scroll")?.scrollTop ?? 0;
  bench = id;
  rival = undefined;
  struck = undefined;
  facing = rivals().length ? "compare" : "forge";
  screen();
}
function leaveBench() {
  bench = undefined;
  struck = undefined;
  screen();
  main.querySelector(".scroll")!.scrollTop = returnTo;
}
/** Places this stashed item could go: a worn piece's id, or 0 for an empty slot. Best result first. */
function rivals() {
  const it = onBench();
  if (!it || w.hero!.gear.includes(it)) return [];
  const slot = catalogue[it.base].slot;
  return [0, ...w.hero!.gear.filter((g) => catalogue[g.base].slot === slot).map((g) => g.id)]
    .flatMap((id) => {
      const v = preview(w, it.id, id || undefined);
      return v ? [{ id, v }] : [];
    })
    .sort((a, b) => b.v.score - a.v.score);
}
/** Neighbours for Previous and Next: worn gear with worn gear, stash with stash. */
function neighbours(it: Piece) {
  return w.hero!.gear.includes(it) ? equipmentSlots(w.hero!).flatMap((s) => s.piece ?? []) : [...w.stash].reverse();
}
const sheetName = (it: Piece) => `${rarity(it)} ${slotNames[catalogue[it.base].slot].toLowerCase()} · Level ${it.level}`;
const benchBar = (heading: string) =>
  `<div class="bench-bar">${btn("leave", "‹ Back")}<span>${heading}</span>${btn("itemDetails", "Details")}</div>`;
const turnButtons = (it: Piece) => {
  const alone = neighbours(it).length < 2;
  return [btn("turn -1", "‹", "turn", alone).replace("<button", '<button aria-label="Previous item"'), btn("turn 1", "›", "turn", alone).replace("<button", '<button aria-label="Next item"')];
};
const parting = (it: Piece) => [
  value(it) ? btn("sell " + it.id, "Sell " + cost(value(it))) : "",
  value(it) ? btn("break " + it.id, "Dismantle") : it.starter && profile(w.hero!)?.armed ? btn("discard " + it.id, "Discard") : "",
];
function forgePage(it: Piece) {
  const h = w.hero!, worn = h.gear.includes(it), fit = runCompatible(role(h), it.base);
  const uses = [
    ...orbs.flatMap((o, i) => (accepts(it, o) ? [{ key: "o" + i, own: w.stock[i], name: o.name, art: orbIcon(o.id), act: "cast " + it.id + " " + i, tag: becomes[o.id] && becomes[o.id] !== rarity(it) ? "Make " + becomes[o.id]!.toLowerCase() : deeds[o.id] }] : [])),
    ...materials.flatMap((m, i) => (eligible(it, i) && w.materials[i] ? [{ key: "m" + i, own: w.materials[i], name: m.name, art: materialIcon(i), act: "temper " + it.id + " " + i, tag: m.name }] : [])),
  ];
  const held = uses.find((u) => u.key === tool);
  // Straight after a strike the result stands plainly. The next preview waits for a tap.
  const seen = outlook(it, held && !struck ? (held.key[0] === "m" ? Number(held.key.slice(1)) : orbs[Number(held.key.slice(1))].id) : undefined);
  // Whatever the hammer added lights up in turn, until the next glyph is picked up.
  let fresh = 0;
  const percent = (n: number) => (n > 0.995 ? "Certain" : n < 0.01 ? "Under 1%" : Math.round(n * 100) + "% chance");
  const cell = (side: string, slot: OutlookSlot) => {
    const { mod, fate, chance } = slot;
    if (!mod) {
      const words = { new: [`New ${side.toLowerCase()}`, percent(chance ?? 0)], may: [side, "May be rolled"], open: ["Open " + side.toLowerCase(), "Room for one more"] }[fate as "new" | "may" | "open"];
      return `<div class="slot empty ${fate}"><b>${words[0]}</b><small>${words[1]}</small></div>`;
    }
    const isNew = struck && !struck.old.includes(JSON.stringify(mod));
    const useless = inert(it, mod);
    const note = { stay: "Tier " + mod.tier, replace: "Will be replaced", risk: `1 in ${it.mods.length} to be erased`, reroll: `Tier ${mod.tier} · new value` }[fate as "stay" | "replace" | "risk" | "reroll"];
    return `<div class="slot ${isNew && fate === "stay" ? "" : fate} ${isNew ? "fresh" : ""} ${useless ? "useless" : ""}" ${isNew ? `style="--n:${fresh++}"` : ""}><b>${bonus(mod)}</b><small>${useless ? `No effect for ${role(h)}s` : note}</small></div>`;
  };
  const lanes = it.unique
    ? `<div class="legend">${uniqueText(it.unique) ? `<p>${uniqueText(it.unique)}</p>` : ""}${it.mods.map((m) => `<div class="slot"><b>${bonus(m)}</b></div>`).join("")}<small>Unique items keep their modifiers. No glyph can change them.</small></div>`
    : `<div class="slots">${sides.map((side) => {
        const full = seen[side].filter((x) => x.mod).length;
        return `<section class="${side}"><h3>${seen[side].length > 1 ? side + "es" : side}<span>${full} of ${seen[side].length}</span></h3>${seen[side].map((x) => cell(side, x)).join("")}</section>`;
      }).join("")}</div>`;
  const sparks = struck ? `<div class="strike-fx" aria-hidden="true"><i class="hammer"></i><i class="flash"></i>${Array.from({ length: 18 }, (_, i) => {
    const a = Math.PI * (1.08 + 0.84 * Math.random()), far = 55 + Math.random() * 125;
    return `<b style="--x:${(Math.cos(a) * far).toFixed(0)}px;--y:${(Math.sin(a) * far * 0.72).toFixed(0)}px;--s:${(2 + Math.random() * 3).toFixed(1)}px;--l:${(0.45 + Math.random() * 0.5).toFixed(2)}s" ${i % 3 ? "" : 'class="hot"'}></b>`;
  }).join("")}</div>` : "";
  const page = `${benchBar("The Forge")}<div class="altar ${struck ? "struck" : ""}"><span class="work">${gearArt(it)}</span>${sparks}<h2 class="${rarity(it)}">${itemName(it)}</h2><p>${sheetName(it)}${worn ? " · Equipped" : fit ? "" : ` · Unusable by ${role(h)}s`}</p></div>${lanes}`;
  const [back, on] = turnButtons(it);
  const buyable = held && held.key[0] === "o" && Number(held.key.slice(1)) < 3 && !held.own;
  const price = buyable ? orbs[Number(held.key.slice(1))].cost : 0;
  const act = !held ? btn("tool", uses.some((u) => u.own) ? "Pick a glyph" : "Nothing to use", "primary", true)
    : buyable ? btn("buy " + held.key.slice(1), `Buy one ${cost(price)}`, "primary", w.gold < price)
    : btn(held.act, held.own ? "Strike" : "None left", "primary strike", !held.own);
  const words = struck ? struck.note + (held ? "Strike again, or tap a glyph to preview it." : "Tap a glyph to see what comes next.") : (held ? seen.text : uses.length ? "Tap one to preview it. Nothing is spent until you strike." : "");
  const tools = it.unique ? "" : `<div class="tools">${uses.sort((a, b) => Number(!!b.own) - Number(!!a.own)).map((u) => `<button data-act="tool ${u.key}" class="phial ${u.own ? "" : "none"}" aria-pressed="${u === held}" aria-label="${u.name}, ${u.own} held">${u.art}<i>${u.own}</i><b>${u.tag}</b></button>`).join("")}</div>
 <div class="deed" aria-live="polite"><b>${held?.name ?? "The forge is hot"}</b><p>${words}</p></div>${act}`;
  const [sell, scrap] = worn ? [btn("remove " + it.id, "Unequip"), ""] : rivals().length ? [btn("view compare", "Compare"), parting(it)[0]] : parting(it);
  return { page, panel: `<div class="dock forge-panel">${tools}<div class="turns">${back}${sell}${scrap}${on}</div></div>` };
}
const deeds: Record<Orb["id"], string> = {
  awaken: "Make magic", ignite: "Make rare", add: "Fill slot", reroll: "Reroll", elevate: "Make rare", extend: "Add one", reforge: "Replace all", remove: "Erase one", polish: "Reroll values",
};
function comparePage(it: Piece) {
  const h = w.hero!, options = rivals();
  const chosen = options.find((o) => o.id === rival) ?? options[0], old = h.gear.find((g) => g.id === chosen.id);
  const a = profile(h)!, b = chosen.v, z = activeZone(w);
  const card = (label: string, piece: Piece | undefined, cls: string) =>
    `<section class="contender ${cls}"><small>${label}</small>${piece ? `${gearArt(piece)}<h3 class="${rarity(piece)}">${itemName(piece)}</h3><small>${rarity(piece)} · Level ${piece.level}</small>${piece.unique && uniqueText(piece.unique) ? `<p class="power">${uniqueText(piece.unique)}</p>` : ""}<ul>${piece.mods.map((m) => `<li class="${inert(piece, m) ? "useless" : ""}">${bonus(m)}</li>`).join("") || "<li>No modifiers</li>"}</ul>` : `${equipmentIcon({ base: it.base })}<h3>Empty slot</h3>`}</section>`;
  const whole = (n: number) => Math.round(n).toLocaleString("en"), pc = (n: number) => +(n).toFixed(0) + "%";
  type Line = [string, number, number, (n: number) => string, boolean?];
  // Compare the numbers as shown, so the change always adds up on screen.
  const shown = (text: string) => Number(text.replace(/[,%]/g, ""));
  const lines: Line[] = [
    ["Damage / s", a.armed ? a.dps : 0, b.armed ? b.dps : 0, whole, true],
    ["Hit", a.attack, b.attack, whole, true],
    ["Life", a.hp, b.hp, whole, true],
    ["Attacks / s", 10 / a.interval, 10 / b.interval, (n) => n.toFixed(2)],
    ["Crit chance", 100 * a.crit, 100 * b.crit, pc],
    ["Accuracy", 100 * a.accuracy, 100 * b.accuracy, pc],
    ["Guard", 100 * (1 - a.reduction), 100 * (1 - b.reduction), pc],
    ["Dodge", 100 * a.dodge, 100 * b.dodge, pc],
    ["Ward", a.ward, b.ward, whole],
    ["Recovery / 2s", a.regen, b.regen, whole],
    ["Fire Resistance", a.resist.fire, b.resist.fire, pc],
    ["Cold Resistance", a.resist.cold, b.resist.cold, pc],
    ["Lightning Resistance", a.resist.lightning, b.resist.lightning, pc],
    ["Item quantity", a.quantity, b.quantity, pc],
    ["Magic find", a.find, b.find, pc],
  ];
  if (z && w.zone < 10 && duel(z)) lines.push(["Riposte", forecast(z, a).counter, forecast(z, b).counter, whole]);
  const rows = lines.filter(([, x, y, show, always]) => always || show(x) !== show(y)).map(([name, x, y, show]) => {
    const same = show(x) === show(y), gap = shown(show(y)) - shown(show(x)), up = gap > 0;
    return `<tr><th scope="row">${name}</th><td>${show(x)}</td><td>${show(y)}</td><td class="${same ? "" : up ? "gain" : "loss"}">${same ? "Same" : (up ? "▲ " : "▼ ") + show(Math.abs(gap))}</td></tr>`;
  }).join("");
  const pick = options.length > 1 ? `<div class="against" role="group" aria-label="Compare with">${[...options].sort((x, y) => x.id - y.id).map((o) => btn("rival " + o.id, o.id ? itemName(h.gear.find((g) => g.id === o.id)!) : "Empty slot", o === chosen ? "active" : "")).join("")}</div>` : "";
  const [back, on] = turnButtons(it), [sell, scrap] = parting(it);
  return {
    page: `${benchBar("Compare")}${pick}<div class="versus">${card(old ? "Wearing" : "Now", old, "")}${card("This find", it, "find-side")}</div>
 <h3>What changes for ${h.name}</h3><table class="ledger"><thead><tr><th scope="col">Stat</th><th scope="col">Now</th><th scope="col">With it</th><th scope="col">Change</th></tr></thead><tbody>${rows}</tbody></table>${b.armed ? "" : '<p class="loss">Your champion cannot fight with this set. Check both hands.</p>'}`,
    panel: `<div class="dock forge-panel">${btn("equip " + it.id + " " + chosen.id, "Equip this one", "primary")}<div class="turns">${back}${btn("view forge", "Forge it")}${sell}${scrap}${on}</div></div>`,
  };
}
function itemDetails(it: Piece) {
  const h = w.hero!;
  return modal(`<h2>${title(it)}</h2>${properties(it)}<div class="aside">${flavor(it)}</div>${it.starter ? "<small>Starter gear has no resale value.</small>" : ""}${details(h)}`);
}
function breakdown(l: RecordStats) {
  const main = kinds.reduce((a, b) => (l.damage[b] > l.damage[a] ? b : a));
  const protection =
    main === "physical"
      ? "Armour"
      : main[0].toUpperCase() + main.slice(1) + " Resistance";

  return `<details class="report"><summary>Combat breakdown</summary>
 ${l.damage[main] ? `<p class="result">Most life lost to ${main} damage. ${protection} prevented ${l.blocked[main]} damage.</p>` : ""}
 <p>${l.hits} accurate attacks · ${l.criticals} critical · ${l.misses} missed</p>
 ${l.burned ? `<p>Burning cost ${l.burned} life</p>` : ""}${l.bled ? `<p>Bleeding cost ${l.bled} life</p>` : ""}
 ${l.plated ? `<p>Plating absorbed ${l.plated} damage</p>` : ""}${l.chilled ? `<p>Chill delayed enemies by ${(l.chilled / 10).toFixed(1)}s</p>` : ""}
 ${l.riposte ? "<p>Riposte · " + l.riposte + " damage returned</p>" : ""}
 <p>${l.secondary} damage to extra targets · ${l.ongoing} over time</p>
 <p>${l.dodged} dodged · ${l.staggered} interrupted · ${l.healed} life restored</p>
 <h3>Incoming damage</h3>
 ${kinds
   .filter((k) => l.damage[k] + l.blocked[k] > 0)
   .map(
     (k) =>
       `<div class="change"><span>${k}</span>${l.damage[k]} life · ${l.blocked[k]} prevented</div>`,
   )
   .join("")}
 <p>Ward absorbed ${l.absorbed} more.</p>
 <h3>Last events · newest first</h3>
 ${l.events.map((e) => "<small>" + e + "</small>").join("")}</details>`;
}
// Coins, glyphs and materials as things you can count at a glance.
const spoil = (art: string, count: number, name: string) =>
  `<span class="spoil" title="${name}">${art}<b>${count}</b><small>${name}</small></span>`;
function spoils(gold: number, glyphs: number[], stuff: number[]) {
  const count = (list: number[], i: number) => list.filter((x) => x === i).length;
  const tiles = [
    gold ? spoil(coinIcon, gold, "Gold") : "",
    ...orbs.map((o, i) => (count(glyphs, i) ? spoil(orbIcon(o.id), count(glyphs, i), o.name.replace(/ Glyph$/, "")) : "")),
    ...materials.map((m, i) => (count(stuff, i) ? spoil(materialIcon(i), count(stuff, i), m.name) : "")),
  ].join("");
  return tiles && `<div class="spoils">${tiles}</div>`;
}
function memory(s: Keepsake) {
  return `<div class="relics">${s.gear.map((it) => `<span class="cell ${rarity(it)}" title="${itemName(it)}">${equipmentIcon(it)}</span>`).join("")}</div>
 <details class="report"><summary>What they wore · ${s.gear.length} pieces</summary>${s.gear.map((it) => `<p class="${rarity(it)}">${itemName(it)} · Lv ${it.level}<small>${it.mods.map((m) => bonus(m)).join(" · ") || "Normal"}</small></p>`).join("")}</details>
 ${s.purchases?.length ? `<details class="report"><summary>Upgrades this run · ${s.purchases.length}</summary><p>${s.purchases.map((id) => nodes.find((n) => n[0] === id)![2]).join(" · ")}</p></details>` : ""}`;
}
// Upgrades lead the haul. The rest stays folded when there is a lot of it.
function delivery(rows: Receipt[]) {
  const line = (row: Receipt) =>
    `<div class="change"><span class="${row.quality ?? ""}">${row.name}</span>${row.gain ? `<b class="gain">▲ ${row.gain}%</b>` : `<small>${row.action === "Keep" ? "Stashed" : row.action === "Sell" ? "Sold · " + cost(row.coins) : row.glyph < 0 ? "Dismantled · No glyph" : "Recovered · " + orbs[row.glyph].name + (row.doubled ? " × 2" : "")}</small>`}</div>`;
  const best = rows
    .filter((row) => row.gain)
    .sort((a, b) => b.gain! - a.gain!);
  const rest = rows.filter((row) => !row.gain);
  const kept = rest.filter((row) => row.action === "Keep").length;
  return `${best.length ? `<div class="delivery upgrades">${best.map(line).join("")}<small>▲ Stronger than what you wear, counting damage and survival</small></div>` : ""}
 ${rest.length ? `<details class="delivery" ${rows.length <= 5 ? "open" : ""}><summary>${best.length ? rest.length + " more" : rest.length + (rest.length === 1 ? " item" : " items")} · ${kept} kept</summary><small>Gold includes sales</small>${rest.map(line).join("")}</details>` : ""}`;
}
// Say what the trait did, so the next build can answer it.
function traitReport(r: NonNullable<Workshop["report"]>) {
  const trait = zones[r.zone].trait,
    l = r.log;
  if (!trait || l?.burned === undefined) return "";
  const result = {
    scorch: l.burned ? `Burns cost ${l.burned} life after the bites landed.` : "No bite left a burn.",
    plating: `Plates absorbed ${l.plated} of your champion’s damage.`,
    rend: l.bled ? `Bleeding cost ${l.bled} life after the bites landed.` : "No bite drew lasting blood.",
    mane: `Fire took ${l.damage.fire} life. Resistance prevented ${l.blocked.fire}.`,
  }[trait];
  return `<p class="trait"><b>${traits[trait].name}</b> ${result}</p>`;
}
// Rare and unique finds get their own moment above the rest of the haul.
const isReveal = (it: { unique?: string; rare?: boolean }, row?: Receipt) => (it.unique || it.rare) && row?.action === "Keep";
function reveal(r: NonNullable<Workshop["report"]>) {
  if (r.dead || r !== w.report || !w.recent || !r.receipts) return "";
  const shown = w.recent.flatMap((it, i) => (isReveal(it, r.receipts![i]) ? [{ it, row: r.receipts![i] }] : []));
  return shown
    .sort((a, b) => Number(!!b.it.unique) - Number(!!a.it.unique) || (b.row.gain ?? 0) - (a.row.gain ?? 0))
    .map(({ it, row }, i) => `<section class="reveal ${rarity(it)}" style="--wait:${Math.min(i, 4) * 0.22}s">
      <div class="reveal-art">${equipmentIcon(it)}</div><div><small>${rarity(it)} · Lv ${it.level}</small><b>${itemName(it)}</b>
      ${it.unique && uniqueText(it.unique) ? `<p>${uniqueText(it.unique)}</p>` : ""}<small>${it.mods.map(bonus).join(" · ")}</small></div>${row.gain ? `<b class="gain">▲ ${row.gain}%</b>` : ""}</section>`)
    .join("");
}
// Everything else that came home, as pictures with their fate beneath.
function finds(r: NonNullable<Workshop["report"]>) {
  if (!r.receipts) return r.items.length ? `<p>${r.items.join(" · ")}</p>` : "";
  if (r !== w.report || w.recent?.length !== r.receipts.length) return delivery(r.receipts);
  const rest = w.recent
    .map((it, i) => ({ it, row: r.receipts![i] }))
    .filter(({ it, row }) => !isReveal(it, row))
    .sort((a, b) => (b.row.gain ?? 0) - (a.row.gain ?? 0));
  const fate = (row: Receipt) =>
    row.gain ? `<b class="gain">▲ ${row.gain}%</b>`
    : row.action === "Keep" ? "Stashed"
    : row.action === "Sell" ? "Sold " + cost(row.coins)
    : row.glyph < 0 ? "Dismantled" : orbIcon(orbs[row.glyph].id) + (row.doubled ? "× 2" : "Recovered");
  const better = r.receipts.some((row) => row.gain);
  return `${rest.length ? `<div class="finds">${rest.map(({ it, row }) => `<span class="find ${rarity(it)} ${row.action === "Keep" ? "" : "gone"}">${equipmentIcon(it)}<b>${itemName(it)}</b><small>${fate(row)}</small></span>`).join("")}</div>` : ""}${better ? "<small>▲ Stronger than what you wear, counting damage and survival</small>" : ""}`;
}
const tallies = (rows: [string, string | number][]) =>
  `<div class="tallies">${rows.map(([k, n]) => `<span><b>${n}</b><small>${k}</small></span>`).join("")}</div>`;
function summary(r: NonNullable<Workshop["report"]>) {
  const z = zones[r.zone];
  const headline = r.dead ? "Killed by " + z.enemy + " · " + (r.log?.last ?? "physical") + " damage"
    : r.zone === 59 ? "Victory. The Crownless has fallen."
    : z.boss ? z.enemy + " defeated. " + regions[z.region + 1].name + " unlocked."
    : "Stop cleared. On to level " + (nextDepth(r.zone) + 1) + ".";
  const gold = r.gold + (r.receipts ?? []).reduce((sum, v) => sum + v.coins, 0);
  const notes = traitReport(r) + (r.log?.riposte ? `<p class="trait riposte"><b>Riposte</b> ${r.log.riposte} damage returned.</p>` : "");
  const story = `${r.skill ? `<p class="links">${link({ name: r.name, skill: r.skill, links: r.links ?? [r.support!] })}</p>` : ""}${notes}${r.log ? breakdown(r.log) : ""}`;
  return `<div class="after ${r.dead ? "lost" : "won"}"><div class="aftermath">${vista(z.region)}${r.skill ? sprite(skills[r.skill].role) : ""}${r.dead ? creature(z.region, z.index) : ""}
 <div>${pill((r.tier ? difficultyName(r.tier) + " · " : "") + z.name + (z.elite ? " · Elite" : ""))}<h2>${r.name} ${r.dead ? "has fallen" : "returns"}</h2><p>${headline}</p></div></div>
 ${tallies([["Slain", r.kills], ["Dealt", r.dealt], ["Taken", r.taken], ["Time", (r.elapsed / 10).toFixed(1) + "s"]])}
 ${r.dead
    ? `${loss(r)}${story}
 <h3>Lost with ${r.name}</h3>${spoils(gold + (r.lostGold ?? 0), r.glyphs, r.materials ?? [])}
 ${r.lostStored ? `<p>${r.lostStored} stored ${r.lostStored === 1 ? "item" : "items"} went inert.</p>` : ""}
 ${r.snapshot ? memory(r.snapshot) : `<p>${r.items.join(" · ")}</p>`}
 ${r.snapshot?.origin !== undefined && r.skill ? `<details class="report"><summary>Exile record</summary>${dossier(r.name, r.skill, r.snapshot.origin)}</details>` : ""}
 <p class="endures"><b>Your research endures</b>${w.tree.owned.length} of ${nodes.length} upgrades and every journal page stay with you.</p>`
    : `${reveal(r)}<h3>Brought home</h3>${spoils(gold, r.glyphs, r.materials ?? [])}${finds(r)}
 ${z.boss && w.journal.counts.road >= r.zone + 1 ? btn("leaf 0 " + pages.findIndex((p) => p.key === "road" && p.goal === r.zone + 1), "Read field notes ›") : ""}
 <h3>The fight</h3>${story}`}</div>`;
}
const fightScreen = () => {
  const z = activeZone(w), boss = z.boss || z.elite;
  const side = (cls: string, face: string, name: string) =>
    `<div class="${cls}"><i class="face">${face}</i><div><b>${name}</b><div class="life"><i class="fill"></i><i class="ward"></i><span class="num"></span></div></div></div>`;
  return `<div class="fight">${battlefield(w, pill(area()) + "<h1>" + z.name + "</h1>")}
 <div id="meters">${side("ours", sprite(role(w.hero!)), w.hero!.name)}${side("theirs", creature(z.region, z.index), z.enemy)}</div>
 <div class="course" ${z.count > 1 ? "" : "hidden"}><i><i></i></i><span></span></div>
 ${boss ? '<div id="foe-turn"></div>' : ""}
 <div class="tallies" id="live"><span><b></b><small>Dealt</small></span><span><b></b><small>Taken</small></span><span><b></b><small>Time</small></span></div>
 <p id="event" class="event"></p>
 <div class="pouch"><small>Carried</small><div id="pouch"></div></div>
 ${btn("build", link(w.hero!), "build")}</div>`;
};
const setText = (el: Element | null | undefined, text: string) => {
  if (el && el.textContent !== text) el.textContent = text;
};
function setLife(side: string, hp: number, total: number, ward = 0) {
  const el = document.querySelector<HTMLElement>("#meters ." + side)!;
  el.querySelector<HTMLElement>(".fill")!.style.width = (100 * hp) / total + "%";
  el.querySelector<HTMLElement>(".ward")!.style.width = Math.min(100, (100 * ward) / total) + "%";
  setText(el.querySelector(".num"), ward ? `${hp} + ${ward}` : String(hp));
  el.classList.toggle("low", hp > 0 && hp * 4 < total);
}
let pouchKey = "";
function update() {
  const f = w.fight!,
    z = activeZone(w),
    h = w.hero!;
  const a = f.arena;
  stage?.sync(w);
  setLife("ours", f.hp, profile(h)!.hp, a.ward);
  setLife("theirs", f.foe, z.hp);
  document.querySelector<HTMLElement>(".course i i")!.style.width = (100 * f.kills) / z.count + "%";
  setText(document.querySelector(".course span"), `${f.kills} of ${z.count} slain`);
  const turnBox = document.querySelector("#foe-turn");
  if (turnBox) {
    // Chill slows the lead enemy, so its clock can run behind the fight.
    const turn = beat(f.turn, a.enemies[0]), next = Math.floor(turn / 20) % 3;
    const move = attack(z, f.foe / z.hp, Math.floor(turn / 20) + 1);
    turnBox.innerHTML = `${duel(z) ? `<div class="rhythm">${moves.map((name, i) => `<span class="${next === i ? "next" : ""}">${name}</span>`).join("")}</div>` : ""}
 <div class="windup ${turn % 20 >= 15 ? "imminent" : ""}"><span>${duel(z) ? moves[next] : z.elite ? (move.power > 1 ? "Heavy strike" : "Strike") : regions[z.region].power} · ${move.kind}${move.ember ? " + fire" : ""} ${move.power !== 1 ? "×" + +move.power.toFixed(2) : ""}${move.pierce ? " · " + 100 * move.pierce + "% pierce" : ""}</span><b>${((20 - (turn % 20)) / 10).toFixed(1)}s</b><i style="width:${(turn % 20) * 5}%"></i></div>
 ${duel(z) ? `<small class="counter">${z.boss && f.foe * 2 <= z.hp ? "Frenzy · " : ""}Riposte · ${a.charge * riposteScale} charged · ${a.log.riposte} dealt</small>` : ""}`;
  }
  const live = document.querySelectorAll("#live b");
  [f.dealt, f.taken, Math.floor(f.elapsed / 10) + "s"].forEach((n, i) => setText(live[i], String(n)));
  setText(document.querySelector("#event"), (a.wounded.fire ? "Burning · " : "") + (a.wounded.physical ? "Bleeding · " : "") + (a.log.events[0] ?? "Closing distance…"));
  // Redraw the pouch only when something drops, so the newest find can land.
  const key = [f.gold, f.items.length, f.glyphs.length, f.materials.length].join();
  const pouch = document.querySelector("#pouch")!;
  if (key !== pouchKey || !pouch.childElementCount) {
    pouchKey = key;
    pouch.innerHTML = cost(f.gold) + [
      ...[...f.items].reverse().map((it) => `<span class="carried ${rarity(it)}">${equipmentIcon(it)}</span>`),
      ...[...f.glyphs].reverse().map((i) => orbIcon(orbs[i].id)),
      ...[...f.materials].reverse().map(materialIcon),
    ].join("");
  }
}
let stage: Stage | undefined;
// Raise the curtain whenever the fight screen is drawn.
function raise() {
  const canvas = document.querySelector<HTMLCanvasElement>(".battle canvas");
  stage = canvas && w.fight ? new Stage(canvas, w) : undefined;
}
// Boss moments are spectacle only. The simulation waits, so nothing is missed or changed.
let entrance = 0,
  ending = 0;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function announce() {
  const z = activeZone(w);
  if (!z.boss && !z.elite) return;
  entrance = performance.now() + (z.boss ? 2200 : 1300);
  document.querySelector(".battle")!.insertAdjacentHTML("beforeend",
    `<div class="entrance ${z.boss ? "" : "minor"}" style="--hold:${z.boss ? 2.2 : 1.3}s"><small>${z.boss ? regions[z.region].name : "Elite"}</small><b>${z.enemy}</b><small>${z.name}</small></div>`);
  play("arrival");
}
function banner(text: string) {
  const field = document.querySelector(".battle");
  field?.querySelector(".banner-line")?.remove();
  field?.insertAdjacentHTML("beforeend", `<div class="banner-line">${text}</div>`);
}
// Hold the last frame before the report. The outcome is already saved.
function conclude() {
  const r = w.report!,
    field = document.querySelector<HTMLElement>(".battle");
  const big = zones[r.zone].boss || zones[r.zone].elite;
  if (r.dead) sting("fallen");
  else if (zones[r.zone].boss) sting("triumph");
  setScene(mood());
  const finish = () => {
    ending = 0;
    if (!r.dead && r.receipts?.some((x) => x.action === "Keep" && (x.quality === "Unique" || x.quality === "Rare"))) play("reveal");
    else if (!r.dead) play("haul");
    if (!document.querySelector(".fight")) return;
    screen();
    toTop();
  };
  if (!field || document.hidden || dialog.open) return finish();
  stage?.finish(!r.dead);
  setLife(r.dead ? "ours" : "theirs", 0, 1);
  if (!r.dead && big) {
    banner(zones[r.zone].enemy + " falls");
    play("fell");
  }
  ending = window.setTimeout(finish, calm() ? 500 : r.dead ? 1300 : big ? 1700 : 650);
}
function tick(now: number) {
  const f = w.fight;
  if (entrance > now && f) {
    last = 0;
    return;
  }
  if (!f || document.hidden || dialog.open) {
    last = 0;
    return;
  }
  if (!last) {
    last = now;
    return;
  }

  const t = f.elapsed,
    d = f.dealt,
    h = f.taken,
    parry = f.arena.log.riposte,
    struck = f.arena.criticalAt,
    whole = f.foe * 2 > activeZone(w).hp,
    found = f.items.length + f.glyphs.length;
  advanceRun(w, Math.min(now - last, 250));
  last = now;
  if (!w.fight) {
    save();
    conclude();
    return;
  }
  if (t !== f.elapsed) {
    update();
    if (f.items.length + f.glyphs.length > found) play("drop");
    setScene(mood());
    const a = f.arena;
    if (a.log.riposte > parry) {
      banner("Riposte · " + (a.log.riposte - parry));
    }
    if (activeZone(w).trait === "mane" && whole && f.foe * 2 <= activeZone(w).hp) {
      banner("The mane ignites");
      play("ignite");
    }
    if (f.dealt > d) play(a.criticalAt > struck ? "crit" : "hit");
    if (f.taken > h) play("hurt");
    if (Math.floor(t / 10) !== Math.floor(f.elapsed / 10)) save();
  }
}
let lastStrike = -1000;
const modsOf = (id: number) =>
  ([...w.stash, ...(w.hero?.gear ?? [])].find((g) => g.id === id)?.mods ?? []).map((m) => JSON.stringify(m));
// The ring lands with the hammer.
function strikeSound(cue: "craft" | "rare" | "refuse") {
  if (cue === "refuse" || calm()) return play(cue);
  setTimeout(() => play(cue), 190);
}
function menu() {
  modal(
    "<h2>Workshop records</h2><small>M29 · Hammer and anvil</small><p>Progress saves on this device. Battles pause while this menu is open.</p>" +
      btn(
        "hall",
        "Hall of Remembrance · " +
          (w.hall.length + w.graduates.length + w.victories.length),
      ) +
      btn("journal", "Artificer’s Journal") +
      `<div class="pair">${btn("sound", "Sound · " + (soundOn() ? "On" : "Off"))}${btn("music", "Music · " + (soundOn() ? musicLevel() : "Off"), "", !soundOn())}</div>` +
      btn("export", "Export backup") +
      btn("import", "Import workshop backup") +
      btn("reload", "Reload saved game") +
      btn("reset", "Reset workshop…"),
  );
}
dialog.addEventListener("change", () => {
  if (dialog.querySelector("#eligible")) exclusionDraft(w, dialog);
});
document.addEventListener("click", (e) => {
  const act = (e.target as HTMLElement).closest("button")?.dataset.act;
  if (!act) return;
  // The report is due. Leave the final blow on screen until it arrives.
  if (ending && act !== "close") return;
  wake();
  tune();
  if (!/^(cast|temper|deploy)/.test(act)) play("tap");
  const [a, b, c] = act.split(" "),
    n = Number(b),
    m = Number(c);
  if (a === "markAll" || a === "markNone") {
    marked.clear();
    if (a === "markAll") w.stash.filter(bulkEligible).forEach(it => marked.add(it.id));
    return updateMarks();
  }
  if (b === "sell" || b === "dismantle") {
    if (a === "batch") return reviewBatch(b);
    if (a === "applyBatch" && dialog.open && tab === "Stash") {
      const ids = markedItems().map(it => it.id);
      const result = processStash(w,ids,b);
      if (!result) return modal("<p>Selection unavailable. Check the stash again.</p>");
      const recovered = result.glyphs.flatMap((n,i) => n ? [orbs[i].name+" × "+n] : []);
      const count = ids.length + (ids.length === 1 ? " item" : " items");
      stashResult = b === "sell" ? "Sold "+count+" for "+cost(result.gold)+" gold."
        : "Dismantled "+count+". "+(recovered.join(" · ") || "No glyphs recovered.");
      marked.clear();
      picking = false;
      save();
      screen();
      stashResult = "";
      main.querySelector(".stash-list")?.scrollIntoView({block:"start"});
      return;
    }
  }
  if (a === "supply") {
    supply = b;
    screen();
    return clear('.phial[aria-pressed="true"]', true);
  }
  if (a === "stashView" || a === "picking") {
    if (a === "picking") picking = !picking;
    else {
      listed = !listed;
      picking = false;
      try {
        localStorage.setItem("artificer-stash", listed ? "list" : "chest");
      } catch {
        // Keep the choice for this visit only.
      }
    }
    marked.clear();
    return screen();
  }
  if (a === "intro") return modal(prologue(n), n === 3 ? "Close" : "Skip");
  if (a === "journal") return modal(journalView(w.journal));
  if (a === "leaves") return modal(journalView(w.journal, n));
  if (a === "leaf") {
    const p = pages[m],
      j = w.journal;
    if (!p || !earned(j, p)) return;
    if (!j.read.includes(p.id)) j.read.push(p.id);
    save();
    main.querySelector(".notebook")!.innerHTML = badge(j);
    return modal(journalView(j, n, m));
  }
  if (a === "close") {
    dialog.close();
    last = 0;
    return;
  }
  if (a === "guide") {
    tab = b;
    study = -1;
    screen();
    toTop();
    return;
  }
  if (a === "plan" && w.hero) {
    const v = profile(w.hero)!;
    const z = activeZone(w);
    const round = forecast(z, v),
      frenzy = forecast(z, v, 0.5);
    return modal(`<h2>${z.enemy}</h2><p>${z.hint}</p>${traitNote(z)}<h3>Incoming hits with this gear</h3>
    ${round.hits.map((hit, i) => `<div class="change"><span>${hit.name} · ${hit.kind}</span><b>${hit.damage}${z.boss ? " → " + frenzy.hits[i].damage : ""}</b></div>`).join("")}
    <div class="change counter"><span>Riposte</span><b>${round.counter}${z.boss ? " → " + frenzy.counter : ""}</b></div>
    <small>${z.boss ? "Opening → frenzy at half life. " : ""}Typical rolls before Dodge, stagger and Ward.</small>
    <p>Each point prevented adds three to your next riposte. Dodge, stagger and Ward count too. Your champion strikes back automatically after each breath.</p>
    ${btn("guide Stash", "Compare gear")}${btn("build", "Check " + w.hero.skill)}`);
  }
  if (a === "branch" || a === "node") {
    if (w.fight || w.report) return;
    const from = study;
    study = a === "branch" ? n : charts.findIndex((c) => c.some((s) => s.chain.includes(b as NodeId)));
    picked = a === "node" ? (b as NodeId) : undefined;
    screen();
    if (from !== study) toTop();
    clear(".star.picked", from === study);
    return;
  }
  if (a === "shelve") study = -1;
  if (a === "invest") {
    const node = nodes.find((x) => x[0] === b);
    if (!node) return;
    const bought = invest(w, node[0]);
    study = node[1];
    picked = node[0];
    lit = bought ? node[0] : undefined;
    play(bought ? "reveal" : "refuse");
    save();
    screen();
    lit = undefined;
    return;
  }
  if (a === "exclusions") {
    modal(exclusionView(w));
    exclusionDraft(w, dialog);
    return;
  }
  if (a === "applyExclusions") {
    if (configure(w, exclusionDraft(w, dialog))) {
      save();
      screen();
      toTop();
    }
    return;
  }
  if (a === "tier" && !selectDifficulty(w, n)) return;
  if (a === "road") return modal(atlas(w, b === undefined ? undefined : n, c === undefined ? undefined : m));
  if (a === "graduate")
    return modal(
      "<h2>Record victory?</h2><p>" +
        w.hero!.name +
        " will retire with all equipment, including stash and overflow, and all " +
        w.gold +
        " unspent gold. Bound supplies leave with them. Research and the journal stay. Your final build joins the Hall of Remembrance.</p><p>" +
        ((w.tier ?? 0) === unlocked(w) && unlocked(w) < maxTier
          ? "Unlock " +
            difficultyName(unlocked(w) + 1) +
            " for future champions."
          : "You can replay any unlocked difficulty.") +
        "</p>" +
        btn("confirmGraduate", "Record victory and recruit again", "primary"),
    );
  if (a === "confirmGraduate" && graduate(w)) tab = "Gear";
  if (a === "rotate") rotate(w, n);
  if (a === "latest" && w.latest) return modal(summary(w.latest));
  if (a === "menu") return menu();
  if (a === "sound") {
    toggleSound();
    tune();
    return menu();
  }
  if (a === "music") {
    cycleMusic();
    return menu();
  }
  if (a === "hall")
    return modal(
      "<h2>Hall of Remembrance</h2>" +
        victoryRecords() +
        (w.graduates.length
          ? "<h3>Returned from the Foundry</h3><p>" +
            w.graduates.join(" · ") +
            "</p>"
          : "") +
        (w.hall.map(summary).join("") || "<p>No fallen champions.</p>"),
    );
  if (a === "reset")
    return modal(
      "<h2>Erase this workshop?</h2><p>This erases your journal, heroes, inventory and research. Earlier versions keep their separate saves.</p>" +
        btn("erase", "Erase and restart"),
    );
  if (a === "reload") {
    save();
    location.reload();
    return;
  }
  if (a === "export") {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(w)], { type: "application/json" }),
    );
    a.download = "Last-Artificer-M29.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return;
  }
  if (a === "import") {
    file.value = "";
    file.click();
    return;
  }
  if (a === "erase") {
    blocked = false;
    w = fresh();
    w.journal.intro = true;
    tab = "Gear";
  }
  if (a === "build" && w.hero)
    return modal(details(w.hero) + dossier(w.hero.name, w.hero.skill, w.draft));
  if (a === "pick") {
    const h = w.offers[n];
    selection = n;
    return modal(
      `<div class="meeting">${vista(haunts[role(h)])}${sprite(role(h))}<div><h2>${h.name}</h2><em>${role(h)}</em></div></div>` +
        dossier(h.name, h.skill, w.draft) +
        details(starterHero(h, { serial: 0, tree: w.tree }), true) +
        "<small>Skills and links are fixed for life. Death severs Attunement. All gear, even in storage, and all supplies go inert. Carried loot and gold are lost. Research and journal entries stay.</small>" +
        btn("recruit", "Recruit " + h.name, "primary hire-action"),
    );
  }
  if (a === "recruit") recruit(w, selection);
  if (a === "tab") {
    tab = b;
    study = -1;
  }
  if (a === "slot") return browseSlot(b as Slot);
  if (a === "item") return openBench(n);
  if (a === "leave") return leaveBench();
  if (a === "itemDetails") return itemDetails(onBench()!);
  if (a === "tool") {
    // The same glyph puts itself down, unless its last strike is still on show.
    tool = tool === b && !main.querySelector(".altar.struck") ? "" : b;
    return screen();
  }
  if (a === "view" || a === "rival") {
    if (a === "view") facing = b as typeof facing;
    else rival = n;
    return screen();
  }
  if (a === "turn") {
    const it = onBench()!, line = neighbours(it), next = line[(line.indexOf(it) + n + line.length) % line.length];
    bench = next.id;
    rival = undefined;
    if (!rivals().length) facing = "forge";
    screen();
    return toTop();
  }
  if (a === "rules-edit") return modal(editor(w, n));
  if (a === "rules-preview") return modal(previewRules(w));
  if (a === "rules") return modal(panel(w));
  if (a.startsWith("rules-") && !w.fight) {
    const r = w.rules[n];
    if (a === "rules-save") {
      const rule = readEditor(dialog, r);
      if (!rule) {
        document.querySelector("#invalid")!.textContent =
          "Use whole levels from 1 to 100, minimum first.";
        return;
      }
      w.rules[n] = rule;
    } else if (a === "rules-starter" && !w.rules.length) w.rules = starterRules();
    else if (a === "rules-dismantle" && canAddDismantle(w.rules))
      w.rules.push(...starterRules().slice(1));
    else if (a === "rules-delete") w.rules.splice(n, 1);
    else if (a === "rules-toggle") w.filters = !w.filters;
    else if (a === "rules-switch") r.enabled = !r.enabled;
    else if (a === "rules-up" || a === "rules-down") {
      const next = n + (a === "rules-up" ? -1 : 1);
      if (w.rules[next])
        [w.rules[n], w.rules[next]] = [w.rules[next], w.rules[n]];
    }
    save();
    screen();
    return modal(panel(w));
  }
  if (a === "purchase") {
    if (purchase(w, starters[n])) {
      save();
      screen();
      return modal(
        "<h2>Sent to stash</h2>" +
          equipmentIcon({ base: starters[n] }) +
          itemName({ base: starters[n] }) +
          btn("tab Stash", "Open stash"),
      );
    }
    return;
  }
  if (a === "discard")
    return modal(
      "<h2>Discard spare starter?</h2><p>This permanently destroys the stored item and its enchantments. You receive no gold or glyphs.</p>" +
        btn("confirmDiscard " + n, "Discard permanently"),
    );
  if (a === "confirmDiscard") discardStarter(w, n);
  if (a === "cast" || a === "temper") {
    // A bounce of the finger should not spend a second glyph.
    if (performance.now() - lastStrike < 220) return;
    lastStrike = performance.now();
    const glyph = a === "cast", store = glyph ? w.stock : w.materials, before = store[m], old = modsOf(n);
    const ok = glyph ? craft(w, n, m) : temper(w, n, m);
    if (ok) marked.delete(n);
    const made = onBench();
    strikeSound(!ok ? "refuse" : glyph && made?.rare ? "rare" : "craft");
    if (ok) struck = { old, note: before === store[m] ? `Struck, and the ${glyph ? "glyph" : "material"} survived. ` : "" };
    // Never slide a different glyph into a hand that is still tapping.
    if (made && !(glyph ? accepts(made, orbs[m]) : eligible(made, m))) tool = "";
    save();
    screen();
    toTop();
    return;
  }
  if (a === "break" || a === "sell") {
    const it = w.stash.find((g) => g.id === n);
    if (!it) return;
    return modal(
      "<h2>" +
        title(it) +
        "</h2><p>" +
        (mods(it) || rarity(it)) +
        "</p><p>" +
        (a === "break"
          ? "Destroy for a chance at a random glyph. Higher rarity improves recovery."
          : "Sell permanently for " + cost(value(it)) + ".") +
        "</p>" +
        btn(
          a === "break" ? "confirmBreak " + n : "confirmSell " + n,
          a === "break" ? "Dismantle item" : "Confirm sale",
          "primary",
        ),
    );
  }
  if (a === "confirmBreak") {
    const prior = w.stock.slice();
    const glyph = dismantle(w, n);
    save();
    screen();
    return modal(
      glyph === null
        ? "Item unavailable"
        : glyph < 0
          ? "<h2>Dismantled</h2><p>No glyph recovered.</p>"
          : "<h2>Glyph recovered</h2>" +
            orbIcon(orbs[glyph].id) +
            orbs[glyph].name +
            (w.stock[glyph] - prior[glyph] === 2 ? " × 2" : ""),
    );
  }

  if (a === "buy") buy(w, n);
  if (a === "equip") {
    equip(w, n, m || undefined);
    tab = "Gear";
    bench = undefined;
  }
  if (a === "remove") {
    if (!remove(w, n))
      return modal(
        "Unable to remove this item.",
      );
    tab = "Gear";
    bench = undefined;
  }
  if (a === "confirmSell") sell(w, n);
  if (a === "depart") {
    const v = profile(w.hero!)!,
      z = activeZone(w);
    const weak = threats(z).filter(
      (k) => k !== "physical" && v.resist[k] < Math.min(50, 10 + 10 * z.region),
    );
    const warning =
      z.boss && weak.length
        ? `<p class="loss">Low resistance · ${weak.join(" and ")}. Check your stash before entering.</p>`
        : "";
    const defenses = threats(z).map((k) =>
      k === "physical"
        ? "Guard " + Math.round((1 - v.reduction) * 100) + "%"
        : k[0].toUpperCase() + k.slice(1) + " " + v.resist[k] + "%",
    );
    return modal(
      `<h2>${z.name}</h2>${z.elite ? "<h3>Elite · "+z.enemy+"</h3><p>"+eliteReward+"</p>" : ""}${z.boss ? '<div class="boss-face">' + creature(z.region, 9) + "</div><h3>" + z.enemy + " · " + regions[z.region].power + "</h3>" : ""}<p>${z.hint}</p>${traitNote(z)}<h3>Equipped defenses</h3><p>${defenses.join(" · ")}</p>${warning}<small>${v.hp} life · ${v.ward} Ward · ${Math.round(v.dodge * 100)}% dodge</small>${w.filters && w.rules.some((r) => r.enabled) ? "<p>Loot filter active · " + w.rules.filter((r) => r.enabled).length + " enabled</p>" : ""}<p>Gear locks at departure. If ${w.hero!.name} dies, all equipment (including stash and overflow), glyphs, materials, carried loot and ${w.gold} unspent gold will be lost.</p>` +
        (nodes.some((n) => !owns(w, n[0]) && (!n[4] || owns(w, n[4])) && n[3] <= w.gold) ? btn("branch " + bestBranch(), "Arcane Research · Spend gold") : "") +
        btn("deploy", "Enter zone", "primary"),
    );
  }
  if (a === "deploy") deploy(w);
  if (a === "continue") {
    delete w.report;
    tab = "Gear";
  }
  save();
  screen();
  if (["tab", "equip", "remove"].includes(a))
    toTop();
  if (["confirmGraduate", "deploy", "continue", "recruit", "erase"].includes(a))
    toTop();
  if (a === "deploy" && w.fight) announce();
});
file.onchange = async () => {
  if (!file.files?.[0]) return;
  try {
    const incoming = readRun(await file.files[0].text());
    if (
      !confirm(
        "Replace the current workshop with this backup?",
      )
    )
      return;
    w = incoming;
    blocked = false;
    tab = "Gear";
    save();
    screen();
  } catch {
    modal("<p>Invalid workshop backup. Your workshop is unchanged.</p>");
  }
};
document.addEventListener("visibilitychange", () => {
  last = 0;
  rest(document.hidden);
  if (document.hidden) save();
});
window.addEventListener("pagehide", () => {
  last = 0;
  save();
});
window.addEventListener("pageshow", () => (last = 0));
save();
screen();
if (!blocked && !w.journal.intro && !w.hero && !w.report) {
  w.journal.intro = true;
  save();
  modal(prologue(0), "Skip");
}
setInterval(() => tick(performance.now()), 50);
