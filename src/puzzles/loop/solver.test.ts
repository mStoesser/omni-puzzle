import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { loopExamples } from "./examples.ts";
import { borderOf } from "./edit.ts";
import { applyMove, initState, isSolved, linesAround, shapeOf } from "./logic.ts";
import type { LoopData, LoopMove } from "./logic.ts";
import { analyze, measure, solve } from "./solver.ts";

const limits = { maxNodes: 1 };

test("analyze agrees with trying every shape on 4×4", () => {
  // Every closed line is the border of the cells inside it, so all lines come from the 2^16 shapes.
  const shape = shapeOf(4, 4);
  type Loop = { edges: string; around: number[] };
  const loops: Loop[] = [];
  for (let bits = 1; bits < 65536; bits++) {
    const cells = Array.from({ length: 16 }, (_, i) => ((bits >> i) & 1 ? "#" : ".")).join("");
    const edges = borderOf([0, 4, 8, 12].map((i) => cells.slice(i, i + 4)));
    if (edges) loops.push({ edges, around: linesAround(shape, edges) });
  }
  assert.equal(loops.length, 9349, "known number of closed lines on this grid");
  const random = seeded(4);
  const seen: Record<string, number> = {};
  for (let i = 0; i < 600; i++) {
    // Numbers of a random line, some left out, sometimes one of them wrong.
    const from: Loop = loops[Math.floor(random() * loops.length)]!;
    const cells: string[] = from.around.map((n) => (n > 3 || random() < 0.5 ? "." : String(n)));
    if (random() < 0.4) cells[Math.floor(random() * 16)] = String(Math.floor(random() * 4));
    const data: LoopData = { rows: [0, 4, 8, 12].map((k) => cells.slice(k, k + 4).join("")) };
    const all = loops.filter((l) => cells.every((c, k) => c === "." || Number(c) === l.around[k]));
    const { status, solutions } = analyze(data);
    assert.equal(status, all.length === 0 ? "unsolvable" : all.length === 1 ? "unique" : "ambiguous", JSON.stringify(data));
    for (const s of solutions) assert.ok(all.some((l) => l.edges === s));
    seen[status] = (seen[status] ?? 0) + 1;
  }
  assert.ok(seen.unique! > 50 && seen.ambiguous! > 50 && seen.unsolvable! > 50, JSON.stringify(seen));
});

test("solve reaches the only solution, also with wrong lines and marks", () => {
  const random = seeded(2);
  for (const { id, doc } of loopExamples) {
    let state = initState(doc.data);
    for (let i = 0; i < 30; i++) {
      const move: LoopMove = { edge: Math.floor(random() * state.edges.length), to: random() < 0.6 ? "-" : "x" };
      state = applyMove(doc.data, state, move) ?? state;
    }
    const result = solve(doc.data, limits, state);
    assert.ok(result.status === "solved");
    for (const move of result.moves) state = applyMove(doc.data, state, move)!;
    assert.ok(isSolved(doc.data, state), id);
  }
});

test("the examples get harder", () => {
  assert.deepEqual(loopExamples.map((e) => measure(e.doc.data)), [1, 2, 2, 3]);
});
