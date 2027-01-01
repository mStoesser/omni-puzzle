import { test } from "node:test";
import assert from "node:assert/strict";
import { mastermindExamples } from "./examples.ts";
import { applyMove, createDefault, findProblems, initState, isFull, isOut, isSolved, mismatches, parseDraft, rate, signsOf, texts, validate } from "./logic.ts";
import type { MastermindData, MastermindMove, MastermindState } from "./logic.ts";

const examples = mastermindExamples.map((e) => e.doc.data);
const lock = examples[0]!; // 231
const colors = examples[1]!; // RGBG

const play = (data: MastermindData, moves: readonly MastermindMove[], from: MastermindState = initState(data)) =>
  moves.reduce<MastermindState>((s, m) => applyMove(data, s, m)!, from);
const type = (data: MastermindData, code: string) => play(data, [...code].map((sign, at) => ({ at, sign })));

test("rating: each sign counts once, right places first", () => {
  const r = (code: string, attempt: string) => Object.values(rate(code, attempt)).join();
  assert.equal(r("1234", "1234"), "4,0");
  assert.equal(r("1234", "4321"), "0,4");
  assert.equal(r("1234", "5678"), "0,0");
  assert.equal(r("1123", "1111"), "2,0");
  assert.equal(r("1123", "2211"), "0,3");
  assert.equal(r("1222", "2111"), "0,2");
  assert.equal(r("RGBG", "RPPG"), "2,0");
});

test("examples are valid, survive a round trip and hold no code", () => {
  for (const d of examples) {
    assert.deepEqual(validate(JSON.parse(JSON.stringify(d))), d);
    assert.ok(!("code" in d));
  }
  assert.deepEqual(examples.map(texts), [["231"], ["RGBG"], ["FBDH"], ["74892"]]);
});

test("signs of each kind", () => {
  assert.equal(signsOf({ kind: "digits", signs: 6 }), "123456");
  assert.equal(signsOf({ kind: "digits", signs: 9 }), "123456789");
  assert.equal(signsOf({ kind: "digits", signs: 10 }), "0123456789");
  assert.equal(signsOf({ kind: "letters", signs: 4 }), "ABCD");
  assert.equal(signsOf({ kind: "colors", signs: 6 }), "RBGYOP"); // as in a color lock
});

test("entering a code; without repeats a sign moves", () => {
  const start = initState(lock);
  const one = applyMove(lock, start, { at: 0, sign: "2" })!;
  assert.equal(start.entry, "...");
  assert.equal(one.entry, "2..");
  assert.equal(applyMove(lock, one, { at: 0, sign: "2" }), null);
  assert.equal(applyMove(lock, one, { at: 2, sign: "2" })!.entry, "..2");
  assert.equal(applyMove(lock, one, { at: 0, sign: "" })!.entry, "...");
  assert.equal(applyMove(lock, start, { at: 0, sign: "" }), null);
  assert.equal(play(colors, [{ at: 0, sign: "R" }, { at: 1, sign: "R" }]).entry, "RR..");
});

test("ruling signs out, here or everywhere", () => {
  const here = play(lock, [{ at: 1, out: "5" }]);
  assert.deepEqual([0, 1, 2].map((p) => isOut(lock, here, p, "5")), [false, true, false]);
  const nowhere = play(lock, [{ at: null, out: "5" }], here);
  assert.deepEqual([0, 1, 2].map((p) => isOut(lock, nowhere, p, "5")), [true, true, true]);
  assert.deepEqual(play(lock, [{ at: null, out: "5" }], nowhere), initState(lock));
  assert.deepEqual(play(lock, [{ at: 1, out: "5" }], here), initState(lock));
});

test("moves from outside are checked", () => {
  const state = initState(lock);
  for (const move of [{ at: 3, sign: "1" }, { at: -1, sign: "1" }, { at: 0.5, sign: "1" }, { at: null, sign: "1" }, { at: 0, sign: "7" }, { at: 0, sign: "12" }, { at: 0, sign: "." }, { at: 0, sign: 1 }, { at: 0, out: "" }, { at: 0, out: "7" }, { at: 0, out: null }, { at: 5, out: "1" }] as never[]) {
    assert.equal(applyMove(lock, state, move), null, JSON.stringify(move));
  }
});

test("solved by the code only; a wrong one shows which tries do not fit", () => {
  assert.equal(isSolved(lock, type(lock, "231")), true);
  const wrong = type(lock, "213");
  assert.ok(isFull(wrong) && !isSolved(lock, wrong) && mismatches(lock, wrong).length > 0);
  assert.deepEqual(mismatches(lock, play(lock, [{ at: 0, sign: "1" }])), []);
});

test("problems", () => {
  const code = (d: MastermindData) => findProblems(d).map((p) => p.code).join();
  assert.equal(code(createDefault()), "no-tries");
  assert.equal(code({ ...lock, tries: lock.tries.slice(0, 1) }), "ambiguous");
  assert.equal(code({ ...lock, tries: [{ code: "123", right: 0, near: 0 }, { code: "456", right: 0, near: 0 }] }), "impossible");
  assert.deepEqual(findProblems({ ...lock, tries: [...lock.tries, { code: "231", right: 3, near: 0 }] }), [{ code: "given-away", number: 4 }]);
  assert.equal(code(lock), "");
});

test("drafts keep the code and rate by it, validate drops it", () => {
  const draft = parseDraft({ ...lock, code: "231", tries: lock.tries.map((t) => ({ ...t, right: 0, near: 0 })) });
  assert.equal(draft.code, "231");
  assert.deepEqual(draft.tries, lock.tries);
  assert.deepEqual(validate(draft), lock);
});

test("bad data is refused", () => {
  const bad: unknown[] = [
    null, {}, { ...lock, kind: "x" }, { ...lock, signs: 3 }, { ...lock, signs: 11 }, { ...colors, signs: 7 }, { ...lock, length: 2 }, { ...lock, length: 6 },
    { ...lock, length: 5, signs: 4 }, { ...lock, repeats: 1 }, { ...lock, tries: null }, { ...lock, tries: Array(11).fill(lock.tries[0]) },
    { ...lock, tries: [{ code: "127", right: 0, near: 0 }] }, { ...lock, tries: [{ code: "12", right: 0, near: 0 }] }, { ...lock, tries: [{ code: "123", right: 2, near: 2 }] },
    { ...lock, tries: [{ code: "123", right: -1, near: 0 }] }, { ...lock, tries: [null] }, { ...lock, tries: [] },
  ];
  for (const raw of bad) assert.throws(() => validate(raw), JSON.stringify(raw));
  assert.throws(() => parseDraft({ ...lock, code: "221" }));
  assert.throws(() => parseDraft({ ...lock, code: "23" }));
});
