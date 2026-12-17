import { drops } from "./adventure.ts";
import { sources } from "./game.ts";
import { directory, filterBy, turn } from "./directory.ts";
import { restoreWorld } from "./game.ts";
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

const key = "artificer.alpha.1";
let persistent = true;
function restore(): World {
  try {
    const data = localStorage.getItem(key);
    if (data) return restoreWorld(JSON.parse(data));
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
  '<path d="M15 85V52A35 35 0 0 1 85 52V85L60 97V67H40V97ZM13 54H87M45 17V53H55V17"/>',
  '<path d="M34 15L9 29 16 59 30 49 25 100H75L70 49 84 59 91 29 66 15Q50 46 34 15ZM27 78H73M50 31V78"/>',
  '<path d="M28 100V78L14 53Q13 42 24 47L31 55V27Q36 18 42 26V15Q48 7 54 15V25Q60 15 66 24V34Q74 23 78 34V66L67 81V100ZM29 82H67M42 25V47M54 25V47M66 33V50"/>',
  '<path d="M27 19H75L66 65 90 84V99H17V78L31 66ZM26 30H74M19 90H88M35 45H64M35 57H64"/>',
  '<path d="M8 45H92V75H8ZM33 38H67V82H33ZM47 60H72"/>',
  '<circle cx="50" cy="65" r="33"/><circle cx="50" cy="65" r="24"/><path d="M30 25L50 12 70 25 50 45Z"/>',
  '<path d="M14 12Q50 100 86 12M50 55L69 78 50 105 31 78ZM50 65L60 78 50 94 40 78Z"/>',
];
function icon(i: number) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 100 120" fill="#243632" stroke="currentColor" stroke-width="2">' +
    art[i < 6 ? i % 3 : i - 3] +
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
  return item.mods.length
    ? rarity(item) +
        " · " +
        item.mods.map((m) => "+" + m.value + " " + m.stat).join(" · ")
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
  const lots = w.adventure.estates;
  const reserve = w.stock.awaken || w.stock.ignite ? 0 : 5;
  return (
    (lots.length
      ? "<h2>Estate sales</h2>" +
        lots
          .map(({ item, price }, i) =>
            button(
              item.base + " · " + price + " coins<p>" + describe(item) + "</p>",
              "salvage",
              i,
              w.coins < price,
            ),
          )
          .join("")
      : "") +
    '<details data-owner="finds"><summary>Field finds · ' +
    finds.length +
    " bases</summary><p>Adventurers bring back bases every five minutes. Higher item levels open stronger tiers.</p>" +
    finds
      .map(([, b]) => {
        const f = b.finds!.base!;
        const cost = catalogue[f.base].cost + f.level;
        return button(
          f.base + " · Item level " + f.level + " · " + cost + " coins",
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
  const enchanted = it.mods.length > 0;
  const cap = it.rare ? 3 : 1;
  const prefixes = it.mods.filter(
    (m) => families[m.stat].side === "Prefix",
  ).length;
  return (
    "<article>" +
    icon(bases.indexOf(it.base)) +
    "<small>" +
    rarity(it) +
    " · Item level " +
    (it.level ?? 1) +
    " · Requires " +
    required(it) +
    "</small><h1>" +
    it.base +
    '</h1><strong class="' +
    rarity(it) +
    '">' +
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
    supplies(it) +
    (!enchanted
      ? ""
      : "<h2>Trade</h2>" +
        (rarity(it) === "Magic" && it.base === bases[w.contract] && !w.claimed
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
      "<h1>Storefront</h1><p>A group of adventurers shops every 15 seconds. Unsold items stay here.</p>" +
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
      "</article><p>Any magic roll qualifies. Rare items are excluded. Deliver from the forge before the order changes for immediate payment.</p>"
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
    " coins   /   " +
    Object.values(w.stock).reduce((total, n) => total + n, 0) +
    " orbs" +
    (persistent ? "" : " · Unsaved");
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
function price() {
  const value = main.querySelector("input")?.value ?? "";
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
    !price();
};
main.onclick = (e) => {
  const b = (e.target as Element).closest("button");
  if (!b || b.disabled) return;
  if (b.dataset.page) {
    turn(Number(b.dataset.page));
    main.innerHTML = directory(w.buyers);
    window.scrollTo(0, 0);
    return;
  }
  const action = b.dataset.action as Action;
  const index = Number(b.dataset.n);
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
  if (action === "salvage") act(w, action, w.adventure.estates.indexOf(estate));
  else if (action !== "source" || find === w.buyers[n]?.finds?.base)
    act(w, action, n);
  if (action === "list") tab = 1;
  if (action === "return") tab = 0;
  render();
  if (action !== "purchase") window.scrollTo(0, 0);
};
function tick() {
  const before = w.listings.length,
    expiry = w.refresh,
    trip = w.adventure.next,
    lots = w.adventure.estates.length;
  advance(w, Date.now());
  if (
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
advance(w, Date.now());
render();
setInterval(tick, 1000);
document.addEventListener("visibilitychange", tick);
