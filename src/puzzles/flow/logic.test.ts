import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, createDefault, extendStroke, findProblems, initState, isSolved, missingCells, parseDraft, startStroke, strokeMove, strokeTowards, validate } from "./logic.ts";
import type { FlowData } from "./logic.ts";

// a . b      0 1 2
// . # .      3 4 5
// a . b      6 7 8
const data: FlowData = { rows: ["a.b", ".#.", "a.b"] };
const start = initState(data);

test("validate accepts only complete boards and returns a clean copy", () => {
  assert.deepEqual(validate({ ...createDefault(), extra: 1 }), createDefault());
  for (const bad of [null, [], {}, { rows: [] }, { rows: ["a.a", "...", ".."] }, { rows: ["a.a", "..k", "..."] },
    { rows: ["a.a", "..."] }, { rows: ["...", "...", "..."] }, { rows: ["a..", "...", "..."] }, { rows: ["aaa", "...", "..."] }]) {
    assert.throws(() => validate(bad), JSON.stringify(bad));
  }
});

test("parseDraft keeps unfinished boards; findProblems names what is missing", () => {
  assert.deepEqual(findProblems(parseDraft({ rows: ["...", "...", "..."] })), [{ code: "no-dots" }]);
  assert.deepEqual(findProblems(parseDraft({ rows: ["a..", "bbb", "c.c"] })), [
    { code: "single-dot", color: "a" },
    { code: "too-many-dots", color: "b" },
  ]);
});

test("applyMove draws a path from either dot and does not change the old state", () => {
  const next = applyMove(data, start, { color: "a", path: [6, 3, 0] });
  assert.deepEqual(next, { paths: { a: [6, 3, 0] } });
  assert.deepEqual(start, { paths: {} });
  assert.equal(applyMove(data, next!, { color: "a", path: [6, 3, 0] }), null, "nothing changes");
  assert.deepEqual(applyMove(data, next!, { color: "a", path: [] }), { paths: {} });
  assert.equal(applyMove(data, start, { color: "a", path: [] }), null);
});

test("applyMove refuses impossible paths", () => {
  const bad: unknown[] = [null, {}, { color: "k", path: [0, 1] }, { color: "a", path: "01" }];
  for (const path of [[0], [1, 0], [0, 6], [0, 1, 2], [0, 1, 4], [0, 1, 0], [2, 1], [0, 3, 6, 7], [0, -1], [0, 1.5], [0, "1"]]) bad.push({ color: "a", path });
  for (const move of bad) assert.equal(applyMove(data, start, move as never), null, JSON.stringify(move));
});

test("steps do not wrap around the edge", () => {
  const wide: FlowData = { rows: ["..a", "...", "a.."] };
  assert.equal(applyMove(wide, initState(wide), { color: "a", path: [2, 3] }), null);
});

test("a path cuts the ones it crosses", () => {
  const board: FlowData = { rows: ["a...a", ".....", "b...b", "c...c"] };
  const b = applyMove(board, initState(board), { color: "b", path: [10, 5, 6, 7, 8, 9, 14] })!;
  const a = applyMove(board, b, { color: "a", path: [0, 1, 2, 7] })!;
  assert.deepEqual(a.paths, { a: [0, 1, 2, 7], b: [10, 5, 6] });
  // Only the dot would remain: the path is gone.
  assert.deepEqual(applyMove(board, a, { color: "a", path: [0, 5, 6] })!.paths, { a: [0, 5, 6] });
});

test("solved only when all colors are connected and every cell is covered", () => {
  const board: FlowData = { rows: ["a.a", "...", "b.b"] };
  const b = applyMove(board, initState(board), { color: "b", path: [6, 7, 8] })!;
  assert.equal(isSolved(board, b), false);
  assert.equal(isSolved(board, applyMove(board, b, { color: "a", path: [0, 1, 2] })!), false, "row 2 is empty");
  assert.equal(isSolved(board, applyMove(board, b, { color: "a", path: [0, 3, 4, 5, 2] })!), false, "cell 1 is empty");
  const full: FlowData = { rows: ["a#a", "...", "b.b"] };
  const s = [{ color: "a", path: [0, 3, 4, 5, 2] }, { color: "b", path: [8, 7, 6] }].reduce((st, m) => applyMove(full, st, m)!, initState(full));
  assert.equal(isSolved(full, s), true);
});

test("missingCells names what is empty once every color is connected", () => {
  const board: FlowData = { rows: ["a#a", "...", "b.b", "..."] };
  const a = applyMove(board, initState(board), { color: "a", path: [0, 3, 4, 5, 2] })!;
  assert.deepEqual(missingCells(board, a), [], "b is not connected yet");
  assert.deepEqual(missingCells(board, applyMove(board, a, { color: "b", path: [6, 7, 8] })!), [9, 10, 11], "walls do not count");
  assert.deepEqual(missingCells(board, applyMove(board, a, { color: "b", path: [6, 9, 10, 11, 8] })!), [7]);
});

test("strokes start at a dot or go on from a drawn path", () => {
  const drawn = applyMove(data, start, { color: "a", path: [0, 3, 6] })!;
  assert.equal(startStroke(data, start, 1), null);
  assert.equal(startStroke(data, start, 4), null);
  assert.deepEqual(startStroke(data, start, 0), { color: "a", path: [0] });
  assert.deepEqual(startStroke(data, drawn, 3), { color: "a", path: [0, 3] });
  assert.deepEqual(startStroke(data, drawn, 6), { color: "a", path: [6] }, "the other dot starts anew");
  assert.deepEqual(strokeMove({ color: "a", path: [6] }), { color: "a", path: [] });
});

test("extendStroke shortens on the way back and ignores impossible steps", () => {
  const stroke = { color: "a", path: [0, 1] };
  assert.equal(extendStroke(data, stroke, 4), stroke, "wall");
  assert.equal(extendStroke(data, stroke, 2), stroke, "foreign dot");
  assert.deepEqual(extendStroke(data, stroke, 0), { color: "a", path: [0] });
  const done = { color: "a", path: [0, 3, 6] };
  assert.equal(extendStroke(data, done, 7), done, "ends at the second dot");
});

test("strokeTowards fills the cells the pointer skipped", () => {
  const board: FlowData = { rows: ["a...", ".#..", "...a", "b..b"] };
  const stroke = { color: "a", path: [0] };
  assert.deepEqual(strokeTowards(board, stroke, 3).path, [0, 1, 2, 3]);
  assert.deepEqual(strokeTowards(board, { color: "a", path: [0, 1] }, 6).path, [0, 1, 2, 6], "around the wall");
  assert.deepEqual(strokeTowards(board, { color: "a", path: [0, 1, 2, 3] }, 1).path, [0, 1]);
  assert.deepEqual(strokeTowards(board, stroke, 5).path, [0, 1], "stops next to the wall");
});
