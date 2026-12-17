import { catalogue, band, families, required } from "./items.ts";
import { available } from "./game.ts";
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

const key = "artificer.alpha.1";
let persistent = true;
function restore(): World {
  try {
    const data = localStorage.getItem(key);
    if (data) return JSON.parse(data);
  } catch {
    persistent = false;
  }
  return start(Date.now(), crypto.getRandomValues(new Uint32Array(1))[0]);
}
const w = restore();
const main = document.querySelector("main")!;
const nav = document.querySelector("nav")!;
let tab = 0;
const tabs = ["Forge", "Storefront", "Contracts", "Adventurers"];
const art = [
  '<path d="M50 5L61 22 55 75H45L39 22Z M50 5V75 M28 69L50 75 72 69 68 79 50 82 32 79Z M46 82V101H54V82 M50 101L56 107 50 113 44 107Z"/>',
  '<path d="M50 4L62 22 50 38 38 22Z M50 4V38 M29 18Q32 42 46 48L48 110H52L54 48Q68 42 71 18L65 41 50 55 35 41Z M43 62H57 M43 69H57"/>',
  '<path d="M50 10L88 26Q88 85 50 109Q12 85 12 26Z M50 20L79 32Q79 80 50 98Q21 80 21 32Z M50 32L66 56 50 80 34 56Z M50 32V80"/>',
];
function icon(i: number) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 100 120" fill="#243632" stroke="currentColor" stroke-width="2">' +
    art[i % 3] +
    "</svg>"
  );
}
function button(label: string, action: Action, n = 0, disabled = false) {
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
  return (
    item.mods.map((m) => "+" + m.value + " " + m.stat).join(" · ") ||
    "Unenchanted"
  );
}
function forge() {
  const it = w.item;
  if (!it)
    return (
      "<h1>Choose a base</h1><p>" +
      (w.scrolls
        ? "Spend one scroll on a base. Keep the other for an Awakening orb."
        : w.coins < 10
          ? "Reclaim a listing in Storefront to sell it to the merchant."
          : "Keep 5 coins for an Awakening orb after buying a base.") +
      "</p>" +
      bases
        .map((b, i) =>
          button(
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
  const magic = it.mods.length > 0;
  return (
    "<article>" +
    icon(bases.indexOf(it.base)) +
    "<small>" +
    (magic ? "Magic" : "Normal") +
    " · Item level " +
    (it.level ?? 1) +
    " · Requires " +
    required(it) +
    "</small><h1>" +
    it.base +
    "</h1><strong>" +
    (it.mods.length
      ? it.mods
          .map((m) => {
            const b = band(m);
            return (
              "+" +
              m.value +
              " " +
              m.stat +
              "<small>" +
              families[m.stat].side +
              " · T" +
              b.tier +
              " · " +
              b.min +
              "–" +
              b.max +
              "</small>"
            );
          })
          .join("")
      : "Unenchanted") +
    "</strong><p>Invested · " +
    it.spent +
    " coin equivalent</p></article>" +
    (!magic
      ? button("Awaken · " + (w.scrolls ? "1 scroll" : "5 coins"), "awaken") +
        "<p>Add one random modifier.</p>"
      : '<div class="pair">' +
        button("Reroll · 3 coins", "reroll", 0, w.coins < 3) +
        button("Add · 6 coins", "add", 0, w.coins < 6 || it.mods.length === 2) +
        "</div><p>Reroll replaces all modifiers with one. Add keeps the first.</p>" +
        (it.base === bases[w.contract] && !w.claimed
          ? button("Fulfill contract · 22 coins", "deliver")
          : "") +
        button("Sell to merchant · " + vendor(it) + " coins", "sell") +
        '<div class="pair"><input type="text" inputmode="numeric" maxlength="8" placeholder="Ask in coins" aria-label="Asking price">' +
        button("List for sale", "list", 0, true) +
        "</div>")
  );
}
function requestText() {
  return (
    (w.claimed
      ? "Contract completed"
      : "Wanted · Magic " + bases[w.contract] + " · 22 coins") +
    "<p>Next contract in <time></time></p>"
  );
}
function page() {
  if (!tab) return forge();
  if (tab === 1)
    return (
      "<h1>Storefront</h1><p>One adventurer shops every 15 seconds. Unsold items stay here.</p>" +
      (w.listings
        .map(
          ({ item, price }, i) =>
            "<section>" +
            item.base +
            " · " +
            price +
            " coins<p>" +
            describe(item) +
            "</p>" +
            button(
              w.item ? "Clear forge to reclaim" : "Reclaim",
              "return",
              i,
              !!w.item,
            ) +
            "</section>",
        )
        .join("") || "<aside>No active listings</aside>") +
      "<h2>Recent sales</h2>" +
      w.history.map((s) => "<p>" + s + "</p>").join("")
    );
  if (tab === 2)
    return (
      "<h1>Contracts</h1><article>" +
      icon(w.contract) +
      requestText() +
      "</article><p>Any roll qualifies. Deliver from the forge before the order changes for immediate payment.</p>"
    );
  return (
    "<h1>Adventurers</h1><p>Local buyers · " +
    w.buyers.length +
    "</p>" +
    w.buyers
      .map(
        (b) =>
          "<section>" +
          b.name +
          " · Lv " +
          b.level +
          "<small>" +
          b.skill +
          "</small><p>" +
          (b.gear.map((g) => g.base + " · " + describe(g)).join("<br>") ||
            "No enchanted gear") +
          "</p></section>",
      )
      .join("")
  );
}
function clock() {
  const t = main.querySelector("time");
  const seconds = Math.max(0, Math.ceil((w.refresh - Date.now()) / 1000));
  if (t)
    t.textContent =
      Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
function render() {
  if (persistent)
    try {
      localStorage.setItem(key, JSON.stringify(w));
    } catch {
      persistent = false;
    }
  document.querySelector("#wallet")!.textContent =
    w.scrolls +
    " scrolls   /   " +
    w.coins +
    " coins" +
    (persistent ? "" : " · Unsaved");
  nav.innerHTML = tabs
    .map(
      (label, i) =>
        '<button aria-pressed="' + (i === tab) + '">' + label + "</button>",
    )
    .join("");
  main.innerHTML = page();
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
function price() {
  const value = main.querySelector("input")?.value ?? "";
  return /^[1-9]\d{0,7}$/.test(value) ? Number(value) : 0;
}
main.oninput = () => {
  main.querySelector<HTMLButtonElement>("[data-action=list]")!.disabled =
    !price();
};
main.onclick = (e) => {
  const b = (e.target as Element).closest("button");
  if (!b || b.disabled) return;
  const action = b.dataset.action as Action;
  const selection = w.listings[Number(b.dataset.n)];
  advance(w, Date.now());
  const n =
    action === "list"
      ? price()
      : action === "return"
        ? w.listings.indexOf(selection)
        : Number(b.dataset.n);
  act(w, action, n);
  if (action === "list") tab = 1;
  if (action === "return") tab = 0;
  render();
};
function tick() {
  const before = w.listings.length,
    expiry = w.refresh;
  advance(w, Date.now());
  if (w.listings.length !== before || w.refresh !== expiry) {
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
advance(w, Date.now());
render();
setInterval(tick, 1000);
document.addEventListener("visibilitychange", tick);
