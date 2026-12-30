import { test } from "node:test";
import assert from "node:assert/strict";
import { change, draftOf, hide, occurrences } from "./edit.ts";
import { DIRECTION_COUNT, createDefault, findProblems, validate } from "./logic.ts";
import { measure, solve } from "./solver.ts";

let seed = 5;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const words = ["Haus", "Garten", "Tür", "Fenster", "Dachboden", "Keller"];

test("all words get a place, only in the directions of the level, and stand there once", () => {
  for (const level of [1, 2, 3] as const) {
    for (let i = 0; i < 15; i++) {
      const data = validate(hide(words, 10, 10, level, "", random));
      assert.deepEqual(data.words.map((w) => w.text), words);
      assert.ok(data.words.every((w) => w.dir < DIRECTION_COUNT[level]));
      assert.ok(measure(data) <= level);
      assert.equal(occurrences([...data.rows.join("")], "GARTEN", 10), 1);
      assert.equal(solve(data, { maxNodes: 1 }).status, "solved");
    }
  }
});

test("a solution word fills the rest in reading order; too long is a problem", () => {
  const data = validate(hide(words, 9, 9, 3, "Alles gefunden!", random));
  assert.equal(data.secret, "Alles gefunden!");
  assert.deepEqual(findProblems(hide(words, 7, 7, 3, "Das passt hier leider wirklich nicht mehr hinein", random)), [{ code: "secret-no-room" }]);
});

test("changing a setting hides the words anew and keeps the rest", () => {
  let data = change(createDefault(), { list: "Haus\nGarten\nab\nWolkenkratzerfassade" }, random);
  assert.deepEqual(data.words.map((w) => w.text), ["Haus", "Garten"]);
  assert.deepEqual(findProblems(data).map((p) => p.code), ["word-too-short"]);
  data = change(data, { list: "Haus, Garten, Wolkenkratzer" }, random);
  assert.deepEqual(findProblems(data).map((p) => p.code), ["word-no-room"]);
  data = change(data, { width: 14, level: 1 }, random);
  assert.deepEqual(findProblems(data), []);
  assert.equal(data.rows[0]!.length, 14);
  assert.deepEqual(draftOf(validate(data)).list, "Haus\nGarten\nWolkenkratzer");
  assert.equal(change(data, { width: 99, height: 1 }, random).rows.length, 5);
});
