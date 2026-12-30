import { test } from "node:test";
import assert from "node:assert/strict";
import { breadthFirst } from "../../core/search.ts";
import { applyMove, initState, isSolved } from "./logic.ts";
import type { WaterData, WaterMove, WaterState } from "./logic.ts";
import { lowerBound, solve } from "./solver.ts";

let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function mix(size: number, colors: string, empty: number): WaterData {
  const water = [...colors.repeat(size)];
  for (let k = water.length - 1; k > 0; k--) {
    const j = Math.floor(random() * (k + 1));
    [water[k], water[j]] = [water[j]!, water[k]!];
  }
  const count = colors.length;
  return { size, glasses: [...Array.from({ length: count }, (_, i) => water.slice(i * size, (i + 1) * size).join("")), ...Array<string>(empty).fill("")] };
}

/** Plain breadth-first search over all moves the rules allow. */
function brute(data: WaterData, from: WaterState) {
  const n = data.glasses.length;
  return breadthFirst<WaterState, WaterMove>({
    start: from,
    key: (s) => s.glasses.join("|"),
    *next(s) {
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
        const child = applyMove(data, s, { from: a, to: b });
        if (child) yield [{ from: a, to: b }, child] as const;
      }
    },
    isGoal: (s) => isSolved(data, s),
  }, { maxNodes: 300_000 });
}

test("the solver finds the fewest pours, also from the middle of a game", () => {
  const seen = { solved: 0, unsolvable: 0 };
  // "aab": a color that fills two glasses.
  for (const [size, colors, empty] of [[2, "abcd", 1], [3, "abc", 1], [3, "aab", 1], [3, "abc", 2], [4, "abc", 1], [4, "ab", 1]] as const) {
    for (let i = 0; i < 25; i++) {
      const data = mix(size, colors, empty);
      let state = initState(data);
      if (i % 2) for (let k = 0; k < 3; k++) state = applyMove(data, state, { from: Math.floor(random() * data.glasses.length), to: Math.floor(random() * data.glasses.length) }) ?? state;
      const expected = brute(data, state);
      const result = solve(data, { maxNodes: 300_000 }, state);
      assert.notEqual(expected.status, "aborted");
      assert.equal(result.status, expected.status, JSON.stringify(state));
      if (result.status === "aborted") continue;
      seen[result.status]++;
      if (result.status !== "solved" || expected.status !== "solved") continue;
      assert.equal(result.moves.length, expected.moves.length, JSON.stringify(state));
      assert.ok(lowerBound(state.glasses, size) <= expected.moves.length);
      const end = result.moves.reduce((s, m) => applyMove(data, s, m)!, state);
      assert.ok(isSolved(data, end));
    }
  }
  assert.ok(seen.solved > 60 && seen.unsolvable > 5, JSON.stringify(seen));
});

test("gives up at the limit, needs nothing for a solved state", () => {
  const data = mix(4, "abcdef", 2);
  assert.equal(solve(data, { maxNodes: 5 }).status, "aborted");
  assert.deepEqual(solve(data, { maxNodes: 5 }, { glasses: ["aaaa", ""] }), { status: "solved", moves: [] });
});

test("the largest boards stay within the server's limit", () => {
  for (let i = 0; i < 5; i++) assert.equal(solve(mix(6, "abcdefghij", 2), { maxNodes: 40_000 }).status, "solved");
});
