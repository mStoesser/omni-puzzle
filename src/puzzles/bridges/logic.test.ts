import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, createDefault, findProblems, initState, isSolved, linkAlong, linkAt, linksOf, validate } from "./logic.ts";
import type { BridgesData, BridgesState } from "./logic.ts";

const data: BridgesData = { rows: ["2.4..", ".....", "2.4.1", ".....", "....."] };

const play = (d: BridgesData, links: number[]) => links.reduce((s: BridgesState, link) => applyMove(d, s, { link })!, initState(d));

test("validate returns a clean copy and refuses broken data", () => {
  const good = { rows: ["2.2..", ".....", "2.3.1", ".....", "....."] };
  assert.deepEqual(validate({ ...good, extra: 1 }), good);
  const bad = [null, {}, { rows: [] }, { rows: ["1.1.."] }, { rows: ["....", "....", "....", "....", "...."] }, { rows: [...good.rows.slice(1), "9...."] }, { rows: [...good.rows.slice(1), "..."] }, { rows: [1, 2, 3, 4, 5] }, createDefault()];
  for (const raw of bad) assert.throws(() => validate(raw), JSON.stringify(raw));
});

test("findProblems names what is wrong", () => {
  const code = (...rows: string[]) => findProblems({ rows: [...rows, ".....", ".....", ".....", ".....", "....."].slice(0, 5) });
  assert.deepEqual(code("1.1.."), ["too-few"]);
  assert.deepEqual(code("12.1."), ["touching"]);
  assert.deepEqual(code("1.1.1"), ["unsolvable"]);
  assert.deepEqual(code("3.3..", ".....", "3.3.."), ["ambiguous"]);
  assert.deepEqual(code("1.3.2"), []);
  assert.deepEqual(code("1.1..", ".....", "1.1.."), ["unsolvable"], "two pairs do not hang together");
});

test("links end at the next island and never cross", () => {
  const cross: BridgesData = { rows: ["..1..", ".....", "1...1", ".....", "..1.."] };
  const links = linksOf(cross);
  assert.deepEqual(links.map((l) => [l.a, l.b, l.max]), [[2, 22, 1], [10, 14, 1]]);
  assert.deepEqual(links.map((l) => l.crosses), [[1], [0]]);
  const one = play(cross, [0]);
  assert.equal(applyMove(cross, one, { link: 1 }), null);
  assert.deepEqual(play(cross, [0, 0]), initState(cross), "only one bridge fits on a 1");
  assert.equal(linkAt(cross, one.bridges, 12), 0);
  assert.equal(linkAt(cross, "00", 12, false), 1);
  assert.equal(linkAt(cross, "00", 0), null);
  for (const move of [null, {}, { link: 2 }, { link: -1 }, { link: "0" }]) assert.equal(applyMove(cross, one, move as never), null);
});

test("dragging names the link by its direction", () => {
  const links = linksOf(data);
  const index = (a: number, b: number) => links.findIndex((l) => l.a === a && l.b === b);
  assert.equal(linkAlong(data, 0, 1), index(0, 2));
  assert.equal(linkAlong(data, 2, 1), index(0, 2));
  assert.equal(linkAlong(data, 0, 5), index(0, 10));
  assert.equal(linkAlong(data, 14, 10), index(12, 14));
  assert.equal(linkAlong(data, 6, 7), null);
  assert.equal(linkAlong(data, 0, 6), null, "diagonal");
});

test("solved: all numbers right and everything connected", () => {
  const board: BridgesData = { rows: ["2.3..", ".....", "1.3.1", ".....", "....."] };
  const index = (a: number, b: number) => linksOf(board).findIndex((l) => l.a === a && l.b === b);
  const almost = [index(0, 2), index(0, 10), index(2, 12), index(2, 12)];
  assert.ok(!isSolved(board, play(board, almost)));
  assert.ok(isSolved(board, play(board, [...almost, index(12, 14)])));
  const apart: BridgesData = { rows: ["1.1..", ".....", "1.1.."] };
  assert.ok(!isSolved(apart, play(apart, [0, 3])));
});
