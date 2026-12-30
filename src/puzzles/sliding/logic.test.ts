import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, createDefault, findProblems, goalOf, imageKeys, initState, isSolved, parseDraft, slide, solvable, validate } from "./logic.ts";
import type { SlidingData } from "./logic.ts";

const data = createDefault();
const key = "a".repeat(64);

test("validate returns a clean copy and rejects broken or unsolvable boards", () => {
  assert.deepEqual(validate({ ...data, extra: 1 }), data);
  const photo: SlidingData = { ...data, image: { key, alt: "Ein Hund" }, numbers: true };
  assert.deepEqual(validate(photo), photo);
  assert.deepEqual([imageKeys(photo), imageKeys(data)], [[key], []]);
  const bad: unknown[] = [null, {}, { ...data, width: 2 }, { ...data, height: 6 }, { ...data, width: 4 }, { ...data, start: [1, 2, 3, 4, 0, 5, 7, 8, 8] }, { ...data, start: [1, 2, 3, 4, 0, 5, 7, 8, "6"] },
    { ...data, start: goalOf(9) }, { ...data, start: [2, 1, 3, 4, 5, 6, 7, 8, 0] }, { ...data, image: { key: "x", alt: "a" } }, { ...data, image: { key, alt: " " } }, { ...photo, numbers: 1 }];
  for (const raw of bad) assert.throws(() => validate(raw), JSON.stringify(raw));
  assert.deepEqual(findProblems(parseDraft({ ...data, start: goalOf(9), image: { key, alt: "" } })), ["already-solved", "image-no-alt"]);
});

test("tiles in line with the gap slide, with all between", () => {
  const start = initState(data);
  assert.deepEqual(applyMove(data, start, { cell: 1 })!.tiles, [1, 0, 3, 4, 2, 5, 7, 8, 6]);
  assert.deepEqual(slide([1, 2, 3, 4, 5, 6, 7, 8, 0], 3, 6), [1, 2, 3, 4, 5, 6, 0, 7, 8]);
  assert.deepEqual(slide([1, 2, 3, 4, 5, 6, 7, 8, 0], 3, 2), [1, 2, 0, 4, 5, 3, 7, 8, 6]);
  assert.deepEqual(start.tiles, data.start);
  for (const move of [null, {}, { cell: 0 }, { cell: 4 }, { cell: 9 }, { cell: -1 }, { cell: 1.5 }, { cell: "1" }]) assert.equal(applyMove(data, start, move as never), null, JSON.stringify(move));
  const done = applyMove(data, applyMove(data, start, { cell: 5 })!, { cell: 8 })!;
  assert.ok(isSolved(data, done) && !isSolved(data, start));
});

test("exactly half of all orders can be solved: those that sliding reaches", () => {
  // 3×2 (smaller than allowed) is small enough to visit every state.
  const goal = goalOf(6);
  const reached = new Set([goal.join()]);
  for (let frontier = [goal]; frontier.length > 0; ) {
    const next: number[][] = [];
    for (const tiles of frontier) for (let c = 0; c < 6; c++) {
      const child = slide(tiles, 3, c);
      if (child && !reached.has(child.join())) {
        reached.add(child.join());
        next.push(child);
      }
    }
    frontier = next;
  }
  assert.equal(reached.size, 360);
  const all = (rest: number[]): number[][] => (rest.length === 0 ? [[]] : rest.flatMap((n) => all(rest.filter((m) => m !== n)).map((o) => [n, ...o])));
  for (const tiles of all(goal)) assert.equal(solvable(tiles, 3), reached.has(tiles.join()), tiles.join());
});
