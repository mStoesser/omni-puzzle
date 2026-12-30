import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, cagesOf, connectedPart, createDefault, findProblems, initState, isSolved, mistakes, parseDraft, validate } from "./logic.ts";
import type { KenKenData } from "./logic.ts";

// 1 2 3
// 2 3 1
// 3 1 2
const data: KenKenData = { cages: ["aab", "cdb", "cdd"], clues: ["2/", "2-", "1-", "6+"] };
const solution = ["123", "231", "312"];

test("validate returns a clean copy without the digits and refuses broken data", () => {
  assert.deepEqual(validate({ ...data, solution, extra: 1 }), data);
  assert.deepEqual(parseDraft({ ...data, solution }), { ...data, solution });
  assert.deepEqual(parseDraft({ ...data, solution: ["123", "123", "123"] }), data, "no Latin square");
  assert.deepEqual(validate(createDefault()), createDefault());
  const clue = (i: number, c: unknown) => ({ ...data, clues: data.clues.map((old, k) => (k === i ? c : old)) });
  const bad = [null, {}, { ...data, clues: data.clues.slice(1) }, { ...data, cages: ["bba", "cda", "cdd"] }, { ...data, cages: ["aab", "cdb", "cda"] }, { ...data, cages: ["aab", "cd", "cdd"] }, clue(0, "2"), clue(0, "x+"), clue(0, 2), clue(3, "1-"), clue(0, "-2+"), clue(1, "0/"), { cages: ["ab", "ab"], clues: ["3+", "3+"] }];
  for (const raw of bad) assert.throws(() => validate(raw), JSON.stringify(raw));
});

test("findProblems names what is wrong", () => {
  assert.deepEqual(findProblems({ cages: ["abc", "def", "ghi"], clues: [..."123231312"] }), ["no-cage"]);
  assert.deepEqual(findProblems({ ...data, clues: ["2/", "2-", "1-", "7+"] }), ["unsolvable"]);
  assert.deepEqual(findProblems({ cages: ["aab", "ccb", "ddb"], clues: ["3+", "5+", "6+", "4+"].slice(0, 4) }).length, 1);
  assert.deepEqual(findProblems({ cages: ["aaa", "bbb", "ccc"], clues: ["6+", "6+", "6+"] }), ["ambiguous"]);
});

test("cages and their parts", () => {
  assert.deepEqual(cagesOf(data)[3], { cells: [4, 7, 8], op: "+", target: 6 });
  assert.deepEqual(connectedPart([0, 2, 1, 6], 3).sort(), [0, 1, 2]);
  assert.deepEqual(connectedPart([2, 3], 3), [2], "the next row does not touch");
});

test("digits, mistakes and the end", () => {
  const play = (digits: string) => [...digits].reduce((s, d, cell) => (d === "." ? s : applyMove(data, s, { cell, digit: Number(d) })!), initState(data));
  assert.deepEqual([...mistakes(data, play("11.......").cells)].sort(), [0, 1]);
  assert.deepEqual([...mistakes(data, play("13.......").cells)].sort(), [0, 1], "3 : 1 is not 2");
  assert.equal(mistakes(data, play("12.......").cells).size, 0);
  assert.ok(isSolved(data, play("123231312")));
  assert.ok(!isSolved(data, play("12323131.")));
  assert.ok(!isSolved(data, play("213132321")));
  assert.equal(applyMove(data, initState(data), { cell: 0, digit: 4 }), null);
  const noted = applyMove(data, applyMove(data, initState(data), { cell: 2, digit: 1, note: true })!, { cell: 0, digit: 1 })!;
  assert.equal(noted.notes[2], 0, "notes in the row follow");
});
