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
  type Workshop,
} from "./run.ts";
import { classes, skills, supports, effectiveness } from "./characters.ts";
import { catalogue, itemName, required } from "./items.ts";
import { bonus } from "./affixes.ts";
import { rarity, orbs, accepts } from "./orbs.ts";
import { equipmentIcon, orbIcon } from "./art.ts";
import { sprite, battlefield, landscape } from "./side.ts";
import { description, supportChanges } from "./links.ts";
function details(h: Hero, starting = false) {
  const support = h.links[0],
    info = description(h.skill, support),
    v = profile(h)!;
  const gem = (color: string) => `<span class="socket ${color}"></span>`;
  return `<section class="guide">
 <h3>${info.job} · ${starting ? "Starting kit" : "Required gear"}</h3>
 <p>${info.weapon} · ${v.armed ? "Ready" : "Incomplete"}</p>
 <small>Damage scales with ${info.primary} on gear.</small>
 <h2>${gem(skills[h.skill].color)}${h.skill} <small>Skill</small></h2>
 <p>${techniques[h.skill].text}</p>
 <h2>${gem(supports[support])}${support} <small>Support</small></h2>
 <p>${info.effect}</p>
 <h3>${support} with ${starting ? "starting" : "current"} gear</h3>
 ${
   v.armed
     ? supportChanges(h)
         .map(
           ([stat, before, after]) =>
             `<div class="change"><span>${stat}</span> ${before} → <b>${after}</b></div>`,
         )
         .join("")
     : "<p>Equip the full weapon set to see combat values.</p>"
 }
 </section>`;
}
const key = "artificer-run/1";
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
  `<header>${btn("menu", "☰", "menu")}<span>The Last Artificer</span>${cost(w.gold)}</header>`;
const pill = (s: string) => `<div class="eyebrow">${s}</div>`;
const link = (c: Workshop["offers"][number]) =>
  `<span class="socket ${skills[c.skill].color}"></span>${c.skill} <span class="chain">─</span> <span class="socket ${supports[c.links[0]]}"></span>${c.links[0]}`;
const offers =
  () => `<section class="banner">${pill("The Borderlands")}<h1>Choose a champion</h1><p>One life. Your workshop endures.</p></section>
<section class="cards">${w.offers.map((c, i) => btn("pick " + i, `${sprite(role(c))}<span><b>${c.name}</b> <em>${role(c)}</em><small>${classes[role(c)].weapons}</small><span class="links">${link(c)}</span></span><strong>›</strong>`, "candidate")).join("")}</section>
<p class="note">Their skill and support stay linked for life.<br>Tap a recruit to see how their skill and support work.</p>${w.hall.length ? btn("hall", "Hall of Remembrance · " + w.hall.length) : ""}`;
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
const mods = (it: Piece) => it.mods.map((m) => bonus(m)).join(" · ");
const title = (it: Piece) => `<b class="${rarity(it)}">${itemName(it)}</b>`;
const row = (it: Piece) =>
  btn(
    "item " + it.id,
    `${equipmentIcon(it)}<span>${title(it)}<small>${mods(it) || (it.starter ? "Starter · Normal" : "Normal · Level " + required(it))}</small></span><strong>›</strong>`,
    "item",
  );
function workshop() {
  const h = w.hero!,
    v = profile(h)!,
    z = zones[w.zone];
  const list = tab === "Gear" ? h.gear : w.stash;
  return `<section class="portrait">${sprite(role(h))}<div>${pill("Level " + h.level + " · " + role(h))}<h1>${h.name}</h1>${btn("build", link(h) + " ⓘ", "build")}</div></section>${stats(v)}
 <section class="destination">${z ? `${pill("Borderlands · " + (w.zone + 1) + " / 3")}<h2>${z.name}</h2><p>${z.count} × ${z.enemy} · ${z.hint}</p>${btn("depart", v.armed ? "Deploy  ›" : "Equip your full weapon set", "primary", !v.armed)}` : "<h2>Gorath defeated</h2><p>You have cleared the Borderlands preview. Your champion and equipment are safe here.</p>"}</section>
 <nav>${["Gear", "Stash", "Glyphs"].map((s) => btn("tab " + s, s + (s === "Stash" ? " " + w.stash.length : ""), s === tab ? "active" : "")).join("")}</nav>
 ${tab === "Glyphs" ? orbs.map((o, i) => btn("buy " + i, orbIcon(o.id) + "<span>" + o.name + " × " + w.stock[i] + "<small>" + o.effect + "</small></span>" + (i < 3 ? cost(o.cost) : "<small>Loot</small>"), "item", i >= 3 || w.gold < o.cost)).join("") : `<p class="tip">${tab === "Gear" ? "Tap gear to forge or store it." : list.length ? "Select equipment to compare, forge or sell." : "Your stash is empty. Clear a zone to recover loot."}</p>${list.map(row).join("")}`}`;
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
    landscape(document.querySelector("canvas")!);
    update();
  }
}
function modal(text: string) {
  dialog.innerHTML = text + btn("close", "Close", "subtle");
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function inspect(id: number, message = "") {
  const h = w.hero!,
    it = [...w.stash, ...h.gear].find((it) => it.id === id)!;
  const wearing = h.gear.includes(it),
    slot = catalogue[it.base].slot;
  const fit = effectiveness(role(h), it.base);
  const choices = [
    undefined,
    ...h.gear.filter((g) => catalogue[g.base].slot === slot),
  ];
  const before = profile(h)!;
  const actions = wearing
    ? btn("remove " + id, "Move to stash")
    : choices
        .map((g) => {
          const v = preview(w, id, g?.id);
          if (!v) return "";
          const change = (n: number) => (n > 0 ? "+" : "") + n;
          return btn(
            "equip " + id + " " + (g?.id ?? 0),
            (g ? "Replace " + itemName(g) + " #" + g.id : "Equip") +
              `<small>${change(v.hp - before.hp)} life · ${change(v.attack - before.attack)} hit · ${change(v.score - before.score)} score</small>`,
            "primary",
          );
        })
        .join("") || "<p>Cannot equip on this build or level.</p>";
  modal(`<div class="anvil">${equipmentIcon(it)}</div>${pill((wearing ? "Equipped" : "Stash") + " · " + rarity(it) + " · Level " + required(it))}<h2>${title(it)}</h2>
 <p>${it.mods.map((m) => bonus(m) + " · T" + m.tier).join("<br>") || "No modifiers"}</p>
 <small>${fit ? fit + "% effective" : "Incompatible"}${it.starter ? " · Starter · No resale" : ""}</small>
 ${message ? '<p class="result">' + message + "</p>" : ""}
 <details class="forge-help"><summary>${link(h)} · Details</summary>${details(h)}</details>
 <h3>Forge</h3><div class="glyphs">${orbs.map((o, i) => (accepts(it, o) ? btn("cast " + id + " " + i, orbIcon(o.id) + `<span>${o.name} × ${w.stock[i]}<small>${o.effect}</small></span>`, "item", !w.stock[i]) : "")).join("")}</div>
 <p class="tip">Tap a glyph to consume one.</p>${actions}
 ${!wearing && value(it) ? btn("sell " + id, "Sell for " + cost(value(it))) : ""}`);
}
function summary(r: NonNullable<Workshop["report"]>) {
  return `<div class="summary">${pill(zones[r.zone].name + " · " + (r.elapsed / 10).toFixed(1) + "s")}<h2>${r.name} ${r.dead ? "has fallen" : "returns"}</h2>
 <p>${r.dead ? "Killed by " + zones[r.zone].enemy + " · Physical damage" : "Zone cleared · Level " + (r.zone + 2)}</p>
 <p>${r.kills} slain · ${r.dealt} dealt · ${r.taken} taken</p>
 <h3>${r.dead ? "Lost with the adventurer" : "Delivered to your workshop"}</h3>
 ${cost(r.gold)}<p>${r.items.join(" · ") || "No equipment"}</p>
 ${r.glyphs.map((i) => orbIcon(orbs[i].id) + orbs[i].name).join("<br>")}</div>`;
}
const fightScreen = () =>
  `<div class="fight">${pill("Borderlands · " + (w.zone + 1) + " / 3")}<h1>${zones[w.zone].name}</h1><div id="meters"></div>${battlefield(w)}${btn("build", link(w.hero!) + " ⓘ", "build")}<div id="detail"></div><p class="note">Gear locked until return. Carried loot is lost on death.</p></div>`;
function update() {
  const f = w.fight!,
    z = zones[w.zone],
    h = w.hero!;
  const meter = (label: string, hp: number, total: number) =>
    `<div>${label} · ${hp}<div class="bar"><div style="width:${(100 * hp) / total}%"></div></div></div>`;
  document.querySelector("#meters")!.innerHTML =
    meter(h.name, f.hp, profile(h)!.hp) + meter(z.enemy, f.foe, z.hp);
  document.querySelector("canvas")!.style.transform =
    "translateX(-" + Math.min(46, f.elapsed * 0.045) + "%)";
  document.querySelector("#detail")!.innerHTML =
    `${pill(f.kills + " / " + z.count + " slain · " + Math.floor(f.elapsed / 10) + "s")}<p>${f.dealt} damage dealt · ${f.taken} taken</p><h3>Carried loot</h3>${cost(f.gold)} ${f.items.map(equipmentIcon).join("")}${f.glyphs.map((i) => orbIcon(orbs[i].id)).join("")}`;
}
function pop(id: string, n: number) {
  if (!n) return;
  const el = document.getElementById(id)!;
  el.textContent = "−" + n;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (id === "hit") {
    const hero = w.hero!,
      kind = role(hero);
    const bolt = document.querySelector<HTMLElement>(".bolt")!;
    bolt.style.color =
      skills[hero.skill].color === "red"
        ? "#ff9c49"
        : skills[hero.skill].color === "blue"
          ? "#72daff"
          : "#c2efa0";
    if (kind === "Sorcerer" || kind === "Ranger") {
      bolt.animate(
        [
          { left: "39%", opacity: 1 },
          { left: "58%", opacity: 0 },
        ],
        220,
      );
    } else {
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
  const kills = f.kills;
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
    if (
      kills !== f.kills &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      document.querySelector(".beast")!.animate(
        [
          { transform: "translateX(180%)", opacity: 0 },
          { transform: "translateX(0)", opacity: 1 },
        ],
        540,
      );
    if (Math.floor(t / 10) !== Math.floor(f.elapsed / 10)) save();
  }
}
function menu() {
  modal(
    "<h2>Workshop records</h2><p>Progress saves on this device. Battles pause while this menu is open.</p>" +
      btn("hall", "Hall of Remembrance · " + w.hall.length) +
      btn("export", "Export backup") +
      btn("import", "Import M14 backup") +
      btn("reload", "Reload saved game") +
      btn("reset", "Reset workshop…"),
  );
}
document.addEventListener("click", (e) => {
  const act = (e.target as HTMLElement).closest("button")?.dataset.act;
  if (!act) return;
  const [a, b, c] = act.split(" "),
    n = Number(b),
    m = Number(c);
  if (a === "close") {
    dialog.close();
    last = 0;
    return;
  }
  if (a === "menu") return menu();
  if (a === "hall")
    return modal(
      "<h2>Hall of Remembrance</h2>" +
        (w.hall.map(summary).join("") || "<p>No fallen champions.</p>"),
    );
  if (a === "reset")
    return modal(
      "<h2>Erase this workshop?</h2><p>All M14 gear, gold and heroes will be lost. M13.1 saves are separate.</p>" +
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
    a.download = "Last-Artificer-M14.json";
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
    tab = "Gear";
  }
  if (a === "build" && w.hero) return modal(details(w.hero));
  if (a === "pick") {
    const h = w.offers[n];
    selection = n;
    return modal(
      "<h2>" +
        h.name +
        "</h2>" +
        details(starterHero(h), true) +
        "<small>Fixed for life. All equipped gear and carried loot are lost on death.</small>" +
        btn("recruit", "Recruit " + h.name, "primary"),
    );
  }
  if (a === "recruit") recruit(w, selection);
  if (a === "tab") tab = b;
  if (a === "item") return inspect(n);
  if (a === "cast") {
    const ok = craft(w, n, m);

    save();
    screen();
    return inspect(n, ok ? "Applied " + orbs[m].name : "No glyph used");
  }
  if (a === "buy") buy(w, n);
  if (a === "equip") {
    equip(w, n, m || undefined);
    tab = "Gear";
  }
  if (a === "remove") {
    remove(w, n);
    tab = "Stash";
  }
  if (a === "sell") sell(w, n);
  if (a === "depart")
    return modal(
      "<h2>" +
        zones[w.zone].name +
        "</h2><p>Gear locks at departure. If " +
        w.hero!.name +
        " dies, all worn gear and carried loot will be lost.</p>" +
        btn("deploy", "Enter zone", "primary"),
    );
  if (a === "deploy") deploy(w);
  if (a === "continue") {
    delete w.report;
    tab = "Gear";
  }
  save();
  screen();
  if (["deploy", "continue", "recruit", "erase"].includes(a))
    window.scrollTo(0, 0);
});
file.onchange = async () => {
  if (!file.files?.[0]) return;
  try {
    const incoming = readRun(await file.files[0].text());
    if (!confirm("Replace the current workshop with this backup?")) return;
    w = incoming;
    blocked = false;
    tab = "Gear";
    save();
    screen();
  } catch {
    modal("<p>Invalid M14 backup. Your workshop is unchanged.</p>");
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
screen();
save();
setInterval(() => tick(performance.now()), 50);
