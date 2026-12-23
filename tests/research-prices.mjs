import test from "node:test";
import assert from "node:assert/strict";
import { startRun, recruit, invest } from "../src/run.ts";
import { nodes } from "../src/tree.ts";
import { treePage, charts } from "../src/treeView.ts";

function workshop() {
  const w = startRun(42);
  recruit(w, 0);
  w.gold = 100000;
  return w;
}
// The star on the chart, and the panel that explains the chosen star.
function read(w, branch, id) {
  const html = treePage(w, branch, id);
  const star = html.split(`data-act="node ${id}"`)[1];
  assert.ok(star, id);
  return { star: star.split("</button>")[0], panel: html.split('<section class="plate')[1] };
}
const price = (n) => new RegExp(`<span class="coin"><i[^>]*></i><span>${n}</span></span>`);
test("Item Quantity rank two costs 98 gold, leaving a 29 gold shortfall at 69", () => {
  const w = workshop();
  assert.ok(invest(w, "scout"));
  assert.ok(invest(w, "quantity1"));
  w.gold = 69;
  const { star, panel } = read(w, 4, "quantity2");
  assert.match(star, /Item Quantity, 1 of 5, 98 gold/);
  assert.match(star, price(98));
  assert.match(panel, /Rank 1 of 5/);
  assert.match(panel, /Need 29 more gold/);
  assert.match(panel, price(98));
  assert.doesNotMatch(panel, /invest/);
  assert.equal(invest(w, "quantity2"), false);
  assert.equal(w.gold, 69);
});
test("every research card matches its confirmation and the amount spent", () => {
  for (const [id, branch, , amount, parent] of nodes) {
    const w = workshop();
    function unlock(key) {
      if (!key) return;
      unlock(nodes.find(n => n[0] === key)[4]);
      assert.ok(invest(w, key), key);
    }
    unlock(parent);
    w.gold = amount;
    const { star, panel } = read(w, branch, id);
    assert.match(star, price(amount), id);
    assert.ok(panel.includes(`data-act="invest ${id}"`), id);
    assert.match(panel, price(amount), id);
    assert.ok(invest(w, id), id);
    assert.equal(w.gold, 0, id);
  }
});
test("every upgrade has one star, clear of its neighbours and inside the chart", () => {
  assert.deepEqual(charts.flatMap((c) => c.flatMap((s) => s.chain)).sort(), nodes.map((n) => n[0]).sort());
  for (const stars of charts)
    stars.forEach((s, i) => {
      assert.ok(s.at[0] >= 48 && s.at[0] <= 312, s.name);
      for (const o of stars.slice(0, i)) {
        const dx = Math.abs(o.at[0] - s.at[0]), dy = Math.abs(o.at[1] - s.at[1]);
        assert.ok(dx > 92 || dy > 104, `${o.name} / ${s.name}`);
      }
    });
});
