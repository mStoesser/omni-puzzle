import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { complete, emptyBoard, joinCage, randomSquare, randomize, setOp, shuffleDigits, startCage } from "./edit.ts";
import { cagesOf, duplicates, parseDraft, validate } from "./logic.ts";
import type { KenKenData } from "./logic.ts";

const data: KenKenData = { cages: ["abc", "def", "ghi"], clues: [..."123231312"], solution: ["123", "231", "312"] };

test("cages grow, lose cells and fall apart; results follow the digits", () => {
  const two = joinCage(data, 0, 1);
  assert.deepEqual([two.cages, two.clues[0]], [["aab", "cde", "fgh"], "3+"]);
  assert.equal(joinCage(two, 0, 1), two);
  assert.equal(joinCage(two, 0, 8), two, "does not touch");
  const three = joinCage(two, 0, 2);
  assert.deepEqual(three.cages[0], "aaa");
  assert.deepEqual(three.clues[0], "6+");
  const apart = startCage(three, 1);
  assert.deepEqual([apart.cages, apart.clues], [data.cages, data.clues]);
  assert.equal(startCage(apart, 1), apart);
  assert.deepEqual(setOp(two, 0, "*").clues[0], "2*");
  assert.deepEqual(setOp(two, 1, "/").clues[0], "2/");
  assert.deepEqual(setOp(two, 1, "-").clues[0], "1-");
  assert.equal(setOp(three, 1, "-"), three, "only for two cells");
  assert.equal(setOp(joinCage(data, 1, 2), 1, "/").clues[1], "5+", "3 : 2 is no whole number");
  assert.equal(setOp(two, 8, "+"), two, "a single cell has none");
  // From two cells on, the operation of a growing cage starts over.
  assert.equal(joinCage(setOp(two, 0, "/"), 0, 3).clues[0], "5+");
});

test("complete takes cells out until there is only one solution", () => {
  const rows = [0, 3, 6].reduce((d, y) => joinCage(joinCage(d, y, y + 1), y, y + 2), data);
  assert.deepEqual(rows.clues, ["6+", "6+", "6+"]);
  const done = complete(rows);
  validate(done);
  assert.ok(cagesOf(done).some((c) => c.cells.length > 1));
  assert.equal(complete(done), done);
});

test("random boards and digits", () => {
  for (let seed = 0; seed < 8; seed++) {
    const n = 3 + (seed % 5);
    const random = seeded(seed);
    assert.equal(duplicates(randomSquare(n, random), n).size, 0);
    const next = randomize(n, random);
    validate(next);
    assert.deepEqual(parseDraft(next), next);
    const other = shuffleDigits(next, random);
    assert.deepEqual(other.cages, next.cages);
    assert.equal(emptyBoard(n, random).clues.length, n * n);
  }
});
