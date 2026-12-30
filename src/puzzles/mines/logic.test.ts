import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, createDefault, findProblems, initState, isOver, isSolved, numbersOf, parseDraft, validate } from "./logic.ts";
import type { MinesData } from "./logic.ts";

const data: MinesData = { rows: ["..*..", ".....", "*....", ".....", "....*"], start: 9 };

test("validate accepts only boards that need no guessing and returns a clean copy", () => {
  assert.deepEqual(validate({ ...data, extra: 1 }), data);
  const bad: unknown[] = [null, {}, { ...data, rows: data.rows.slice(1) }, { ...data, rows: ["..o..", ...data.rows.slice(1)] }, { ...data, rows: ["..*.", ...data.rows.slice(1)] }, { ...data, start: 25 }, { ...data, start: -1 }, { ...data, start: "0" }, { ...data, start: 2 }, createDefault()];
  for (const raw of bad) assert.throws(() => validate(raw), JSON.stringify(raw));
});

test("findProblems names what is wrong", () => {
  const codes = (rows: string[], start = 0) => findProblems(parseDraft({ rows, start }));
  assert.deepEqual(codes(createDefault().rows), ["no-mines"]);
  assert.deepEqual(codes(data.rows, 2), ["start-on-mine"]);
  assert.deepEqual(codes([".****", "*****", "*****", ".....", "....."]), ["too-many-mines"]);
  assert.deepEqual(codes([".*...", ".*...", "**...", ".*...", ".*..."], 4), ["needs-guess"], "nothing says where the mine behind the wall is");
});

test("numbers count mines around; opening a zero opens its surroundings", () => {
  assert.deepEqual(numbersOf(data).slice(0, 10), [0, 1, 0, 1, 0, 1, 2, 1, 1, 0]);
  const start = initState(data);
  assert.equal(start.cells[9], "o");
  assert.ok(start.cells.includes("."));
});

test("opening, flags and the end at a mine", () => {
  const start = initState(data);
  const flagged = applyMove(data, start, { cell: 2, act: "flag" })!;
  assert.equal(flagged.cells[2], "f");
  assert.equal(applyMove(data, flagged, { cell: 2, act: "open" }), null, "a flag protects");
  assert.deepEqual(applyMove(data, flagged, { cell: 2, act: "flag" }), start);
  const hit = applyMove(data, start, { cell: 2, act: "open" })!;
  assert.ok(isOver(hit) && !isSolved(data, hit));
  assert.equal(applyMove(data, hit, { cell: 0, act: "open" }), null, "it is over");
  const open = [...data.rows.join("")].flatMap((c, i) => (c === "." ? [i] : []));
  const end = open.reduce((s, cell) => (s.cells[cell] === "o" ? s : applyMove(data, s, { cell, act: "open" })!), start);
  assert.ok(isSolved(data, end));
  for (const move of [null, {}, { cell: 25, act: "open" }, { cell: -1, act: "open" }, { cell: 9, act: "flag" }, { cell: 0, act: "dig" }, { cell: "0", act: "open" }]) {
    assert.equal(applyMove(data, start, move as never), null, JSON.stringify(move));
  }
});

test("an open number with all its flags opens the rest", () => {
  const board: MinesData = { rows: ["*....", ".....", ".....", ".....", "*...."], start: 6 };
  const start = initState(board);
  assert.equal(start.cells, "......o..................");
  assert.equal(applyMove(board, start, { cell: 6, act: "open" }), null, "the flag is missing");
  const right = applyMove(board, applyMove(board, start, { cell: 0, act: "flag" })!, { cell: 6, act: "open" })!;
  assert.equal(right.cells[1], "o");
  assert.equal(right.cells[24], "o");
  const wrong = applyMove(board, applyMove(board, start, { cell: 1, act: "flag" })!, { cell: 6, act: "open" })!;
  assert.equal(wrong.cells[0], "x");
});
