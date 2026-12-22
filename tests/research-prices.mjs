import test from "node:test";
import assert from "node:assert/strict";
import { startRun, recruit, invest } from "../src/run.ts";
import { nodes } from "../src/tree.ts";
import { treeView, nodeView } from "../src/treeView.ts";

function workshop() {
  const w = startRun(42);
  recruit(w, 0);
  w.gold = 100000;
  return w;
}
function card(w, branch, id) {
  const html = treeView(w, branch);
  const marker = 'data-act="node ' + id + '">';
  assert.ok(html.includes(marker), id);
  return html.split(marker)[1].split("</button>")[0];
}
test("Item Quantity rank two costs 98 gold, leaving a 29 gold shortfall at 69", () => {
  const w = workshop();
  assert.ok(invest(w, "scout"));
  assert.ok(invest(w, "quantity1"));
  w.gold = 69;
  assert.match(card(w, 4, "quantity2"), /Item Quantity · 1\/5.*◈ 98</);
  assert.match(nodeView(w, "quantity2"), /Need 29 more gold · ◈ 98/);
  assert.equal(invest(w, "quantity2"), false);
  assert.equal(w.gold, 69);
});
test("every research card matches its confirmation and the amount spent", () => {
  for (const [id, branch, , price, parent] of nodes) {
    const w = workshop();
    function unlock(key) {
      if (!key) return;
      unlock(nodes.find(n => n[0] === key)[4]);
      assert.ok(invest(w, key), key);
    }
    unlock(parent);
    w.gold = price;
    assert.ok(card(w, branch, id).includes("◈ " + price + "<"), id);
    assert.ok(nodeView(w, id).includes("Spend " + price + " gold"), id);
    assert.ok(invest(w, id), id);
    assert.equal(w.gold, 0, id);
  }
});
