import { regions } from "./realm.ts";
import { journey } from "./map.ts";
import { affixes, effectiveBonus } from "./affixes.ts";
import { trace } from "./trade.ts";
import { stateOf } from "./adventure.ts";
import {
  skillNames,
  classes,
  classNames,
  roleOf,
  effectiveness,
  type ClassName,
  compatible,
  sockets,
  supports,
  type Buyer,
} from "./characters.ts";
import {
  type Base,
  armorTraits,
  baseName,
  starters,
  bases,
  stats,
  catalogue,
  band,
  required,
} from "./items.ts";
import { rarity } from "./orbs.ts";

export function forClasses(base: Base, role?: ClassName) {
  const traits = armorTraits[base];
  if (traits) {
    const label = traits
      .map((t) => ({ Might: "Str", Focus: "Int", Dexterity: "Dex" })[t])
      .join(" + ");
    return role ? label + " · " + effectiveness(role, base) + "%" : label;
  }
  const names = classNames.filter((role) => compatible(role, base));
  return names.length === classNames.length ? "All classes" : names.join(" · ");
}
export function armorGuide(base: Base) {
  if (!armorTraits[base]) return "";
  return (
    '<div class="class-guide"><b>Armor effectiveness</b>' +
    [100, 66, 33]
      .map((rate) => {
        const names = classNames.filter(
          (role) => effectiveness(role, base) === rate,
        );
        return names.length ? "<br>" + rate + "% · " + names.join(", ") : "";
      })
      .join("") +
    "<p>Base attributes determine the share of stats and gear score. Rolled bonuses do not change the match.</p></div>"
  );
}
export function classGuide(role: ClassName) {
  const c = classes[role];
  return `<div class="class-guide"><b>${role}</b> · ${c.weapons}<br>${c.primary.map((k) => affixes[k].name).join(" + ")} · ${c.defenses.map((k) => affixes[k].name).join(" + ")}</div>`;
}
const options = {
  Class: classNames,
  Region: [...regions.map((r) => r.name), "All cleared"],
  Status: ["Recovering", "At the gate", "Advancing", "Farming", "Veteran"],
  Skill: skillNames,
  Support: Object.keys(supports),
  Level: Array.from({ length: 100 }, (_, i) => String(i + 1)),
  Base: [...starters.map((base) => baseName({ base })), ...bases],
  Modifier: stats.map((stat) => affixes[stat].name),
  Rarity: ["Magic", "Rare", "Unique"],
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
export function showRegion(i: number) {
  for (const key of keys) delete filters[key];
  filterBy("Region", regions[i].name);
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
        (it.unique ?? baseName(it)) +
        (!compatible(roleOf(b), it.base)
          ? "<br>Inactive · Class restricted"
          : armorTraits[it.base]
            ? "<br>" + forClasses(it.base, roleOf(b)) + " effective"
            : "") +
        "<p>" +
        it.mods
          .map(
            (m) =>
              effectiveBonus(m, effectiveness(roleOf(b), it.base) / 100) +
              (it.relic !== undefined ? "" : " (T" + band(m).tier + ")"),
          )
          .join(" · ") +
        "</p>" +
        trace(it) +
        "</div>",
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
    roleOf(b) +
    " · " +
    b.skill +
    " · " +
    b.gear.length +
    "/" +
    (8 + classes[roleOf(b)].hands.length) +
    " · " +
    stateOf(b) +
    '</small></summary><div class="links">' +
    links +
    "</div>" +
    classGuide(roleOf(b)) +
    journey(b) +
    (gear || "<p>No enchanted equipment</p>") +
    "</details>"
  );
}
export function directory(buyers: Buyer[]) {
  const hist = (values: string[]) => {
    const counts = new Map<string, number>();
    for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
    return [...counts]
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => k + " · " + v)
      .join("<br>");
  };
  const summary =
    '<details data-owner="population"><summary>Population and gear</summary><p>' +
    hist(buyers.map(roleOf)) +
    "</p><p>" +
    hist(buyers.map((b) => "Level " + b.level)) +
    "</p><p>" +
    hist(buyers.map((b) => b.skill)) +
    "</p><p>" +
    hist(buyers.flatMap((b) => b.gear.map(baseName))) +
    "</p></details>";
  const f = filters;
  const results = buyers.filter(
    (b) =>
      (!f.Class || roleOf(b) === f.Class) &&
      (!f.Region || f.Region === options.Region[b.cleared ?? 0]) &&
      (!f.Status || stateOf(b) === f.Status) &&
      (!f.Skill || f.Skill === b.skill) &&
      (!f.Level || b.level === Number(f.Level)) &&
      (!f.Support || b.links.some((s) => s === f.Support)) &&
      ((!f.Base && !f.Modifier && !f.Rarity) ||
        b.gear.some(
          (it) =>
            (!f.Base || baseName(it) === f.Base) &&
            (!f.Rarity || rarity(it) === f.Rarity) &&
            (!f.Modifier ||
              it.mods.some((m) => affixes[m.stat].name === f.Modifier)),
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
    summary +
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
