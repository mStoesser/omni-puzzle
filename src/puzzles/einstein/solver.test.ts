import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { einsteinExamples } from "./examples.ts";
import { CLUE_KINDS, applyMove, holds, initState, isPlaceKind, isSolved } from "./logic.ts";
import type { Clue, EinsteinData, EinsteinState, Item } from "./logic.ts";
import { measure, solutions, solve } from "./solver.ts";

const limits = { maxNodes: 1 };

test("finds exactly the arrangements that fit (compared with trying all)", () => {
  const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  const random = seeded(5);
  const int = (n: number) => Math.floor(random() * n);
  const seen = [0, 0, 0];
  for (let i = 0; i < 1500; i++) {
    const clues = Array.from({ length: 1 + int(6) }, (): Clue => {
      const kind = CLUE_KINDS[int(CLUE_KINDS.length)]!;
      const a: Item = [int(3), int(3)];
      return isPlaceKind(kind) ? { kind, a, place: int(3) } : { kind, a, b: [int(3), int(3)] };
    });
    const all: number[][][] = [];
    for (const x of orders) for (const y of orders) for (const z of orders) if (clues.every((c) => holds(c, ([k, v]) => [x, y, z][k]![v]!))) all.push([x, y, z]);
    const { found, complete } = solutions({ places: 3, categories: Array.from({ length: 3 }, () => ({ name: "", values: ["", "", ""] })), clues });
    assert.ok(complete);
    assert.equal(found.length, Math.min(2, all.length), JSON.stringify(clues));
    for (const f of found) assert.ok(all.some((a) => JSON.stringify(a) === JSON.stringify(f)));
    seen[found.length]!++;
  }
  assert.ok(seen.every((n) => n > 10), String(seen));
});

const run = (data: EinsteinData, from: EinsteinState) => {
  const result = solve(data, limits, from);
  assert.equal(result.status, "solved");
  return result.status === "solved" ? { moves: result.moves, end: result.moves.reduce<EinsteinState>((s, m) => applyMove(data, s, m)!, from) } : { moves: [], end: from };
};

test("hints solve every example, also after mistakes", () => {
  for (const { doc } of einsteinExamples) {
    const { data } = doc;
    const { end, moves } = run(data, initState(data));
    assert.ok(isSolved(data, end));
    assert.equal(moves.length, data.places * data.categories.length);
    const first = moves[0]!;
    const wrong = applyMove(data, initState(data), { ...first, value: (first.value + 1) % data.places })!;
    const again = run(data, wrong);
    assert.deepEqual([again.moves[0]!.category, again.moves[0]!.place], [first.category, first.place]);
    assert.ok(isSolved(data, again.end));
    assert.deepEqual(run(data, end).moves, []);
  }
});

test("the first hint can be deduced: contradictory clues have no solution", () => {
  const data = einsteinExamples[0]!.doc.data;
  assert.equal(solve({ ...data, clues: [...data.clues, { kind: "next", a: [0, 0], b: [0, 0] }] }, limits).status, "unsolvable");
});

test("levels", () => {
  const levels = einsteinExamples.map((e) => measure(e.doc.data));
  assert.deepEqual(levels.slice(0, 4), levels.slice(4));
  assert.equal(levels[0], 1);
  assert.deepEqual(levels.slice(0, 4), [...levels.slice(0, 4)].sort((a, b) => a - b));
});
