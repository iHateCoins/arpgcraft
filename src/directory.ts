import { stateOf } from "./adventure.ts";
import {
  skillNames,
  skills,
  sockets,
  supports,
  type Buyer,
} from "./characters.ts";
import { bases, stats, catalogue, band, required } from "./items.ts";
import { rarity } from "./orbs.ts";

const options = {
  Skill: skillNames,
  Support: Object.keys(supports),
  Level: Array.from({ length: 100 }, (_, i) => String(i + 1)),
  Base: bases,
  Modifier: stats,
  Rarity: ["Magic", "Rare"],
};
type Filter = keyof typeof options;
const keys = Object.keys(options) as Filter[];
const filters: Partial<Record<Filter, string>> = {};
const perPage = 12;
let page = 0;
export function filterBy(key: string, value: string) {
  if (!keys.includes(key as Filter)) return;
  filters[key as Filter] = value;
  page = 0;
}
export function turn(delta: number) {
  page += delta;
}
function profile(b: Buyer) {
  const links = sockets(b)
    .map(
      (s) =>
        '<span class="socket ' +
        s.color +
        '"><i aria-hidden="true"></i>' +
        s.name +
        " · " +
        s.role +
        " · " +
        s.color +
        "</span>",
    )
    .join("");
  const gear = b.gear
    .map(
      (it) =>
        '<div class="piece"><small>' +
        catalogue[it.base].slot +
        " · " +
        rarity(it) +
        " · Requires " +
        required(it) +
        "</small>" +
        it.base +
        "<p>" +
        it.mods
          .map((m) => "+" + m.value + " " + m.stat + " (T" + band(m).tier + ")")
          .join(" · ") +
        "</p></div>",
    )
    .join("");
  return (
    '<details data-owner="' +
    b.name +
    '"><summary>' +
    b.name +
    " · Lv " +
    b.level +
    "<small>" +
    skills[b.skill].archetype +
    " · " +
    b.skill +
    " · " +
    b.gear.length +
    "/10 · " +
    stateOf(b) +
    '</small></summary><div class="links">' +
    links +
    "</div>" +
    (gear || "<p>No enchanted equipment</p>") +
    "</details>"
  );
}
export function directory(buyers: Buyer[]) {
  const f = filters;
  const results = buyers.filter(
    (b) =>
      (!f.Skill || f.Skill === b.skill) &&
      (!f.Level || b.level === Number(f.Level)) &&
      (!f.Support || b.links.some((s) => s === f.Support)) &&
      ((!f.Base && !f.Modifier && !f.Rarity) ||
        b.gear.some(
          (it) =>
            (!f.Base || it.base === f.Base) &&
            (!f.Rarity || rarity(it) === f.Rarity) &&
            (!f.Modifier || it.mods.some((m) => m.stat === f.Modifier)),
        )),
  );
  const last = Math.max(0, Math.ceil(results.length / perPage) - 1);
  page = Math.min(last, Math.max(0, page));
  const controls = keys
    .map(
      (key) =>
        "<label>" +
        key +
        '<select data-filter="' +
        key +
        '"><option value="">All</option>' +
        options[key]
          .map(
            (v) =>
              "<option " +
              (v === filters[key] ? "selected" : "") +
              ">" +
              v +
              "</option>",
          )
          .join("") +
        "</select></label>",
    )
    .join("");
  return (
    "<h1>Adventurers</h1><p>Highest level " +
    Math.max(...buyers.map((b) => b.level)) +
    " · " +
    buyers.filter((b) => stateOf(b) === "Advancing").length +
    ' advancing</p><p>Farming adventurers still earn coins and find supplies. Better gear can get them moving again.</p><div class="filters">' +
    controls +
    "</div><p>" +
    results.length +
    " of " +
    buyers.length +
    " adventurers · Page " +
    (page + 1) +
    " of " +
    (last + 1) +
    '</p><div class="pair"><button data-page="-1" ' +
    (!page ? "disabled" : "") +
    '>Previous</button><button data-page="1" ' +
    (page === last ? "disabled" : "") +
    ">Next</button></div>" +
    results
      .slice(page * perPage, (page + 1) * perPage)
      .map(profile)
      .join("")
  );
}
