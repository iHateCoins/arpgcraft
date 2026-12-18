import { retrieve } from "../src/stash.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { start, advance, act } from "../src/game.ts";
import { pack, unpack, decode } from "../src/backup.ts";

test("M7.3 migration and portable backups preserve gear and deterministic offline replay", () => {
  const w = start(0, 444);
  for (const action of [
    "buy",
    "exchange",
    "use",
    "sell",
    "buy",
    "exchange",
    "use",
  ]) {
    act(w, action);
    if (action === "buy") retrieve(w, 0, w.stash[0].items[0].book.id);
  }
  act(w, "list", 999);
  advance(w, 300000);
  const copy = unpack(pack(decode(JSON.stringify(w))));
  assert.deepEqual(copy, JSON.parse(JSON.stringify(w)));
  advance(copy, 86400000);
  advance(w, 86400000);
  assert.equal(JSON.stringify(copy), JSON.stringify(w));
});
test("reject damaged, unknown or unsafe backups before replacing the active town", () => {
  const w = start(0, 1);
  const file = pack(w);
  assert.throws(() => unpack(file.slice(0, -1)));
  assert.throws(() =>
    unpack(file.replace("last-artificer/1", "last-artificer/2")),
  );
  assert.throws(() => unpack(file.replace("Cleave", "Cleaved")));
  w.buyers[0].name = "<img src=x>";
  assert.throws(() => unpack(pack(w)));
  w.buyers = [];
  assert.throws(() => unpack(pack(w)));
});
test("ledger beyond five million characters survives a portable round trip", () => {
  const w = start(0, 5);
  w.market.sales = Array.from(
    { length: 6000 },
    (_, i) => i + " · " + "x".repeat(900),
  );
  assert.deepEqual(unpack(pack(w)).market.sales, w.market.sales);
});
