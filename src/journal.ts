import type { Workshop, Piece, Fight } from "./run.ts";
import { nodes } from "./tree.ts";
import { relics } from "./loot.ts";
import { zones } from "./campaign.ts";
import { skills } from "./characters.ts";
import { bestTier } from "./items.ts";
import { pages, type Page } from "./pages.ts";

type Counts = Record<string, number>;
export type Journal = {
  counts: Counts;
  dates: Counts;
  read: string[];
  rolls: Counts;
  intro: boolean;
  inherited: boolean;
};
export const emptyJournal = (): Journal => ({
  counts: { orders: 1 },
  dates: {},
  read: [],
  rolls: {},
  intro: false,
  inherited: false,
});
export const earned = (j: Journal, p: Page) => (j.counts[p.key] ?? 0) >= p.goal;
export function stamp(j: Journal, now: number) {
  for (const p of pages) if (earned(j, p)) j.dates[p.id] ??= now;
}
export function count(w: Workshop, k: string, n = 1) {
  const c = w.journal.counts;
  c[k] = (c[k] ?? 0) + n;
}
function high(w: Workshop, k: string, n: number) {
  const c = w.journal.counts;
  c[k] = Math.max(c[k] ?? 0, n);
}
export function study(w: Workshop, it: Piece, reroll: boolean) {
  count(w, "craft");
  if (it.rare) count(w, "rareCraft");
  if (it.mods.length === 6) count(w, "six");
  if (it.mods.length >= 4 && it.mods.every((m) => m.tier === bestTier(it)))
    count(w, "perfect");
  if (reroll) {
    const r = w.journal.rolls;
    high(w, "rerolls", (r[it.id] = (r[it.id] ?? 0) + 1));
  }
}
export function salvage(w: Workshop, glyph: number) {
  count(w, "broken");
  if (glyph >= 0) {
    count(w, "rescued");
    w.journal.counts.streak = 0;
  } else {
    count(w, "streak");
    high(w, "dry", w.journal.counts.streak);
  }
}
function progress(w: Workshop, n: number) {
  high(w, "road", n);
  high(w, "letter", Math.floor(n / 10));
}
export function observe(w: Workshop, f: Fight, dead: boolean, hp: number) {
  count(w, "kills", f.kills);
  if (dead) {
    count(w, "dead");
    count(w, "lost", w.gold);
    return;
  }
  progress(w, w.zone + 1);
  count(w, "clears");
  if (w.tier && !w.zone) count(w, "plus" + (w.tier - 1));
  if (zones[w.zone].boss) {
    count(w, "boss");
    if (!f.taken) count(w, "unhurt");
    if (f.hp * 100 < hp) count(w, "close");
  }
  count(w, "found", f.items.length);
  count(w, "glyph", f.glyphs.length);
  for (const it of f.items) {
    if (it.unique) count(w, "relic" + relics.indexOf(it.unique));
    if (it.rare) count(w, "rare");
    if (it.make !== undefined) count(w, "make" + it.make);
  }
}
// Save identifiers only. All displayed prose comes from the local catalogue.
const keys = new Set([...pages.map((p) => p.key), "streak"]);
const ids = new Set(pages.map((p) => p.id));
export function restoreJournal(w: Workshop) {
  if (w.journal === undefined) {
    const j = (w.journal = emptyJournal());
    j.intro = j.inherited = true;
    const c = j.counts;
    c.dead = w.hall.length;
    c.retired = w.victories.length;
    c.hired = c.dead + c.retired + w.graduates.length + Number(!!w.hero);
    c.spent = nodes.reduce(
      (sum, n) => sum + (w.tree.owned.includes(n[0]) ? n[3] : 0),
      0,
    );
    progress(w, c.retired ? 60 : w.zone);
    for (const r of [
      ...w.hall,
      ...(w.legends ?? []),
      ...(w.hero ? [w.hero] : []),
    ]) {
      if (r.skill) count(w, "hire" + skills[r.skill].role);
      if ("zone" in r) {
        progress(w, r.zone);
        count(w, "lost", r.lostGold ?? 0);
      }
    }
    stamp(j, 0);
    return;
  }
  const j = w.journal;
  const valid = (o: Counts, accept: (k: string, v: number) => boolean) =>
    o &&
    typeof o === "object" &&
    !Array.isArray(o) &&
    Object.entries(o).every(
      ([k, v]) => Number.isSafeInteger(v) && v >= 0 && accept(k, v),
    );
  if (
    !j ||
    typeof j.intro !== "boolean" ||
    typeof j.inherited !== "boolean" ||
    !valid(j.counts, (k) => keys.has(k)) ||
    !valid(j.dates, (k, v) => ids.has(k) && v < 8640000000000000) ||
    !valid(j.rolls, (k) => /^[0-9]+$/.test(k) && Number(k) <= w.serial) ||
    !Array.isArray(j.read) ||
    j.read.length > pages.length ||
    !j.read.every((k) => ids.has(k))
  )
    throw Error("Invalid journal");
}
