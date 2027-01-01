import { test } from "node:test";
import assert from "node:assert/strict";
import { gearsExamples } from "./examples.ts";
import { applyMove, createDefault, findProblems, hasRoom, initState, isSolved, leftOf, meshes, overlaps, parseDraft, run, runState, validate } from "./logic.ts";
import type { Gear, GearsData, GearsMove, GearsState, Size } from "./logic.ts";

const gear = (x: number, y: number, size: Size): Gear => ({ x, y, size });

/** Drive and goal in a row, four cells apart, with an axle between them and one above it. */
const row: GearsData = {
  width: 5, height: 5,
  gears: [{ ...gear(0, 2, 1), kind: "drive", spin: 1 }, { ...gear(4, 2, 1), kind: "goal", spin: 1 }],
  axles: [{ x: 2, y: 2 }, { x: 2, y: 0 }],
  stock: [2, 1, 1],
};
const play = (data: GearsData, moves: readonly GearsMove[]) => moves.reduce<GearsState>((s, m) => applyMove(data, s, m)!, initState(data));

test("gears mesh at exactly the sum of their radii, also aslant", () => {
  assert.ok(meshes(gear(0, 0, 1), gear(2, 0, 1)) && meshes(gear(0, 0, 1), gear(0, 4, 3)) && meshes(gear(0, 0, 2), gear(3, 4, 3)));
  assert.ok(!meshes(gear(0, 0, 1), gear(3, 0, 1)) && !meshes(gear(0, 0, 1), gear(1, 1, 1)));
  assert.ok(overlaps(gear(0, 0, 1), gear(1, 1, 1)) && !overlaps(gear(0, 0, 1), gear(2, 0, 1)) && overlaps(gear(0, 0, 2), gear(2, 2, 1)));
});

test("neighbors turn against each other; an odd ring jams, an even one does not", () => {
  assert.deepEqual(run([gear(0, 0, 1), gear(2, 0, 1), gear(4, 0, 1), gear(9, 9, 1)], 0, 1), { spins: [1, -1, 1, 0], jams: [] });
  assert.deepEqual(run([gear(0, 0, 1), gear(2, 0, 1), gear(2, 2, 1), gear(0, 2, 1)], 0, -1), { spins: [-1, 1, -1, 1], jams: [] });
  // 3, 2 and 1 in a 3-4-5 triangle: each pair touches.
  const ring = run([gear(0, 0, 1), gear(3, 0, 2), gear(0, 4, 3)], 0, 1);
  assert.deepEqual(ring.jams, [[1, 2]]);
});

test("putting gears on axles", () => {
  const start = initState(row);
  const one = applyMove(row, start, { axle: 0, size: 1 })!;
  assert.deepEqual([start.placed, one.placed], ["00", "10"]);
  assert.ok(isSolved(row, one) && !isSolved(row, start));
  assert.deepEqual(runState(row, one).spins, [1, 1, -1]);
  assert.equal(applyMove(row, one, { axle: 0, size: 1 }), null);
  assert.equal(applyMove(row, start, { axle: 0, size: 2 }), null); // overlaps drive and goal
  assert.equal(applyMove(row, one, { axle: 1, size: 2 }), null); // overlaps the gear below
  assert.ok(hasRoom(row, one, 1, 1));
  assert.equal(applyMove(row, one, { axle: 0, size: 0 })!.placed, "00");
  assert.equal(applyMove(row, start, { axle: 0, size: 0 }), null);
  assert.equal(leftOf(row, one, 1), 1);
  const scarce = { ...row, stock: [1, 0, 0] as GearsData["stock"] };
  assert.equal(applyMove(scarce, applyMove(scarce, initState(scarce), { axle: 0, size: 1 })!, { axle: 1, size: 1 }), null); // none left
});

test("a goal that turns the wrong way or a jam is no solution", () => {
  const wrong: GearsData = { ...row, gears: [row.gears[0]!, { ...gear(4, 2, 1), kind: "goal", spin: -1 }] };
  assert.equal(isSolved(wrong, play(wrong, [{ axle: 0, size: 1 }])), false);
  const jam: GearsData = { width: 5, height: 6, gears: [{ ...gear(0, 0, 1), kind: "drive", spin: 1 }, { ...gear(0, 4, 3), kind: "goal", spin: -1 }], axles: [{ x: 3, y: 0 }], stock: [0, 1, 0] };
  const jammed = play(jam, [{ axle: 0, size: 2 }]);
  assert.deepEqual([runState(jam, jammed).jams.length, isSolved(jam, jammed)], [1, false]);
});

test("moves from outside are checked", () => {
  for (const move of [{ axle: 2, size: 1 }, { axle: -1, size: 1 }, { axle: 0.5, size: 1 }, { axle: 0, size: 4 }, { axle: 0, size: "1" }, { axle: 0 }, { axle: "0", size: 1 }] as never[]) assert.equal(applyMove(row, initState(row), move), null);
});

test("problems", () => {
  const codes = (d: GearsData) => findProblems(d).map((p) => p.code);
  assert.deepEqual(codes(row), []);
  assert.deepEqual(codes(createDefault()), ["no-axle"]);
  assert.deepEqual(codes({ ...row, gears: [], stock: [0, 0, 0] }), ["no-drive", "no-goal", "no-stock"]);
  assert.deepEqual(findProblems({ ...row, axles: [...row.axles, { x: 1, y: 2 }] }), [{ code: "blocked", at: [{ x: 1, y: 2 }] }]);
  assert.deepEqual(codes({ ...row, gears: [...row.gears, { ...gear(4, 3, 1), kind: "fixed" }] }), ["overlap"]);
  assert.deepEqual(codes({ ...row, axles: [{ x: 2, y: 4 }], gears: [...row.gears, { ...gear(2, 2, 1), kind: "fixed" }] }), ["solved"]);
  assert.deepEqual(codes({ width: 6, height: 8, gears: [{ ...gear(0, 0, 1), kind: "drive", spin: 1 }, { ...gear(0, 4, 3), kind: "goal", spin: -1 }, { ...gear(3, 0, 2), kind: "fixed" }], axles: [{ x: 5, y: 7 }], stock: [1, 0, 0] }), ["jammed"]);
});

test("examples survive a round trip, bad data is refused", () => {
  for (const { doc } of gearsExamples) assert.deepEqual(validate(JSON.parse(JSON.stringify(doc.data))), doc.data);
  const g = row.gears;
  const bad: unknown[] = [
    null, {}, { ...row, width: 2 }, { ...row, height: 11 }, { ...row, gears: null }, { ...row, axles: [{ x: 5, y: 0 }] }, { ...row, axles: [{ x: 0, y: 2 }] },
    { ...row, axles: [row.axles[0], row.axles[0]] }, { ...row, axles: Array(15).fill({ x: 1, y: 1 }) }, { ...row, stock: [1, 1] }, { ...row, stock: [7, 0, 0] }, { ...row, stock: [0, 0, 0] },
    { ...row, gears: [g[0], { ...g[1], spin: 0 }] }, { ...row, gears: [g[0], { ...g[1], size: 4 }] }, { ...row, gears: [g[0], { ...g[1], kind: "x" }] }, { ...row, gears: [g[0], { ...g[1], kind: "drive" }] }, { ...row, gears: [null] },
  ];
  for (const raw of bad) assert.throws(() => validate(raw), JSON.stringify(raw));
  assert.deepEqual(parseDraft({ ...row, extra: 1 }), row);
});
