import { test } from "node:test";
import assert from "node:assert/strict";
import { pick, seeded } from "../../core/random.ts";
import { mastermindExamples } from "./examples.ts";
import { applyMove, fitsTry, initState, isSolved, rate, signsOf } from "./logic.ts";
import type { MastermindData, MastermindState } from "./logic.ts";
import { candidates, measure, solve } from "./solver.ts";

const limits = { maxNodes: 40_000 };

test("finds the same codes as trying all of them", () => {
  const random = seeded(4);
  for (const repeats of [true, false]) {
    for (let i = 0; i < 60; i++) {
      const data: MastermindData = { kind: "letters", signs: 5, length: 4, repeats, tries: [] };
      const all = [...signsOf(data)];
      let codes = [""];
      for (let p = 0; p < 4; p++) codes = codes.flatMap((c) => all.filter((s) => repeats || !c.includes(s)).map((s) => c + s));
      const code = pick(codes, random);
      for (let n = 0; n < 1 + (i % 4); n++) {
        const attempt = Array.from({ length: 4 }, () => pick(all, random)).join("");
        data.tries.push({ code: attempt, ...rate(code, attempt) });
      }
      if (i % 5 === 0) data.tries[0] = { ...data.tries[0]!, right: 1, near: 1 }; // perhaps impossible
      const expected = codes.filter((c) => data.tries.every((t) => fitsTry(c, t)));
      assert.deepEqual(candidates(data), expected);
      assert.deepEqual(candidates(data, data.tries, 2), expected.slice(0, 2));
    }
  }
});

test("hints lead to the code, from the start and from a wrong one", () => {
  for (const { doc: { data } } of mastermindExamples) {
    const finish = (from: MastermindState) => {
      const result = solve(data, limits, from);
      assert.equal(result.status, "solved");
      if (result.status !== "solved") return [];
      assert.ok(isSolved(data, result.moves.reduce<MastermindState>((s, m) => applyMove(data, s, m)!, from)));
      return result.moves;
    };
    assert.equal(finish(initState(data)).length, data.length);
    const signs = signsOf(data);
    for (let shift = 0; shift < data.signs; shift++) {
      let state = initState(data);
      for (let at = 0; at < data.length; at++) state = applyMove(data, state, { at, sign: signs[(at + shift) % data.signs]! })!;
      finish(state);
    }
  }
  assert.equal(solve({ ...mastermindExamples[0]!.doc.data, tries: [{ code: "123", right: 0, near: 0 }, { code: "456", right: 0, near: 0 }] }, limits).status, "unsolvable");
});

test("levels", () => {
  assert.deepEqual(mastermindExamples.map((e) => measure(e.doc.data)), [1, 2, 2, 3]);
});
