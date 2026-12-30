import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { bridgesExamples } from "./examples.ts";
import { applyMove, blocked, initState, isSolved, linksOf } from "./logic.ts";
import type { BridgesData } from "./logic.ts";
import { analyze, measure, solve } from "./solver.ts";

const limits = { maxNodes: 1 };

/** All solutions, by trying every number of bridges on every link. */
function brute(data: BridgesData): string[] {
  const links = linksOf(data);
  const found: string[] = [];
  const go = (bridges: string) => {
    if (bridges.length === links.length) {
      const free = [...bridges].every((n, i) => n === "0" || !blocked(data, bridges, i));
      if (free && isSolved(data, { bridges })) found.push(bridges);
      return;
    }
    for (let n = 0; n <= links[bridges.length]!.max; n++) go(bridges + n);
  };
  go("");
  return found;
}

test("analyze agrees with trying everything on small boards", () => {
  const random = seeded(8);
  const seen: Record<string, number> = {};
  for (let i = 0; i < 1500; i++) {
    // Islands on every second cell, so none of them touch; the middle row is shifted, so links cross.
    const digit = (p: number, max: number) => (random() < p ? String(1 + Math.floor(random() * max)) : ".");
    const line = () => `${digit(0.75, 3)}.${digit(0.6, 4)}.${digit(0.75, 3)}`;
    const data = { rows: [line(), ".....", line(), ".....", line()] };
    if (linksOf(data).length === 0 || linksOf(data).length > 9) continue;
    const all = brute(data);
    const { status, solutions } = analyze(data);
    assert.equal(status, all.length === 0 ? "unsolvable" : all.length === 1 ? "unique" : "ambiguous", JSON.stringify(data));
    for (const s of solutions) assert.ok(all.includes(s));
    seen[status] = (seen[status] ?? 0) + 1;
  }
  assert.ok(seen.unique! > 20 && seen.ambiguous! > 5 && seen.unsolvable! > 100, JSON.stringify(seen));
});

test("solve reaches the only solution, also with wrong bridges in the way", () => {
  const random = seeded(2);
  for (const { id, doc } of bridgesExamples) {
    let state = initState(doc.data);
    for (let i = 0; i < 25; i++) state = applyMove(doc.data, state, { link: Math.floor(random() * state.bridges.length) }) ?? state;
    const result = solve(doc.data, limits, state);
    assert.ok(result.status === "solved");
    for (const move of result.moves) state = applyMove(doc.data, state, move)!;
    assert.ok(isSolved(doc.data, state), id);
  }
});

test("the examples get harder", () => {
  assert.deepEqual(bridgesExamples.map((e) => measure(e.doc.data)), [1, 2, 3, 3]);
});
