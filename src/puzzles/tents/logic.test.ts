import { test } from "node:test";
import assert from "node:assert/strict";
import { tentsExamples } from "./examples.ts";
import { applyMove, conflicts, counts, createDefault, findProblems, initState, isSolved, paired, parseDraft, validate } from "./logic.ts";
import type { TentsData } from "./logic.ts";

const data: TentsData = tentsExamples[0]!.doc.data;

test("validate accepts only boards with exactly one solution and drops the author's tents", () => {
  assert.deepEqual(validate({ ...data, extra: 1 }), data);
  assert.deepEqual(validate({ ...data, rows: ["TA.TA", ...data.rows.slice(1)] }), data);
  const bad: unknown[] = [null, {}, { ...data, rows: [] }, { ...data, rows: ["T..T", ...data.rows.slice(1)] }, { ...data, rows: ["T..Tx", ...data.rows.slice(1)] }, { ...data, across: [2, 0, 2, 0] },
    { ...data, across: [2, 0, 2, 0, -1] }, { ...data, down: [0, 2, 0, 1, 1.5] }, { ...data, down: [2, 0, 0, 1, 2] }, createDefault(), { ...data, across: [0, 0, 0, 0, 0], down: [0, 0, 0, 0, 0] }];
  for (const raw of bad) assert.throws(() => validate(raw), JSON.stringify(raw));
});

test("findProblems names what is wrong", () => {
  const codes = (d: TentsData) => findProblems(parseDraft(d)).map((p) => p.code);
  assert.deepEqual(codes(createDefault()), ["no-trees"]);
  assert.deepEqual(findProblems({ ...data, across: [1, 0, 2, 0, 1] }), [{ code: "tents-missing", trees: 5, tents: 4 }]);
  assert.deepEqual(codes({ rows: ["....", ".T..", "....", "...."], across: [1, 0, 0, 0], down: [1, 0, 0, 0] }), ["unsolvable"]);
  assert.deepEqual(codes({ rows: ["T..T", "....", "....", "T..T"], across: [1, 1, 1, 1], down: [1, 1, 1, 1] }), ["ambiguous"]);
});

test("marks are set on one or many cells, never on trees", () => {
  const start = initState(data);
  const one = applyMove(data, start, { cells: [1, 2], mark: "x" })!;
  assert.equal(one.cells.slice(0, 5), "TxxT.");
  assert.equal(start.cells.slice(0, 5), "T..T.");
  assert.equal(applyMove(data, one, { cells: [1], mark: "A" })!.cells.slice(0, 5), "TAxT.");
  assert.equal(applyMove(data, one, { cells: [1], mark: "x" }), null);
  for (const move of [null, {}, { cells: [0], mark: "A" }, { cells: [25], mark: "A" }, { cells: [-1], mark: "A" }, { cells: [1], mark: "T" }, { cells: 1, mark: "A" }, { cells: [], mark: "A" }, { cells: ["1"], mark: "A" }]) {
    assert.equal(applyMove(data, start, move as never), null, JSON.stringify(move));
  }
});

test("conflicts, counts and pairs", () => {
  assert.deepEqual([...conflicts("TA..A...T", 3)], [1, 4], "touching diagonally counts");
  assert.deepEqual([...conflicts("T.......A", 3)], [8], "no tree beside it");
  assert.deepEqual(counts("TA.TAA", 3), { across: [1, 2], down: [0, 2, 1] });
  assert.equal(paired("ATA......", 3), false);
  assert.equal(paired("ATATA....".replace("ATATA", "ATTA."), 4 + 5), true);
  // Both trees share the middle tent, so the outer one has to serve the first tree.
  assert.equal(paired("ATATA".slice(0, 4), 4), true);
  assert.equal(paired("TAT.A", 5), false);
});

test("solved needs numbers, distance and a tent per tree", () => {
  const state = (cells: string) => ({ cells });
  const board: TentsData = { rows: ["T...", "....", "....", "...T"], across: [1, 0, 0, 1], down: [0, 1, 1, 0] };
  assert.equal(isSolved(board, state("TA..xx........AT")), true);
  assert.equal(isSolved(board, state("T...........A.AT")), false);
  assert.equal(isSolved(board, initState(board)), false);
});
