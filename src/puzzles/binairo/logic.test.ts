import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, conflicts, createDefault, findProblems, initState, isSolved, linesOf, parseDraft, validate } from "./logic.ts";

const data = createDefault();

test("validate accepts only boards with exactly one solution and returns a clean copy", () => {
  assert.deepEqual(validate({ ...data, extra: 1 }), data);
  const dots = (n: number) => Array<string>(n).fill(".".repeat(n));
  for (const bad of [null, [], {}, { rows: [] }, { rows: dots(5) }, { rows: dots(14) }, { rows: ["....", "...", "....", "...."] }, { rows: ["2...", "....", "....", "...."] }, { rows: [1, 2, 3, 4] }, { rows: dots(6) }]) {
    assert.throws(() => validate(bad), JSON.stringify(bad));
  }
});

test("findProblems names what is wrong", () => {
  const codes = (...rows: string[]) => findProblems(parseDraft({ rows }));
  assert.deepEqual(codes("000.", "....", "....", "...."), ["conflict"]);
  assert.deepEqual(codes("....", "....", "....", "...."), ["ambiguous"]);
  assert.deepEqual(codes("0011", "1100", "0101", "1010"), ["already-solved"]);
  assert.deepEqual(codes(".11.", ".11.", "....", "...."), ["unsolvable"]);
});

test("rows and columns: three alike, too many, twice the same", () => {
  const at = (...rows: string[]) => [...conflicts(rows.join(""), rows.length)].sort((a, b) => a - b);
  assert.deepEqual(at("111.", "....", "....", "...."), [0, 1, 2]);
  assert.deepEqual(at("0...", "0...", "....", "0..."), [0, 4, 12], "three of four in a column");
  assert.deepEqual(at("0101", "....", "0101", "...."), [0, 1, 2, 3, 8, 9, 10, 11]);
  assert.deepEqual(at("0110", "1...", "1...", "0..."), [], "a row may equal a column");
  assert.equal(linesOf(6).length, 12);
});

test("signs are entered, replaced and cleared; givens stay", () => {
  const start = initState(data);
  const one = applyMove(data, start, { cell: 1, sign: "1" })!;
  assert.equal(one.cells.slice(0, 6), "11.0..");
  assert.equal(start.cells.slice(0, 6), "1..0..");
  assert.equal(applyMove(data, one, { cell: 1, sign: "." })!.cells, start.cells);
  for (const move of [null, {}, { cell: 0, sign: "0" }, { cell: 1, sign: "." }, { cell: 1, sign: 1 }, { cell: 36, sign: "1" }, { cell: -1, sign: "1" }, { cell: 1.5, sign: "1" }]) {
    assert.equal(applyMove(data, start, move as never), null, JSON.stringify(move));
  }
});

test("solved means full without a conflict", () => {
  const board = { rows: ["0...", "....", "....", "...."] };
  assert.equal(isSolved(board, { cells: "0011110001011010" }), true);
  assert.equal(isSolved(board, { cells: "0011110001010101" }), false);
  assert.equal(isSolved(board, { cells: "001111000101101." }), false);
});
