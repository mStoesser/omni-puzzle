import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, createDefault, findProblems, hasMove, initState, isSolved, parseDraft, validate } from "./logic.ts";
import type { WaterData } from "./logic.ts";

const data: WaterData = { size: 3, glasses: ["abb", "baa", ""] };

test("validate accepts only playable glasses and returns a clean copy", () => {
  assert.deepEqual(validate({ ...createDefault(), extra: 1 }), createDefault());
  for (const bad of [null, [], {}, { size: 3 }, { size: 1, glasses: ["a", "b", ""] }, { size: 2.5, glasses: ["", "", ""] }, { size: 3, glasses: ["aab", "abb"] },
    { size: 3, glasses: ["aabb", "ab", ""] }, { size: 3, glasses: ["aak", "akk", ""] }, { size: 3, glasses: ["aab", 1, ""] }, { size: 3, glasses: Array(13).fill("") },
    { size: 3, glasses: ["", "", ""] }, { size: 3, glasses: ["aab", "ab", ""] }, { size: 3, glasses: ["aaa", "bbb", ""] }, { size: 2, glasses: ["ab", "bc", "ca"] }]) {
    assert.throws(() => validate(bad), JSON.stringify(bad));
  }
});

test("findProblems names what is wrong with a draft", () => {
  const problems = (size: number, glasses: string[]) => findProblems(parseDraft({ size, glasses }));
  assert.deepEqual(problems(3, ["", "", ""]), [{ code: "no-water" }]);
  assert.deepEqual(problems(3, ["aab", "a", ""]), [{ code: "color-count", color: "b", missing: 2 }]);
  assert.deepEqual(problems(3, ["aaa", "", ""]), [{ code: "already-solved" }]);
  assert.deepEqual(problems(2, ["ab", "bc", "ca"]), [{ code: "no-space" }]);
  assert.deepEqual(problems(2, ["ab", "ba", "aa"]), [{ code: "no-space" }], "a color may fill several glasses");
  assert.deepEqual(findProblems(data), []);
});

test("pouring moves all of the top color that fits and leaves the old state alone", () => {
  const start = initState(data);
  const one = applyMove(data, start, { from: 0, to: 2 })!;
  assert.deepEqual(one.glasses, ["a", "baa", "bb"]);
  assert.deepEqual(start.glasses, data.glasses);
  const two = applyMove(data, one, { from: 1, to: 0 })!;
  assert.deepEqual(two.glasses, ["aaa", "b", "bb"]);
  const three = applyMove(data, two, { from: 1, to: 2 })!;
  assert.ok(isSolved(data, three) && !isSolved(data, two));
  // Only what fits goes over.
  const tight = { glasses: ["bb", "abb", ""] };
  assert.deepEqual(applyMove(data, tight, { from: 1, to: 0 })!.glasses, ["bbb", "ab", ""]);
});

test("impossible pours are refused", () => {
  const state = { glasses: ["aaa", "bb", "ab", ""] };
  const wide: WaterData = { size: 3, glasses: ["", "", "", ""] };
  const moves: unknown[] = [null, {}, { from: 1, to: 1 }, { from: 3, to: 1 }, { from: 0, to: 3 }, { from: 1, to: 0 }, { from: 1, to: 4 }, { from: -1, to: 3 }, { from: 0.5, to: 3 }, { from: "1", to: 3 }];
  for (const move of moves) assert.equal(applyMove(wide, state, move as never), null, JSON.stringify(move));
  assert.equal(applyMove(wide, { glasses: ["ab", "aa", "", ""] }, { from: 0, to: 1 }), null, "another color");
});

test("hasMove notices a dead end", () => {
  assert.equal(hasMove(data, initState(data)), true);
  const small: WaterData = { size: 2, glasses: ["ab", "ca", "bc"] };
  assert.equal(hasMove(small, initState(small)), false);
});
