import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, createDefault, discsOn, findProblems, initState, isSolved, topDisc, validate } from "./logic.ts";
import type { HanoiData } from "./logic.ts";

const data: HanoiData = { pegs: 3, start: "0010", goal: "2222" };

test("validate returns a clean copy and refuses broken data", () => {
  assert.deepEqual(validate({ ...data, extra: 1 }), data);
  assert.deepEqual(validate(createDefault()), createDefault());
  const bad = [null, {}, { ...data, pegs: 2 }, { ...data, pegs: 5 }, { ...data, pegs: "3" }, { ...data, start: "0" }, { ...data, start: "00000000", goal: "22222222" }, { ...data, start: "0030" }, { ...data, goal: "222" }, { ...data, start: [0, 0, 1, 0] }, { ...data, start: "2222" }];
  for (const raw of bad) assert.throws(() => validate(raw), JSON.stringify(raw));
  assert.deepEqual(findProblems({ ...data, goal: data.start }), ["already-solved"]);
});

test("only the top disc moves, and never onto a smaller one", () => {
  const start = initState(data);
  assert.equal(topDisc(start.discs, 0), 0);
  assert.equal(topDisc(start.discs, 2), -1);
  assert.deepEqual(discsOn(start.discs, 0), [3, 1, 0]);
  assert.deepEqual(applyMove(data, start, { from: 0, to: 1 }), { discs: "1010" });
  assert.equal(applyMove(data, start, { from: 1, to: 0 }), null, "larger on smaller");
  assert.equal(applyMove(data, start, { from: 2, to: 0 }), null, "nothing there");
  for (const move of [null, {}, { from: 0, to: 0 }, { from: 0, to: 3 }, { from: -1, to: 0 }, { from: "0", to: 1 }]) assert.equal(applyMove(data, start, move as never), null);
  assert.ok(isSolved(data, { discs: "2222" }) && !isSolved(data, start));
});
