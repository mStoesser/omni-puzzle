import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { randomCut } from "./edit.ts";
import { shapesExamples } from "./examples.ts";
import { applyMove, fromCut, initState, isSolved, occupied, validate } from "./logic.ts";
import type { ShapesData, ShapesState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

const limits = { maxNodes: 40_000 }; // as on the server

function finish(data: ShapesData, from: ShapesState = initState(data)) {
  const result = solve(data, limits, from);
  assert.equal(result.status, "solved");
  if (result.status !== "solved") throw new Error();
  const end = result.moves.reduce<ShapesState>((s, m) => applyMove(data, s, m)!, from);
  assert.ok(isSolved(data, end));
  assert.ok(occupied(data, end).every((p, c) => (p === -1) === (data.figure.join("")[c] === ".")));
  return result.moves;
}

test("examples are solvable within the server's limit, one move per piece, and get harder", () => {
  for (const { doc } of shapesExamples) assert.equal(finish(doc.data).length, doc.data.pieces.length);
  assert.deepEqual(shapesExamples.map((e) => measure(e.doc.data)), [1, 2, 2, 3]);
});

test("random cuts are always solved", () => {
  const random = seeded(3);
  for (const rows of [Array(6).fill("##########"), Array(6).fill("######"), ["#...#", "##.##", "#####", ".###."]] as string[][]) {
    for (const flip of [true, false]) for (let i = 0; i < 12; i++) finish(validate(randomCut(fromCut(rows, flip), random)));
  }
});

test("impossible and too long", () => {
  const twoSquares = { figure: ["####", "#..#", "####"], pieces: ["##/##", "##/##"], flip: true };
  assert.deepEqual(solve({ ...twoSquares, figure: ["####", "####"] }, limits).status, "solved");
  assert.equal(solve({ ...twoSquares, figure: ["###", "###", "##."] }, limits).status, "unsolvable");
  assert.equal(solve(shapesExamples[3]!.doc.data, { maxNodes: 5 }).status, "aborted");
});

test("goes on from a running attempt: right pieces stay, wrong ones go back", () => {
  const data = shapesExamples[2]!.doc.data;
  const moves = finish(data);
  const half = moves.slice(0, 3).reduce<ShapesState>((s, m) => applyMove(data, s, m)!, initState(data));
  assert.equal(finish(data, half).length, moves.length - 3);

  // Every place for the first two pieces: whatever goes wrong, the hints lead out of it.
  let corrected = 0;
  for (let turn = 0; turn < 8; turn++) {
    for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
      const state = applyMove(data, initState(data), { piece: 0, to: { x, y, turn } });
      if (state && finish(data, state).some((m) => m.to === null)) corrected++;
    }
  }
  assert.ok(corrected > 0);
});

test("two wrong pieces: the one that can stay stays", () => {
  const data = validate(fromCut(["AAB", "ABB", "CCC", "DDD"], true)); // two corners fill 3×2
  const corners = data.pieces.flatMap((p, i) => (p.includes("/") ? [i] : []));
  // Both corners lie so that no straight piece fits any more.
  let state = applyMove(data, initState(data), { piece: corners[0]!, to: { x: 0, y: 1, turn: 0 } })!;
  state = applyMove(data, state, { piece: corners[1]!, to: { x: 1, y: 2, turn: 2 } })!;
  finish(data, state);
});
