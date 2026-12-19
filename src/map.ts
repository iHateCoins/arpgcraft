import {
  regions,
  retryScore,
  frontier,
  partySize,
  type Realm,
} from "./realm.ts";
import { evaluate, type Buyer } from "./characters.ts";
import { affixes } from "./affixes.ts";
import type { World } from "./game.ts";

const go = (n: number, text: string) =>
  `<button data-ui="go" data-n="${n}">${text}</button>`;
export function objective(w: World) {
  const i = frontier(w.realm);
  if (i === regions.length) return "All six roads reclaimed";
  if (!i && !w.market.guild && !w.market.receipts.length)
    return "Equip your first adventurer";
  const raid = w.realm.raids[i];
  return raid.due
    ? `${regions[i].boss} · ${Math.min(raid.queue.length, partySize)} / ${partySize} ready`
    : raid.last
      ? "Rebuild the party"
      : "Reach " + regions[i].trial;
}
export function journey(b: Buyer) {
  const v = evaluate(b);
  if (!v) return "";
  const i = b.cleared ?? 0,
    r = regions[i],
    s = b.setback;
  const goals = s ? [`GS ${retryScore(s.score)}`] : [];
  if (s && s.level < (r?.limit ?? 100)) goals.push("level " + (s.level + 1));
  if (s && s.resist <= 60)
    goals.push(s.resist + 15 + "% " + affixes[s.stat].name);
  const status = s
    ? `Fell at ${s.stage === "trial" ? regions[s.region].trial : regions[s.region].boss}. Retry at ${goals.join(" or ")}.`
    : r
      ? `${r.name} · Next up · ${b.trial === i ? r.boss : r.trial}`
      : "All regions cleared";
  const show = (n: number) => Number(n.toFixed(2));
  return `<div class="vitals"><b>Gear score ${v.gearScore} · HP ${show(v.hp)}</b><p>${status}</p>
 ${b.level < 100 ? "XP " + (b.xp ?? 0) + " / " + (200 + b.level * 10) + " · " : ""}Deaths ${b.deaths ?? 0} · Bosses ${i}/6<br>
 Str ${show(v.attributes.Might)} · Int ${show(v.attributes.Focus)} · Dex ${show(v.attributes.Dexterity)}<br>
 Armour ${show(v.armour)} · Ward ${show(v.ward)} · Dodge ${Math.round(v.evasion * 100)}%<br>Physical ${Math.round(v.physical)} · Spell ${Math.round(v.spell)}<br>
 Fire ${show(v.resists.FireRes)}% · Cold ${show(v.resists.ColdRes)}% · Lightning ${show(v.resists.LightningRes)}%</div>`;
}
type Battle = NonNullable<Realm["raids"][number]["last"]>;
function report(title: string, x: Battle, id: string) {
  return `<details data-owner="${id}"><summary>${title} · ${x.won ? "Victory" : "Defeat"}</summary><p>${new Date(x.time).toLocaleString()}<br>${x.left}% boss health left · ${x.resist}% average resistance</p><p>✦ Crafted by you</p>${x.party.map((m) => `<p><b>${m.name}</b>${m.loot ? " · " + m.loot : ""}<br>${m.gear.join(" · ")}</p>`).join("")}</details>`;
}
export function worldMap(w: World, selection: number) {
  const open = frontier(w.realm),
    i = selection < 0 ? Math.min(open, regions.length - 1) : selection;
  const r = regions[i],
    raid = w.realm.raids[i],
    res = affixes[r.stat].name,
    locked = i > open;
  const current = w.buyers.filter((b) => (b.cleared ?? 0) === i),
    stalled = current.filter((b) => b.setback?.region === i).length;
  const cleared = w.buyers.filter((b) => (b.cleared ?? 0) > i).length;
  const equipped = current.filter((b) => b.gear.length >= 2).length;
  const pending = current.filter((b) => b.trial === i).length;
  const first =
    !i && !raid.wins && !w.market.guild && !w.market.receipts.length;
  const goal = first
    ? "Equip your first adventurer"
    : stalled
      ? "Prepare for " + r.boss
      : raid.wins
        ? "Guide the next generation"
        : "Defeat " + r.boss;
  const next = regions[i + 1];
  const time = raid.due || raid.ready;
  const opening = w.listings.length
    ? "Your first listing is up. Wait for a buyer or fill a contract to equip an adventurer."
    : w.item
      ? "Finish your item and fill a contract or list it for adventurers. Selling to the merchant only earns coins."
      : w.stash.some((c) => c.items.length)
        ? "Open Stash, buy an Enchantment Glyph under Currency if needed and send a Worn item to the forge. Fill a contract or list the result."
        : "Buy a Worn base in Town Stock and an Enchantment Glyph in Stash → Currency. Forge it, then fill a contract or sell through your storefront.";
  const advice = first
    ? opening
    : stalled
      ? `${stalled} recovering. Craft ${res}, life and class defenses. Check Contracts for requests. A level, 10% more gear score or 15 more resistance points earns a retry.`
      : `Forge rings, robes or coats with ${res}. A weapon and a second piece give fighters a better chance against ${r.boss}.`;
  const pins = regions
    .map(
      (x, n) =>
        `<button class="pin" data-ui="region" data-n="${n}" aria-pressed="${n === i}"><span>${n < open ? "✓" : n + 1}</span>${x.name}</button>`,
    )
    .join("");
  return `<div class="atlas"><div class="realm-title"><h1>World Map</h1><span>${open} / 6 conquered</span></div>
 <div class="parchment">${pins}</div>
 <section class="quest"><small>${r.name} · ${locked ? "Locked" : raid.wins ? "Reclaimed" : "Frontier"}</small><h2>${locked ? r.boss : goal}</h2>
 <p>${locked ? "Defeat " + regions[i - 1].boss + " to open this road. Each adventurer must earn their own passage." : advice}</p>
 ${locked ? "" : '<div class="row">' + (first ? go(2, "Contracts") : `<button data-ui="roster" data-n="${i}">Adventurers</button>`) + go(w.item ? 0 : w.stash.some((c) => c.items.length) ? 6 : 7, w.item ? "Forge" : w.stash.some((c) => c.items.length) ? "Stash" : "Town Stock") + "</div>"}
 ${locked ? "" : "<p>" + equipped + " wearing 2+ pieces · " + pending + " through the trial</p>"}
 <div class="threshold"><b>${r.trial}</b><span>Lv ${r.level - 1} · GS ${Math.ceil(r.gs * 0.6)}</span></div>
 <div class="threshold"><b>${r.boss}</b><span>Lv ${r.level} · GS ${r.gs}</span></div>
 <p>Defense · ${res}<br>Relic · ${r.drop} (bound)</p>
 <p>Victory opens ${next ? next.name + " and field gear up to level " + next.limit : "level 100 field gear"}. Each winner can bring back higher-level materials.</p>
 ${
   locked
     ? ""
     : `<h3>Expedition</h3><p>${cleared} past the boss<br>${raid.queue.length} queued · ${raid.wins} wins · ${raid.losses} losses · ${raid.drops} relics</p>
 <p>${time > w.market.now ? `<span data-deadline="${time}">${raid.ready > w.market.now ? "Cooldown" : "Muster"}</span>` : "Waiting for challengers"}<br><span id="expedition"></span></p>
 ${
   raid.queue.length
     ? `<details data-owner="queue${i}"><summary>Next party · ${Math.min(raid.queue.length, partySize)} / ${partySize}</summary><p>${raid.queue
         .slice(0, partySize)
         .map(
           (name) =>
             name +
             (current.some((b) => b.name === name)
               ? " · first clear"
               : " · returning"),
         )
         .join("<br>")}</p></details>`
     : ""
 }
 ${raid.last ? report("Last battle", raid.last, "recent" + i) : ""}
 ${raid.first && raid.first.time !== raid.last?.time ? report("First victory", raid.first, "first" + i) : ""}`
 }
 </section>
 <details data-owner="rules"><summary>How expeditions work</summary><p>Gear score (GS) measures equipment strength and build fit. Each expedition checks personal trials and assembles parties. First clears take priority, then returning fighters, in arrival order.</p><p>A full party leaves at once. Smaller groups muster for one minute. Each boss rests one world day (12 minutes) after a battle. A loss costs 10% of a level’s XP, stopping at zero. Equipment and levels are safe.</p><p>Each winner has an independent 5% chance at the boss relic. Better copies replace weaker ones. Relics cannot be traded or crafted. Ordinary gear sets the ceiling on XP gains.</p></details></div>`;
}
