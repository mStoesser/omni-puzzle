import { test } from "node:test";
import assert from "node:assert/strict";
import { pick, seeded, shuffled } from "./random.ts";

test("shuffled keeps every element and leaves the list alone", () => {
  const list = [1, 2, 3, 4, 5, 6, 7, 8];
  const out = shuffled(list, seeded(3));
  assert.deepEqual([...out].sort(), list);
  assert.notDeepEqual(out, list);
  assert.deepEqual(list, [1, 2, 3, 4, 5, 6, 7, 8]);
});

test("the same seed gives the same numbers, all in [0, 1)", () => {
  const [a, b] = [seeded(0), seeded(0)];
  for (let i = 0; i < 1000; i++) {
    const x = a();
    assert.equal(x, b());
    assert.ok(x >= 0 && x < 1);
  }
  assert.ok(["a", "b"].includes(pick(["a", "b"], a)));
});
