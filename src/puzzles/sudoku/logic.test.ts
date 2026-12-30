import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, conflicts, createDefault, findProblems, geometry, initState, isSolved, parseDraft, validate } from "./logic.ts";
import type { SudokuData } from "./logic.ts";

const data: SudokuData = { rows: [".3..", ".42.", ".1..", "...4"] };
const start = initState(data);

test("units and peers for every size", () => {
  for (const [n, peers] of [[4, 7], [6, 12], [9, 20]] as const) {
    const g = geometry(n);
    assert.equal(g.units.length, 3 * n);
    for (const unit of g.units) assert.equal(new Set(unit).size, n);
    for (const list of g.peers) assert.equal(list.length, peers);
  }
  assert.deepEqual(geometry(6).units[13], [3, 4, 5, 9, 10, 11], "boxes are 3 wide and 2 high");
});

test("validate accepts only boards with exactly one solution and returns a clean copy", () => {
  assert.deepEqual(validate({ ...createDefault(), extra: 1 }), createDefault());
  for (const bad of [null, [], {}, { rows: [] }, { rows: ["....", "....", "...."] }, { rows: ["...", "...", "..."] }, { rows: [".5..", ".42.", ".1..", "...4"] },
    { rows: [".3..", ".42.", ".1..", 4] }, { rows: ["0...", "....", "....", "...."] }, { rows: ["....", "....", "....", "...."] }, { rows: ["11..", "....", "....", "...."] }]) {
    assert.throws(() => validate(bad), JSON.stringify(bad));
  }
});

test("findProblems names what is wrong", () => {
  const code = (...rows: string[]) => findProblems(parseDraft({ rows })).map((p) => p.code);
  assert.deepEqual(findProblems({ rows: ["1..1", "....", "....", "...."] }), [{ code: "conflict", digit: "1" }]);
  assert.deepEqual(code("....", "....", "....", "...."), ["ambiguous"]);
  assert.deepEqual(code("123.", "...4", "....", "...."), ["unsolvable"]);
  assert.deepEqual(code("1234", "3412", "2143", "4321"), ["already-solved"]);
  assert.deepEqual(findProblems(data), []);
});

test("digits are entered, replaced and cleared; givens stay", () => {
  const one = applyMove(data, start, { cell: 0, digit: 1 })!;
  assert.equal(one.cells.slice(0, 4), "13..");
  assert.equal(start.cells.slice(0, 4), ".3..");
  assert.equal(applyMove(data, one, { cell: 0, digit: 2 })!.cells[0], "2");
  assert.equal(applyMove(data, one, { cell: 0, digit: 0 })!.cells[0], ".");
  assert.equal(applyMove(data, one, { cell: 0, digit: 1 }), null, "nothing changes");
  assert.equal(applyMove(data, start, { cell: 0, digit: 0 }), null);
  const bad: unknown[] = [null, {}, { cell: 1, digit: 2 }, { cell: 1, digit: 0 }, { cell: 16, digit: 1 }, { cell: -1, digit: 1 }, { cell: 0, digit: 5 }, { cell: 0, digit: -1 }, { cell: 0.5, digit: 1 }, { cell: 0, digit: "1" }];
  for (const move of bad) assert.equal(applyMove(data, start, move as never), null, JSON.stringify(move));
});

test("notes switch on and off, go away with a digit and follow their neighbors", () => {
  let state = applyMove(data, start, { cell: 0, digit: 1, note: true })!;
  state = applyMove(data, state, { cell: 0, digit: 2, note: true })!;
  assert.equal(state.notes[0], 0b110);
  assert.equal(applyMove(data, state, { cell: 0, digit: 1, note: true })!.notes[0], 0b100);
  assert.equal(applyMove(data, state, { cell: 0, digit: 0 })!.notes[0], 0);
  assert.equal(applyMove(data, state, { cell: 0, digit: 0, note: true }), null);
  assert.equal(applyMove(data, state, { cell: 2, digit: 1 })!.notes[0], 0b100, "1 is taken in this row");
  assert.equal(applyMove(data, state, { cell: 14, digit: 1 })!.notes[0], 0b110, "far away");
  const filled = applyMove(data, state, { cell: 0, digit: 1 })!;
  assert.equal(filled.notes[0], 0);
  assert.equal(applyMove(data, filled, { cell: 0, digit: 3, note: true }), null, "no notes beside a digit");
});

test("solved means full without a digit twice", () => {
  const solved = { cells: "1234341221434321", notes: [] };
  const board: SudokuData = { rows: ["1...", "....", "....", "...."] };
  assert.equal(isSolved(board, solved), true);
  assert.equal(isSolved(board, { ...solved, cells: "1234341221434312" }), false);
  assert.equal(isSolved(board, { ...solved, cells: "123434122143432." }), false);
  assert.deepEqual([...conflicts("1..1............", 4)], [0, 3]);
});
