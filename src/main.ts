import { bestMedian, estimatedMedian } from "./appraisal.ts";
import { slots, store, retrieve, rename, move, tabCost } from "./stash.ts";
import type { Item } from "./items.ts";
import "./style.css";
import "./workshop.css";
import { quote, comparisons, impressions, receipts } from "./storeView.ts";
import { feesPaid, reprice } from "./store.ts";
import type { Listing } from "./trade.ts";
import { affixes, bonus, rollRange } from "./affixes.ts";
import { icon, orbIcon } from "./art.ts";
import {
  trace,
  remaining,
  fee,
  capacity,
  expansion,
  qualification,
} from "./trade.ts";
import { drops } from "./adventure.ts";
import { sources } from "./game.ts";
import { directory, filterBy, turn } from "./directory.ts";
import { Saves } from "./storage.ts";
import { pack, unpack } from "./backup.ts";
import { orbs, accepts, rarity } from "./orbs.ts";
import { catalogue, band, families, required } from "./items.ts";
import { available, canPurchase } from "./game.ts";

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
      .map((x) => "<p>" + x + "</p>")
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
  sort = "Stored",
  lastBase = -1;
const sheet = document.querySelector<HTMLDialogElement>("#sheet")!;
const ui = (name: string, label: string, n = 0, disabled = false) =>
  `<button data-ui="${name}" data-n="${n}" ${disabled ? "disabled" : ""}>${label}</button>`;
const go = (label: string, n: number) => ui("go", label, n);
function home() {
  return (
    '<div class="room">' +
    ["Forge", "Market", "Contracts", "Adventurers", "Stash"]
      .map(
        (label, i) =>
          `<button aria-label="${label}" data-ui="go" data-n="${[0, 1, 2, 3, 6][i]}" class="place p${i}">${i === 3 ? "<span>Adventurers</span>" : ""}</button>`,
      )
      .join("") +
    "</div>"
  );
}
function scene(it?: Item) {
  return (
    '<div class="scene">' + (it ? icon(bases.indexOf(it.base)) : "") + "</div>"
  );
}
function details(it: Item) {
  return (
    "<h2>" +
    (it.unique ?? it.base) +
    "</h2><p>" +
    rarity(it) +
    " · Item level " +
    (it.level ?? 1) +
    " · Requires level " +
    required(it) +
    "</p>" +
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
    '<span class="token">' +
      orbIcon(o.id) +
      "<em>" +
      (w.stock[o.id] ?? 0) +
      "</em></span>" +
      o.name,
    i,
  );
}
function visible() {
  const items = w.stash[chest].items.filter(
    (it) =>
      !filter ||
      [it.base, it.unique, rarity(it), ...it.mods.map(bonus)]
        .join(" ")
        .toLowerCase()
        .includes(filter.toLowerCase()),
  );
  if (sort === "Level") items.sort((a, b) => (b.level ?? 1) - (a.level ?? 1));
  if (sort === "Name") items.sort((a, b) => a.base.localeCompare(b.base));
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
        "</div><p>Tap an orb to inspect or buy.</p>"
      : '<div class="row tools">' +
        ui("sort", "Sort · " + sort + " ▾") +
        ui("filter", filter ? "Clear filter" : "Filter") +
        '</div><div class="grid">' +
        Array.from({ length: slots }, (_, i) => {
          const x = items[i];
          return x
            ? `<button class="${rarity(x)}" aria-label="${x.base}${x.locked ? " locked" : ""}" aria-pressed="${it === x}" data-ui="select" data-n="${x.book!.id}">${icon(bases.indexOf(x.base))}${x.locked ? icon(15) : ""}</button>`
            : "<span></span>";
        }).join("") +
        "</div>" +
        (it
          ? '<div class="identity">' +
            ui("inspect", "ⓘ") +
            "<h2>" +
            (it.unique ?? it.base) +
            "</h2>" +
            rarity(it) +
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
function discoveries() {
  if (w.scrolls) return "";
  const finds = Array.from(sources(w)).sort(([a], [b]) => a - b);
  const reserve = w.stock.awaken || w.stock.ignite ? 0 : 5;
  return (
    '<details data-owner="finds"><summary>Field finds · ' +
    finds.length +
    " bases</summary><p>Adventurers bring back bases every five minutes. Higher item levels open stronger tiers.</p>" +
    finds
      .map(([, b]) => {
        const f = b.finds!.base!;
        const cost = catalogue[f.base].cost + f.level;
        return button(
          f.base +
            " · Item level " +
            f.level +
            " · " +
            cost +
            " coins<small>One transfer after purchase</small>",
          "source",
          w.buyers.indexOf(b),
          w.coins < cost + reserve,
        );
      })
      .join("") +
    "</details>"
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
      gear: Item[][];
      maximum: number;
    }
  | undefined;
function scale(it: Item, explain = false) {
  if (!remaining(it)) return "";
  if (
    !reference ||
    reference.town !== w ||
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
    const availableFirst = lastBase < 0 ? [] : [lastBase];
    return (
      '<div class="shop">' +
      scene() +
      '<div class="panel"><h1>Choose a base</h1><div class="row">' +
      go("Stash", 6) +
      go("Contracts", 2) +
      "</div><p>" +
      (w.scrolls === 1 && !available(w, 0)
        ? "Retrieve your base from the stash to spend your last scroll on Awakening."
        : w.scrolls
          ? "Spend one scroll on a base and one on Awakening."
          : w.coins < 10
            ? "Check your stash or reclaim a listing to sell."
            : "Keep 5 coins for Awakening if you need it.") +
      '</p><p id="expedition"></p>' +
      discoveries() +
      '<h2>Town stock</h2><div class="stock">' +
      [
        ...availableFirst,
        ...bases.map((_, i) => i).filter((i) => i !== lastBase),
      ]
        .map((i) =>
          catalogue[bases[i]].level !== 1
            ? ""
            : button(
                icon(i) +
                  bases[i] +
                  "<small>" +
                  (w.scrolls
                    ? "1 scroll"
                    : catalogue[bases[i]].cost + " coins") +
                  "</small>",
                "buy",
                i,
                !available(w, i),
              ),
        )
        .join("") +
      "</div><aside>" +
      requestText() +
      "</aside></div></div>"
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
    (it.unique ?? it.base) +
    "</h1>" +
    rarity(it) +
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
        : '<h3>Crafting Orbs</h3><div class="tray">' +
          orbs.map((o, i) => (accepts(it, o) ? tray(i) : "")).join("") +
          "</div><p>Tap to use or buy · Hold for details</p>") +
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
        b.skill +
        " · Lv " +
        b.level +
        "</small>" +
        (o.rare ? "Rare " : "Magic ") +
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
    "<h1>Exchange</h1><p>Manual purchases · fixed rates. The town covers shortages of the first three orbs.</p>" +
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
          " · " +
          o.cost +
          " coins<small>" +
          count +
          " found · " +
          (w.stock[o.id] ?? 0) +
          " owned</small></summary><p>" +
          o.effect +
          "</p>" +
          button(
            "Buy one · " + o.cost + " coins",
            "exchange",
            i,
            !!w.scrolls || !canPurchase(w, i),
          ) +
          "<p>Recent supply and price samples</p><p>" +
          history.join("<br>") +
          "</p></details>"
        );
      })
      .join("") +
    "<h2>Secondhand equipment</h2><p>Listings expire after 24 hours. Purchases use one transfer. Clear the forge before buying.</p>" +
    (lots
      .map((lot, i) => {
        const bind = remaining(lot.item) === 1;
        return (
          "<section>" +
          (lot.item.unique ?? lot.item.base) +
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
            !!w.item || !!w.scrolls || w.coins < lot.price,
          ) +
          "</section>"
        );
      })
      .join("") || "<p>No equipment listed.</p>") +
    '<details data-owner="purchases"><summary>Orb purchases</summary>' +
    ledger("purchases") +
    "</details>"
  );
}
function page() {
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
            item.base +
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
  ][tab];
  document.querySelector("#wallet")!.innerHTML =
    icon(13) + w.coins.toLocaleString() + icon(14) + w.scrolls;
  nav.hidden = tab !== 1 && tab !== 4;
  nav.innerHTML = go("Storefront", 1) + go("Exchange", 4);
  nav.children[tab === 4 ? 1 : 0].setAttribute("aria-pressed", "true");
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
    stock = w.buyers.reduce((n, b) => n + (b.finds?.orbs[o.id] ?? 0), 0);
  const cost =
    w.scrolls && i === 0 && tab === 0 ? "1 scroll" : o.cost + " coins";
  modal(
    "<h2>" +
      orbIcon(o.id) +
      o.name +
      "</h2><p>" +
      o.effect +
      "</p><p>" +
      (w.stock[o.id] ?? 0) +
      " owned · " +
      (stock
        ? stock + " found"
        : i < 3
          ? "Town supply"
          : "Found from Lv " + drops[o.id][0]) +
      "</p>" +
      button(
        "Buy one · " + cost,
        tab === 0 ? "purchase" : "exchange",
        i,
        !canPurchase(w, i) || (tab === 6 && !!w.scrolls),
      ),
  );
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
          it.base +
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
      const index =
        w.stash[chest].items.length < slots
          ? chest
          : w.stash.findIndex((c) => c.items.length < slots);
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
        : (prompt("Search by item, rarity or modifier")?.trim() ?? "");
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
  if (select instanceof HTMLSelectElement && select.dataset.filter) {
    filterBy(select.dataset.filter, select.value);
    main.innerHTML = directory(w.buyers);
  }
};
sheet.oninput = () => {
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
      editing.item.base +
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
  const count = orbs[n] ? (w.stock[orbs[n].id] ?? 0) : 0;
  if (action === "salvage" || action === "bind")
    act(w, action, w.adventure.estates.indexOf(estate));
  else if (action !== "source" || find === w.buyers[n]?.finds?.base)
    act(w, action, n);
  if (action === "purchase" || action === "exchange")
    notice(
      (w.stock[orbs[n].id] ?? 0) <= count
        ? "Supply unavailable"
        : "Purchased " +
            orbs[n].name +
            " · " +
            (w.stock[orbs[n].id] ?? 0) +
            " owned",
    );
  if (action === "sell" && priorItem && !w.item)
    notice("Sold · +" + vendor(priorItem) + " coins");
  if (action === "deliver" && priorItem && !w.item)
    notice("Delivered · +" + order!.reward + " coins");
  if (action === "buy") lastBase = n;
  if (action === "list" && !w.item) tab = 1;
  if ((action === "bind" || action === "salvage") && w.item) tab = 0;
  if (action === "return") tab = 0;
  render();
  if (action === "use" && priorItem !== w.item)
    main.querySelector(".scene")?.classList.add("strike");
  if (action !== "purchase" && action !== "exchange") window.scrollTo(0, 0);
}
main.onclick = sheet.onclick = nav.onclick = handle;
function tick() {
  if (!loaded || busy) return;
  const before = w.listings.length,
    expiry = w.refresh,
    trip = w.adventure.next,
    lots = w.adventure.estates.length,
    shopping = w.nextShop;
  advance(w, Date.now());
  if (pricing.open) checkPrice();
  if (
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
    lastBase = -1;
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
