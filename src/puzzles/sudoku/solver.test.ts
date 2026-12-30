import { test } from "node:test";
import assert from "node:assert/strict";
import { sudokuExamples } from "./examples.ts";
import { applyMove, conflicts, initState, isSolved } from "./logic.ts";
import type { SudokuData } from "./logic.ts";
import { analyze, measure, search, solve } from "./solver.ts";

const limits = { maxNodes: 40_000 };

/** All solutions of a 4×4 board by trying everything. */
function brute(cells: string): string[] {
  const cell = cells.indexOf(".");
  if (cell < 0) return [cells];
  return ["1", "2", "3", "4"].flatMap((d) => {
    const next = cells.slice(0, cell) + d + cells.slice(cell + 1);
    return conflicts(next, 4).size > 0 ? [] : brute(next);
  });
}

test("the search finds exactly the solutions that trying everything finds", () => {
  assert.equal(search(".".repeat(16), 4, 1000)!.length, 288, "known number of 4×4 boards");
  let seed = 5;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const counts = new Set<number>();
  for (let i = 0; i < 150; i++) {
    let cells = ".".repeat(16);
    for (let k = 0; k < 5; k++) {
      const at = Math.floor(random() * 16);
      const next = cells.slice(0, at) + (1 + Math.floor(random() * 4)) + cells.slice(at + 1);
      if (conflicts(next, 4).size === 0) cells = next;
    }
    const expected = brute(cells).sort();
    assert.deepEqual(search(cells, 4, 1000)!.sort(), expected, cells);
    counts.add(Math.min(2, expected.length));
  }
  assert.deepEqual([...counts].sort(), [0, 1, 2]);
});

test("solve enters only what is missing, in every state", () => {
  for (const { id, doc } of sudokuExamples) {
    const start = initState(doc.data);
    const result = solve(doc.data, limits);
    assert.equal(result.status, "solved");
    if (result.status !== "solved") continue;
    assert.equal(result.moves.length, start.cells.split(".").length - 1, id);
    const end = result.moves.reduce((s, m) => applyMove(doc.data, s, m)!, start);
    assert.ok(isSolved(doc.data, end), id);
    assert.deepEqual(solve(doc.data, limits, end), { status: "solved", moves: [] });
  }
});

test("a hint corrects a wrong digit first", () => {
  const { data } = sudokuExamples[2]!.doc;
  const [right] = (solve(data, limits) as { moves: { cell: number; digit: number }[] }).moves;
  const wrong = applyMove(data, initState(data), { cell: right!.cell, digit: (right!.digit % 9) + 1 })!;
  const result = solve(data, limits, wrong);
  assert.ok(result.status === "solved");
  assert.deepEqual(result.moves[0], right);
  assert.ok(isSolved(data, result.moves.reduce((s, m) => applyMove(data, s, m)!, wrong)));
});

test("analyze and measure: one, several or no solution; level by technique", () => {
  const empty = (n: number): SudokuData => ({ rows: Array.from({ length: n }, () => ".".repeat(n)) });
  assert.equal(analyze(empty(9)).status, "multiple");
  assert.equal(analyze({ rows: ["123.", "...4", "....", "...."] }).status, "none");
  assert.deepEqual(solve({ rows: ["123.", "...4", "....", "...."] }, limits), { status: "unsolvable" });
  assert.deepEqual(sudokuExamples.map((e) => measure(e.doc.data)), [1, 1, 1, 2, 3]);
});

test("17 givens and a board made against brute force stay within the limit", () => {
  // Two widely published boards: the first minimal one of Gordon Royle's list, and one that starts badly for plain search.
  for (const cells of [
    "000000010400000000020000000000050407008000300001090000300400200050100000000806000",
    "000000000000003085001020000000507000004000100090000000500000073002010000000040009",
  ]) {
    const text = cells.replaceAll("0", ".");
    assert.equal(search(text, 9, 2)?.length, 1);
  }
});
