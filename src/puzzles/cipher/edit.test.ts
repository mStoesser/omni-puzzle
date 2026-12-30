import { test } from "node:test";
import assert from "node:assert/strict";
import { newKey, randomKey, setKind, setShift, setText, toggleGiven } from "./edit.ts";
import { createDefault, shiftedKey, validate } from "./logic.ts";

let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

test("a random key replaces every letter", () => {
  for (let i = 0; i < 50; i++) {
    const key = randomKey(random);
    assert.equal(new Set(key).size, 26);
    assert.ok([...key].every((c, k) => c !== shiftedKey(0)[k]));
  }
});

test("changing the kind gives a fitting key", () => {
  let data = setText(createDefault(), "Hallo Welt");
  validate(data);
  data = setShift(data, 7);
  assert.equal(data.key, shiftedKey(7));
  assert.equal(setShift(data, 0), data);
  data = setKind(data, "letters", random);
  validate(data);
  const signs = setKind(data, "signs", random);
  assert.equal(signs.key, data.key);
  assert.notEqual(newKey(signs, random).key, signs.key);
  data = toggleGiven(data, "L");
  assert.equal(validate(setKind(data, "shift", random)).given, "");
});

test("given letters are switched and follow the text", () => {
  let data = setKind(setText(createDefault(), "Hallo Welt"), "letters", random);
  data = toggleGiven(toggleGiven(data, "L"), "A");
  assert.equal(data.given, "AL");
  assert.equal(toggleGiven(data, "Z"), data);
  assert.equal(toggleGiven(data, "L").given, "A");
  assert.equal(setText(data, "Halde").given, "AL");
  assert.equal(setText(data, "Ofen").given, "");
  assert.equal(setText(data, "x".repeat(500)).text.length, 400);
});
