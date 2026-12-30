import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { resize, setImage, setNumbers, shuffle, slideTile } from "./edit.ts";
import { createDefault, goalOf, validate } from "./logic.ts";
import { measure } from "./solver.ts";

const data = createDefault();
const image = { key: "b".repeat(64), alt: "Ein Hund" };

test("shuffled boards are playable, a little shuffled ones easy", () => {
  for (let i = 0; i < 30; i++) {
    validate(shuffle(data, seeded(i)));
    assert.equal(measure(validate(shuffle(data, seeded(i), 12))), 1);
    validate(shuffle(data, seeded(i), 0));
  }
});

test("a new size keeps the photo", () => {
  const big = resize(setImage(data, image), 5, 4, seeded(1));
  assert.deepEqual([big.width, big.height, big.start.length, big.image], [5, 4, 20, image]);
  assert.deepEqual([...big.start].sort((a, b) => a - b), [...goalOf(20)].sort((a, b) => a - b));
  assert.equal(resize(data, 6, 4, seeded(1)), data);
});

test("tiles slide, the photo and its numbers are switched", () => {
  assert.equal(slideTile(data, 0), data);
  assert.equal(slideTile(data, 1).start[1], 0);
  assert.equal(setNumbers(data, true).numbers, undefined, "without a photo there are always numbers");
  const photo = setNumbers(setImage(data, image), true);
  assert.equal(photo.numbers, true);
  assert.equal(setImage(photo, { ...image, alt: "Zwei" }).numbers, true);
  assert.deepEqual(setImage(photo, null), data);
  assert.deepEqual(setNumbers(photo, false), { ...data, image });
});
