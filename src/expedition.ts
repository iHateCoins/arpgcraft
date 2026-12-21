import { stamp, earned } from "./journal.ts";
import { pages, landscapes, bosses, inscriptions } from "./pages.ts";
import {
  badge,
  journalView,
  prologue,
  dossier,
  flavor,
} from "./journalView.ts";
import { renderShots } from "./projectiles.ts";
import { ailments, forecast } from "./combat.ts";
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
} from "./campaign.ts";
import {
  treeView,
  nodeView,
  exclusionView,
  exclusionDraft,
} from "./treeView.ts";
import { rank, nodes, capacity, type NodeId } from "./tree.ts";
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
import { eligible, materials } from "./loot.ts";
import { equipmentSlots, slotNames } from "./equipment.ts";
import { families, type Slot, starters } from "./items.ts";
import { purchase, dismantle, temper } from "./run.ts";
import { effects, kinds, reach, type RecordStats } from "./combat.ts";
import "./expedition.css";
import {
  startRun,
  starterHero,
  techniques,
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
import { classes, skills, supports, effectiveness } from "./characters.ts";
import { catalogue, foundation, itemName } from "./items.ts";
import { bonus } from "./affixes.ts";
import { rarity, orbs, accepts } from "./orbs.ts";
import { equipmentIcon, orbIcon } from "./art.ts";
import { creature, sprite, battlefield, landscape } from "./side.ts";
import { description, supportChanges } from "./links.ts";
function details(h: Hero, starting = false) {
  const info = description(h.skill, h.links[0]),
    v = profile(h)!;
  const gem = (color: string) => `<span class="socket ${color}"></span>`;
  return `<section class="guide">
 <h3>${info.job} · ${starting ? "Starting kit" : "Required gear"}</h3>
 <p>${info.weapon} · ${v.armed ? "Ready" : "Incomplete"}</p>
 <small>Damage scales with ${info.primary} on gear.${classes[role(h)].hands.length === 1 ? " Two-handed training adds " + Math.floor(h.level * 0.48 + Math.max(0, h.level - 9) * 0.9) + " damage at this level." : ""}</small>
 ${h.training ? `<small>Reinforced lining · +${v.lining} life${v.edge ? " · Honed edge +" + v.edge + " hit" : ""}</small>` : ""}
 <h2>${gem(skills[h.skill].color)}${h.skill} <small>Skill</small></h2>
 <p>${effects[h.skill]} ${techniques[h.skill].text}</p>
 <small>${reach(h.skill) > 60 ? "Long reach" : reach(h.skill) > 30 ? "Medium reach" : "Close combat"} · ${v.attack} hit every ${(v.interval / 10).toFixed(3)}s · ${Math.round(100 * v.accuracy)}% accuracy · ${Math.round(v.crit * 100)}% crit</small>
${h.links
  .map(
    (
      support,
    ) => `<h2>${gem(supports[support])}${support} <small>Support</small></h2>
<p>${description(h.skill, support).effect}</p>
${
  v.armed
    ? "<small>Without → with this support</small>" +
      supportChanges(h, support)
        .map(
          ([stat, before, after]) =>
            `<div class="change"><span>${stat}</span> ${before} → <b>${after}</b></div>`,
        )
        .join("")
    : "<p>Equip the full weapon set to see combat values.</p>"
}`,
  )
  .join("")}
 </section>`;
}
const key = "artificer-run/6.1";
const main = document.querySelector("main")!,
  dialog = document.querySelector("dialog")!,
  file = document.querySelector("input")!;
const fresh = () => startRun(crypto.getRandomValues(new Uint32Array(1))[0]);
const error = (msg: string) =>
  (document.querySelector("#error")!.textContent = msg);
let blocked = false;
function load() {
  try {
    const data =
      localStorage.getItem(key) ??
      localStorage.getItem("artificer-run/6") ??
      localStorage.getItem("artificer-run/5.5") ??
      localStorage.getItem("artificer-run/5.4") ??
      localStorage.getItem("artificer-run/5.3") ??
      localStorage.getItem("artificer-run/5.2") ??
      localStorage.getItem("artificer-run/5.1") ??
      localStorage.getItem("artificer-run/5") ??
      localStorage.getItem("artificer-run/4") ??
      localStorage.getItem("artificer-run/3") ??
      localStorage.getItem("artificer-run/2") ??
      localStorage.getItem("artificer-run/1");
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
const cost = (n: number) => `<span class="coin">◈ ${n}</span>`;
const head = () =>
  `<header>${btn("menu", "☰", "menu")}<span>The Last Artificer</span>${btn("journal", badge(w.journal), "notebook")}${cost(w.gold)}</header>`;
const pill = (s: string) => `<div class="eyebrow">${s}</div>`;
const link = (c: Workshop["offers"][number]) =>
  `<span class="socket ${skills[c.skill].color}"></span>${c.skill}${c.links.map((s) => ` <span class="chain">─</span> <span class="socket ${supports[s]}"></span>${s}`).join("")}`;
const treeButton = () =>
  btn(
    "branch 3",
    "Artificer tree · " + w.tree.owned.length + " / " + nodes.length + "  ›",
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
        `An Enchantment Glyph adds a random bonus. ${primary} powers ${h.skill}.`,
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
  if (w.zone <= 1 && spare)
    return tip(
      "An empty slot can take this find. Check the stat changes before equipping.",
      "item " + spare.id,
      "Compare " + itemName(spare),
    );
  if (w.zone === 1)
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
      "Spend gold before you fall. Tree upgrades are permanent. Second support gives your next recruits another linked ability.",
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
  if (w.zone === 7 || w.zone === 6)
    return tip(
      `Fire bypasses Guard. You have ${fire}% Fire Resistance. Check spare gear for life and resistance.`,
      "guide Stash",
      "Compare equipment",
    );
  if (w.zone >= 8)
    return tip(
      `${v.hp} life · ${v.ward} Ward · ${guard}% Guard · ${fire}% Fire Resistance`,
      "plan",
      w.zone === 8 ? "Preview the Fang Alpha" : "Prepare for Gorath",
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
    (r.zone === 8 || r.zone === 9) && r.log?.riposte !== undefined
      ? r.log.last === "fire"
        ? "The breath broke through. Try Fire Resistance or Ward to survive it and release your riposte."
        : "The bite got through. Guard, Ward or Dodge can prevent damage and charge a stronger riposte."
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
${chooseTier()}${nextLesson()}${treeButton()}${btn("branch 5", "Starting kit · " + w.stock.reduce((a, b) => a + b, 0) + " glyphs ›", "log-button")}<section class="cards">${w.offers.map((c, i) => btn("pick " + i, `${sprite(role(c))}<span><b>${c.name}</b> <em>${role(c)}</em><small>${classes[role(c)].weapons}</small><span class="links">${link(c)}</span></span><strong>›</strong>`, "candidate")).join("")}</section>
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
  ].filter(Boolean);
  const implicit = b.implicit
    ? bonus(b.implicit)
    : b.quantity
      ? "+" + b.quantity + "% item quantity"
      : b.find
        ? "+" + b.find + "% magic find"
        : "None";
  const req =
    b.threshold && effectiveness(role(w.hero!), it.base)
      ? classes[role(w.hero!)].primary
          .map(
            (k) =>
              b.threshold +
              " " +
              {
                Might: "Strength",
                Focus: "Intelligence",
                Dexterity: "Dexterity",
              }[k],
          )
          .join(" · ")
      : "";
  return `<div class="base-info grade${b.grade}"><small>Base properties · Requires level ${it.level}${req ? " · " + req : ""}</small><b>${values.join(" · ") || "No innate combat bonus"}</b><small>Implicit · Fixed</small>${implicit}</div>`;
}
const mods = (it: Piece) => it.mods.map((m) => bonus(m)).join(" · ");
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
    `${gearArt(it)}<span>${title(it)}<small>${(mods(it) ? "Lv " + it.level + " · " + mods(it) : "") || (it.starter ? "Starter · Normal" : "Normal · Level " + it.level)}</small></span><strong>›</strong>`,
    "item",
  );
type Profile = NonNullable<ReturnType<typeof profile>>;
const area = () =>
  (w.tier ? difficultyName(w.tier) + " · " : "") +
  regions[zones[w.zone].region].name +
  " · " +
  (zones[w.zone].index + 1) +
  " / 10";
function road() {
  return `<h2>Road to the Crownless</h2><p>${w.zone} of 60 cleared · ${w.hero!.name}</p>
${regions
  .map((r, i) => {
    const hazard = activeZone({
      zone: i * 10,
      tier: w.tier,
      draft: w.draft,
    }).hazard;
    const n = Math.max(0, Math.min(10, w.zone - i * 10));
    return `<details class="route" ${Math.floor(w.zone / 10) === i ? "open" : ""}><summary>${n === 10 ? "✓ " : ""}${r.name} · ${n}/10</summary>${i * 10 <= w.zone ? `<p class="aside">${landscapes[i]}</p>` : ""}<small>${materials[i].name} · ${r.boss}${hazard ? " · Every fourth strike deals " + hazard + " damage" : ""}</small>
 ${zones
   .slice(i * 10, i * 10 + 10)
   .map((_, j) =>
     activeZone({ zone: i * 10 + j, tier: w.tier, draft: w.draft }),
   )
   .map(
     (z, k) =>
       `<div class="${k === n && i * 10 + k === w.zone ? "here" : ""}">${k < n ? "✓" : i * 10 + k === w.zone ? "▶" : k + 1} ${z.name}<small>${z.boss ? z.hint : threats(z).join(" · ")}</small></div>`,
   )
   .join("")}</details>`;
  })
  .join("")}`;
}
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
 <h3>Defense</h3>${line("Maximum life", v.hp)}${line("Life / s", v.regen / 2 + " · ticks every 2s")}${line("Ward", v.ward)}
 ${line("Physical reduction", ((1 - v.reduction) * 100).toFixed(1) + "%")}${line("Dodge", (v.dodge * 100).toFixed(1) + "%")}
 <h3>Resistances · max 75%</h3>${(["fire", "cold", "lightning"] as const).map((k) => line(k, cap(v.rawResist[k], 75))).join("")}
 </details>`;
}
function storage() {
  return `<p class="tip">Stash · ${w.stash.length} / ${capacity(w)} · Clears after this run</p>${w.overflow.length ? `<details class="defenses"><summary>Overflow · ${w.overflow.length}</summary><p>Items move into free spaces automatically. Tap to swap with ${itemName(w.stash[0])}, the oldest stored item.</p>${w.overflow.map((it) => btn("rotate " + it.id, title(it) + "<small>" + mods(it) + "</small>")).join("")}</details>` : ""}`;
}
function trader() {
  const price = shopCost(w);
  if (w.stash.length >= capacity(w))
    return '<p class="tip">Stash full. Make room or expand it in Prosperity.</p>';

  return `<div class="merchant"><h2>Town merchant</h2></div><p class="tip">Normal Worn equipment · Delivered to stash</p>${starters.map((base, i) => btn("purchase " + i, equipmentIcon({ base }) + "<span>" + itemName({ base }) + "</span>" + cost(price), "item", w.gold < price)).join("")}`;
}
function supplies() {
  return `<p class="tip">All supplies expire when this run ends.</p>${btn("branch 5", "Provisioning · Improve future kits")}<h3>Regional materials</h3>${materials.map((m, i) => `<section class="supply"><b>${m.name} × ${w.materials[i]}</b><small>${m.region} · ${m.effect}</small></section>`).join("")}<p class="tip">Use at the forge to reroll magic items.</p><h3>Glyph exchange</h3>`;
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
     const base = starters.find((b) => catalogue[b].slot === slot)!;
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
  const index = starters.findIndex((base) => catalogue[base].slot === slot);
  const price = shopCost(w);
  const full = w.stash.length >= capacity(w);
  return modal(`<h2>${slotNames[slot]} · Empty</h2><h3>In your stash</h3>${available.map(row).join("") || "<p>No matching gear ready to equip.</p>"}
 ${later.length ? "<h3>Requirements not met</h3>" + later.map(row).join("") : ""}
 ${index < 0 ? "" : btn("purchase " + index, "Buy " + itemName({ base: starters[index] }) + " · " + cost(price), "", full || w.gold < price)}
 <small>${full ? "Stash full" : "Purchases go to your stash."}</small>`);
}
function workshop() {
  const h = w.hero!,
    v = profile(h)!,
    z = activeZone(w);
  const list = [...w.stash].reverse();
  return `<section class="portrait">${sprite(role(h))}<div>${pill("Level " + h.level + " · " + role(h))}<h1>${h.name}</h1>${btn("build", link(h) + " ⓘ", "build")}</div></section>${stats(v)}${protection(v)}${treeButton()}
 <section class="destination">${z ? `${pill(area())}<h2>${z.name}</h2><p>${z.boss ? "Boss · " + z.enemy : z.count + " × " + z.enemy} · ${z.hint}</p>${z.boss ? `<p class="aside">${bosses[z.region]}</p>` : ""}${lesson(h, v)}${btn("depart", v.armed ? "Deploy  ›" : "Equip your full weapon set", "primary", !v.armed)}` : "<h2>The Crownless has fallen</h2><p>All six regions are clear. Sell spare gear, spend gold and set exclusions before retiring.</p>" + btn("graduate", "Record victory and recruit again…", "primary")}</section>
 ${btn("road", "Campaign · " + w.zone + " / 60 cleared  ›", "log-button")}
 ${w.latest ? btn("latest", "Last battle · " + zones[w.latest.zone].name, "log-button") : ""}
 <nav>${["Gear", "Stash", "Glyphs", "Shop"].map((s) => btn("tab " + s, s + (s === "Stash" ? " " + w.stash.length : ""), s === tab ? "active" : "")).join("")}</nav>
 ${tab === "Shop" ? trader() : tab === "Glyphs" ? supplies() + orbs.map((o, i) => btn("buy " + i, orbIcon(o.id) + "<span>" + o.name + " × " + w.stock[i] + "<small>" + o.effect + "</small><small class=aside>" + inscriptions[i] + "</small></span>" + (i < 3 ? cost(o.cost) : "<small>Loot</small>"), "item", i >= 3 || w.gold < o.cost)).join("") : `${tab === "Stash" ? storage() : sheet(h)}<div class="pair">${btn("rules", "Loot filter · " + (w.filters ? w.rules.filter((r) => r.enabled).length : "Off"))}${w.rules.length ? btn("rules-preview", "Preview") : ""}</div>${tab === "Gear" ? "" : `<p class="tip">${list.length ? "Select equipment to compare, forge or sell." : "Your stash is empty. Clear a zone to recover loot."}</p>${list.map(row).join("")}`}`}`;
}
function screen() {
  dialog.close();
  last = 0;
  main.innerHTML =
    head() +
    (w.fight
      ? fightScreen()
      : w.report
        ? summary(w.report) +
          btn(
            "continue",
            w.report.dead ? "Meet the next recruits" : "Return to workshop",
            "primary",
          )
        : w.hero
          ? workshop()
          : offers());
  if (w.fight) {
    landscape(document.querySelector("canvas")!, zones[w.zone].region);
    update();
  }
}
function modal(text: string, closeLabel = "Close") {
  dialog.innerHTML = text + btn("close", closeLabel, "subtle");
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function inspect(id: number, message = "") {
  const h = w.hero!,
    it = [...w.stash, ...w.overflow, ...h.gear].find((it) => it.id === id)!;
  if (w.overflow.includes(it))
    return modal("Item moved to overflow. Check attribute requirements.");
  const wearing = h.gear.includes(it),
    slot = catalogue[it.base].slot;
  const fit = effectiveness(role(h), it.base);
  const choices = [
    undefined,
    ...h.gear.filter((g) => catalogue[g.base].slot === slot),
  ];
  const before = profile(h)!;
  if (message && !before.armed)
    message += " · Check required weapons and storage.";
  const actions = wearing
    ? btn("remove " + id, "Move to stash")
    : choices
        .map((g) => {
          const v = preview(w, id, g?.id);
          if (!v) return "";
          const change = (n: number, key: string) =>
            `<span class="${n > 0 ? "gain" : n < 0 ? "loss" : ""}">${n > 0 ? "+" : ""}${+n.toFixed(2)} ${key}</span>`;
          const extra = Object.entries({
            ...([8, 9].includes(w.zone)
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
        .join("") ||
      "<p>Check class, level and required attributes on other gear.</p>";
  modal(`<div class="anvil">${gearArt(it)}</div>${pill((wearing ? "Equipped" : "Stash") + " · " + rarity(it) + " · Level " + it.level)}<h2>${title(it)}</h2>
 <div class="aside">${flavor(it)}</div>${properties(it)}<h3>${it.unique ? "Unique bonuses" : "Explicit modifiers"}</h3><p>${it.mods.map((m) => (it.unique ? "" : families[m.stat].side + " · ") + bonus(m) + " · T" + m.tier).join("<br>") || "No modifiers"}</p>
 <small>${fit ? fit + "% effective" : "Incompatible"}${it.starter ? " · Starter · No resale" : it.level! > h.level ? " · Requires level " + it.level : ""}</small>
 ${message ? '<p class="result">' + message + "</p>" : ""}
 <details class="forge-help"><summary>${link(h)} · Details</summary>${details(h)}</details>
 <h3>Forge</h3><div class="glyphs">${orbs.map((o, i) => (accepts(it, o) ? btn("cast " + id + " " + i, orbIcon(o.id) + `<span>${o.name} × ${w.stock[i]}<small>${o.effect}</small></span>`, "item", !w.stock[i]) : "")).join("")}</div>
 ${materials.map((m, i) => (eligible(it, i) ? btn("temper " + id + " " + i, m.name + " × " + w.materials[i] + "<small>Reroll all modifiers. " + m.effect + "</small>", "", !w.materials[i]) : "")).join("")}
 <p class="tip">${it.unique ? "Unique · Fixed modifiers" : "Tap a material to apply it."}</p>${actions}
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
  return materials
    .map((m, i) => {
      const count = ids.filter((id) => id === i).length;
      return count ? " · " + m.name + " × " + count : "";
    })
    .join("");
}
function memory(s: Keepsake) {
  return `<details class="report"><summary>Final equipment · ${s.gear.length} pieces</summary>${s.gear.map((it) => `<p class="${rarity(it)}">${equipmentIcon(it)} ${itemName(it)} · Lv ${it.level}<small>${it.mods.map((m) => bonus(m)).join(" · ") || "Normal"}</small></p>`).join("")}</details>
 ${s.purchases ? `<details class="report"><summary>Upgrades this run · ${s.purchases.length}</summary><p>${s.purchases.map((id) => nodes.find((n) => n[0] === id)![2]).join(" · ") || "None"}</p></details>` : ""}`;
}
function summary(r: NonNullable<Workshop["report"]>) {
  return `<div class="summary">${pill((r.tier ? difficultyName(r.tier) + " · " : "") + zones[r.zone].name + " · " + (r.elapsed / 10).toFixed(1) + "s")}<h2>${r.name} ${r.dead ? "has fallen" : "returns"}</h2>
 <p>${r.dead ? "Killed by " + (r.zone === 8 && r.log?.riposte === undefined ? "Bloodfang" : zones[r.zone].enemy) + " · " + (r.log?.last ?? "physical") + " damage" : r.zone === 59 ? "Victory · The Crownless has fallen" : zones[r.zone].boss ? zones[r.zone].enemy + " defeated · " + regions[zones[r.zone].region + 1].name + " unlocked" : "Zone cleared · Level " + (r.zone + 2)}</p>
 ${r.dead ? '<p class="aside">Every mark in the chest has faded. The gold lies where ' + r.name + " fell. My notes remain.</p>" : ""}
 ${r.dead && r.snapshot?.origin !== undefined && r.skill ? "<details><summary>Exile record</summary>" + dossier(r.name, r.skill, r.snapshot.origin) + "</details>" : ""}
 ${!r.dead && zones[r.zone].boss && w.journal.counts.road >= r.zone + 1 ? btn("leaf 0 " + pages.findIndex((p) => p.key === "road" && p.goal === r.zone + 1), "Read field notes ›") : ""}
 ${r.remaining !== undefined && !(r.zone === 9 && w.report === r) ? `<strong>${zones[r.zone].enemy} had ${r.remaining}% life left</strong>` : ""}
 ${r.dead && r.log?.largest ? `<p>Largest hit · ${r.log.largest} life lost to ${r.log.largestKind}</p>` : ""}
 ${r.snapshot ? memory(r.snapshot) : ""}
 ${r.log?.riposte ? `<strong class="counter">Riposte · ${r.log.riposte} damage returned</strong>` : ""}${loss(r)}<p>${r.kills} slain · ${r.dealt} dealt · ${r.taken} taken</p>
 ${r.log ? link({ name: r.name, skill: r.skill!, links: r.links ?? [r.support!] }) + breakdown(r.log) : ""}
 ${r.dead && r.lostStored !== undefined ? "<small>Gear, gold and supplies expire. Your next recruit gets a fresh kit.</small>" : ""}
 <h3>${r.dead ? "Lost with the adventurer" : "Delivered to your workshop"}</h3>
 ${r.lostStored ? `<p>Stash and overflow · ${r.lostStored} lost</p>` : ""}
 ${r.lostGold ? `<p>${cost(r.lostGold)} unspent gold lost</p>Carried loot · ` : ""}${cost(r.gold + (r.receipts ?? []).reduce((s, v) => s + v.coins, 0))} gold${materialList(r.materials ?? [])}
 ${r.receipts ? `<details class="delivery" ${r.receipts.length <= 5 ? "open" : ""}><summary>${r.receipts.length} items · ${r.receipts.filter((row) => row.action === "Keep").length} kept</summary><small>Gold includes sales</small>${r.receipts.map((row) => `<div class="change"><span>${row.name}</span><small>${row.action === "Keep" ? "Stashed" : row.action === "Sell" ? "Sold · " + cost(row.coins) : row.glyph < 0 ? "Dismantled · No glyph" : "Recovered · " + orbs[row.glyph].name + (row.doubled ? " × 2" : "")}</small></div>`).join("")}</details>` : `<p>${r.items.join(" · ") || "No equipment"}</p>`}
 ${orbs
   .map((o, i) => {
     const n = r.glyphs.filter((x) => x === i).length;
     return n ? orbIcon(o.id) + o.name + " × " + n + "<br>" : "";
   })
   .join("")}</div>`;
}
const fightScreen = () =>
  `<div class="fight">${pill(area())}<h1>${zones[w.zone].name}</h1><div id="meters"></div>${battlefield(w)}${btn("build", link(w.hero!) + " ⓘ", "build")}<div id="detail"></div><p class="note">Gear locked until return. Death clears all gear, gold and supplies.</p></div>`;
function update() {
  const f = w.fight!,
    z = activeZone(w),
    h = w.hero!;
  const a = f.arena;
  const next = Math.floor(f.turn / 20) % 3;
  const phase = z.boss && f.foe * 2 <= z.hp ? "Frenzy · " : "";
  const rhythm = duel(z)
    ? `<div class="rhythm">${moves.map((move, i) => `<span class="${next === i ? "next" : ""}">${move}</span>`).join("")}</div><small class="counter">${phase}Riposte · ${a.charge * riposteScale} charged · ${a.log.riposte} dealt</small>`
    : "";
  const units = document.querySelectorAll<HTMLElement>(".beast");
  units.forEach((el, i) => {
    const enemy = a.enemies[i];
    el.hidden = !enemy;
    if (!enemy) return;
    el.style.left = 25 + enemy.x * 0.7 + "%";
    el.querySelector("small")!.textContent =
      (enemy.stun
        ? "Stun "
        : enemy.ailment
          ? role(h) === "Rogue"
            ? "☠ "
            : "✧ "
          : "") + enemy.hp;
    el.classList.toggle("burning", !!enemy.ailment);
    el.classList.toggle("toxic", ailments(h).toxin);
    el.classList.toggle(
      "impact",
      enemy.impact !== undefined && f.elapsed - enemy.impact < 2,
    );
    el.classList.toggle(
      "pulse",
      enemy.pulse !== undefined && f.elapsed - enemy.pulse < 3,
    );
    el.classList.toggle("winding", z.boss && f.turn % 20 >= 15);
  });
  renderShots(document.querySelector<HTMLElement>(".projectiles")!, a.shots);
  const meter = (label: string, hp: number, total: number) =>
    `<div>${label} · ${hp}<div class="bar"><div style="width:${(100 * hp) / total}%"></div></div></div>`;
  document.querySelector("#meters")!.innerHTML =
    meter(
      h.name + (a.ward ? " + " + a.ward + " Ward" : ""),
      f.hp,
      profile(h)!.hp,
    ) + meter(z.enemy, f.foe, z.hp);
  document.querySelector("canvas")!.style.transform =
    "translateX(-" + Math.min(46, f.elapsed * 0.045) + "%)";
  const move = attack(z, f.foe / z.hp, Math.floor(f.turn / 20) + 1);
  const telegraph = z.boss
    ? `<div class="windup ${f.turn % 20 >= 15 ? "imminent" : ""}"><span>${duel(z) ? moves[next] : regions[z.region].power} · ${move.kind} ${move.power !== 1 ? "×" + +move.power.toFixed(2) : ""}${move.pierce ? " · " + 100 * move.pierce + "% pierce" : ""}</span><b>${((20 - (f.turn % 20)) / 10).toFixed(1)}s</b><i style="width:${(f.turn % 20) * 5}%"></i></div>`
    : "";
  document.querySelector("#detail")!.innerHTML =
    `${rhythm}${telegraph}${pill(f.kills + " / " + z.count + " slain · " + Math.floor(f.elapsed / 10) + "s")}<p>${f.dealt} damage dealt · ${f.taken} taken</p><small class="event">${a.log.events[0] ?? "Closing distance…"}</small><h3>Carried loot</h3>${cost(f.gold)} gold${materialList(f.materials)}<br> ${f.items.map(equipmentIcon).join("")}${f.glyphs.map((i) => orbIcon(orbs[i].id)).join("")}`;
}
function pop(id: string, n: number) {
  if (!n) return;
  const el = document.getElementById(id)!;
  const critical =
    id === "hit" &&
    w.fight!.arena.criticalAt > 0 &&
    w.fight!.elapsed - w.fight!.arena.criticalAt < 2;
  el.classList.toggle("critical", critical);
  el.textContent = (critical ? "Crit! " : "−") + n;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (id === "hit") {
    const hero = w.hero!,
      kind = role(hero);
    if (kind !== "Sorcerer" && kind !== "Ranger") {
      document
        .querySelector(".fighter .strike")!
        .animate(
          [{ rotate: "-35deg" }, { rotate: "64deg" }, { rotate: "0deg" }],
          260,
        );
    }
    document
      .querySelector(".beast")!
      .animate(
        [{ filter: "brightness(2.8)" }, { filter: "brightness(1)" }],
        250,
      );
  }
  el.animate(
    [
      { opacity: 1, transform: "translateY(0)" },
      { opacity: 0, transform: "translateY(-32px)" },
    ],
    600,
  );
  if (id === "hit" && ["Ranger", "Sorcerer"].includes(role(w.hero!))) return;
  document
    .querySelector(id === "hit" ? ".fighter" : ".beast")!
    .animate(
      [
        { translate: "0" },
        { translate: id === "hit" ? "24px" : "-20px" },
        { translate: "0" },
      ],
      250,
    );
}
function tick(now: number) {
  const f = w.fight;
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
    h = f.taken;
  advanceRun(w, Math.min(now - last, 250));
  last = now;
  if (!w.fight) {
    save();
    screen();
    window.scrollTo(0, 0);
    return;
  }
  if (t !== f.elapsed) {
    update();
    pop("hit", f.dealt - d);
    pop("hurt", f.taken - h);
    if (Math.floor(t / 10) !== Math.floor(f.elapsed / 10)) save();
  }
}
function menu() {
  modal(
    "<h2>Workshop records</h2><small>M19.1</small><p>Progress saves on this device. Battles pause while this menu is open.</p>" +
      btn(
        "hall",
        "Hall of Remembrance · " +
          (w.hall.length + w.graduates.length + w.victories.length),
      ) +
      btn("journal", "Artificer’s Journal") +
      btn("export", "Export backup") +
      btn("import", "Import M14–M19.1 backup") +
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
  const [a, b, c] = act.split(" "),
    n = Number(b),
    m = Number(c);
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
    screen();
    document.querySelector("nav")?.scrollIntoView({ block: "center" });
    return;
  }
  if (a === "plan" && w.hero) {
    const v = profile(w.hero)!;
    const z = activeZone(w);
    const round = forecast(z, v),
      frenzy = forecast(z, v, 0.5);
    return modal(`<h2>${z.enemy}</h2><p>${z.hint}</p><h3>Incoming hits with this gear</h3>
    ${round.hits.map((hit, i) => `<div class="change"><span>${hit.name} · ${hit.kind}</span><b>${hit.damage}${z.boss ? " → " + frenzy.hits[i].damage : ""}</b></div>`).join("")}
    <div class="change counter"><span>Riposte</span><b>${round.counter}${z.boss ? " → " + frenzy.counter : ""}</b></div>
    <small>${z.boss ? "Opening → frenzy at half life. " : ""}Typical rolls before Dodge, stagger and Ward.</small>
    <p>Each point prevented adds three to your next riposte. Dodge, stagger and Ward count too. Your champion strikes back automatically after each breath.</p>
    ${btn("guide Stash", "Compare gear")}${btn("build", "Check " + w.hero.skill)}`);
  }
  if (a === "branch") return modal(treeView(w, n));
  if (a === "node") return modal(nodeView(w, b as NodeId));
  if (a === "invest") {
    const node = nodes.find((x) => x[0] === b);
    if (!node) return;
    if (!invest(w, node[0])) return modal(nodeView(w, node[0]));
    save();
    screen();
    return modal(treeView(w, node[1]));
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
      window.scrollTo(0, 0);
    }
    return;
  }
  if (a === "tier" && !selectDifficulty(w, n)) return;
  if (a === "road") return modal(road());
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
      "<h2>Erase this workshop?</h2><p>This erases your M19.1 journal, heroes, inventory and research. Earlier versions keep their separate saves.</p>" +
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
    a.download = "Last-Artificer-M19.1.json";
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
    return modal(dossier(w.hero.name, w.hero.skill, w.draft) + details(w.hero));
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
        btn("recruit", "Recruit " + h.name, "primary"),
    );
  }
  if (a === "recruit") recruit(w, selection);
  if (a === "tab") tab = b;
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
    } else if (a === "rules-delete") w.rules.splice(n, 1);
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
    const ok = temper(w, n, m);
    save();
    screen();
    return inspect(
      n,
      ok
        ? materials[m].name +
            (before === w.materials[m] ? " preserved" : " consumed")
        : "No material used",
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
    const ok = craft(w, n, m);

    save();
    screen();
    return inspect(
      n,
      ok
        ? "Applied " +
            orbs[m].name +
            (before === w.stock[m] ? " · Glyph preserved" : "")
        : "No glyph used",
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
        "Another item needs these attributes. Remove dependent weapons first.",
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
      `<h2>${z.name}</h2>${z.boss ? '<div class="boss-face">' + creature(z.region, true) + "</div><h3>" + z.enemy + " · " + regions[z.region].power + "</h3>" : ""}<p>${z.hint}</p><h3>Equipped defenses</h3><p>${defenses.join(" · ")}</p>${warning}<small>${v.hp} life · ${v.ward} Ward · ${Math.round(v.dodge * 100)}% dodge</small>${w.filters && w.rules.some((r) => r.enabled) ? "<p>Loot filter active · " + w.rules.filter((r) => r.enabled).length + " enabled</p>" : ""}<p>Gear locks at departure. If ${w.hero!.name} dies, all equipment (including stash and overflow), glyphs, materials, carried loot and ${w.gold} unspent gold will be lost.</p>` +
        (w.gold ? btn("branch 3", "Artificer tree · Spend gold") : "") +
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
    document.querySelector("nav")?.scrollIntoView({ block: "start" });
  if (["confirmGraduate", "deploy", "continue", "recruit", "erase"].includes(a))
    window.scrollTo(0, 0);
});
file.onchange = async () => {
  if (!file.files?.[0]) return;
  try {
    const incoming = readRun(await file.files[0].text());
    if (
      !confirm(
        "Replace the current workshop with this backup? Between-run saves receive a fresh starting kit and lose all old inventory.",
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
