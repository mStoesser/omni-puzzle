import { test } from "node:test";
import assert from "node:assert/strict";
import { gatesExamples } from "./examples.ts";
import { layout } from "./layout.ts";
import { applyMove, initState, isSolved } from "./logic.ts";
import { measure, solve } from "./solver.ts";

test("solve flips the fewest switches, from everywhere", () => {
  for (const { id, doc } of gatesExamples) {
    const count = 2 ** doc.data.switches;
    for (let i = 0; i < count; i++) {
      let state = { on: i.toString(2).padStart(doc.data.switches, "0") };
      const result = solve(doc.data, { maxNodes: 1 }, state);
      assert.ok(result.status === "solved");
      for (const move of result.moves) {
        assert.ok(!isSolved(doc.data, state), "not a move too many");
        state = applyMove(doc.data, state, move)!;
      }
      assert.ok(isSolved(doc.data, state), id);
    }
    assert.ok(solve(doc.data, { maxNodes: 1 }, initState(doc.data)).status === "solved");
  }
});

test("the examples get harder", () => {
  assert.deepEqual(gatesExamples.map((e) => measure(e.doc.data)), [1, 2, 2, 3]);
});

test("the layout has a place of its own for everything, inputs above their gates", () => {
  for (const { doc } of gatesExamples) {
    const { places, wires, columns, rows } = layout(doc.data);
    const taken = new Set([...places, ...wires.flatMap((w) => w.points.slice(1, -1))].map((p) => `${p.x},${p.y}`));
    assert.equal(taken.size, places.length + wires.reduce((n, w) => n + w.points.length - 2, 0));
    assert.ok(places.every((p) => p.x > 0 && p.x < columns && p.y < rows));
    assert.ok(wires.every((w) => w.points.every((p, i) => i === 0 || p.y === w.points[i - 1]!.y + 1)));
  }
});
