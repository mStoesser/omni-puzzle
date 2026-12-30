import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { draftOf, randomize, resize, setCell } from "./edit.ts";
import { tentsExamples } from "./examples.ts";
import { createDefault, validate } from "./logic.ts";
import { measure } from "./solver.ts";

test("trees and tents are placed, the numbers follow", () => {
  let data = setCell(createDefault(), "T", 0, 0);
  data = setCell(data, "A", 1, 0);
  assert.deepEqual([data.rows[0], data.across, data.down], ["TA....", [1, 0, 0, 0, 0, 0], [0, 1, 0, 0, 0, 0]]);
  assert.equal(setCell(data, "A", 1, 0).across[0], 0, "the same again takes it away");
  assert.equal(setCell(data, ".", 5, 5), data);
  assert.equal(setCell(data, "A", 9, 0), data);
  assert.equal(setCell(data, "?", 0, 0), data);
  assert.equal(setCell(data, "T", 1, 0).rows[0], "TT....");
});

test("a finished puzzle gets its tents back", () => {
  const data = tentsExamples[1]!.doc.data;
  const draft = draftOf(data);
  assert.equal(draft.rows.join("").replaceAll(/[^A]/g, "").length, 13);
  assert.deepEqual([draft.across, draft.down], [data.across, data.down]);
  assert.deepEqual(validate(draft), data);
  assert.equal(setCell(data, "T", 0, 0).rows.join("").replaceAll(/[^A]/g, "").length, 13);
});

test("resizing keeps what fits", () => {
  const data = setCell(setCell(createDefault(), "T", 5, 5), "T", 0, 0);
  assert.deepEqual(resize(data, 4, 5).rows, ["T...", "....", "....", "....", "...."]);
  assert.equal(resize(data, 8, 8).rows[5], ".....T..");
  assert.equal(resize(data, 3, 5), data);
});

test("random boards of every size are playable", () => {
  const levels = new Set<number>();
  for (const [w, h] of [[4, 4], [5, 7], [8, 8], [12, 12]] as const) {
    for (let i = 0; i < 6; i++) {
      const data = validate(randomize(w, h, seeded(i + w))!);
      assert.deepEqual([data.rows[0]!.length, data.rows.length], [w, h]);
      levels.add(measure(data));
    }
  }
  assert.ok(levels.size > 1);
});
