import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, createDefault, findProblems, initState, isSolved, nextPoints, oddPoints, parseDraft, pointsBetween, validate } from "./logic.ts";
import type { Line, OneStrokeData, OneStrokeState } from "./logic.ts";

// 0-1
// |/|   with 0→1 one way
// 2-3
const data: OneStrokeData = { width: 2, height: 2, lines: [[0, 1, 1], [0, 2], [1, 2], [1, 3], [2, 3]] };

const play = (points: number[], state: OneStrokeState | null = initState()) => points.reduce((s: OneStrokeState | null, to) => s && applyMove(data, s, { to }), state);

test("validate returns a clean copy and refuses broken data", () => {
  assert.deepEqual(validate({ ...data, extra: 1 }), data);
  const lines = (list: unknown[]) => ({ ...data, lines: list });
  const bad = [null, {}, createDefault(), { ...data, width: 8 }, { ...data, height: 1.5 }, lines([[0, 0], [0, 1], [1, 2]]), lines([[0, 1], [1, 0], [1, 2]]), lines([[0, 4], [0, 1], [1, 2]]), lines([[0, 1, 2], [1, 2], [2, 0]]), lines([[0], [1, 2], [2, 0]]), lines(["01", [1, 2], [2, 0]])];
  for (const raw of bad) assert.throws(() => validate(raw), JSON.stringify(raw));
  assert.throws(() => parseDraft({ width: 3, height: 3, lines: [[0, 2]] }), "over a point");
  assert.deepEqual(parseDraft(createDefault()), createDefault());
});

test("findProblems names what is wrong", () => {
  const code = (width: number, lines: Line[]) => findProblems({ width, height: 3, lines }).map((p) => p.code);
  assert.deepEqual(code(3, [[0, 1], [1, 2]]), ["too-few-lines"]);
  assert.deepEqual(code(3, [[0, 1], [1, 2], [6, 7]]), ["disconnected"]);
  const star: Line[] = [[4, 1], [4, 3], [4, 5]];
  assert.deepEqual(findProblems({ width: 3, height: 3, lines: star }), [{ code: "odd-points", count: 4 }]);
  assert.deepEqual(oddPoints({ width: 3, height: 3, lines: star }), [1, 3, 4, 5]);
  assert.deepEqual(code(3, [[0, 1, 1], [3, 4], [4, 1, 1]]), ["one-way"], "both lead to 1");
});

test("lines stop at every point on the way", () => {
  assert.deepEqual(pointsBetween(5, 0, 24), [0, 6, 12, 18, 24]);
  assert.deepEqual(pointsBetween(5, 4, 0), [4, 3, 2, 1, 0]);
  assert.deepEqual(pointsBetween(5, 0, 7), [0, 7]);
  assert.deepEqual(pointsBetween(5, 3, 3), [3]);
});

test("drawing: every line once, one-way streets only forwards, back over the last point", () => {
  assert.equal(play([1, 0]) !== null, true);
  assert.deepEqual(play([1, 0]), { path: [0] }, "against the arrow it only begins somewhere else");
  assert.deepEqual(play([1, 3, 2, 1]), { path: [1, 3, 2, 1] });
  assert.equal(play([1, 3, 2, 1, 3]), null, "already drawn");
  assert.deepEqual(play([1, 3, 2, 3]), { path: [1, 3] }, "taken back");
  assert.deepEqual(play([1, 1]), { path: [] });
  assert.deepEqual(nextPoints(data, { path: [1] }), [2, 3]);
  const end = play([2, 0, 1, 2, 3, 1])!;
  assert.ok(isSolved(data, end));
  assert.ok(!isSolved(data, play([2, 0, 1, 2, 3])!));
  assert.deepEqual(nextPoints(data, end), []);
  for (const move of [null, {}, { to: 4 }, { to: -1 }, { to: "0" }]) assert.equal(applyMove(data, initState(), move as never), null);
});
