import test from "node:test";
import assert from "node:assert/strict";
import { creatureArt, place, swing } from "../src/side.ts";
test("a swing coils back, reaches full stretch and returns to rest", () => {
  assert.ok(swing(1, -1, 400, 40).dx < 0 && swing(1, -1, 400, 40).lean < 0);
  assert.ok(swing(0, 100, 400, 40).dx > 38);
  assert.ok(Math.abs(swing(0, 399, 400, 40).dx) < 1);
  assert.deepEqual(swing(0, 400, 400, 40), swing(0, -1, 400, 40));
});
test("every rank fits on the stage at its fighting distance and arrives from outside it", () => {
  for (const pack of [1, 2, 3])
    for (let rank = 0; rank < pack; rank++) {
      const home = place(pack, rank, 16 + rank * 13),
        far = place(pack, rank, 48 + rank * 18);
      assert.equal(home.away, 0);
      assert.ok(home.x > 0.5 && home.x < 0.92);
      assert.ok(far.x > 1);
    }
});
test("each region shows its own four creatures, with the warg and Alpha in the Borderlands", () => {
  const shown = new Set();
  for (let region = 0; region < 6; region++) for (const i of [0, 4, 6, 9]) shown.add(creatureArt(region, i));
  assert.equal(shown.size, 6 * 4);
  assert.equal(creatureArt(0, 6), 16);
  assert.equal(creatureArt(0, 4), 30);
});
