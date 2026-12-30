import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded, shuffled } from "../../core/random.ts";
import { minesExamples } from "./examples.ts";
import { applyMove, initState, isSolved, mineCount, neighbors, numbersOf } from "./logic.ts";
import type { MinesData, MinesState } from "./logic.ts";
import { findSafe, measure, solve } from "./solver.ts";

const limits = { maxNodes: 1 };

/** Free in every way to place all mines that fits the open numbers, by trying them all. */
function brute(data: MinesData, cells: string): number[] {
  const near = neighbors(5, 5);
  const numbers = numbersOf(data);
  const covered = [...cells].flatMap((c, i) => (c !== "o" ? [i] : []));
  const ever = new Set<number>();
  const go = (at: number, left: number, chosen: Set<number>) => {
    if (left === 0) {
      if ([...cells].every((c, i) => c !== "o" || near[i]!.filter((n) => chosen.has(n)).length === numbers[i])) for (const c of chosen) ever.add(c);
      return;
    }
    for (let i = at; i <= covered.length - left; i++) {
      chosen.add(covered[i]!);
      go(i + 1, left - 1, chosen);
      chosen.delete(covered[i]!);
    }
  };
  go(0, mineCount(data), new Set());
  return covered.filter((c) => !ever.has(c));
}

test("findSafe finds only safe cells, and finds one whenever there is one", () => {
  const random = seeded(12);
  let stuck = 0;
  const levels = new Set<number>();
  for (let i = 0; i < 200; i++) {
    const chosen = new Set(shuffled(Array.from({ length: 24 }, (_, k) => k + 1), random).slice(0, 4 + (i % 5)));
    const data: MinesData = { rows: [0, 1, 2, 3, 4].map((y) => [0, 1, 2, 3, 4].map((x) => (chosen.has(y * 5 + x) ? "*" : ".")).join("")), start: 0 };
    let { cells } = initState(data);
    // A few more cells open, so the board looks different every time.
    for (const c of shuffled([...cells].flatMap((c, k) => (c !== "o" && !chosen.has(k) ? [k] : [])), random).slice(0, 5)) cells = applyMove(data, { cells }, { cell: c, act: "open" })?.cells ?? cells;
    if ([...cells].filter((c) => c !== "o").length === chosen.size) continue;
    const found = findSafe(data, cells);
    const all = brute(data, cells);
    if (typeof found === "string") {
      assert.equal(found, "stuck");
      assert.deepEqual(all, [], JSON.stringify({ data, cells }));
      stuck++;
    } else {
      assert.ok(found.safe.length > 0 && found.safe.every((c) => all.includes(c)), JSON.stringify({ data, cells }));
      if (found.level === 3) assert.deepEqual(found.safe, all);
      levels.add(found.level);
    }
  }
  assert.ok(stuck > 5, `only ${stuck} boards without a safe cell`);
  assert.deepEqual([...levels].sort(), [1, 2, 3]);
});

test("solve clears the examples, also with wrong flags; after a mine there is no way on", () => {
  for (const { id, doc } of minesExamples) {
    const start = initState(doc.data);
    let state: MinesState = start;
    for (let cell = 0; cell < 20; cell++) state = applyMove(doc.data, state, { cell, act: "flag" }) ?? state;
    const result = solve(doc.data, limits, state);
    assert.ok(result.status === "solved");
    for (const move of result.moves) state = applyMove(doc.data, state, move)!;
    assert.ok(isSolved(doc.data, state), id);
    const hit = applyMove(doc.data, start, { cell: doc.data.rows.join("").indexOf("*"), act: "open" })!;
    assert.deepEqual(solve(doc.data, limits, hit), { status: "unsolvable" });
  }
});

test("the examples have every level", () => {
  assert.deepEqual(minesExamples.map((e) => measure(e.doc.data)), [1, 2, 3, 2]);
});
