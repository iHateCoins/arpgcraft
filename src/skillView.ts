import { classes, classArmor, skills, skillNames, skillScale } from "./characters.ts";
import { ailments, pierceRatio, projectile, pulseDamage, reach, splashRules } from "./combat.ts";
import { description, supportChanges } from "./links.ts";
import { profile, techniques, type Hero } from "./run.ts";

type Link = Hero["links"][number];
const specialty: Record<Hero["skill"],string> = {
  Cleave: "+1 hit damage per 3 Strength on gear.",
  "Ash arc": "+1 hit damage. Each point of Fire Damage adds 2 base damage.",
  Starfall: "+0.45 base damage per Maximum Mana on gear.",
  "Coal storm": "+1 hit damage. Each point of Fire Damage adds 2 base damage.",
  "Shield bash": "+1 base damage per Armour.",
  "Spirit call": "+1 hit damage and +0.6 base damage per Maximum Life on gear.",
  "Rune cleave": "+1 hit damage per 3 Ward before zone scaling and Aegis.",
  "Ember sweep": "+1 hit damage and another +1 per 2 Fire Damage.",
  "Piercing shot": "+1 hit damage per 2 Critical Strike Rating, even on normal hits.",
  "Flame volley": "+1 hit damage and another +1 per 2 Fire Damage.",
  "Twin strike": "+1 hit damage per 15% Attack and Cast Speed on gear.",
  "Shadow step": "+1 hit damage and another +1 per 3 Dodge Rating.",
  "Storm palm": "+1 hit damage per 3 Intelligence on gear.",
  "Sun wheel": "+1 hit damage and another +1 per 3 Dexterity on gear.",
};
const purpose: Record<Link,string> = {
  Aegis:"Defense · Ward", Bulwark:"Defense · Life", Mending:"Recovery · Life",
  Surety:"Accuracy · Damage", Keen:"Critical strikes", Drive:"Damage · Strength",
  Cinders:"Fire · Burn", Rend:"Physical · Bleeding", Rime:"Cold · Chill", Sunder:"Damage · Plating", Depth:"Damage · Mana", Tempo:"Speed",
};
const percent = (x:number) => Math.round(x * 100) + "%";
const metric = (key:string, value:string|number) =>
  `<div><small>${key}</small><b>${value}</b></div>`;
const mark = (kind:string) => `<span class="socket ${kind}" aria-hidden="true"></span>`;

export function details(h:Hero, starting = false) {
  const skill = h.skill, v = profile(h)!, info = description(skill,h.links[0]);
  const {toxin,burns} = ailments(h), splash = splashRules[skill];
  const range = reach(skill);
  const tags = [
    range === 27 ? "Close range" : range === 43 ? "Medium range" : "Long range",
    projectile(skill) ? "Projectile" : range === 27 ? "Melee" : "",
    splash ? splash.single ? "Two targets" : "Area" : skill === "Piercing shot" ? "Piercing" : "Single target",
    toxin ? "Poison" : burns ? "Burn" : "",
    skill === "Shield bash" ? "Stagger" : "",
    ["Sun wheel","Spirit call"].includes(skill) ? "Healing" : "",
  ].filter(Boolean);
  const rules:string[] = [];
  if (splash) {
    const target = splash.single ? "One additional enemy" : "Each other enemy";
    rules.push(`${target} within ${splash.radius} units takes ${percent(splash.ratio)} of the hit${v.armed ? " (" + Math.max(1,Math.round(v.attack*splash.ratio)) + " on a normal hit)" : ""}.`);
  }
  if (skill === "Piercing shot")
    rules.push(`Retains ${percent(pierceRatio)} damage after each target.${v.armed ? " Normal hits deal " + [0,1,2].map(n=>Math.max(1,Math.round(v.attack*pierceRatio**n))).join(" → ") + "." : ""}`);
  if (burns || toxin)
    rules.push(`${toxin ? "Poison" : "Burn"} deals 8% of the hit per pulse${v.armed ? " (" + pulseDamage(v.attack) + " normal, " + pulseDamage(v.attack*2) + " critical)" : ""}. An isolated hit pulses at 0.5s, 1.5s and 2.5s. ${toxin ? "Poison stacks up to three times." : "Only the strongest burn applies."}`);
  const supportCard = (link:Link) => {
    const changes = v.armed ? supportChanges(h, link) : [];
    const cap = link === "Keen" && v.critRaw > .8 ? "Critical chance capped at 80%." :
      link === "Surety" && v.accuracyRaw >= 1.05 ? "Gear already provides 100% accuracy." : "";
    return `<article class="link-card">
      <h3>${mark("support")}${link} <small>Support</small></h3>
      <div class="link-tags">${purpose[link]} · ${skill}</div>
      <p>${description(skill, link).effect}</p>
      ${v.armed ? `<div class="link-diff"><small>Without → with ${link}</small>
        ${changes.map(([key,a,b])=>`<div class="change"><span>${key}</span>${a} → <b>${b}</b></div>`).join("") || "<small>No change to current values.</small>"}
        ${cap ? "<small>" + cap + "</small>" : ""}</div>` : ""}
      <details><summary>Compatible skills</summary><p>${skillNames.filter(k=>skills[k].options.some(s=>s===link)).join(" · ")}</p></details>
    </article>`;
  };
  const training = classes[info.job].hands.length === 1 ? Math.floor(h.level*.48+Math.max(0,h.level-9)*.9) : 0;
  const damageLinks = h.links.filter(s => ["Drive","Depth","Cinders"].includes(s));
  const other = skills[skill].options.filter(s=>!h.links.includes(s));
  return `<section class="guide ability-guide">
    <article class="skill-card">
      <h3>${mark("active-skill")}${skill} <small>Skill</small></h3>
      <div class="link-tags">${tags.join(" · ")}</div>
      <p>${techniques[skill].text}</p>
      ${v.armed ? `<div class="skill-metrics">
        ${metric("Normal hit",v.attack)}${metric("Critical hit",v.attack*2)}${metric("Direct DPS",v.dps.toFixed(1))}
        ${metric("Uses / s",(10/v.interval).toFixed(2))}${metric("Accuracy",percent(v.accuracy))}${metric("Crit chance",percent(v.crit))}
      </div>` : `<p class="missing-kit">Equip ${info.weapon} to activate this skill.</p>`}
      ${rules.map(rule=>`<p class="skill-rule">${rule}</p>`).join("")}
      <div class="skill-kit"><b>${info.job} · ${starting ? "Starting kit" : "Equipment"}</b>
      <p>${info.weapon} · ${classArmor[info.job]} armor</p>
      <p>Scales with ${info.primary} on gear.</p>
      <p class="skill-rule">${specialty[skill]}</p></div>
      <details><summary>Damage and timing</summary>
        <p>Reach · ${range} units${v.armed ? " · " + (v.interval/10).toFixed(3) + "s between attempts" : ""}</p>
        <p>Uses count attempts per second while in range. Direct DPS averages misses and double-damage critical hits against one target. It excludes travel, extra targets, ripostes and damage over time.</p>
        <p>Each Critical Strike Rating adds 2 percentage points to critical chance (80% cap) and 1 to accuracy (100% cap).</p>
        <p>Each Fire Damage on gear adds ${((["Ash arc","Coal storm"].includes(skill) ? 2 : 1) + Number(h.links.includes("Cinders")))} base damage${h.links.includes("Cinders") ? " including Cinders" : ""}, before any separate skill bonus.</p>
        ${damageLinks.length > 1 ? "<p>" + damageLinks.join(" and ") + " together add " + damageLinks.length*18 + "% hit damage.</p>" : ""}
        ${skillScale(skill, h.level) !== 1 ? "<p>Skill scaling · ×" + skillScale(skill, h.level).toFixed(2) + (skillScale(skill,h.level)<1 ? " on growth above 10 base damage. Fire adds at least one damage per point.</p>" : " hit damage at level " + h.level + ", settling at level 15.</p>") : ""}
        ${training ? "<p>Two-handed training · +" + training + " hit damage</p>" : ""}
        ${h.training ? `<p>Reinforced lining · +${v.lining} life${v.edge ? " · Honed edge +" + v.edge + " damage" : ""}</p>` : ""}
      </details>
    </article>
    ${h.links.map(supportCard).join("")}
    <details class="other-links"><summary>Other compatible supports · ${other.length}</summary>
      <small>Links are fixed at recruitment. These can appear on future recruits.</small>
      ${other.map(s=>`<p><b>${s}</b> · ${description(skill,s).effect}</p>`).join("")}
    </details>
  </section>`;
}
