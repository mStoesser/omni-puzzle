import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { addTry, codeOf, drawTries, dropNeedless, makeUnique, otherCode, removeTry, setCodeSign, setKind, setLength, setRepeats, setSigns, setTrySign } from "./edit.ts";
import { mastermindExamples } from "./examples.ts";
import { KINDS, LIMITS, createDefault, findProblems, parseDraft, rate, validate } from "./logic.ts";
import type { MastermindData } from "./logic.ts";

const start = createDefault(); // 3152 of 1–6, no repeats
const sound = (d: MastermindData) => assert.deepEqual(parseDraft(d), d); // also checks code and ratings

test("drawn tries leave only the code, in every setting", () => {
  const random = seeded(2);
  for (const kind of KINDS) for (const length of [3, 4, 5]) for (const repeats of [true, false]) for (const signs of [4, 6, 10]) {
    const d = drawTries(otherCode(setSigns(setRepeats(setLength(setKind(start, kind), length), repeats), signs), random), random);
    sound(d);
    assert.deepEqual(findProblems(d), []);
    assert.equal(codeOf(validate(d)), d.code);
    assert.ok(d.tries.length <= LIMITS.maxTries);
  }
});

test("changing the code rates the tries again; places swap where nothing repeats", () => {
  const d = setTrySign(addTry(start), 0, 0, "3");
  const swapped = setCodeSign(d, 0, "1");
  assert.equal(swapped.code, "1352");
  assert.deepEqual(swapped.tries[0], { code: d.tries[0]!.code, ...rate("1352", d.tries[0]!.code) });
  assert.equal(setCodeSign(d, 0, "3"), d);
  assert.equal(setCodeSign(setRepeats(start, true), 0, "1").code, "1152");
  assert.equal(setTrySign(d, 0, 0, "3"), d);
  sound(swapped);
});

test("settings carry code and tries over", () => {
  const d = drawTries(start, seeded(1));
  for (const next of [setLength(d, 5), setLength(d, 3), setSigns(d, 4), setSigns(d, 10), setKind(d, "colors"), setKind(d, "letters"), setRepeats(d, true), setLength(setSigns(d, 4), 5)]) {
    sound(next);
    assert.equal(next.tries.length, d.tries.length);
  }
  assert.equal(setKind(d, "letters").code, "CAEB");
  assert.equal(setSigns(d, 10).code, "3152");
  assert.equal(setLength(setSigns(d, 4), 5).signs, 5); // enough signs for a code without repeats
  const twice = { ...setRepeats(start, true), code: "1122" };
  assert.equal(new Set(setRepeats(twice, false).code).size, 4);
  assert.equal(setKind(d, d.kind), d);
});

test("completing keeps the tries, dropping takes the needless ones", () => {
  const random = seeded(6);
  const one = addTry(start);
  const full = makeUnique(one, random);
  assert.deepEqual(full.tries[0], one.tries[0]);
  assert.deepEqual(findProblems(full), []);
  assert.equal(makeUnique(full, random), full);
  const more = addTry(full); // the last one twice
  assert.ok(dropNeedless(more).tries.length < more.tries.length);
  assert.deepEqual(findProblems(dropNeedless(more)), []);
  assert.equal(dropNeedless(one), one); // not unique yet
  assert.equal(removeTry(full, 0).tries.length, full.tries.length - 1);
  let many = start;
  for (let i = 0; i < 12; i++) many = addTry(many);
  assert.equal(many.tries.length, LIMITS.maxTries);
  assert.equal(makeUnique(many, random), many); // no room
});

test("remixing finds the code again", () => {
  assert.deepEqual(mastermindExamples.map((e) => codeOf(e.doc.data)), ["231", "RGBG", "FBDH", "74892"]);
});
