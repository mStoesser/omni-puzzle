import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { binairoExamples } from "./examples.ts";
import { applyMove, conflicts, initState, isSolved } from "./logic.ts";
import type { BinairoState } from "./logic.ts";
import { measure, search, solve } from "./solver.ts";

const limits = { maxNodes: 1 };

/** All solutions by trying everything. */
function brute(cells: string, n: number): string[] {
  if (conflicts(cells, n).size > 0) return [];
  const cell = cells.indexOf(".");
  if (cell < 0) return [cells];
  return ["0", "1"].flatMap((s) => brute(cells.slice(0, cell) + s + cells.slice(cell + 1), n));
}

test("the search finds exactly the solutions that trying everything finds", () => {
  assert.equal(search(".".repeat(16), 4, 1000).solutions.length, 72, "all 4×4 boards");
  const random = seeded(4);
  const counts = new Set<number>();
  for (let i = 0; i < 200; i++) {
    const n = i % 2 ? 6 : 4;
    let cells = ".".repeat(n * n);
    for (let k = 0; k < (n === 4 ? 4 : 11); k++) {
      const at = Math.floor(random() * n * n);
      const next = cells.slice(0, at) + (random() < 0.5 ? "0" : "1") + cells.slice(at + 1);
      if (conflicts(next, n).size === 0) cells = next;
    }
    const expected = brute(cells, n).sort();
    assert.deepEqual([...search(cells, n, 10_000).solutions].sort(), expected, cells);
    counts.add(Math.min(2, expected.length));
  }
  assert.deepEqual([...counts].sort(), [0, 1, 2]);
});

test("solve corrects wrong signs and enters the missing ones", () => {
  for (const { id, doc } of binairoExamples) {
    let state: BinairoState = initState(doc.data);
    for (let cell = 0; cell < 12; cell++) state = applyMove(doc.data, state, { cell, sign: cell % 3 ? "0" : "1" }) ?? state;
    const result = solve(doc.data, limits, state);
    assert.ok(result.status === "solved");
    for (const move of result.moves) state = applyMove(doc.data, state, move)!;
    assert.ok(isSolved(doc.data, state), id);
    assert.deepEqual(solve(doc.data, limits, state), { status: "solved", moves: [] });
  }
  assert.deepEqual(solve({ rows: [".11.", ".11.", "....", "...."] }, limits), { status: "unsolvable" });
});

test("the examples have every level", () => {
  assert.deepEqual(binairoExamples.map((e) => measure(e.doc.data)), [1, 1, 2, 3]);
});
