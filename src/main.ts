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
import "./style.css";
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
let tab = 0;
const tabs = ["Forge", "Storefront", "Contracts", "Adventurers", "Exchange"];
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
function supplies(it: NonNullable<World["item"]>) {
  return (
    "<h2>Crafting orbs</h2>" +
    orbs
      .map((orb, i) => {
        if (!accepts(it, orb)) return "";
        const count = w.stock[orb.id] ?? 0;
        const stock = w.buyers.reduce(
          (n, b) => n + (b.finds?.orbs[orb.id] ?? 0),
          0,
        );
        const price =
          w.scrolls && i === 0
            ? "1 scroll"
            : !stock && i >= 3
              ? "Sold out"
              : orb.cost + " coins";
        const origin = stock
          ? stock + " found"
          : i < 3
            ? "Town supply"
            : "Found from Lv " + drops[orb.id][0];
        return (
          '<div class="orb"><div><b>' +
          orbIcon(orb.id) +
          orb.name +
          "</b><p>" +
          orb.effect +
          "<br>" +
          origin +
          "</p></div>" +
          button("Buy<br>" + price, "purchase", i, !canPurchase(w, i)) +
          button("Use<br>× " + count, "use", i, !count) +
          "</div>"
        );
      })
      .join("")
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
function forge() {
  const it = w.item;
  if (!it)
    return (
      "<h1>Choose a base</h1><p>" +
      (w.scrolls === 1
        ? "Spend your scroll on a base and use a stored orb."
        : w.scrolls
          ? "Spend one scroll on a base. Keep the other for an Awakening orb."
          : w.stock.awaken || w.stock.ignite
            ? "You have an orb ready for a normal base."
            : w.coins < 10
              ? "Reclaim a listing in Storefront to sell it to the merchant."
              : "Keep 5 coins for an Awakening orb after buying a base.") +
      "</p>" +
      discoveries() +
      "<h2>Town stock</h2>" +
      bases
        .map((b, i) =>
          catalogue[b].level !== 1
            ? ""
            : button(
                icon(i) +
                  "<span>" +
                  b +
                  "<small>" +
                  "Lv " +
                  catalogue[b].level +
                  " · " +
                  catalogue[b].slot +
                  "</small></span><b>" +
                  (w.scrolls && catalogue[b].level === 1
                    ? "1 scroll"
                    : catalogue[b].cost + " coins") +
                  "</b>",
                "buy",
                i,
                !available(w, i),
              ),
        )
        .join("") +
      "<aside>" +
      requestText() +
      "</aside>"
    );
  const enchanted = it.mods.length > 0;
  const cap = it.rare ? 3 : 1;
  const prefixes = it.mods.filter(
    (m) => families[m.stat].side === "Prefix",
  ).length;
  return (
    '<article data-rarity="' +
    rarity(it) +
    '"><div class="seal">' +
    icon(bases.indexOf(it.base)) +
    "</div>" +
    "<small>" +
    rarity(it) +
    " · Item level " +
    (it.level ?? 1) +
    " · Requires " +
    required(it) +
    "</small><h1>" +
    (it.unique ?? it.base) +
    '</h1><strong class="' +
    rarity(it) +
    '">' +
    (it.mods.length
      ? it.mods
          .map((m) => {
            const b = band(m);
            return (
              bonus(m) +
              "<small>" +
              families[m.stat].side +
              " · T" +
              b.tier +
              " · " +
              rollRange(m.stat, b.min, b.max) +
              "</small>"
            );
          })
          .join("")
      : "Unenchanted") +
    "</strong>" +
    (enchanted
      ? "<p>Prefixes " +
        prefixes +
        "/" +
        cap +
        " · Suffixes " +
        (it.mods.length - prefixes) +
        "/" +
        cap +
        "</p>"
      : "") +
    "<p>Invested · " +
    it.spent +
    " coin equivalent</p></article>" +
    trace(it) +
    (enchanted
      ? '<details data-owner="effects"><summary>What do these bonuses do?</summary>' +
        it.mods
          .map(
            ({ stat }) =>
              "<p><b>" +
              affixes[stat].name +
              "</b><br>" +
              affixes[stat].effect +
              "</p>",
          )
          .join("") +
        "</details>"
      : "") +
    (it.unique ? "" : supplies(it)) +
    (!remaining(it)
      ? "<p>Bound equipment cannot change hands again.</p>" +
        button("Destroy bound item", "discard")
      : !enchanted
        ? ""
        : "<h2>Trade</h2>" +
          (qualification(w, it)
            ? button(
                "Deliver to " +
                  w.order!.name +
                  " · " +
                  w.order!.reward +
                  " coins",
                "deliver",
              )
            : "") +
          button("Sell to merchant · " + vendor(it) + " coins", "sell") +
          comparisons(it, w.market.receipts) +
          (w.listings.length >= capacity[w.market.stage]
            ? "<p>Storefront full</p>"
            : '<div class="pair"><input type="text" inputmode="numeric" maxlength="8" placeholder="Ask in coins" aria-label="Asking price">' +
              button("List for sale", "list", 0, true) +
              '</div><p id="fees">1% listing fee rounded up · 5% sales tax rounded down</p>'))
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
      "</article><p>Deliver qualifying gear from the forge. If an adventurer fills the slot first, the request closes.</p>"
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
  document.querySelector("#wallet")!.textContent =
    w.scrolls +
    " scrolls   /   " +
    w.coins +
    " coins   /   " +
    Object.values(w.stock).reduce((total, n) => total + n, 0) +
    " orbs";
  nav.innerHTML = tabs
    .map(
      (label, i) =>
        '<button aria-pressed="' + (i === tab) + '">' + label + "</button>",
    )
    .join("");
  const stored = orbs
    .filter((o) => w.stock[o.id])
    .map((o) => o.name + " × " + w.stock[o.id]);
  const opened = Array.from(main.querySelectorAll("details[open]")).map((x) =>
    x.getAttribute("data-owner"),
  );
  main.innerHTML =
    (tab === 0 ? '<small id="expedition"></small>' : "") +
    page() +
    (!tab && stored.length
      ? "<aside>Orb pouch<p>" + stored.join(" · ") + "</p></aside>"
      : "");
  main.querySelectorAll("details").forEach((d) => {
    if (opened.includes(d.getAttribute("data-owner"))) d.open = true;
  });
  clock();
}
nav.onclick = (e) => {
  const index = Array.from(nav.children).indexOf(e.target as Element);
  if (index >= 0) {
    tab = index;
    advance(w, Date.now());
    render();
    window.scrollTo(0, 0);
  }
};
function price(value = main.querySelector("input")?.value ?? "") {
  return /^[1-9]\d{0,7}$/.test(value) ? Number(value) : 0;
}
main.onchange = (e) => {
  const select = e.target;
  if (select instanceof HTMLSelectElement && select.dataset.filter) {
    filterBy(select.dataset.filter, select.value);
    main.innerHTML = directory(w.buyers);
  }
};
main.oninput = () => {
  if (tab !== 0) return;
  main.querySelector<HTMLButtonElement>("[data-action=list]")!.disabled =
    !price() || w.coins < fee(price());
  const f = main.querySelector("#fees");
  if (f && w.item)
    f.innerHTML = price()
      ? quote(w.item, price())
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
main.onclick = (e) => {
  const b = (e.target as Element).closest("button");
  if (!b || b.disabled) return;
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
      ? price()
      : action === "return"
        ? w.listings.indexOf(selection)
        : Number(b.dataset.n);
  if (action === "deliver" && order !== w.order) {
    render();
    return;
  }
  if (action === "salvage" || action === "bind")
    act(w, action, w.adventure.estates.indexOf(estate));
  else if (action !== "source" || find === w.buyers[n]?.finds?.base)
    act(w, action, n);
  if (action === "list" && !w.item) tab = 1;
  if ((action === "bind" || action === "salvage") && w.item) tab = 0;
  if (action === "return") tab = 0;
  render();
  if (action === "use" && priorItem !== w.item)
    main.querySelector("article")?.classList.add("struck");
  if (action !== "purchase" && action !== "exchange") window.scrollTo(0, 0);
};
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
    tab = pageIndex.purchases = pageIndex.sales = 0;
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
