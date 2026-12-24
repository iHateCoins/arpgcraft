import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { orbs, accepts, rarity } from "../src/orbs.ts";
// The workbench sorts glyphs into lanes. The lanes must agree with the rules of the forge.
test("each glyph sits in the lane of the gear it works on", () => {
  const source = readFileSync(new URL("../src/expedition.ts", import.meta.url), "utf8");
  const lanes = Object.fromEntries([...source.matchAll(/kind: "(\w+)", ids: \[([^\]]+)\]/g)].map((m) => [m[1], m[2].match(/\w+/g)]));
  const mod = (stat) => ({ stat, tier: 10, value: 1 });
  const gear = {
    Normal: { base: "Greathelm", level: 30, mods: [] },
    Magic: { base: "Greathelm", level: 30, mods: [mod("Life")] },
    Rare: { base: "Greathelm", level: 30, rare: true, mods: [mod("Life"), mod("Guard"), mod("FireRes"), mod("Might")] },
  };
  for (const [kind, it] of Object.entries(gear)) assert.equal(rarity(it), kind);
  const placed = [...Object.values(lanes).flat(), "polish"].sort();
  assert.deepEqual(placed, orbs.map((o) => o.id).sort());
  for (const o of orbs)
    for (const [kind, it] of Object.entries(gear))
      assert.equal(accepts(it, o), o.id === "polish" ? kind !== "Normal" : lanes[kind].includes(o.id), `${o.id} on ${kind}`);
});
