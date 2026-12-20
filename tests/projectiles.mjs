import test from "node:test";
import assert from "node:assert/strict";
import { renderShots } from "../src/projectiles.ts";

test("overlapping shots keep separate visuals and never rewind the leading arrow", () => {
  const children = new Set();
  const layer = {
    ownerDocument: {
      createElement: () => ({
        style: {},
        remove() {
          children.delete(this);
        },
      }),
    },
    append: (el) => children.add(el),
  };
  const first = { x: 70 },
    next = { x: 14 };
  renderShots(layer, [first]);
  const [leading] = children;
  first.x = 84;
  renderShots(layer, [first, next]);
  const [a, b] = children;
  assert.equal(leading, a);
  assert.ok(parseFloat(a.style.left) > parseFloat(b.style.left));
  next.x = 28;
  renderShots(layer, [next]);
  assert.deepEqual([...children], [b]);
  assert.equal(a.style.left, "83.8%");
  assert.ok(Math.abs(parseFloat(b.style.left) - 44.6) < 0.001);
  renderShots(layer, []);
  assert.equal(children.size, 0);
});
