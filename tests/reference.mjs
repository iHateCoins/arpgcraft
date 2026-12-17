import { test } from "node:test";
import assert from "node:assert/strict";
import { week, summarize, quantile } from "../tools/reference.mjs";
import data from "../reference/weights.json" with { type: "json" };
const csv = [
  "League;Date;Get;Pay;Value;Confidence",
  ...[21, 22, 23, 24, 25, 26, 27, 28, 29].map(
    (i) =>
      "Test;2024-01-" +
      i +
      ";Divine Orb;Chaos Orb;" +
      (i === 21 || i === 29 ? 999 : i) +
      ";High",
  ),
  "Test;2024-01-23;Chaos Orb;Divine Orb;0.001;High",
  "Test;2024-01-24;Divine Orb;Chaos Orb;12;Low",
  "Test;2024-01-24;Divine Orb;Chaos Orb;0;Medium",
].join("\n");
test("inclusive days 22 to 28, direct quotes, confidence and missing days", () => {
  const w = week(csv, "Test", "2024-01-01");
  assert.equal(w.rejected, 2);
  assert.equal(w.series["Divine Orb"].median, 25);
  assert.equal(w.series["Exalted Orb"].missing.length, 7);
  assert.equal(summarize({ w })["Divine Orb"].weight, null);
  assert.equal(quantile([5, 2, 1, 4], 0.25), 1.75);
  assert.throws(() => week(csv, "Hardcore Test", "2024-01-01"));
});
test("day and league get one vote each, even with duplicate quotes", () => {
  const w = week(
    csv +
      "\n" +
      Array(20).fill("Test;2024-01-22;Divine Orb;Chaos Orb;22;High").join("\n"),
    "Test",
    "2024-01-01",
  );
  const other = structuredClone(w);
  other.series["Divine Orb"].median = 75;
  assert.equal(
    summarize([w, w, w, other, other, other])["Divine Orb"].weight,
    0.02,
  );
});
test("published calibration has positive weights and eight league medians", () => {
  assert.equal(Object.keys(data).length, 25);
  for (const [name, row] of Object.entries(data)) {
    if (name === "Chaos Orb") continue;
    assert.equal(row.leagues, 8);
    assert.ok(row.q1 <= row.median && row.median <= row.q3);
    assert.ok(Math.abs(row.weight * row.median - 1) < 1e-6);
  }
});
