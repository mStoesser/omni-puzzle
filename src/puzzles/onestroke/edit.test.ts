import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { crosses, drawLine, randomize, resize } from "./edit.ts";
import { createDefault, validate } from "./logic.ts";

test("lines are drawn, turned into one-way streets and taken away", () => {
  const empty = createDefault();
  const line = drawLine(empty, 0, 2, false);
  assert.deepEqual(line.lines, [[0, 1], [1, 2]]);
  assert.deepEqual(drawLine(line, 2, 0, false).lines, []);
  assert.deepEqual(drawLine(line, 0, 3, false).lines, [[0, 1], [1, 2], [2, 3]], "partly new");
  const arrow = drawLine(line, 2, 1, true);
  assert.deepEqual(arrow.lines, [[0, 1], [2, 1, 1]]);
  assert.deepEqual(drawLine(arrow, 1, 2, true).lines, [[0, 1], [1, 2, 1]], "turned around");
  assert.deepEqual(drawLine(arrow, 2, 1, true).lines, [[0, 1]]);
  assert.equal(drawLine(empty, 3, 3, false), empty);
});

test("resizing keeps the lines that fit", () => {
  const data = drawLine(drawLine(createDefault(), 0, 5, true), 5, 15, false);
  assert.deepEqual(resize(data, 3, 3), { width: 3, height: 3, lines: [[0, 4, 1], [4, 8]] });
  assert.equal(resize(data, 1, 3), data);
});

test("random figures can be drawn and have no crossings", () => {
  for (const [width, height] of [[2, 2], [4, 3], [7, 7]] as const) {
    for (let seed = 0; seed < 8; seed++) {
      const data = validate(randomize({ width, height, lines: [] }, seeded(seed)));
      for (const a of data.lines) for (const b of data.lines) assert.ok(!crosses(width, a, b));
    }
  }
});
