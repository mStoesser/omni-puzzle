import { test } from "node:test";
import assert from "node:assert/strict";
import { bitsUpTo, digitSteps, orderOf, solveDigits } from "./digit-solver.ts";
import type { DigitPuzzle, Group, Op } from "./digit-solver.ts";
import { pick, seeded } from "./random.ts";

const latin = (n: number, groups: Group[]): DigitPuzzle => {
  const r = [...Array(n).keys()];
  return {
    max: n,
    start: Array<number>(n * n).fill(bitsUpTo(n)),
    units: [...r.map((y) => r.map((x) => y * n + x)), ...r.map((x) => r.map((y) => y * n + x))].map((cells) => ({ cells, full: true })),
    groups,
  };
};

const result = (op: Op, d: number[]) =>
  op === "+" ? d.reduce((a, b) => a + b) : op === "*" ? d.reduce((a, b) => a * b) : op === "-" ? Math.abs(d[0]! - d[1]!) : Math.max(...d) / Math.min(...d);

/** All Latin squares of size 3 and 4 by plain trying. */
function squares(n: number): string[] {
  const out: string[] = [];
  const go = (s: string) => {
    if (s.length === n * n) return void out.push(s);
    const [x, y] = [s.length % n, Math.floor(s.length / n)];
    for (let d = 1; d <= n; d++) {
      const row = s.slice(y * n);
      if (row.includes(String(d)) || Array.from({ length: y }, (_, k) => s[k * n + x]).includes(String(d))) continue;
      go(s + d);
    }
  };
  go("");
  return out;
}

test("solveDigits agrees with trying all Latin squares", () => {
  const all = squares(4);
  assert.equal(all.length, 576);
  const random = seeded(7);
  const seen: Record<string, number> = {};
  for (let i = 0; i < 400; i++) {
    const from = pick(all, random);
    const groups: Group[] = [];
    // A few groups of neighbors with the results of one square, sometimes one is wrong.
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x += 2) {
        const cells = random() < 0.5 && y < 3 ? [y * 4 + x, y * 4 + x + 1, y * 4 + x + 4] : [y * 4 + x, y * 4 + x + 1];
        const digits = cells.map((c) => Number(from[c]));
        const op = pick(cells.length > 2 ? (["+", "*"] as const) : (["+", "-", "*", "/"] as const), random);
        if (op === "/" && result(op, digits) % 1 !== 0) continue;
        groups.push({ cells, op, target: result(op, digits) });
      }
    }
    if (random() < 0.3) groups[0]!.target += 1;
    const fits = all.filter((s) => groups.every((g) => result(g.op, g.cells.map((c) => Number(s[c]))) === g.target));
    const { status, solutions } = solveDigits(latin(4, groups));
    assert.equal(status, fits.length === 0 ? "unsolvable" : fits.length === 1 ? "unique" : "ambiguous");
    for (const s of solutions) assert.ok(fits.includes(s));
    seen[status] = (seen[status] ?? 0) + 1;
  }
  assert.ok(seen.unique! > 50 && seen.ambiguous! > 30 && seen.unsolvable! > 20, JSON.stringify(seen));
});

test("long sums of different digits: only possible digits stay", () => {
  // One row of five cells; 15 = 1+2+3+4+5, 16 = 1+2+3+4+6.
  const row = (target: number, start: number[]): DigitPuzzle => ({ max: 9, start, units: [{ cells: [0, 1, 2, 3, 4], full: false }], groups: [{ cells: [0, 1, 2, 3, 4], op: "+", target }] });
  const any = bitsUpTo(9);
  const only = (...d: number[]) => d.reduce((b, x) => b | (1 << x), 0);
  assert.deepEqual(solveDigits(row(16, [only(6, 7), only(1), only(2, 3), only(3), any])).solutions, ["61234"]);
  assert.equal(solveDigits(row(15, [only(6), any, any, any, any])).status, "unsolvable");
  assert.equal(solveDigits(row(15, [any, any, any, any, any])).status, "ambiguous");
});

test("digitSteps and orderOf", () => {
  const puzzle = latin(3, [{ cells: [0, 1, 3], op: "+", target: 4 }]);
  // 1+1+2 = 4 with 1 twice only at cells 1 and 3.
  assert.deepEqual(solveDigits(puzzle).solutions.map((s) => s.slice(0, 2)), ["21"]);
  assert.equal(digitSteps(puzzle), 0);
  const [solution] = solveDigits(puzzle).solutions;
  const order = orderOf(puzzle, "2........", solution!);
  assert.equal(order.length, 8);
  assert.ok(!order.includes(0));
});
