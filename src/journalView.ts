import { earned, type Journal } from "./journal.ts";
import { pages, sections, makes, type Page } from "./pages.ts";
import type { Piece } from "./run.ts";
import { relics, uniqueText } from "./loot.ts";
const button = (action: string, label: string, style = "") =>
  `<button class="${style}" data-act="${action}">${label}</button>`;
const meter = (n: number, total: number) =>
  `<i class="gauge"><i style="width:${(n / total) * 100}%"></i></i>`;
export const unread = (j: Journal) =>
  pages.filter((p) => earned(j, p) && !j.read.includes(p.id));
export function badge(j: Journal) {
  const n = unread(j).length;
  return "Journal" + (n ? " <b>" + n + "</b>" : "");
}
export function journalView(j: Journal, section?: number, entry?: number) {
  const open = (p: Page) => earned(j, p);
  const all = pages.filter(open);
  const fresh = unread(j).sort((a, b) => j.dates[b.id] - j.dates[a.id]);
  const date = (p: Page) =>
    j.dates[p.id]
      ? new Date(j.dates[p.id]).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "Earlier records";
  const home = button("journal", "‹ Contents", "back");
  const index = button(
    "leaves " + section,
    "‹ " + (section === 8 ? "Unread" : sections[section!]),
    "back",
  );
  const book = (s: string) =>
    '<section class="codex"><button class="shut" data-act="close" aria-label="Close journal">×</button>' +
    s +
    "</section>";
  const p = pages[entry!];
  if (p && open(p)) {
    const next = fresh.find((q) => q !== p);
    return book(
      index +
        `<article><div class="rubric">${sections[p.section]} · ${date(p)}</div>
  <h2>${p.title}</h2><div class="ornament">◆</div><p>${p.body}</p>
  <footer>✓ ${p.task}</footer></article>` +
        (next
          ? button("leaf 8 " + pages.indexOf(next), "Next unread ›", "primary")
          : "") +
        home,
    );
  }
  if (section !== undefined) {
    const list =
      section === 8 ? fresh : pages.filter((q) => q.section === section);
    return book(
      home +
        "<h2>" +
        (section === 8 ? "Unread pages" : sections[section]) +
        "</h2>" +
        (list.length
          ? list
              .slice()
              .sort(
                (a, b) =>
                  Number(fresh.includes(b)) - Number(fresh.includes(a)) ||
                  Number(open(b)) - Number(open(a)),
              )
              .map((q) => {
                const done = open(q),
                  n = Math.min(j.counts[q.key] ?? 0, q.goal),
                  hidden =
                    q.section >= 5 ||
                    q.key.startsWith("relic") ||
                    (q.key === "road" && q.goal >= (j.counts.road ?? 0) + 10);
                if (done)
                  return button(
                    "leaf " + section + " " + pages.indexOf(q),
                    `<b>${fresh.includes(q) ? "◆ " : ""}${q.title}</b><small>${date(q)} · ${q.task}</small>`,
                    "leaf",
                  );
                return hidden
                  ? '<div class="sealed">◇ &nbsp; Sealed page</div>'
                  : `<div class="sealed">${q.task}${q.goal > 1 ? " · " + n + "/" + q.goal + meter(n, q.goal) : ""}</div>`;
              })
              .join("")
          : "<p>All caught up.</p>") +
        home,
    );
  }
  const c = j.counts;
  return book(`<div class="rubric">Imperial Collegium · Field copy</div><h2>Artificer’s Journal</h2>
 <small>${all.length} of ${pages.length} pages · ${Math.round((all.length / pages.length) * 100)}%</small>${meter(all.length, pages.length)}
 ${fresh.length ? button("leaves 8", "Unread pages · " + fresh.length + " ›", "primary") : ""}
 ${sections
   .map((s, i) => {
     const list = pages.filter((q) => q.section === i),
       n = list.filter(open).length;
     return button(
       "leaves " + i,
       `<span>${list.some((q) => fresh.includes(q)) ? "◆ " : ""}${s}</span><small>${n} / ${list.length}</small>${meter(n, list.length)}`,
       "chapter",
     );
   })
   .join("")}
 <h3>Workshop records</h3>
 ${[
   ["hired", "Champions"],
   ["dead", "Fallen"],
   ["retired", "Retired"],
   ["kills", "Enemies slain"],
   ["clears", "Safe returns"],
   ["craft", "Crafts"],
   ["found", "Items recovered"],
   ["spent", "Research gold"],
 ]
   .map(
     ([key, label]) =>
       '<div class="records">' +
       label +
       "<b>" +
       (c[key] ?? 0).toLocaleString() +
       "</b></div>",
   )
   .join("")}
 ${j.inherited ? "<small>Earlier records credit known milestones. Unrecorded activity counts from M19.1 onward.</small>" : ""}
 ${button("intro 0", "Read the prologue")}`);
}
const intro = [
  [
    "The Empire",
    "For three hundred years the Empire has offered the condemned a singular mercy. Passage beyond the eastern sea. A second chance, they call it.",
  ],
  [
    "The condemned",
    "The man beside me killed his brother. The woman across from us printed a speech. The clerk who sentenced her sits two benches aft. He kept a copy.",
  ],
  [
    "The petition",
    "I spent six years persuading the Collegium to send me here. The Ministry arranged my conviction in an afternoon. When I return with the secret of Attunement, the Empire shall have its Academy. I shall have the Chair.",
  ],
  [
    "The landing",
    "I must reach the Shattered Citadel and learn why the relics of this land bind themselves to those who find them. Tomorrow I shall hang a sign offering repairs. The Empire sends me volunteers with every tide.",
  ],
];
export function prologue(i: number) {
  const [title, body] = intro[i];
  return `<section class="codex"><article><div class="rubric">Passage east · ${i + 1} / 4</div><h2>${title}</h2><div class="ornament">◆</div><p>${body}</p></article>
 ${button(i === 3 ? "close" : "intro " + (i + 1), i === 3 ? "To the workshop" : "Continue ›", "primary")}</section>`;
}
const histories = [
  [
    "Infantry captain",
    "Dereliction of duty",
    "Refused to fire on a bread queue.",
    "I want my company to know I lived.",
  ],
  [
    "Forester",
    "Theft of Imperial property",
    "Took a stag from the royal wood in winter.",
    "My children ate for a week. I’d do it again.",
  ],
  [
    "Lecturer",
    "Heresy",
    "Published a chart contradicting the temple calendar.",
    "I intend to see if the stars obey the decree out here.",
  ],
  [
    "Dockworker",
    "Murder",
    "Killed three men over a gambling debt.",
    "I’ll take my share in coin. They ought to have paid me.",
  ],
  [
    "Printer",
    "Sedition",
    "Printed the names of soldiers missing from the official roll.",
    "Give me paper and I’ll keep the names here, too.",
  ],
  [
    "Midwife",
    "Unlicensed healing",
    "Delivered an outlaw’s daughter during a siege.",
    "I need enough silver to open a little ward.",
  ],
  [
    "Tax clerk",
    "Forgery",
    "Invented eighty dead taxpayers and pocketed their pensions.",
    "A small house, a warm fire, and somebody else to keep the books.",
  ],
  [
    "Bell keeper",
    "Incitement",
    "Rang the harbour bell when the press gangs arrived.",
    "I’m looking for my sister. She came on the spring ship.",
  ],
  [
    "Stonecutter",
    "Defacement",
    "Cut the price of wheat into a statue of the Emperor.",
    "I want a stretch of land where I can grow my own.",
  ],
  [
    "Gaoler",
    "Abuse of office",
    "Sold prisoners their own blankets.",
    "I hear there’s an empty post at the gate.",
  ],
  [
    "Cartographer",
    "Espionage",
    "Marked the prison islands on a chart of fishing grounds.",
    "There’s a way home. I mean to put it on paper.",
  ],
  [
    "Apothecary",
    "Poisoning",
    "Sold a widow the means to become one.",
    "Keep me supplied with glass and I can earn a living anywhere.",
  ],
];
/** Who a recruit was before the crossing. The same name, skill and draft always agree. */
export function exile(name: string, skill: string, draft: number) {
  let seed = draft;
  for (const letter of name + skill)
    seed = Math.imul(seed ^ letter.charCodeAt(0), 16777619) >>> 0;
  const [job, charge, truth, quote] = histories[seed % histories.length];
  return { age: 23 + ((seed >>> 9) % 37), job, charge, truth, quote };
}
export function dossier(name: string, skill: string, draft: number) {
  const { age, job, charge, truth, quote } = exile(name, skill, draft);
  return `<div class="dossier"><small>Age ${age} · ${job} · ${charge}</small>${truth}<div class="aside">“${quote}”</div></div>`;
}
export function flavor(it: Piece) {
  if (it.unique && uniqueText(it.unique))
    return it.unique === "Packbreaker"
      ? "The buckle carries eleven notches. The twelfth was cut by someone in a hurry."
      : "A chip of the first cairn, set in glass. It hums when stone is near.";
  if (it.unique)
    return (
      pages.find((p) => p.key === "relic" + relics.indexOf(it.unique!))?.body ??
      ""
    );
  if (it.make !== undefined) return makes[it.make];
  return it.starter
    ? "The quartermaster has scratched out the name of the previous owner."
    : "I can tell when the finder is near by the light under my thumb.";
}
