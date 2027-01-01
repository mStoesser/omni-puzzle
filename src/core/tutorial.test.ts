import { test } from "node:test";
import assert from "node:assert/strict";
import { registry } from "../puzzles/index.ts";
import { createSession, currentState, moveCount } from "./session.ts";
import { counterType } from "./test-fixtures.ts";
import { restartTutorial, showTutorialMove, startTutorial, tutorialMove, undoTutorial } from "./tutorial.ts";
import { PUZZLE_LANGS } from "./types.ts";
import type { AnyPuzzleType } from "./types.ts";

const counter = counterType as unknown as AnyPuzzleType;

test("a step ends after its moves, the last one with the solution", () => {
  const start = startTutorial(counter, "de");
  assert.equal(tutorialMove(start, -1), start); // invalid
  const one = tutorialMove(start, 1);
  assert.equal(one.step, 1);
  const two = tutorialMove(one, 1);
  assert.deepEqual([two.step, two.session.solved], [1, false]);
  assert.equal(tutorialMove(two, 1).session.solved, true);
});

test("undo and restart keep the step", () => {
  const two = tutorialMove(tutorialMove(startTutorial(counter, "de"), 1), 1);
  assert.deepEqual([undoTutorial(two).step, moveCount(undoTutorial(two).session)], [1, 1]);
  assert.deepEqual([restartTutorial(two).step, moveCount(restartTutorial(two).session)], [1, 0]);
});

test("every type has a valid tutorial that \"show me\" solves through all of its steps", () => {
  for (const type of registry.all()) {
    for (const lang of PUZZLE_LANGS) {
      const { data, steps } = type.tutorial(lang);
      const name = `${type.id} ${lang}`;
      assert.deepEqual(type.validate(data), data, name);
      assert.deepEqual(type.problems?.(data) ?? [], [], name);
      assert.ok(steps.length >= 2 && steps.length <= 3, name);
      assert.ok(steps.slice(0, -1).every((s) => s.moves! > 0) && steps.at(-1)!.moves === undefined, name);

      let run = startTutorial(type, lang);
      assert.equal(run.session.solved, false, name);
      const seen = new Set([0]);
      for (let i = 0; i < 20 && !run.session.solved; i++) {
        const next = showTutorialMove(run);
        assert.ok(moveCount(next.session) > moveCount(run.session), `${name}: no move ${i}`);
        run = next;
        if (!run.session.solved) seen.add(run.step);
      }
      assert.equal(run.session.solved, true, name);
      assert.equal(seen.size, steps.length, `${name}: solved before the last step`);
      assert.ok(moveCount(run.session) <= 12, `${name}: ${moveCount(run.session)} moves`);
    }
  }
});

test("\"show me\" starts over from a dead end", () => {
  const mines = registry.get("mines")!;
  const start = startTutorial(mines, "de");
  const over = tutorialMove(start, { cell: 3, act: "open" });
  assert.notEqual(over, start);
  const shown = showTutorialMove(over);
  assert.deepEqual(currentState(shown.session), currentState(createSession(mines, start.tutorial.data)));
});
