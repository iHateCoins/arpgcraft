import test from "node:test";
import assert from "node:assert/strict";
import { equipmentIcon, finerCell, look, skillIcon, supportIcon, supportOrder } from "../src/art.ts";
import { bases, catalogue, armorStyle, innates } from "../src/items.ts";
import { skillNames, supports } from "../src/characters.ts";

test("every skill and support has its own picture", () => {
  assert.equal(new Set(skillNames.map(skillIcon)).size, 14);
  assert.deepEqual([...supportOrder].sort(), [...(Array.isArray(supports) ? supports : Object.keys(supports))].sort());
  assert.equal(new Set(supportOrder.map(supportIcon)).size, supportOrder.length);
});
test("every base has a finer picture that matches its slot and style", () => {
  const seen = new Map();
  for (const base of bases) {
    const cell = finerCell(base);
    assert.ok(cell >= 0 && cell < 37, base);
    const kind = catalogue[base].slot + (armorStyle[base] ?? "") + (innates[base] ? base : "");
    assert.equal(seen.get(cell) ?? kind, kind, base);
    seen.set(cell, kind);
  }
  assert.equal(seen.size, 37);
});
test("gear changes look at grades III and V, and old finds keep theirs", () => {
  const at = (level, make = 0) => look({ base: "Greathelm", level, make });
  assert.deepEqual([4, 21, 22, 41, 42, 60].map((n) => at(n)), ["", "", "veteran", "veteran", "royal", "royal"]);
  assert.equal(look({ base: "Greathelm", level: 50 }), "");
  assert.match(equipmentIcon({ base: "Greathelm", level: 50, make: 0 }), /royal/);
});
