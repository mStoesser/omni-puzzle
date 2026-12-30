import { test } from "node:test";
import assert from "node:assert/strict";
import { randomKey } from "./edit.ts";
import { applyMove, cipherText, createDefault, findProblems, initState, isSolved, parseDraft, readSoFar, shiftedKey, validate } from "./logic.ts";
import type { CipherData } from "./logic.ts";

let seed = 3;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const key = "BCDEFGHIJKLMNOPQRSTUVWXYZA";
const swapped: CipherData = { text: "Aal, ade!", kind: "letters", key, given: "D" };

test("letters are replaced, the rest stays", () => {
  assert.equal(cipherText({ text: "Zoë grüßt!", kind: "shift", key: shiftedKey(1), given: "" }), "APF HSVFTTU!");
  assert.equal(cipherText(swapped), "BBM, BEF!");
});

test("validate returns a clean copy and rejects what cannot be played", () => {
  assert.deepEqual(validate({ ...swapped, extra: 1 }), swapped);
  const bad: unknown[] = [null, {}, { ...swapped, text: 5 }, { ...swapped, text: "x".repeat(401) }, { ...swapped, kind: "x" }, { ...swapped, key: "ABC" }, { ...swapped, key: "A".repeat(26) },
    { ...swapped, given: "BA" }, { ...swapped, given: "AA" }, { ...swapped, given: "a" }, { ...swapped, kind: "shift" }, { ...swapped, kind: "shift", given: "", key: randomKey(random) },
    { ...swapped, text: "12 ab" }, { ...swapped, given: "ADEL" }, { ...swapped, given: "", key: shiftedKey(0) }];
  for (const raw of bad) assert.throws(() => validate(raw), JSON.stringify(raw));
  assert.deepEqual(findProblems(parseDraft(createDefault())), ["too-short"]);
  assert.deepEqual(findProblems({ ...swapped, kind: "signs", given: "", key: shiftedKey(0) }), [], "signs hide the letters with any key");
});

test("letters are assigned; each stands for one cipher letter only", () => {
  const start = initState(swapped);
  assert.equal(readSoFar(swapped, start), "___, _D_!");
  const one = applyMove(swapped, start, { cipher: "B", plain: "E" })!;
  assert.equal(readSoFar(swapped, one), "EE_, ED_!");
  const two = applyMove(swapped, one, { cipher: "F", plain: "E" })!;
  assert.equal(readSoFar(swapped, two), "___, _DE!");
  assert.equal(readSoFar(swapped, applyMove(swapped, two, { cipher: "F", plain: "" })!), "___, _D_!");
  assert.equal(readSoFar(swapped, start), "___, _D_!", "states are not changed");
  const three = applyMove(swapped, applyMove(swapped, two, { cipher: "B", plain: "A" })!, { cipher: "M", plain: "L" })!;
  assert.ok(isSolved(swapped, three) && !isSolved(swapped, two));
  const bad: unknown[] = [null, {}, { shift: 3 }, { cipher: "E", plain: "X" }, { cipher: "B", plain: "D" }, { cipher: "b", plain: "A" }, { cipher: "B", plain: "." }, { cipher: "B", plain: "AB" }, { cipher: "B", plain: "" }, { cipher: "B" }];
  for (const move of bad) assert.equal(applyMove(swapped, start, move as never), null, JSON.stringify(move));
});

test("a shifted alphabet is turned back as a whole", () => {
  const data: CipherData = { text: "Hallo", kind: "shift", key: shiftedKey(3), given: "" };
  const start = initState(data);
  assert.equal(readSoFar(data, start), "KDOOR");
  const one = applyMove(data, start, { shift: 1 })!;
  assert.equal(readSoFar(data, one), "JCNNQ");
  const done = applyMove(data, one, { shift: 3 })!;
  assert.equal(readSoFar(data, done), "HALLO");
  assert.ok(isSolved(data, done) && !isSolved(data, one));
  assert.deepEqual(applyMove(data, done, { shift: 0 }), start);
  for (const move of [null, {}, { shift: 3 }, { shift: 26 }, { shift: -1 }, { shift: 1.5 }, { shift: "1" }, { cipher: "A", plain: "B" }]) assert.equal(applyMove(data, done, move as never), null);
});
