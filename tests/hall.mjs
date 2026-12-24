import test from "node:test";
import assert from "node:assert/strict";
import { remembered, furthest, niches, memorialPage, hallPage } from "../src/hallView.ts";

const report = (name, zone, more = {}) => ({ name, zone, dead: true, items: ["Worn Boots"], gold: 3, glyphs: [], elapsed: 142, kills: 4, dealt: 958, taken: 171, ...more });
const wall = (w) => ({ hall: [], victories: [], graduates: [], ...w });

test("victors come first, newest first, and old saves keep nameless ones", () => {
  const legend = { name: "Iona", skill: "Piercing shot", links: ["Keen"], tier: 1, snapshot: { gear: [] } };
  const all = remembered(wall({ victories: ["Eira", "Kael", "Iona"], legends: [legend], hall: [report("Fen", 4), report("Runa", 2)] }));
  assert.deepEqual(all.map((r) => r.name), ["Iona", "Kael", "Eira", "Fen", "Runa"]);
  assert.deepEqual(all.map((r) => r.victor), [true, true, true, false, false]);
});
test("the furthest run counts difficulty first and needs a rival", () => {
  const one = remembered(wall({ hall: [report("Fen", 4)] }));
  assert.equal(furthest(one), undefined);
  const two = remembered(wall({ hall: [report("Fen", 40), report("Runa", 2, { tier: 1 })] }));
  assert.equal(furthest(two).name, "Runa");
});
test("a bare niche always waits", () => {
  assert.deepEqual([0, 1, 8, 9, 11, 12].map(niches), [9, 9, 9, 12, 12, 15]);
});
test("the oldest records still draw, without the lines they lack", () => {
  const w = wall({ victories: ["Eira"], graduates: ["Taran"], hall: [report("Fen", 4)] });
  for (const page of [hallPage(w), memorialPage(w, 0).page, memorialPage(w, 1).page]) assert.doesNotMatch(page, /undefined|NaN|null/);
  assert.doesNotMatch(memorialPage(w, 1).page, /epitaph|Gold lost/);
  assert.match(memorialPage(w, 1).page, /Worn Boots/);
});
