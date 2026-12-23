import test from "node:test";
import assert from "node:assert/strict";
import { moves, rigs, triumph, act, rest } from "../src/moves.ts";
import { skillNames, classes } from "../src/characters.ts";
import { places } from "../src/atlas.ts";

test("every skill and class has its own choreography", () => {
  assert.deepEqual(Object.keys(moves).sort(), [...skillNames].sort());
  for (const kind of Object.keys(classes)) assert.ok(rigs[kind] && triumph[kind], kind);
  const poses = Object.values(moves).flat().map((m) => JSON.stringify([m.ready, m.hit]));
  assert.equal(new Set(poses).size, poses.length);
});
test("a blow lands at full stretch and flows back to rest", () => {
  for (const [skill, kit] of Object.entries(moves))
    for (const m of kit) {
      assert.deepEqual(act(m, m, 0, 90, 300), m.hit, skill);
      assert.deepEqual(act(m, m, 0, 300, 300), act(m, m, 0, -1, 300), skill);
      assert.ok(Math.abs(act(m, m, 0, 299, 300).x - rest.x) < 0.5, skill);
    }
});
test("each region's stops sit inside its window and never overlap", () => {
  assert.equal(places.length, 6);
  for (const { at, stops } of places) {
    assert.equal(stops.length, 6);
    stops.forEach(([x, y], i) => {
      assert.ok(x > at[0] + 12 && x < at[0] + 308 && y > at[1] + 25 && y < at[1] + 278, `${x},${y}`);
      stops.slice(0, i).forEach((p) => assert.ok(Math.hypot(p[0] - x, p[1] - y) > 38, `${x},${y}`));
    });
  }
});
