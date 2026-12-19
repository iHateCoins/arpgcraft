import {
  classNames,
  compatible,
  effectiveness,
  roleOf,
  type ClassName,
} from "./characters.ts";
import { objective, worldMap } from "./map.ts";
let selectedRegion = -1;
import { bestMedian, estimatedMedian } from "./appraisal.ts";
import {
  spaceLeft,
  destination,
  slots,
  store,
  retrieve,
  rename,
  move,
  tabCost,
} from "./stash.ts";
import type { Item } from "./items.ts";
import "./style.css";
import "./workshop.css";
import { quote, comparisons, impressions, receipts } from "./storeView.ts";
import { feesPaid, reprice } from "./store.ts";
import type { Listing } from "./trade.ts";
import { affixes, bonus, rollRange } from "./affixes.ts";
import { icon, orbIcon, equipmentIcon, salvage } from "./art.ts";
import {
  trace,
  remaining,
  fee,
  capacity,
  expansion,
  qualification,
} from "./trade.ts";
import { drops } from "./adventure.ts";
import { fieldOffers } from "./game.ts";
import {
  directory,
  filterBy,
  turn,
  showRegion,
  classGuide,
  forClasses,
  armorGuide,
} from "./directory.ts";
import { Saves } from "./storage.ts";
import { pack, unpack } from "./backup.ts";
import { nextGlyphCost, glyphHistory, orbs, accepts, rarity } from "./orbs.ts";
import {
  baseName,
  itemName,
  starters,
  catalogue,
  band,
  families,
  required,
} from "./items.ts";
import { available, purchaseLimit, buyOrbs, needsStarter } from "./game.ts";

import {
  act,
  advance,
  bases,
  start,
  vendor,
  type Action,
  type World,
} from "./game.ts";

const saves = new Saves();
let w: World;
let busy = false,
  loaded = false,
  failed = false;
const fresh = () =>
  start(Date.now(), crypto.getRandomValues(new Uint32Array(1))[0]);
const errorBox = document.querySelector<HTMLElement>("#save-error")!;
const menuButton = document.querySelector<HTMLButtonElement>("#menu")!;
const recover = document.querySelector<HTMLButtonElement>("#recover")!;
const pageIndex = { sales: 0, purchases: 0 };
function ledger(key: keyof typeof pageIndex) {
  const list = w.market[key],
    size = 25;
  const last = Math.max(0, Math.ceil(list.length / size) - 1);
  const page = (pageIndex[key] = Math.min(last, Math.max(0, pageIndex[key])));
  const end = list.length - page * size;
  return (
    (last
      ? '<div class="pair"><button data-ledger="' +
        key +
        '" data-step="-1" ' +
        (page ? "" : "disabled") +
        '>Newer</button><button data-ledger="' +
        key +
        '" data-step="1" ' +
        (page === last ? "disabled" : "") +
        ">Older</button></div><p>Page " +
        (page + 1) +
        " of " +
        (last + 1) +
        "</p>"
      : "") +
    list
      .slice(Math.max(0, end - size), end)
      .reverse()
      .map(
        (x) =>
          "<p>" +
          (key === "purchases" ? glyphHistory(x, "purchase") : x) +
          "</p>",
      )
      .join("")
  );
}
function status(message = "") {
  failed = !!message;
  errorBox.textContent = message;
  errorBox.hidden = !failed;
  recover.disabled = !saves.backup;
  document.querySelector("#checkpoint")!.textContent = saves.checkpoint
    ? "Checkpoint · " + new Date(saves.checkpoint).toLocaleString()
    : "No checkpoint available.";
}
function persist() {
  if (!loaded || busy) return;

  saves.save(w).then(
    () => status(),
    (e) =>
      status(
        "Unsaved. " + e.message + " Export a backup from Menu before leaving.",
      ),
  );
}
const main = document.querySelector("main")!;
const nav = document.querySelector("nav")!;
let tab = 5;

function button(
  label: string,
  action: Action | "edit",
  n = 0,
  disabled = false,
) {
  return (
    '<button data-action="' +
    action +
    '" data-n="' +
    n +
    '" ' +
    (disabled ? "disabled" : "") +
    ">" +
    label +
    "</button>"
  );
}
function describe(item: NonNullable<World["item"]>) {
  return item.mods.length
    ? rarity(item) + " · " + item.mods.map(bonus).join(" · ")
    : "Unenchanted";
}
let chest = 0,
  selected = 0,
  currency = false,
  filter = "",
  sort = "Stored";
const sheet = document.querySelector<HTMLDialogElement>("#sheet")!;
const ui = (name: string, label: string, n = 0, disabled = false) =>
  `<button data-ui="${name}" data-n="${n}" ${disabled ? "disabled" : ""}>${label}</button>`;
const go = (label: string, n: number) => ui("go", label, n);
const locations = [
  ["Forge", 0],
  ["Market", 1],
  ["Contracts", 2],
  ["Adventurers", 3],
  ["Stash", 6],
  ["Town Stock", 7],
  ["Field Finds", 8],
] as const;
function home() {
  const places = locations.map(([label, destination], i) => {
    const prop =
      destination === 7 ? salvage(11) : destination === 8 ? salvage(10) : "";
    const sign =
      prop || destination === 3 ? `<span class="sign">${label}</span>` : "";
    return `<button aria-label="${label}" data-ui="go" data-n="${destination}" class="place p${i}">${prop}${sign}</button>`;
  });
  return (
    '<div class="room">' +
    places.join("") +
    `<button data-ui="go" data-n="9" class="world-link">World Map<small>${objective(w)}</small></button></div>`
  );
}
function scene(it?: Item) {
  return '<div class="scene">' + (it ? equipmentIcon(it) : "") + "</div>";
}
function details(it: Item) {
  return (
    "<h2>" +
    itemName(it) +
    "</h2><p>" +
    rarity(it) +
    " · Item level " +
    (it.level ?? 1) +
    " · Requires level " +
    required(it) +
    "<br>" +
    forClasses(it.base) +
    "</p>" +
    armorGuide(it.base) +
    it.mods
      .map((m) => {
        const b = band(m);
        return (
          "<b>" +
          bonus(m) +
          "</b><small>" +
          families[m.stat].side +
          " · T" +
          b.tier +
          " · " +
          rollRange(m.stat, b.min, b.max) +
          "</small><p>" +
          affixes[m.stat].effect +
          "</p>"
        );
      })
      .join("") +
    trace(it)
  );
}
function tray(i: number) {
  const o = orbs[i];
  return ui(
    "orb",
    (w.stock[o.id] ? '<span class="token">' : '<span class="token depleted">') +
      orbIcon(o.id) +
      "<em>" +
      (w.stock[o.id] ?? 0) +
      "</em></span>" +
      `<span class="glyph-name">${o.name}${tab === 0 ? `<small class="unit-cost">${nextGlyphCost(w.legacyStock, o)} coins</small>` : ""}</span>`,
    i,
  );
}
function visible() {
  const items = w.stash[chest].items.filter(
    (it) =>
      !filter ||
      [
        baseName(it),
        it.unique,
        rarity(it),
        forClasses(it.base),
        ...it.mods.map(bonus),
      ]
        .join(" ")
        .toLowerCase()
        .includes(filter.toLowerCase()),
  );
  if (sort === "Level") items.sort((a, b) => (b.level ?? 1) - (a.level ?? 1));
  if (sort === "Name")
    items.sort((a, b) => itemName(a).localeCompare(itemName(b)));
  if (sort === "Rarity")
    items.sort(
      (a, b) =>
        ["Unique", "Rare", "Magic", "Normal"].indexOf(rarity(a)) -
        ["Unique", "Rare", "Magic", "Normal"].indexOf(rarity(b)),
    );
  return items;
}
function chosen() {
  return w.stash[chest].items.find((i) => i.book!.id === selected);
}
function inventory() {
  const c = w.stash[chest],
    items = visible();
  if (!items.some((it) => it.book!.id === selected))
    selected = items[0]?.book!.id ?? 0;
  const it = currency ? undefined : chosen();
  return (
    '<div class="station">' +
    scene(it) +
    '<div class="panel chest"><h1>Stash<span>' +
    (currency ? "" : c.items.length + " / " + slots) +
    '</span></h1><div class="row">' +
    ui("equipment", c.name + (w.stash.length > 1 ? " ▾" : "")) +
    ui("currency", "Currency") +
    ui("tabs", "+") +
    "</div>" +
    (currency
      ? '<div class="currencies">' +
        orbs.map((_, i) => tray(i)).join("") +
        "</div><p>Tap a glyph to inspect or buy.</p>"
      : '<div class="row tools">' +
        ui("sort", "Sort · " + sort + " ▾") +
        ui("filter", filter ? "Clear filter" : "Filter") +
        '</div><div class="grid">' +
        Array.from({ length: slots }, (_, i) => {
          const x = items[i];
          return x
            ? `<button class="${rarity(x)}" aria-label="${itemName(x)}${x.locked ? " locked" : ""}" aria-pressed="${it === x}" data-ui="select" data-n="${x.book!.id}">${equipmentIcon(x)}${x.locked ? icon(15) : ""}</button>`
            : "<span></span>";
        }).join("") +
        "</div>" +
        (it
          ? '<div class="identity">' +
            ui("inspect", "ⓘ") +
            "<h2>" +
            itemName(it) +
            "</h2>" +
            rarity(it) +
            " · " +
            forClasses(it.base) +
            " · Item Level " +
            (it.level ?? 1) +
            '</div><div class="row">' +
            ui("lock", it.locked ? "Unlock" : "Lock") +
            (w.stash.length > 1 ? ui("move", "Move") : "") +
            ui("take", w.item ? "Swap at Forge" : "To Forge") +
            "</div>"
          : "<p>" +
            (filter
              ? "No matching equipment."
              : "Store equipment from the forge.") +
            "</p>" +
            go("To Forge", 0))) +
    "</div></div>"
  );
}
function capacityBar() {
  const free = spaceLeft(w);
  return `<div class="room-left"><span>${free ? free + " / " + w.stash.length * slots + " slots free" : "Stash full"}</span>${ui("browse", "Browse Stash")}</div>`;
}
function shopIntro(field: boolean) {
  const text = !spaceLeft(w)
    ? "Make room in your stash to buy equipment."
    : w.scrolls === 1 && !w.stock.awaken && !w.stock.ignite
      ? "Buy an Enchantment Glyph in Stash → Currency."
      : field && w.scrolls
        ? "Spend your starting scrolls before buying with coins."
        : w.scrolls
          ? "1 scroll per base · Sent to stash"
          : w.stock.awaken || w.stock.ignite
            ? "Purchases go to your stash."
            : "Keep 5 coins for an Enchantment Glyph.";
  return `<div class="merchant-art"><h1>${field ? "Field Finds" : "Town Stock"}</h1></div>
 <div class="shopintro">${capacityBar()}<p>${text}</p></div>`;
}
let stockRole: ClassName | undefined;
function classPicker() {
  return `<select id="stock-class" aria-label="Equipment for class"><option value="">All classes</option>${classNames.map((role) => `<option ${stockRole === role ? "selected" : ""}>${role}</option>`).join("")}</select>${stockRole ? classGuide(stockRole) : ""}`;
}
function town() {
  return (
    shopIntro(false) +
    classPicker() +
    '<h2 class="shopline">Worn set · Item level 1</h2><div class="stock">' +
    starters
      .filter((base) => !stockRole || compatible(stockRole, base))
      .sort(
        (a, b) =>
          (stockRole
            ? effectiveness(stockRole, b) - effectiveness(stockRole, a)
            : 0) ||
          Number(forClasses(a) === "All classes") -
            Number(forClasses(b) === "All classes"),
      )
      .map((base) => {
        const i = bases.indexOf(base);
        return button(
          equipmentIcon({ base }) +
            baseName({ base }) +
            '<span class="fit">' +
            forClasses(base, stockRole) +
            "</span><small>" +
            (w.scrolls ? "1 scroll" : catalogue[base].cost + " coins") +
            "</small>",
          "buy",
          i,
          !available(w, i),
        );
      })
      .join("") +
    "</div>"
  );
}
let fieldBase = "",
  cheapest = false;
function discoveries() {
  const all = fieldOffers(w).filter(
    (o) => !stockRole || compatible(stockRole, o.base),
  );
  const types = [...new Set(all.map((o) => o.base))].sort();
  if (!types.some((b) => b === fieldBase)) fieldBase = "";
  const offers = all.filter((o) => !fieldBase || o.base === fieldBase);
  if (cheapest) offers.sort((a, b) => a.cost - b.cost);
  const filters = `<div class="supply-tools"><select aria-label="Filter by base" id="field-base"><option value="">All bases</option>${types.map((b) => `<option ${b === fieldBase ? "selected" : ""}>${b}</option>`).join("")}</select><select id="field-order" aria-label="Sort offers"><option value="level">Highest level</option><option value="price" ${cheapest ? "selected" : ""}>Lowest price</option></select></div>`;

  const reserve = w.stock.awaken || w.stock.ignite ? 0 : 5;
  return (
    shopIntro(true) +
    classPicker() +
    '<h2 class="shopline" id="expedition"></h2>' +
    (offers.length
      ? '<p class="offer-hint">One transfer left after purchase. Higher item levels unlock stronger rolls.</p>' +
        filters +
        offers
          .map((o) =>
            button(
              equipmentIcon(o) +
                `<span>${baseName(o)} · Lv ${o.level}<small>${forClasses(o.base, stockRole)} · ${w.buyers[o.index].name}${o.count > 1 ? " + " + (o.count - 1) + " more" : ""}</small></span><strong>${o.cost} coins</strong>`,
              "source",
              o.index,
              !spaceLeft(w) || !!w.scrolls || w.coins < o.cost + reserve,
            ),
          )
          .join("")
      : '<div class="waiting">' +
        salvage(10) +
        "<h2>No finds for sale</h2><p>Adventurers bring back loot from expeditions every five minutes.</p></div>")
  );
}
// Reuse the perfect-roll search across rerolls. Gear arrays change on
// equip, and expeditions can change levels or replace retiring buyers.
let reference:
  | {
      base: Item["base"];
      level?: number;
      town: World;
      next: number;
      revision: number;
      gear: Item[][];
      maximum: number;
    }
  | undefined;
function scale(it: Item, explain = false) {
  if (!remaining(it)) return "";
  if (
    !reference ||
    reference.town !== w ||
    reference.revision !== w.realm.revision ||
    reference.base !== it.base ||
    reference.level !== it.level ||
    reference.next !== w.adventure.next ||
    w.buyers.some((b, i) => reference!.gear[i] !== b.gear)
  ) {
    reference = {
      base: it.base,
      level: it.level,
      town: w,
      next: w.adventure.next,
      revision: w.realm.revision,
      gear: w.buyers.map((b) => b.gear),
      maximum: bestMedian(it, w.buyers),
    };
  }
  const { maximum } = reference;
  const value = estimatedMedian(it, w.buyers);
  const percent =
    value === 0 ? 0 : maximum ? Math.min(100, (value * 100) / maximum) : 100;
  const help = !value
    ? "No current buyer would pay for this roll. Check the merchant offer."
    : "Before fees. A lower ask may sell faster. A higher ask may take longer or go unsold.";
  return `<div class="appraisal" aria-live="polite">
    <div class="reading"><span>Estimated median</span><strong>${value.toLocaleString()} coins</strong></div>
    <div class="gauge" style="--mark:${percent}%"><span aria-hidden="true"></span></div>
    <div class="ends"><span>0</span><span>Perfect roll · ${maximum.toLocaleString()}</span></div>
    ${explain ? `<p>${help}</p>` : ""}
  </div>`;
}
function forge() {
  const it = w.item;
  if (!it) {
    const stored = w.stash.some((c) => c.items.length);
    const hint = stored
      ? "Bring an item from your stash to the anvil."
      : !w.scrolls && !available(w, 0)
        ? "Reclaim a listing from the Market to return it to the anvil."
        : "Choose Town Stock or Field Finds in the workshop. New gear goes to your stash.";
    return (
      '<div class="station">' +
      scene() +
      '<div class="panel empty"><h1>Forge</h1><h3>Empty anvil</h3><p>' +
      hint +
      '</p><div class="row">' +
      ui("browse", "Browse Stash") +
      "</div></div></div>"
    );
  }
  const bound = !remaining(it);
  return (
    '<div class="station">' +
    scene(it) +
    '<div class="panel craft"><div class="identity">' +
    ui("inspect", "ⓘ") +
    '<h1 class="' +
    rarity(it) +
    '">' +
    itemName(it) +
    "</h1>" +
    rarity(it) +
    " · " +
    forClasses(it.base) +
    " · Item Level " +
    (it.level ?? 1) +
    '</div><div class="rolls">' +
    (it.mods.map(bonus).join("<br>") || "Unenchanted") +
    "</div><i>Invested · " +
    it.spent +
    " coins" +
    (bound ? " · Bound" : "") +
    "</i>" +
    scale(it) +
    (it.locked
      ? ui("lock", "Unlock equipment")
      : it.unique
        ? ""
        : '<h3>Crafting Glyphs</h3><div class="tray">' +
          orbs.map((o, i) => (accepts(it, o) ? tray(i) : "")).join("") +
          "</div><p>Tap to use · Hold for details</p>") +
    (qualification(w, it) && !it.locked
      ? button("Deliver · " + w.order!.reward + " coins", "deliver")
      : "") +
    '<div class="row actions">' +
    (bound
      ? button("Destroy", "discard", 0, !!it.locked)
      : ui("merchant", "Sell", 0, !it.mods.length || !!it.locked)) +
    ui("store", "Stash") +
    ui("list", "List Item", 0, bound || !it.mods.length || !!it.locked) +
    "</div></div></div>"
  );
}
function requestText() {
  const o = w.order;
  const b = w.buyers.find((b) => b.name === o?.name);
  return (
    (o && b && !w.claimed
      ? "<small>" +
        o.name +
        " · " +
        roleOf(b) +
        " · " +
        b.skill +
        " · Lv " +
        b.level +
        "</small>" +
        (o.rare ? "Rare " : "Magic ") +
        baseName({ base: bases[w.contract] }) +
        " or " +
        bases[w.contract] +
        " · Minimum bonus · " +
        bonus({ stat: o.stat, value: o.minimum }) +
        "<p>Must meet level and attribute requirements and improve overall performance. Guild pays " +
        o.reward +
        " coins.</p>"
      : "No open request") + "<p>Next contract in <time></time></p>"
  );
}
function exchange() {
  const lots = w.adventure.estates;
  return (
    "<h1>Exchange</h1><p>Glyphs go to Stash → Currency. The town covers shortages of the first three glyphs.</p>" +
    orbs
      .map((o, i) => {
        const count = w.buyers.reduce(
          (n, b) => n + (b.finds?.orbs[o.id] ?? 0),
          0,
        );
        const history = w.market.samples
          .slice(-12)
          .map(
            (s) =>
              new Date(s.time).toLocaleTimeString() +
              " · " +
              s.counts[i] +
              " available · " +
              s.prices[i] +
              " coins",
          );
        return (
          '<details data-owner="orb' +
          i +
          '"><summary>' +
          orbIcon(o.id) +
          o.name +
          ' <span class="glyph-price">' +
          (i === 0 && w.scrolls ? "1 scroll" : o.cost + " coins") +
          "</span><small>" +
          count +
          " found · " +
          (w.stock[o.id] ?? 0) +
          " owned</small></summary><p>" +
          o.effect +
          "</p>" +
          ui("shopOrb", "Buy " + o.name, i) +
          "<p>Recent supply and price samples</p><p>" +
          history.join("<br>") +
          "</p></details>"
        );
      })
      .join("") +
    "<h2>Secondhand equipment</h2><p>Listings expire after 24 hours. Purchases use one transfer. Equipment goes to your stash.</p>" +
    capacityBar() +
    (lots
      .map((lot, i) => {
        const bind = remaining(lot.item) === 1;
        return (
          "<section>" +
          itemName(lot.item) +
          " · " +
          lot.price +
          " coins<p>" +
          (lot.seller ?? "Estate") +
          " · " +
          Math.ceil((lot.expires - w.market.now) / 60000) +
          " min left</p><p>" +
          describe(lot.item) +
          "</p>" +
          trace(lot.item) +
          button(
            bind ? "Buy and bind · no resale" : "Buy · one transfer left",
            bind ? "bind" : "salvage",
            i,
            !spaceLeft(w) ||
              !!w.scrolls ||
              w.coins < lot.price + (needsStarter(w) ? 5 : 0),
          ) +
          "</section>"
        );
      })
      .join("") || "<p>No equipment listed.</p>") +
    '<details data-owner="purchases"><summary>Glyph purchases</summary>' +
    ledger("purchases") +
    "</details>"
  );
}
function page() {
  if (tab === 9) return worldMap(w, selectedRegion);
  if (tab === 7) return town();
  if (tab === 8) return discoveries();
  if (tab === 5) return home();
  if (tab === 6) return inventory();
  if (!tab) return forge();
  if (tab === 4) return exchange();
  if (tab === 1) {
    const cost = expansion[w.market.stage];
    return (
      "<h1>Storefront</h1><p>" +
      w.listings.length +
      " of " +
      capacity[w.market.stage] +
      " spaces · Listings stay until sold or withdrawn.</p>" +
      (cost
        ? button(
            "Expand to " +
              capacity[w.market.stage + 1] +
              " · " +
              cost +
              " coins",
            "expand",
            0,
            w.coins < cost,
          )
        : "") +
      w.listings
        .map(
          ({ item, price }, i) =>
            "<section>" +
            itemName(item) +
            " · " +
            price +
            " coins<p>" +
            describe(item) +
            "</p>" +
            impressions(w.listings[i], w.market.now) +
            trace(item) +
            button("Change price", "edit", i) +
            button(
              w.item ? "Clear forge to reclaim" : "Reclaim",
              "return",
              i,
              !!w.item,
            ) +
            "</section>",
        )
        .join("") +
      receipts(w.market.receipts) +
      "<h2>Ledger</h2><p>Crafting · " +
      w.market.craftCost +
      " coins<br>Listing fees · " +
      w.market.fees +
      " coins<br>Sales taxes · " +
      w.market.taxes +
      " coins</p>" +
      '<details data-owner="ledger"><summary>All transactions</summary>' +
      ledger("sales") +
      "</details>"
    );
  }
  if (tab === 2)
    return (
      "<h1>Guild contracts</h1><article>" +
      requestText() +
      "</article><p>Deliver qualifying gear from the forge. If an adventurer fills the slot first, the request closes.</p>" +
      go("To Forge", 0)
    );
  return directory(w.buyers);
}
function clock() {
  const deadline = main.querySelector<HTMLElement>("[data-deadline]");
  if (deadline) {
    const sec = Math.ceil(
      Math.max(0, Number(deadline.dataset.deadline) - Date.now()) / 1000,
    );
    deadline.textContent =
      deadline.textContent!.split(" · ")[0] +
      " · " +
      Math.floor(sec / 60) +
      ":" +
      String(sec % 60).padStart(2, "0");
  }

  const t = main.querySelector("time");
  const expedition = main.querySelector("#expedition");
  if (expedition) {
    const left = Math.ceil(Math.max(0, w.adventure.next - Date.now()) / 1000);
    expedition.textContent =
      "Next expedition · " +
      Math.floor(left / 60) +
      ":" +
      String(left % 60).padStart(2, "0");
  }
  const seconds = Math.max(0, Math.ceil((w.refresh - Date.now()) / 1000));
  if (t)
    t.textContent =
      Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
function render(save = true) {
  if (save) persist();
  document.body.dataset.screen = [
    "forge",
    "market",
    "contracts",
    "people",
    "market",
    "home",
    "stash",
    "town",
    "field",
    "world",
  ][tab];
  document.querySelector("#wallet")!.innerHTML =
    icon(13) + w.coins.toLocaleString() + icon(14) + w.scrolls;
  const marketTabs = [1, 4];
  nav.hidden = !marketTabs.includes(tab);
  nav.innerHTML = nav.hidden ? "" : go("Storefront", 1) + go("Exchange", 4);
  if (!nav.hidden)
    nav.children[marketTabs.indexOf(tab)].setAttribute("aria-pressed", "true");
  const opened = Array.from(main.querySelectorAll("details[open]")).map((x) =>
    x.getAttribute("data-owner"),
  );
  main.innerHTML = page();
  if (tab === 6)
    main
      .querySelector(currency ? "[data-ui=currency]" : "[data-ui=equipment]")
      ?.setAttribute("aria-pressed", "true");
  main.querySelectorAll("details").forEach((d) => {
    if (opened.includes(d.getAttribute("data-owner"))) d.open = true;
  });
  clock();
}
function navigate(n: number) {
  if (!loaded || busy) return;
  document.querySelector(".notice")?.remove();
  sheet.close();
  if (n !== tab && (n === 7 || n === 8)) stockRole = undefined;
  if (n === 9) selectedRegion = -1;
  tab = n;
  advance(w, Date.now());
  render();
  main.querySelector(".scene")?.classList.add("enter");
  window.scrollTo(0, 0);
}
document.querySelector("#back")!.addEventListener("click", () => navigate(5));
function modal(content: string) {
  sheet.innerHTML = content + ui("close", "Close");
  if (!sheet.open) sheet.showModal();
}
function notice(text: string) {
  const el = document.createElement("div");
  el.className = "notice";
  el.role = "status";
  el.textContent = text;
  document.querySelector(".notice")?.remove();
  document.body.append(el);
  setTimeout(() => el.remove(), 1900);
}
function showOrb(i: number) {
  const o = orbs[i],
    owned = w.stock[o.id] ?? 0;
  const head =
    "<h2>" +
    orbIcon(o.id) +
    o.name +
    "</h2><p>" +
    o.effect +
    "</p><p>" +
    owned +
    " owned</p>";
  if (tab === 0)
    return modal(
      head +
        (owned
          ? `<p>Next use adds ${nextGlyphCost(w.legacyStock, o)} coins to your investment.</p>`
          : "") +
        (w.legacyStock[o.id] && o.previousCost !== o.cost
          ? `<p>Using earlier stock first (${w.legacyStock[o.id]} left). New purchases cost ${o.cost} coins each.</p>`
          : "") +
        (!owned
          ? "<p>Restock in Stash → Currency or Market → Exchange.</p>"
          : ""),
    );
  const max = purchaseLimit(w, i);
  const supply = w.buyers.reduce(
    (sum, b) => sum + (b.finds?.orbs[o.id] ?? 0),
    0,
  );
  const cost = w.scrolls && i === 0 ? "1 scroll" : o.cost + " coins each";
  const info =
    "<p>" +
    cost +
    " · " +
    (i < 3
      ? "Town supply"
      : supply
        ? supply + " available"
        : "Found from Lv " + drops[o.id][0]) +
    "</p>";
  if (!max)
    return modal(
      head +
        info +
        "<p>" +
        (w.scrolls
          ? "Use your starting scrolls on a Worn base and an Enchantment Glyph."
          : i >= 3 && !supply
            ? "Sold out. Check after the next expedition."
            : "Not enough coins. Reserve 5 for an Enchantment Glyph if you have a blank base.") +
        "</p>",
    );
  modal(
    head +
      info +
      `<div class="quantity" data-orb="${i}" data-max="${max}" data-scroll="${w.scrolls > 0}">
 ${ui("step", "−", -1)}
 <input aria-label="Quantity" id="qty" inputmode="numeric" maxlength="8" value="1">
 ${ui("step", "+", 1)}${ui("max", "Max")}
 </div><p id="subtotal" aria-live="polite"></p>` +
      ui("orderOrbs", "Buy", i),
  );
  quoteOrder();
}
function quoteOrder() {
  const row = sheet.querySelector<HTMLElement>(".quantity")!;
  const i = Number(row.dataset.orb),
    max = Number(row.dataset.max);
  const qty = price(sheet.querySelector<HTMLInputElement>("#qty")!.value);
  const valid = qty > 0 && qty <= max;
  const confirm = sheet.querySelector<HTMLButtonElement>(
    "[data-ui=orderOrbs]",
  )!;
  confirm.disabled = !valid;
  confirm.textContent = valid
    ? "Buy " +
      qty +
      " · " +
      (row.dataset.scroll === "true"
        ? "1 scroll"
        : (qty * orbs[i].cost).toLocaleString() + " coins")
    : "Buy";
  sheet.querySelector("#subtotal")!.textContent = valid
    ? "After purchase · " + ((w.stock[orbs[i].id] ?? 0) + qty) + " owned"
    : "Choose 1 to " + max;
}
let timer = 0,
  held = false;
main.onpointerdown = (e) => {
  held = false;
  const b = (e.target as Element).closest<HTMLButtonElement>("[data-ui=orb]");
  if (b && tab === 0)
    timer = window.setTimeout(() => {
      held = true;
      showOrb(Number(b.dataset.n));
    }, 480);
};
main.onpointerup =
  main.onpointercancel =
  main.onpointerleave =
    () => clearTimeout(timer);
main.oncontextmenu = (e) => {
  if ((e.target as Element).closest("[data-ui=orb]")) e.preventDefault();
};
function interact(b: HTMLButtonElement) {
  const n = Number(b.dataset.n),
    it = tab === 6 ? chosen() : w.item;
  switch (b.dataset.ui) {
    case "roster":
      showRegion(n);
      navigate(3);
      return;
    case "region":
      selectedRegion = n;
      render(false);
      return;
    case "browse":
      currency = false;
      filter = "";
      if (!w.stash[chest].items.length)
        chest = Math.max(
          0,
          w.stash.findIndex((c) => c.items.length > 0),
        );
      return navigate(6);
    case "shopOrb":
      return showOrb(n);
    case "step":
    case "max": {
      const input = sheet.querySelector<HTMLInputElement>("#qty")!;
      const max = Number(input.parentElement!.dataset.max);
      input.value = String(
        b.dataset.ui === "max"
          ? max
          : Math.max(1, Math.min(max, price(input.value) + n)),
      );
      return quoteOrder();
    }
    case "orderOrbs": {
      const input = sheet.querySelector<HTMLInputElement>("#qty")!;
      const qty = price(input.value);
      advance(w, Date.now());
      if (
        (input.parentElement!.dataset.scroll === "true") !== w.scrolls > 0 ||
        !buyOrbs(w, n, qty)
      ) {
        render();
        return showOrb(n);
      }
      sheet.close();
      render();
      notice(
        "+" + qty + " " + orbs[n].name + " · " + w.stock[orbs[n].id] + " owned",
      );
      return;
    }
    case "go":
      return navigate(n);
    case "close":
      return sheet.close();
    case "orb":
      if (held) {
        held = false;
        return;
      }
      if (tab === 6 || !w.stock[orbs[n].id]) return showOrb(n);
      document.querySelector(".notice")?.remove();
      advance(w, Date.now());
      act(w, "use", n);
      render();
      main.querySelector(".scene")?.classList.add("strike");
      return;
    case "inspect":
      if (it)
        modal(
          details(it) +
            (tab === 0 && remaining(it)
              ? "<p>The median estimates what buyers who would upgrade can pay before fees. Perfect roll compares every legal combination of six top-tier modifiers on this base at this item level, assuming buyers have enough coins and levels.</p>"
              : ""),
        );
      return;
    case "merchant":
      if (it)
        modal(
          "<h2>Merchant</h2><p>" +
            describe(it) +
            "</p>" +
            button("Sell · " + vendor(it) + " coins", "sell"),
        );
      return;
    case "list":
      if (!it) return;
      modal(
        "<h2>List " +
          itemName(it) +
          "</h2><p>Merchant · " +
          vendor(it) +
          " coins</p>" +
          scale(it, true) +
          comparisons(it, w.market.receipts) +
          (w.listings.length >= capacity[w.market.stage]
            ? "<p>Storefront full</p>"
            : '<input inputmode="numeric" maxlength="8" placeholder="Ask in coins" aria-label="Asking price"><p id="fees">1% listing fee · 5% sales tax</p>' +
              button("List for sale", "list", 0, true)),
      );
      return;
    case "store": {
      const index = destination(w, chest);
      if (index < 0) return modal("<h2>Stash full</h2>" + go("Open stash", 6));
      if (it && store(w, index)) {
        chest = index;
        selected = it.book!.id;
        currency = false;
        filter = "";
        notice("Stored in " + w.stash[chest].name);
      }
      break;
    }
    case "lock":
      if (it) it.locked = !it.locked;
      break;
    case "take":
      if (retrieve(w, chest, selected)) navigate(0);
      return;
    case "currency":
      currency = true;
      break;
    case "equipment":
      if (currency) {
        currency = false;
        break;
      }
    case "tabs":
      modal(
        "<h2>Stash tabs</h2>" +
          w.stash
            .map((c, i) =>
              ui("choose", c.name + " · " + c.items.length + "/20", i),
            )
            .join("") +
          ui("rename", "Rename " + w.stash[chest].name) +
          ui(
            "add",
            "Add tab · " + tabCost(w) + " coins",
            0,
            w.coins < tabCost(w),
          ),
      );
      return;
    case "rename": {
      const value = prompt(
        "Tab name (up to 18 characters)",
        w.stash[chest].name,
      );
      if (value === null) return;
      if (!rename(w.stash[chest], value))
        return alert(
          "Use 1–18 characters without angle brackets, double quotes or ampersands.",
        );
      break;
    }
    case "add":
      act(w, "addTab");
      chest = w.stash.length - 1;
      currency = false;
      filter = "";
      break;
    case "choose":
      chest = n;
      filter = "";
      currency = false;
      break;
    case "move":
      modal(
        "<h2>Move to</h2>" +
          w.stash
            .map((c, i) =>
              i === chest
                ? ""
                : ui("transfer", c.name, i, c.items.length >= slots),
            )
            .join(""),
      );
      return;
    case "transfer":
      if (move(w, chest, selected, n)) chest = n;
      break;
    case "select":
      if (selected === n && it) return modal(details(it));
      selected = n;
      break;
    case "sort":
      modal(
        "<h2>Sort by</h2>" +
          ["Stored", "Name", "Rarity", "Level"]
            .map((s, i) => ui("order", s, i))
            .join(""),
      );
      return;
    case "order":
      sort = b.textContent!;
      break;
    case "filter":
      filter = filter
        ? ""
        : (prompt("Search by item, class, rarity or modifier")?.trim() ?? "");
      break;
  }
  sheet.close();
  render();
  window.scrollTo(0, 0);
}
function price(value = "") {
  return /^[1-9]\d{0,7}$/.test(value) ? Number(value) : 0;
}
main.onchange = (e) => {
  const select = e.target;
  if (select instanceof HTMLSelectElement && select.id === "stock-class") {
    stockRole = classNames.find((role) => role === select.value);
    fieldBase = "";
    render(false);
    return;
  }
  if (select instanceof HTMLSelectElement && tab === 8) {
    if (select.id === "field-base") fieldBase = select.value;
    if (select.id === "field-order") cheapest = select.value === "price";
    render(false);
    return;
  }
  if (select instanceof HTMLSelectElement && select.dataset.filter) {
    filterBy(select.dataset.filter, select.value);
    main.innerHTML = directory(w.buyers);
  }
};
sheet.oninput = () => {
  if (sheet.querySelector("#qty")) return quoteOrder();
  const p = price(sheet.querySelector("input")?.value);
  sheet.querySelector<HTMLButtonElement>("[data-action=list]")!.disabled =
    !p || w.coins < fee(p);
  sheet.querySelector("#fees")!.innerHTML =
    p && w.item
      ? quote(w.item, p) +
        (w.coins < fee(p) ? "<br>Not enough coins for the fee." : "")
      : "Enter a whole number of coins.";
};
const pricing = document.querySelector<HTMLDialogElement>("#pricing")!;
const amount = pricing.querySelector("input")!;
const apply = pricing.querySelector<HTMLButtonElement>("#apply-price")!;
const preview = pricing.querySelector("#preview")!;
let editing: Listing | undefined;
function checkPrice() {
  const l = editing;
  if (!l) return;
  const n = price(amount.value);
  const error = !w.listings.includes(l)
    ? "Already sold. No fee charged."
    : !n
      ? "Enter a whole number of coins."
      : n === l.price
        ? "Enter a different price."
        : w.coins < fee(n)
          ? "Not enough coins to pay the listing fee."
          : "";
  apply.disabled = !!error;
  preview.innerHTML = error || quote(l.item, n);
}
amount.oninput = checkPrice;
pricing.onclose = () => {
  editing = undefined;
};
apply.onclick = () => {
  advance(w, Date.now());
  if (editing && reprice(w, editing, price(amount.value))) pricing.close();
  else checkPrice();
  render();
};
function handle(e: MouseEvent) {
  const b = (e.target as Element).closest("button");
  if (!b || b.disabled) return;
  if (b.dataset.ui) {
    interact(b);
    return;
  }
  if (b.dataset.ledger) {
    const key = b.dataset.ledger as keyof typeof pageIndex;
    pageIndex[key] += Number(b.dataset.step);
    render(false);
    main
      .querySelector(
        '[data-owner="' + (key === "sales" ? "ledger" : "purchases") + '"]',
      )
      ?.scrollIntoView();
    return;
  }
  if (b.dataset.page) {
    turn(Number(b.dataset.page));
    main.innerHTML = directory(w.buyers);
    window.scrollTo(0, 0);
    return;
  }
  if (b.dataset.action === "edit") {
    editing = w.listings[Number(b.dataset.n)];
    if (!editing) return;
    pricing.querySelector("#current-price")!.textContent =
      itemName(editing.item) +
      " · " +
      editing.price +
      " coins. Previous fees · " +
      feesPaid(editing.item) +
      ". Each change costs a new listing fee. Views and watches restart. Comments stay.";
    pricing.querySelector("#price-guide")!.innerHTML = scale(
      editing.item,
      true,
    );
    amount.value = "";
    checkPrice();
    pricing.showModal();
    return;
  }
  const action = b.dataset.action as Action;
  const index = Number(b.dataset.n);
  if (
    action === "bind" &&
    !confirm(
      "This purchase uses the last transfer. The item cannot be sold or delivered. Buy it?",
    )
  )
    return;
  if (action === "discard" && !confirm("Permanently destroy this item?"))
    return;
  const priorItem = w.item;
  const order = w.order;
  const estate = w.adventure.estates[index];
  const find = w.buyers[index]?.finds?.base;
  const selection = w.listings[index];
  advance(w, Date.now());
  const n =
    action === "list"
      ? price(sheet.querySelector("input")?.value)
      : action === "return"
        ? w.listings.indexOf(selection)
        : Number(b.dataset.n);
  sheet.close();
  if (action === "deliver" && order !== w.order) {
    render();
    return;
  }
  const shopping = ["buy", "source", "salvage", "bind"].includes(action);
  const target = destination(w, chest),
    before = spaceLeft(w);
  if (action === "salvage" || action === "bind")
    act(w, action, w.adventure.estates.indexOf(estate), chest);
  else if (action !== "source" || find === w.buyers[n]?.finds?.base)
    act(w, action, n, chest);
  if (shopping) {
    if (spaceLeft(w) < before) {
      chest = target;
      const item = w.stash[target].items.at(-1)!;
      selected = item.book!.id;
      filter = "";
      currency = false;
      notice("+ " + itemName(item) + " · " + spaceLeft(w) + " slots free");
    } else notice("Offer unavailable");
    render();
    return;
  }
  if (action === "sell" && priorItem && !w.item)
    notice("Sold · +" + vendor(priorItem) + " coins");
  if (action === "deliver" && priorItem && !w.item)
    notice("Delivered · +" + order!.reward + " coins");
  if (action === "list" && !w.item) notice("Listed · " + n + " coins");
  if (action === "return") tab = 0;
  render();
  if (action === "use" && priorItem !== w.item)
    main.querySelector(".scene")?.classList.add("strike");
  window.scrollTo(0, 0);
}
main.onclick = sheet.onclick = nav.onclick = handle;
function tick() {
  if (!loaded || busy) return;
  const revision = w.realm.revision;
  const before = w.listings.length,
    expiry = w.refresh,
    trip = w.adventure.next,
    lots = w.adventure.estates.length,
    shopping = w.nextShop;
  advance(w, Date.now());
  if (pricing.open) checkPrice();
  if (
    revision !== w.realm.revision ||
    (tab === 1 && shopping !== w.nextShop) ||
    w.listings.length !== before ||
    w.refresh !== expiry ||
    trip !== w.adventure.next ||
    lots !== w.adventure.estates.length
  ) {
    const input = main.querySelector("input");
    const focused = input === document.activeElement;
    render();
    const next = main.querySelector("input");
    if (input && next) {
      next.value = input.value;
      next.dispatchEvent(new Event("input", { bubbles: true }));
      if (focused) next.focus();
    }
  } else clock();
}
const menu = document.querySelector<HTMLDialogElement>("#game")!;
const warning = document.querySelector<HTMLDialogElement>("#warning")!;
document
  .querySelector("#menu")!
  .addEventListener("click", () => menu.showModal());
document.querySelector("#reload")!.addEventListener("click", async () => {
  await saves.flush();
  if (!failed || confirm("Unsaved progress will be lost. Reload anyway?"))
    location.reload();
});
document.querySelector("#reset")!.addEventListener("click", () => {
  menu.close();
  warning.showModal();
});
async function replaceTown(next: World, mode: "import" | "reset" | "recover") {
  if (busy) return;
  busy = true;
  menu.close();
  warning.close();
  menuButton.disabled = main.inert = nav.inert = true;
  try {
    advance(next, Date.now());
    await saves.save(next, mode, mode !== "reset" && loaded ? w : undefined);
    w = next;
    document.querySelector<HTMLButtonElement>("#export")!.disabled = false;
    loaded = true;
    tab = 5;
    selected = 0;
    currency = false;
    chest = 0;
    filter = "";
    sort = "Stored";

    fieldBase = "";
    cheapest = false;
    pageIndex.purchases = pageIndex.sales = 0;
    main.replaceChildren();
    status();
    render(false);
    window.scrollTo(0, 0);
  } catch {
    alert(
      "Could not save the replacement. Your current save was not replaced.",
    );
  } finally {
    busy = false;
    menuButton.disabled = main.inert = nav.inert = false;
  }
}
document
  .querySelector("#erase")!
  .addEventListener("click", () => replaceTown(fresh(), "reset"));
document.querySelector("#export")!.addEventListener("click", () => {
  const url = URL.createObjectURL(
    new Blob([pack(w)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "Last-Artificer-" + Date.now() + ".json";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
});
const file = document.querySelector<HTMLInputElement>("#file")!;
document
  .querySelector("#import")!
  .addEventListener("click", () => file.click());
file.onchange = async () => {
  const selected = file.files?.[0];
  file.value = "";
  if (!selected) return;
  try {
    const next = unpack(await selected.text());
    if (
      confirm(
        "Replace the current town with your backup from " +
          new Date(next.market.now).toLocaleString() +
          " (" +
          next.coins +
          " coins)?",
      )
    )
      await replaceTown(next, "import");
  } catch {
    alert("Invalid or damaged backup. Your town is unchanged.");
  }
};
recover.onclick = () => {
  if (!confirm("Replace your town with the saved checkpoint?")) return;
  try {
    void replaceTown(saves.recover(), "recover");
  } catch {
    alert("The checkpoint could not be read.");
  }
};
async function boot() {
  try {
    w = (await saves.open()) ?? fresh();
    advance(w, Date.now());
    loaded = true;
    status();
    render();
  } catch {
    loaded = false;
    status(
      "Unable to open your town. Saving is paused. Use Menu to reload, restore a checkpoint or import a backup.",
    );
    main.replaceChildren();
    nav.replaceChildren();
    document.querySelector("#wallet")!.textContent = "Save unavailable";
    document.querySelector<HTMLButtonElement>("#export")!.disabled = true;
  }
  menuButton.disabled = false;
  setInterval(tick, 1000);
  document.addEventListener("visibilitychange", tick);
}
void boot();
