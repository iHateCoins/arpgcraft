import {depths, nextDepth} from "./campaign.ts";
import { stamp, earned } from "./journal.ts";
import { pages, bosses, inscriptions } from "./pages.ts";
import {
  badge,
  journalView,
  prologue,
  dossier,
  flavor,
} from "./journalView.ts";
import { Stage } from "./stage.ts";
import { atlas, places } from "./atlas.ts";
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
import { classes, classArmor, runCompatible, useful } from "./characters.ts";
import { catalogue, foundation, itemName } from "./items.ts";
import { bonus } from "./affixes.ts";
import { rarity, orbs, accepts } from "./orbs.ts";
import { coin as cost, equipmentIcon, materialIcon, orbIcon, skillIcon, supportIcon } from "./art.ts";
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
const treeButton = () =>
  btn(
    "branch " + bestBranch(),
    "Arcane Research · " + w.tree.owned.length + " / " + nodes.length + "  ›",
  );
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
function loss(r: NonNullable<Workshop["report"]>) {
  if (!r.dead || r.zone > 9 || w.report !== r) return "";
  const fire = r.log?.damage.fire ?? 0,
    physical = r.log?.damage.physical ?? 0;
  const tip =
    (r.zone === 4 || r.zone === 9) && r.log?.riposte !== undefined
      ? r.log.last === "fire"
        ? "The breath broke through. Try Fire Resistance or Ward to survive it and release your riposte."
        : "The bite got through. Guard, Ward or Dodge can prevent damage and charge a stronger riposte."
      : r.log?.bled && r.log.bled * 4 > physical
        ? "Bleeding did much of the harm. It only follows bites that reach life, so Guard, Ward and Life Recovery all help."
      : r.zone === 6 && r.log?.plated
        ? "Their plates halve three hits each. Faster attacks, burn, poison and bleeding get through sooner."
      : fire > physical
        ? "Fire bypassed Guard. Cinder Salt can roll Fire Resistance on magic gear."
        : r.zone === 9 && r.remaining !== undefined && r.remaining > 50
          ? "Try increasing hit damage and speed to shorten the fight."
          : "Look for Maximum Life and a defense suited to your class.";
  return `<aside class="debrief">${r.remaining !== undefined ? `<b>Gorath had ${r.remaining}% life left</b>` : ""}<small>Life lost · ${physical} physical · ${fire} fire</small><p>${tip}</p><small>Kept · ${w.tree.owned.length} upgrades</small></aside>`;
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
const offers =
  () => `<section class="banner">${pill("The Borderlands")}<h1>Choose a champion</h1><p>One life. Your research endures.</p></section>
${chooseTier()}${nextLesson()}${treeButton()}${btn("branch 5", "Starting kit · " + w.stock.reduce((a, b) => a + b, 0) + " glyphs ›", "log-button")}<section class="cards">${w.offers.map((c, i) => btn("pick " + i, `${sprite(role(c))}<span><b>${c.name}</b> <em>${role(c)}</em><small>${classes[role(c)].weapons} · ${classArmor[role(c)]}</small><span class="links">${link(c)}</span></span><strong>›</strong>`, "candidate")).join("")}</section>
<p class="note">Links last for life. Tap a recruit to inspect each effect.</p>${w.hall.length + w.graduates.length + w.victories.length ? btn("hall", "Hall of Remembrance · " + (w.hall.length + w.graduates.length + w.victories.length)) : ""}`;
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
function stashList(items: Piece[]) {
  const message = stashResult || (items.length
    ? "Tap gear to inspect it. Check items to sell or dismantle together."
    : "Your stash is empty. Clear a zone to recover loot.");
  return `<div class="stash-list"><p class="tip" role="status">${message}</p>
    <div id="stash-actions">${selectionBar()}</div>
    ${items.map(it => !bulkEligible(it) ? row(it) :
      `<div class="stash-row"><label><input type="checkbox" data-mark="${it.id}" aria-label="Select ${itemName(it)}, level ${it.level}" ${marked.has(it.id) ? "checked" : ""}></label>${row(it)}</div>`).join("")}</div>`;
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
  return `<p class="tip">${w.stash.length} / ${capacity(w)} stored · Clears after this run</p>${w.overflow.length ? `<details class="defenses"><summary>Overflow · ${w.overflow.length}</summary><p>Items move into free spaces automatically. Tap to swap with ${itemName(w.stash[0])}, the oldest stored item.</p>${w.overflow.map((it) => btn("rotate " + it.id, title(it) + "<small>" + mods(it) + "</small>")).join("")}</details>` : ""}`;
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

  return `<div class="merchant"><h2>Town merchant</h2></div><p class="tip">Normal Worn equipment · Delivered to stash</p>${starters.map((base, i) => ({ base, i })).sort((a, b) => shelves.indexOf(catalogue[a.base].slot) - shelves.indexOf(catalogue[b.base].slot)).map(({ base, i }) => !runCompatible(role(w.hero!), base) ? "" : btn("purchase " + i, equipmentIcon({ base }) + "<span>" + itemName({ base }) + nature(base) + "</span>" + cost(price), "item", w.gold < price)).join("")}`;
}
function supplies() {
  return `<p class="tip">All supplies expire when this run ends.</p>${btn("branch 5", "Provisioning · Improve future kits")}<h3>Regional materials</h3>${materials.map((m, i) => `<section class="supply ${w.materials[i] ? "" : "none"}">${materialIcon(i)}<b>${m.name} × ${w.materials[i]}</b><small>${m.region} · ${m.effect}</small></section>`).join("")}<p class="tip">Use at the forge to reroll magic items.</p><h3>Glyph exchange</h3>`;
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
        ? `<h2 class="page-title">Glyphs and materials</h2>` + supplies() + orbs.map((o, i) => btn("buy " + i, orbIcon(o.id) + "<span>" + o.name + " × " + w.stock[i] + "<small>" + o.effect + "</small><small class=aside>" + inscriptions[i] + "</small></span>" + (i < 3 ? cost(o.cost) : "<small>Loot</small>"), "item", i >= 3 || w.gold < o.cost)).join("")
        : tab === "Stash"
          ? `<h2 class="page-title">Stash</h2>` + storage() + filter + stashList(list)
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
  if (tab !== "Stash" || w.fight || w.report || !w.hero) marked.clear();
  else for (const id of marked) if (!w.stash.some(it=>it.id===id)) marked.delete(id);
  if (dialog.open) shutAt = performance.now();
  dialog.close();
  last = 0;
  if (w.fight || w.report) study = -1;
  const view = w.fight ? "fight" : w.report ? "report" : study >= 0 ? "Research" + study : w.hero ? tab : "offers";
  // Only this area scrolls. The page itself never does, so the dock cannot drift with it.
  const held = view === shownView ? (main.querySelector(".scroll")?.scrollTop ?? 0) : 0;
  main.innerHTML =
    head() +
    `<div class="scroll">` +
    (w.fight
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
    (w.hero && !w.fight && !w.report ? dock(profile(w.hero)!) : "");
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
const toTop = () => main.querySelector(".scroll")?.scrollTo(0, 0);
function modal(text: string, closeLabel = "Close") {
  if (!dialog.open) dialog.classList.toggle("steady", performance.now() - shutAt < 120);
  dialog.innerHTML = text + btn("close", closeLabel, "subtle");
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
// Lead with what can be used now. Fold away everything still to be found.
function forge(it: Piece) {
  if (it.unique) return '<p class="tip">Unique · Fixed modifiers</p>';
  const uses = [
    ...orbs.flatMap((o, i) =>
      accepts(it, o)
        ? [{ own: w.stock[i], name: o.name, html: btn("cast " + it.id + " " + i, orbIcon(o.id) + `<span>${o.name} ${"× "+w.stock[i]}<small>${o.effect}</small></span>`, "item") }]
        : [],
    ),
    ...materials.flatMap((m, i) =>
      eligible(it, i)
        ? [{ own: w.materials[i], name: m.name, html: btn("temper " + it.id + " " + i, materialIcon(i) + "<span>" + m.name + " × " + w.materials[i] + "<small>Reroll all modifiers. " + m.effect + "</small></span>", "item") }]
        : [],
    ),
  ];
  const ready = uses.filter((u) => u.own),
    later = uses.filter((u) => !u.own);
  return `<h3>Forge</h3><div class="glyphs">${ready.map((u) => u.html).join("")}</div>
 <p class="tip">${ready.length ? "Tap a material to apply it." : "Nothing you own can change this item."}</p>${later.length ? `<details class="forge-help"><summary>Also works with · ${later.length}</summary><p>${later.map((u) => u.name).join(" · ")}</p></details>` : ""}`;
}
function inspect(id: number, message = "", forged?: string[]) {
  const h = w.hero!,
    it = [...w.stash, ...w.overflow, ...h.gear].find((it) => it.id === id)!;
  if (w.overflow.includes(it))
    return modal("Check overflow for this item.");
  const wearing = h.gear.includes(it),
    slot = catalogue[it.base].slot;
  const fit = runCompatible(role(h), it.base);
  const choices = [
    undefined,
    ...h.gear.filter((g) => catalogue[g.base].slot === slot),
  ];
  const before = profile(h)!;
  if (message && !before.armed)
    message += " · Check required weapons and storage.";
  const swaps = wearing
    ? ""
    : choices
        .map((g) => {
          const v = preview(w, id, g?.id);
          if (!v) return "";
          const change = (n: number, key: string) =>
            `<span class="${n > 0 ? "gain" : n < 0 ? "loss" : ""}">${n > 0 ? "+" : ""}${+n.toFixed(2)} ${key}</span>`;
          const extra = Object.entries({
            ...(w.zone<10 && duel(activeZone(w))
              ? {
                  "Riposte per cycle":
                    forecast(activeZone(w), v).counter -
                    forecast(activeZone(w), before).counter,
                }
              : {}),
            "hit DPS": v.dps - before.dps,
            "attacks/s": 10 / v.interval - 10 / before.interval,
            "accuracy %": 100 * (v.accuracy - before.accuracy),
            "quantity %": v.quantity - before.quantity,
            "magic find %": v.find - before.find,
            Ward: v.ward - before.ward,
            "Fire %": v.resist.fire - before.resist.fire,
            "Cold %": v.resist.cold - before.resist.cold,
            "Lightning %": v.resist.lightning - before.resist.lightning,
            "Guard %": Math.round(100 * (before.reduction - v.reduction)),
            "Dodge %": Math.round(100 * (v.dodge - before.dodge)),
            "Crit %": Math.round(100 * (v.crit - before.crit)),
            Recovery: v.regen - before.regen,
          })
            .filter(([, n]) => n)
            .map(([k, n]) => change(n, k))
            .join(" · ");
          return btn(
            "equip " + id + " " + (g?.id ?? 0),
            (g ? "Replace " + itemName(g) + " #" + g.id : "Equip") +
              `<small>${change(v.hp - before.hp, "life")} · ${change(v.attack - before.attack, "hit")} · ${change(v.score - before.score, "score")}</small><small>${extra}</small>`,
            "primary",
          );
        })
        .join("");
  const actions = wearing
    ? btn("remove " + id, "Move to stash")
    : swaps
      ? `<div class="equip-bar">${swaps}</div>`
      : `<p>${role(h)} equipment · ${classes[role(h)].weapons} and ${classArmor[role(h)]} armor.</p>`;
  // Whatever the hammer added lights up in turn.
  let fresh = 0;
  const line = (m: Piece["mods"][number]) => {
    const isNew = forged && !forged.includes(JSON.stringify(m));
    return `<span class="mod ${isNew ? "fresh" : ""}" ${isNew ? `style="--n:${fresh++}"` : ""}>${it.unique ? "" : `<em>${families[m.stat].side}</em> `}${bonus(m)}<em> · T${m.tier}</em>${inert(it, m) ? `<small class="inert">No effect for ${role(h)}s</small>` : ""}</span>`;
  };
  const sparks = forged ? `<div class="strike-fx" aria-hidden="true"><i class="hammer"></i><i class="flash"></i>${Array.from({ length: 18 }, (_, i) => {
    const a = Math.PI * (1.08 + 0.84 * Math.random()), far = 45 + Math.random() * 105;
    return `<b style="--x:${(Math.cos(a) * far).toFixed(0)}px;--y:${(Math.sin(a) * far * 0.72).toFixed(0)}px;--s:${(2 + Math.random() * 3).toFixed(1)}px;--l:${(0.45 + Math.random() * 0.5).toFixed(2)}s" ${i % 3 ? "" : 'class="hot"'}></b>`;
  }).join("")}</div>` : "";
  modal(`<div class="anvil ${forged ? "struck" : ""}"><span class="work">${gearArt(it)}</span>${sparks}</div>${pill((wearing ? "Equipped" : "Stash") + " · " + rarity(it) + " · Level " + it.level)}<h2>${title(it)}</h2>
 ${message ? '<p class="result">' + message + "</p>" : ""}<h3>${it.unique ? "Unique bonuses" : "Explicit modifiers"}</h3>${it.unique && uniqueText(it.unique) ? `<p class="Unique">${uniqueText(it.unique)}</p>` : ""}<div class="mods">${it.mods.map(line).join("") || "No modifiers"}</div>
 ${forge(it)}${actions}
 ${properties(it)}<div class="aside">${flavor(it)}</div><small>${fit ? "Usable" : "Unusable by " + role(h)}${it.starter ? " · Starter · No resale" : ""}</small>
 <details class="forge-help"><summary>${link(h)} · Details</summary>${details(h)}</details>
 ${!wearing && it.starter && profile(h)?.armed ? btn("discard " + id, "Discard spare starter…") : ""}
 ${!wearing && value(it) ? `<div class="pair">${btn("sell " + id, "Sell for " + cost(value(it)))}${btn("break " + id, "Dismantle")}</div>` : ""}`);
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
function materialList(ids: number[]) {
  const found = materials
    .map((m, i) => {
      const count = ids.filter((id) => id === i).length;
      return count ? `<span>${materialIcon(i)} ${m.name} × ${count}</span>` : "";
    })
    .join("");
  return found && `<div class="haul-materials">${found}</div>`;
}
function memory(s: Keepsake) {
  return `<details class="report"><summary>Final equipment · ${s.gear.length} pieces</summary>${s.gear.map((it) => `<p class="${rarity(it)}">${equipmentIcon(it)} ${itemName(it)} · Lv ${it.level}<small>${it.mods.map((m) => bonus(m)).join(" · ") || "Normal"}</small></p>`).join("")}</details>
 ${s.purchases ? `<details class="report"><summary>Upgrades this run · ${s.purchases.length}</summary><p>${s.purchases.map((id) => nodes.find((n) => n[0] === id)![2]).join(" · ") || "None"}</p></details>` : ""}`;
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
function reveal(r: NonNullable<Workshop["report"]>) {
  if (r.dead || r !== w.report || !w.recent || !r.receipts) return "";
  const shown = w.recent.flatMap((it, i) => {
    const row = r.receipts![i];
    return (it.unique || it.rare) && row?.action === "Keep" ? [{ it, row }] : [];
  });
  return shown
    .sort((a, b) => Number(!!b.it.unique) - Number(!!a.it.unique))
    .map(({ it, row }, i) => `<section class="reveal ${rarity(it)}" style="--wait:${Math.min(i, 4) * 0.22}s">
      <div class="reveal-art">${equipmentIcon(it)}</div><div><small>${rarity(it)} find · Lv ${it.level}</small><b>${itemName(it)}</b>
      ${it.unique && uniqueText(it.unique) ? `<p>${uniqueText(it.unique)}</p>` : ""}<small>${it.mods.map(bonus).join(" · ")}</small>${row.gain ? `<b class="gain">▲ ${row.gain}%</b>` : ""}</div></section>`)
    .join("");
}
function summary(r: NonNullable<Workshop["report"]>) {
  return `<div class="summary">${pill((r.tier ? difficultyName(r.tier) + " · " : "") + zones[r.zone].name + (zones[r.zone].elite ? " · Elite" : "") + " · " + (r.elapsed / 10).toFixed(1) + "s")}<h2>${r.name} ${r.dead ? "has fallen" : "returns"}</h2>
 <p>${r.dead ? "Killed by " + zones[r.zone].enemy + " · " + (r.log?.last ?? "physical") + " damage" : r.zone === 59 ? "Victory · The Crownless has fallen" : zones[r.zone].boss ? zones[r.zone].enemy + " defeated · " + regions[zones[r.zone].region + 1].name + " unlocked" : "Stop cleared · Level " + (nextDepth(r.zone) + 1)}</p>
 ${!r.dead && zones[r.zone].elite ? "<p class=elite-note>"+eliteReward+"</p>" : ""}
 ${reveal(r)}
 ${r.dead ? '<p class="aside">Every mark in the chest has faded. The gold lies where ' + r.name + " fell. My notes remain.</p>" : ""}
 ${r.dead && r.snapshot?.origin !== undefined && r.skill ? "<details><summary>Exile record</summary>" + dossier(r.name, r.skill, r.snapshot.origin) + "</details>" : ""}
 ${!r.dead && zones[r.zone].boss && w.journal.counts.road >= r.zone + 1 ? btn("leaf 0 " + pages.findIndex((p) => p.key === "road" && p.goal === r.zone + 1), "Read field notes ›") : ""}
 ${r.remaining !== undefined && !(r.zone === 9 && w.report === r) ? `<strong>${zones[r.zone].enemy} had ${r.remaining}% life left</strong>` : ""}
 ${r.dead && r.log?.largest ? `<p>Largest hit · ${r.log.largest} life lost to ${r.log.largestKind}</p>` : ""}
 ${traitReport(r)}
 ${r.snapshot ? memory(r.snapshot) : ""}
 ${r.log?.riposte ? `<strong class="counter">Riposte · ${r.log.riposte} damage returned</strong>` : ""}${loss(r)}<p>${r.kills} slain · ${r.dealt} dealt · ${r.taken} taken</p>
 ${r.log ? link({ name: r.name, skill: r.skill!, links: r.links ?? [r.support!] }) + breakdown(r.log) : ""}
 ${r.dead && r.lostStored !== undefined ? "<small>Gear, gold and supplies expire. Your next recruit gets a fresh kit.</small>" : ""}
 <h3>${r.dead ? "Lost with the adventurer" : "Delivered to your workshop"}</h3>
 ${r.lostStored ? `<p>Stash and overflow · ${r.lostStored} lost</p>` : ""}
 ${r.lostGold ? `<p>${cost(r.lostGold)} unspent gold lost</p>Carried loot · ` : ""}${cost(r.gold + (r.receipts ?? []).reduce((s, v) => s + v.coins, 0))} gold${materialList(r.materials ?? [])}
 ${r.receipts ? delivery(r.receipts) : `<p>${r.items.join(" · ") || "No equipment"}</p>`}
 ${orbs
   .map((o, i) => {
     const n = r.glyphs.filter((x) => x === i).length;
     return n ? orbIcon(o.id) + o.name + " × " + n + "<br>" : "";
   })
   .join("")}</div>`;
}
const fightScreen = () =>
  `<div class="fight">${battlefield(w, pill(area()) + "<h1>" + zones[w.zone].name + "</h1>")}<div id="meters"></div>${btn("build", link(w.hero!) + " ⓘ", "build")}<div id="detail"></div><p class="note">Gear locked until return. Death clears all gear, gold and supplies.</p></div>`;
function update() {
  const f = w.fight!,
    z = activeZone(w),
    h = w.hero!;
  const a = f.arena;
  // Chill slows the lead enemy, so its clock can run behind the fight.
  const turn = beat(f.turn, a.enemies[0]);
  const next = Math.floor(turn / 20) % 3;
  const phase = z.boss && f.foe * 2 <= z.hp ? "Frenzy · " : "";
  const rhythm = duel(z)
    ? `<div class="rhythm">${moves.map((move, i) => `<span class="${next === i ? "next" : ""}">${move}</span>`).join("")}</div><small class="counter">${phase}Riposte · ${a.charge * riposteScale} charged · ${a.log.riposte} dealt</small>`
    : "";
  stage?.sync(w);
  const meter = (label: string, hp: number, total: number) =>
    `<div>${label} · ${hp}<div class="bar"><div style="width:${(100 * hp) / total}%"></div></div></div>`;
  document.querySelector("#meters")!.innerHTML =
    meter(
      h.name + (a.ward ? " + " + a.ward + " Ward" : ""),
      f.hp,
      profile(h)!.hp,
    ) + meter(z.enemy, f.foe, z.hp);
  const move = attack(z, f.foe / z.hp, Math.floor(turn / 20) + 1);
  const telegraph = z.boss || z.elite
    ? `<div class="windup ${turn % 20 >= 15 ? "imminent" : ""}"><span>${duel(z) ? moves[next] : z.elite ? (move.power > 1 ? "Heavy strike" : "Strike") : regions[z.region].power} · ${move.kind}${move.ember ? " + fire" : ""} ${move.power !== 1 ? "×" + +move.power.toFixed(2) : ""}${move.pierce ? " · " + 100 * move.pierce + "% pierce" : ""}</span><b>${((20 - (turn % 20)) / 10).toFixed(1)}s</b><i style="width:${(turn % 20) * 5}%"></i></div>`
    : "";
  document.querySelector("#detail")!.innerHTML =
    `${rhythm}${telegraph}${pill(f.kills + " / " + z.count + " slain · " + Math.floor(f.elapsed / 10) + "s")}<p>${f.dealt} damage dealt · ${f.taken} taken</p><small class="event">${a.wounded.fire ? "Burning · " : ""}${a.wounded.physical ? "Bleeding · " : ""}${a.log.events[0] ?? "Closing distance…"}</small><h3>Carried loot</h3>${cost(f.gold)} gold${materialList(f.materials)}<br> ${f.items.map((it) => `<span class="carried ${rarity(it)}">${equipmentIcon(it)}</span>`).join("")}${f.glyphs.map((i) => orbIcon(orbs[i].id)).join("")}`;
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
  const spent = document.querySelector<HTMLElement>(`#meters > div:${r.dead ? "first" : "last"}-child`)!;
  spent.firstChild!.textContent = (r.dead ? r.name : zones[r.zone].enemy) + " · 0";
  spent.querySelector<HTMLElement>(".bar div")!.style.width = "0%";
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
const modsOf = (id: number) =>
  ([...w.stash, ...(w.hero?.gear ?? [])].find((g) => g.id === id)?.mods ?? []).map((m) => JSON.stringify(m));
// The ring lands with the hammer.
function strikeSound(cue: "craft" | "rare" | "refuse") {
  if (cue === "refuse" || calm()) return play(cue);
  setTimeout(() => play(cue), 190);
}
function menu() {
  modal(
    "<h2>Workshop records</h2><small>M26 · The star chart</small><p>Progress saves on this device. Battles pause while this menu is open.</p>" +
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
      save();
      screen();
      stashResult = "";
      main.querySelector(".stash-list")?.scrollIntoView({block:"start"});
      return;
    }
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
    // Bring the chosen star clear of the panel that describes it.
    const view = main.querySelector(".scroll")!, star = main.querySelector(".star.picked"), plate = main.querySelector(".plate");
    if (star && plate) {
      const low = star.getBoundingClientRect().bottom - plate.getBoundingClientRect().top + 14;
      if (low > 0) view.scrollBy({ top: low, behavior: calm() || from !== study ? "auto" : "smooth" });
    }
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
    a.download = "Last-Artificer-M26.json";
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
      "<h2>" +
        h.name +
        "</h2>" +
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
  if (a === "item") return inspect(n);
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
  if (a === "temper") {
    const before = w.materials[m];
    const old = modsOf(n);
    const ok = temper(w, n, m);
    if (ok) marked.delete(n);
    strikeSound(ok ? "craft" : "refuse");
    save();
    screen();
    return inspect(
      n,
      ok
        ? materials[m].name +
            (before === w.materials[m] ? " preserved" : " consumed")
        : "No material used",
      ok ? old : undefined,
    );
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

  if (a === "cast") {
    const before = w.stock[m];
    const old = modsOf(n);
    const ok = craft(w, n, m);
    if (ok) marked.delete(n);
    const made = [...w.stash, ...(w.hero?.gear ?? [])].find((g) => g.id === n);
    strikeSound(!ok ? "refuse" : made?.rare ? "rare" : "craft");

    save();
    screen();
    return inspect(
      n,
      ok
        ? "Applied " +
            orbs[m].name +
            (before === w.stock[m] ? " · Glyph preserved" : "")
        : "No glyph used",
      ok ? old : undefined,
    );
  }
  if (a === "buy") buy(w, n);
  if (a === "equip") {
    equip(w, n, m || undefined);
    tab = "Gear";
  }
  if (a === "remove") {
    if (!remove(w, n))
      return modal(
        "Unable to remove this item.",
      );
    tab = "Gear";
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
