import test from "node:test";
import assert from "node:assert/strict";
import { outlook, sideOdds, sides } from "../src/outlook.ts";
import { orbs, accepts, applyOrb } from "../src/orbs.ts";
import { families } from "../src/items.ts";

let seed = 7;
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const orb = (id) => orbs.find((o) => o.id === id);
const plain = (base) => ({ base, level: 40, mods: [], spent: 0 });
const key = (m) => m.stat + m.tier;
const made = (base, ...ids) => ids.reduce((it, id) => applyOrb(it, orb(id), random), plain(base));

test("every preview holds true across thousands of real strikes", () => {
  const samples = ["Greathelm", "Cinder blade", "Garnet ring", "Astral robe"].flatMap((b) => [
    plain(b), made(b, "awaken"), made(b, "awaken", "add"), made(b, "awaken", "elevate"), made(b, "ignite"), made(b, "ignite", "remove"),
  ]);
  for (const it of samples)
    for (const o of orbs) {
      if (!accepts(it, o)) continue;
      const seen = outlook(it, o.id), fates = Object.fromEntries(sides.flatMap((s) => seen[s].filter((x) => x.mod).map((x) => [key(x.mod), x.fate])));
      for (let i = 0; i < 120; i++) {
        const after = applyOrb(it, o, random);
        for (const s of sides) {
          const mods = after.mods.filter((m) => families[m.stat].side === s);
          assert.ok(mods.length <= seen[s].length, `${o.id} overflows`);
          const fresh = mods.length - it.mods.filter((m) => families[m.stat].side === s).length;
          if (!["reroll", "reforge", "ignite", "remove"].includes(o.id)) assert.ok(fresh <= seen[s].filter((x) => x.fate === "new").length, o.id);
        }
        for (const m of it.mods) if (fates[key(m)] === "stay") assert.ok(after.mods.some((x) => key(x) === key(m) && x.value === m.value), `${o.id} kept`);
        for (const m of it.mods) if (fates[key(m)] === "reroll") assert.ok(after.mods.some((x) => key(x) === key(m)), `${o.id} tier`);
        if (o.id === "remove") assert.equal(after.mods.length, it.mods.length - 1);
      }
    }
});
test("the shown odds match what the forge does", () => {
  for (const [it, id, kind] of [[plain("Greathelm"), "awaken", "magic"], [made("Cinder blade", "awaken", "elevate"), "extend", "rare"], [made("Garnet ring", "awaken"), "elevate", "rare"]]) {
    const odds = sideOdds(it, kind), n = 6000;
    let prefix = 0;
    for (let i = 0; i < n; i++) {
      const after = applyOrb(it, orb(id), random);
      if (families[after.mods.at(-1).stat].side === "Prefix") prefix++;
    }
    assert.ok(Math.abs(prefix / n - odds.Prefix) < 0.03, `${id} ${prefix / n} ${odds.Prefix}`);
    assert.ok(Math.abs(odds.Prefix + odds.Suffix - 1) < 1e-9);
  }
});
