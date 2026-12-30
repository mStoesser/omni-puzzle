import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, createDefault, dots, initState, isSolved, neighbours, openCells, validate, width } from "./logic.ts";
import type { FlowData, FlowState } from "./logic.ts";
import { hasUniqueSolution, randomBoard, solve } from "./solver.ts";

const limits = { maxNodes: 40_000 }; // the server's limit

function rng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** All solutions, counted by trying every path (slow, small boards only). */
function count(data: FlowData): number {
  const cells = data.rows.join("");
  const pairs = [...dots(data)];
  const used = new Set<number>();
  const color = (i: number): number => {
    if (i === pairs.length) return used.size === openCells(data) ? 1 : 0;
    const [from, to] = pairs[i]![1] as [number, number];
    const walk = (cell: number): number => {
      used.add(cell);
      let sum = 0;
      if (cell === to) sum = color(i + 1);
      else for (const n of neighbours(data, cell)) if (!used.has(n) && (n === to || cells[n] === ".")) sum += walk(n);
      used.delete(cell);
      return sum;
    };
    return walk(from);
  };
  return color(0);
}

function finish(data: FlowData, from: FlowState): { state: FlowState; moves: number } {
  const result = solve(data, limits, from);
  assert.equal(result.status, "solved");
  if (result.status !== "solved") throw new Error();
  const state = result.moves.reduce((s, m) => {
    const next = applyMove(data, s, m);
    assert.ok(next, "refused move");
    return next;
  }, from);
  return { state, moves: result.moves.length };
}

test("agrees with trying every path, on random dots and walls", () => {
  const random = rng(5);
  const seen = { none: 0, one: 0, many: 0 };
  for (let i = 0; i < 600; i++) {
    const w = 3 + Math.floor(random() * 2);
    const h = 3 + Math.floor(random() * 2);
    const cells = new Array<string>(w * h).fill(".");
    const free = () => {
      for (;;) {
        const c = Math.floor(random() * w * h);
        if (cells[c] === ".") return c;
      }
    };
    for (let n = Math.floor(random() * 3); n > 0; n--) cells[free()] = "#";
    for (const c of "abc".slice(0, 1 + Math.floor(random() * 3))) for (let n = 0; n < 2; n++) cells[free()] = c;
    const data = { rows: Array.from({ length: h }, (_, y) => cells.slice(y * w, (y + 1) * w).join("")) };
    const solutions = count(data);
    const result = solve(data, limits);
    assert.equal(result.status, solutions > 0 ? "solved" : "unsolvable", data.rows.join("/"));
    assert.equal(hasUniqueSolution(data, limits), solutions === 0 ? null : solutions === 1, data.rows.join("/"));
    if (solutions > 0) assert.ok(isSolved(data, finish(data, initState(data)).state));
    seen[solutions === 0 ? "none" : solutions === 1 ? "one" : "many"]++;
  }
  assert.ok(seen.none > 20 && seen.one > 20 && seen.many > 20, JSON.stringify(seen));
});

test("random boards of every size are valid and solved within the server's limit, one move per color", () => {
  const random = rng(11);
  for (const [w, h] of [[3, 3], [4, 7], [9, 5], [8, 8], [9, 9], [9, 9]] as const) {
    for (const colors of [1, 2, Math.min(10, Math.floor((w * h) / 6))]) {
      const data = randomBoard(w, h, colors, random);
      assert.deepEqual(validate(data), data);
      assert.equal(width(data), w);
      const { state, moves } = finish(data, initState(data));
      assert.ok(isSolved(data, state));
      assert.equal(moves, colors);
    }
  }
});

test("gives up at the limit", () => {
  assert.deepEqual(solve(randomBoard(9, 9, 3, rng(1)), { maxNodes: 10 }), { status: "aborted" });
});

test("from a running attempt: finished paths stay if they can, wrong ones are redrawn", () => {
  const board: FlowData = { rows: ["a..a", "b..b", "c..c"] };
  const direct = applyMove(board, initState(board), { color: "b", path: [7, 6, 5, 4] })!;
  const rest = solve(board, limits, direct);
  assert.deepEqual(rest.status === "solved" && rest.moves.map((m) => m.color), ["a", "c"], "drawn backwards counts too");
  // A half-drawn path is redrawn in one move.
  const half = applyMove(board, initState(board), { color: "a", path: [0, 1] })!;
  assert.equal(finish(board, half).moves, 3);
  // A finished path that blocks the others is replaced.
  const wrong: FlowData = { rows: ["a#a", "...", "b.b"] };
  const blocked = applyMove(wrong, initState(wrong), { color: "b", path: [6, 3, 4, 5, 8] })!;
  const end = finish(wrong, blocked);
  assert.equal(end.moves, 2);
  assert.ok(isSolved(wrong, end.state));
});

test("the default board has exactly one solution", () => {
  assert.equal(hasUniqueSolution(createDefault(), limits), true);
});
