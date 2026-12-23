import test from "node:test";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { scenes, round } from "../src/music.ts";
const pieces = ["passage", "hearth", "road", "den", "mane", "fallen", "triumph"];

test("every piece is on disk and small enough for a phone connection", () => {
  let total = 0;
  for (const p of pieces) total += statSync(new URL(`../src/audio/${p}.m4a`, import.meta.url)).size;
  assert.ok(total < 4.5e6, total);
  assert.ok(Math.abs(round - 50.526) < 0.001);
});
test("scenes only call for known pieces and prepare what can follow", () => {
  for (const [name, { mix, next }] of Object.entries(scenes)) {
    for (const p of [...Object.keys(mix), ...next]) assert.ok(pieces.includes(p), `${name}: ${p}`);
  }
  // A fight can end in death at any time, and the farewell must be ready.
  for (const s of ["road", "elite", "boss", "frenzy"]) assert.ok(scenes[s].next.includes("fallen"), s);
  for (const s of ["boss", "frenzy"]) assert.ok(scenes[s].next.includes("triumph"), s);
  assert.ok(scenes.approach.next.includes("den") && scenes.boss.next.includes("mane"));
});
