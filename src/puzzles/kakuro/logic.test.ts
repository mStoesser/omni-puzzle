import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, createDefault, findProblems, initState, isSolved, mistakes, parseDraft, peersOf, runsOf, validate } from "./logic.ts";
import type { KakuroData } from "./logic.ts";

// 1 2 #     sums across 3, 6 (1 2 3 below: see solution)
// 3 1 2
// # 4 1
const data: KakuroData = { rows: ["####", "#..#", "#...", "##.."], across: [3, 6, 5], down: [4, 7, 3], solution: ["####", "#12#", "#312", "##41"] };
const { solution: _, ...plain } = data;

test("runs and their sums", () => {
  assert.deepEqual(runsOf(data).map((r) => [r.cells, r.clue]), [[[5, 6], 4], [[9, 10, 11], 8], [[14, 15], 13], [[5, 9], 1], [[6, 10, 14], 2], [[11, 15], 7]]);
  assert.deepEqual(peersOf(data, 10).sort((a, b) => a - b), [6, 9, 11, 14]);
});

test("validate returns a clean copy without the digits and refuses broken data", () => {
  assert.deepEqual(parseDraft({ ...data, extra: 1 }), data);
  assert.deepEqual(parseDraft({ ...data, solution: ["####", "#12#", "#31#", "##41"] }), plain, "digits do not fit the cells");
  assert.deepEqual(validate(createDefault()), createDefault());
  const bad = [null, {}, { ...plain, rows: ["####", "...#", "#...", "##.."] }, { ...plain, rows: ["##.#", "#..#", "#...", "##.."] }, { ...plain, across: [3, 6] }, { ...plain, down: [4, 7, 46] }, { ...plain, down: [4, 7, "3"] }, { ...plain, rows: ["###", "#..", "#.."] }, { ...plain, down: [4, 7, 4] }];
  for (const raw of bad) assert.throws(() => validate(raw), JSON.stringify(raw));
});

test("findProblems names what is wrong", () => {
  const board = (rows: string[], across: number[], down: number[]) => findProblems({ rows, across, down });
  assert.deepEqual(board(["####", "####", "####", "####"], [], []), ["no-cells"]);
  assert.deepEqual(board(["####", "#..#", "####", "###."], [3], []), ["lonely"]);
  assert.deepEqual(board(["####", "#..#", "#..#", "####"], [3, 3], [2, 4]), ["unsolvable"]);
  assert.deepEqual(board(["####", "#..#", "#..#", "####"], [5, 5], [5, 5]), ["ambiguous"]);
});

test("digits, mistakes and the end", () => {
  const play = (moves: [number, number][]) => moves.reduce((s, [cell, digit]) => applyMove(data, s, { cell, digit })!, initState(data));
  assert.deepEqual([...mistakes(data, play([[5, 2], [6, 2]]).cells)].sort(), [5, 6]);
  assert.equal(mistakes(data, play([[5, 1], [6, 2]]).cells).size, 0);
  assert.equal(applyMove(data, initState(data), { cell: 0, digit: 1 }), null, "black");
  assert.ok(isSolved(data, play([[5, 1], [6, 2], [9, 3], [10, 1], [11, 2], [14, 4], [15, 1]])));
  const given: KakuroData = { ...plain, rows: ["####", "#1.#", "#...", "##.."] };
  assert.equal(applyMove(given, initState(given), { cell: 5, digit: 2 }), null);
});
