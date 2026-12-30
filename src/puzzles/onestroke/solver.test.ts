import { test } from "node:test";
import assert from "node:assert/strict";
import { pick, seeded, shuffled } from "../../core/random.ts";
import { onestrokeExamples } from "./examples.ts";
import { applyMove, initState, isSolved, lineTo, nextPoints, usedPoints } from "./logic.ts";
import type { Line, OneStrokeData, OneStrokeState } from "./logic.ts";
import { analyze, measure, solve } from "./solver.ts";

const limits = { maxNodes: 40_000 };

/** Points one can begin at, by simply trying everything. */
function brute(data: OneStrokeData): number[] {
  const go = (at: number, used: Set<number>): boolean =>
    used.size === data.lines.length ||
    [...usedPoints(data)].some((p) => {
      const line = lineTo(data, at, p);
      return line >= 0 && !used.has(line) && go(p, new Set([...used, line]));
    });
  return [...usedPoints(data)].sort((a, b) => a - b).filter((p) => go(p, new Set()));
}

test("analyze agrees with trying everything, with and without one-way streets", () => {
  const random = seeded(5);
  const all: Line[] = [[0, 1], [1, 2], [0, 3], [1, 4], [2, 5], [3, 4], [4, 5], [0, 4], [1, 3], [1, 5], [2, 4]];
  const seen = { solvable: 0, unsolvable: 0 };
  for (let i = 0; i < 400; i++) {
    const lines = shuffled(all, random).slice(0, 4 + (i % 6)).map(([a, b]): Line => (random() < 0.5 ? [a, b] : random() < 0.5 ? [a, b, 1] : [b, a, 1]));
    const data = { width: 3, height: 2, lines };
    const result = analyze(data);
    const starts = brute(data);
    assert.deepEqual(result, { status: starts.length > 0 ? "solvable" : "unsolvable", starts }, JSON.stringify(data));
    seen[starts.length > 0 ? "solvable" : "unsolvable"]++;
  }
  assert.ok(seen.solvable > 40 && seen.unsolvable > 40, JSON.stringify(seen));
});

test("solve finishes the examples, also after a random beginning", () => {
  const random = seeded(3);
  for (const { id, doc } of onestrokeExamples) {
    for (let i = 0; i < 12; i++) {
      let state: OneStrokeState = initState();
      if (i > 0) state = applyMove(doc.data, state, { to: pick([...usedPoints(doc.data)], random) })!;
      for (let n = 0; n < i; n++) {
        const next = nextPoints(doc.data, state);
        if (next.length > 0) state = applyMove(doc.data, state, { to: pick(next, random) })!;
      }
      const result = solve(doc.data, limits, state);
      assert.ok(result.status === "solved", id);
      for (const move of result.moves) state = applyMove(doc.data, state, move)!;
      assert.ok(isSolved(doc.data, state), id);
    }
  }
});

test("levels of the examples; they can begin only in some places", () => {
  assert.deepEqual(onestrokeExamples.map((e) => measure(e.doc.data)), [1, 2, 3, 3]);
  for (const { id, doc } of onestrokeExamples) {
    const { starts } = analyze(doc.data);
    assert.ok(starts.length > 0, id);
  }
});
