import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { kakuroExamples } from "./examples.ts";
import { applyMove, initState, isSolved, runsOf } from "./logic.ts";
import type { KakuroData } from "./logic.ts";
import { analyze, measure, solve } from "./solver.ts";

test("analyze agrees with trying all digits on a small board", () => {
  const random = seeded(3);
  const rows = ["####", "#..#", "#...", "##.."];
  const runs = runsOf({ rows });
  const white = [5, 6, 9, 10, 11, 14, 15];
  // All ways to fill the seven cells without a repetition, by their sums.
  const bySums = new Map<string, number>();
  const digits = new Map<number, number>();
  const go = (i: number) => {
    if (i === white.length) {
      const key = runs.map((r) => r.cells.reduce((a, c) => a + digits.get(c)!, 0)).join();
      bySums.set(key, (bySums.get(key) ?? 0) + 1);
      return;
    }
    for (let d = 1; d <= 9; d++) {
      if (runs.some((r) => r.cells.includes(white[i]!) && r.cells.some((c) => white.indexOf(c) < i && digits.get(c) === d))) continue;
      digits.set(white[i]!, d);
      go(i + 1);
    }
  };
  go(0);
  const keys = [...bySums.keys()];
  const seen: Record<string, number> = {};
  const check = (key: string) => {
    const sums = key.split(",").map(Number);
    const data: KakuroData = { rows, across: sums.slice(0, 3), down: sums.slice(3) };
    const count = bySums.get(key) ?? 0;
    const { status } = analyze(data);
    assert.equal(status, count === 0 ? "unsolvable" : count === 1 ? "unique" : "ambiguous", key);
    seen[status] = (seen[status] ?? 0) + 1;
  };
  for (let i = 0; i < 400; i++) check(keys[Math.floor(random() * keys.length)]!);
  keys.filter((k) => bySums.get(k) === 1).slice(0, 100).forEach(check);
  for (let i = 0; i < 100; i++) check(runs.map((r) => (r.cells.length === 2 ? 3 : 6) + Math.floor(random() * 15)).join());
  assert.ok(seen.unique! >= 100 && seen.ambiguous! > 100 && seen.unsolvable! > 30, JSON.stringify(seen));
});

test("solve corrects wrong digits and fills the rest", () => {
  const random = seeded(6);
  for (const { id, doc } of kakuroExamples) {
    let state = initState(doc.data);
    for (let i = 0; i < 40; i++) state = applyMove(doc.data, state, { cell: Math.floor(random() * state.cells.length), digit: 1 + Math.floor(random() * 9) }) ?? state;
    const result = solve(doc.data, { maxNodes: 1 }, state);
    assert.ok(result.status === "solved");
    for (const move of result.moves) state = applyMove(doc.data, state, move)!;
    assert.ok(isSolved(doc.data, state), id);
  }
});

test("the examples get harder", () => {
  assert.deepEqual(kakuroExamples.map((e) => measure(e.doc.data)), [1, 2, 2, 3]);
});
