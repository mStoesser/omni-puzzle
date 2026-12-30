import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { tentsExamples } from "./examples.ts";
import { applyMove, counts, initState, isSolved } from "./logic.ts";
import type { TentsData, TentsState } from "./logic.ts";
import { analyze, measure, solve } from "./solver.ts";

const limits = { maxNodes: 1 };

/** All solutions by trying every set of tents. */
function brute(data: TentsData): string[] {
  const base = data.rows.join("");
  const free = [...base].flatMap((c, i) => (c === "." ? [i] : []));
  const out: string[] = [];
  const total = data.across.reduce((a, b) => a + b, 0);
  const go = (at: number, left: number, cells: string) => {
    if (left === 0) {
      if (isSolved(data, { cells })) out.push(cells);
      return;
    }
    for (let i = at; i <= free.length - left; i++) go(i + 1, left - 1, cells.slice(0, free[i]) + "A" + cells.slice(free[i]! + 1));
  };
  go(0, total, base);
  return out;
}

test("the search agrees with trying everything on small random boards", () => {
  const random = seeded(9);
  const seen = new Set<string>();
  for (let i = 0; i < 2500; i++) {
    const trees = 2 + Math.floor(random() * 3);
    const cells = Array<string>(16).fill(".");
    for (let k = 0; k < trees; k++) cells[Math.floor(random() * 16)] = "T";
    const count = cells.filter((c) => c === "T").length;
    const tents = [...cells];
    for (let k = 0; k < count; k++) {
      const at = Math.floor(random() * 16);
      if (tents[at] === ".") tents[at] = "A";
    }
    const text = cells.join("");
    const data: TentsData = { rows: [0, 4, 8, 12].map((k) => text.slice(k, k + 4)), ...counts(tents.join(""), 4) };
    if (data.across.reduce((a, b) => a + b, 0) !== count) continue;
    const all = brute(data);
    const { status, solutions } = analyze(data);
    seen.add(status);
    assert.equal(status, all.length === 0 ? "none" : all.length === 1 ? "unique" : "multiple", JSON.stringify(data));
    for (const s of solutions) assert.ok(all.includes(s));
  }
  assert.deepEqual([...seen].sort(), ["multiple", "none", "unique"]);
});

test("solve takes wrong tents away and adds the missing ones", () => {
  for (const { id, doc } of tentsExamples) {
    let state: TentsState = initState(doc.data);
    const free = [...state.cells].flatMap((c, i) => (c === "." ? [i] : []));
    state = applyMove(doc.data, state, { cells: free.filter((_, i) => i % 4 === 0), mark: "A" })!;
    state = applyMove(doc.data, state, { cells: free.filter((_, i) => i % 4 === 1), mark: "x" })!;
    const result = solve(doc.data, limits, state);
    assert.ok(result.status === "solved");
    for (const move of result.moves) state = applyMove(doc.data, state, move)!;
    assert.ok(isSolved(doc.data, state), id);
    assert.deepEqual(solve(doc.data, limits, state), { status: "solved", moves: [] });
  }
  assert.deepEqual(solve({ rows: ["....", ".T..", "....", "...."], across: [1, 0, 0, 0], down: [1, 0, 0, 0] }, limits), { status: "unsolvable" });
});

test("the examples have every level", () => {
  assert.deepEqual(tentsExamples.map((e) => measure(e.doc.data)), [1, 1, 2, 3]);
});
