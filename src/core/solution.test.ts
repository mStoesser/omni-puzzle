import { test } from "node:test";
import assert from "node:assert/strict";
import { currentState, moveCount } from "./session.ts";
import { createSolution, stepSolution, tickSolution, togglePlaying } from "./solution.ts";
import { counterType } from "./test-fixtures.ts";
import type { AnyPuzzleType } from "./types.ts";
import { rulesRegistry } from "../puzzles/rules.ts";
import { rushHourExamples } from "../puzzles/rushhour/examples.ts";

const counter = counterType as unknown as AnyPuzzleType;

test("a solution starts at the beginning and plays to the solved end", () => {
  let s = createSolution(counter, { target: 2 }, [1, 1])!;
  assert.equal(currentState(s.session), 0);
  assert.equal(s.session.solved, false);
  assert.equal(s.playing, true);
  s = tickSolution(s);
  assert.deepEqual([currentState(s.session), s.playing], [1, true]);
  s = tickSolution(s);
  assert.deepEqual([currentState(s.session), s.playing, s.session.solved], [2, false, true]);
  assert.equal(tickSolution(s), s);
});

test("steps by hand pause, and playing at the end starts over", () => {
  let s = stepSolution(createSolution(counter, { target: 2 }, [1, 1])!, "forward");
  assert.deepEqual([moveCount(s.session), s.playing], [1, false]);
  s = stepSolution(stepSolution(s, "back"), "back");
  assert.equal(moveCount(s.session), 0);
  s = stepSolution(stepSolution(s, "forward"), "forward");
  s = togglePlaying(s);
  assert.deepEqual([moveCount(s.session), s.playing], [0, true]);
  assert.equal(togglePlaying(s).playing, false);
  assert.equal(moveCount(stepSolution(tickSolution(s), "first").session), 0);
});

test("moves that do not solve the puzzle show nothing", () => {
  assert.equal(createSolution(counter, { target: 2 }, [1]), null);
  assert.equal(createSolution(counter, { target: 2 }, [-1, 1, 1, 1]), null);
  assert.equal(createSolution(counter, { target: 0 }, []), null);
});

test("the solver's moves of a real puzzle can be shown", () => {
  const rules = rulesRegistry.get("rushhour")!;
  const data = rushHourExamples[0]!.doc.data;
  const result = rules.solve!(data, { maxNodes: 200_000 });
  assert.equal(result.status, "solved");
  if (result.status === "solved") assert.notEqual(createSolution(rules as AnyPuzzleType, data, result.moves), null);
});
