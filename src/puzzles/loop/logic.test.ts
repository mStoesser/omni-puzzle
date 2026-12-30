import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, createDefault, findProblems, initState, isLoop, isSolved, parseDraft, shapeOf, validate } from "./logic.ts";
import type { LoopData } from "./logic.ts";
import { allNumbers, borderOf } from "./edit.ts";

const area = ["##..", ".##.", ".#..", "...."];
const data: LoopData = allNumbers(area)!;

test("validate returns a clean copy without the shape and refuses broken data", () => {
  assert.deepEqual(validate({ ...data, area, extra: 1 }), data);
  assert.deepEqual(parseDraft({ ...data, area }), { ...data, area });
  const rows = data.rows;
  const bad = [null, {}, { rows: [] }, { rows: rows.slice(1) }, { rows: [...rows.slice(1), "4..."] }, { rows: [...rows.slice(1), "..."] }, { rows: [1, 2, 3, 4] }, { rows, area: ["#"] }, { rows, area: [...area.slice(1), "...o"] }, createDefault()];
  for (const raw of bad) assert.throws(() => validate(raw), JSON.stringify(raw));
});

test("findProblems names what is wrong", () => {
  assert.deepEqual(findProblems(createDefault()), ["no-numbers"]);
  assert.deepEqual(findProblems({ rows: ["....", ".3..", "....", "...."] }), ["ambiguous"]);
  assert.deepEqual(findProblems({ rows: ["....", ".33.", ".33.", "...."] }), ["unsolvable"]);
});

test("the edges of cells and corners fit together", () => {
  const shape = shapeOf(5, 4);
  assert.equal(shape.edges, 5 * 5 + 4 * 6);
  for (const list of shape.ofCell) {
    const corners = list.flatMap((e) => shape.ends[e]!);
    assert.equal(new Set(corners).size, 4);
    for (const c of corners) assert.equal(corners.filter((d) => d === c).length, 2);
  }
  assert.deepEqual(shape.ofCorner.map((l) => l.length).filter((n) => n === 2).length, 4);
});

test("only one closed line solves it", () => {
  const border = borderOf(area)!;
  const shape = shapeOf(4, 4);
  assert.ok(isSolved(data, { edges: border }));
  assert.ok(isSolved(data, { edges: border.replace(".", "x") }), "marks do not matter");
  assert.ok(!isSolved(data, { edges: border.replace("-", ".") }));
  assert.ok(!isLoop(shape, border.replace("-", ".")));
  assert.ok(!isLoop(shape, ".".repeat(shape.edges)));
  const two = borderOf(["#...", "....", "....", "...."])!;
  const other = borderOf(["....", "....", "....", "...#"])!;
  assert.ok(isLoop(shape, two));
  assert.ok(!isLoop(shape, [...two].map((c, i) => (c === "-" || other[i] === "-" ? "-" : ".")).join("")));
});

test("moves set an edge", () => {
  const start = initState(data);
  const one = applyMove(data, start, { edge: 3, to: "-" })!;
  assert.equal(one.edges[3], "-");
  assert.equal(applyMove(data, one, { edge: 3, to: "-" }), null);
  assert.deepEqual(applyMove(data, one, { edge: 3, to: "." }), start);
  for (const move of [null, {}, { edge: 40, to: "-" }, { edge: -1, to: "-" }, { edge: "1", to: "-" }, { edge: 1, to: "+" }]) assert.equal(applyMove(data, start, move as never), null);
});
