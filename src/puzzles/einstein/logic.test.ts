import { test } from "node:test";
import assert from "node:assert/strict";
import { arrange } from "./edit.ts";
import { einsteinExamples } from "./examples.ts";
import { analyze, applyMove, brokenClues, cellMarks, chosenIn, createDefault, findProblems, holds, initState, isFull, isSolved, parseDraft, texts, validate } from "./logic.ts";
import type { Clue, EinsteinData, EinsteinMove, EinsteinState } from "./logic.ts";

const examples = einsteinExamples.map((e) => e.doc.data);
const data = examples[0]!; // Mia, Ben, Lea · cat, dog, rabbit · red, blue, green

test("examples are valid, survive a round trip and do not show their solution", () => {
  for (const d of examples) {
    assert.deepEqual(validate(JSON.parse(JSON.stringify(d))), d);
    assert.ok(!("arranged" in d));
    for (const c of d.categories) assert.deepEqual(c.values.map((v) => v.toLowerCase()), c.values.map((v) => v.toLowerCase()).sort());
  }
  assert.deepEqual(data.categories[0]!.values, ["Ben", "Lea", "Mia"]);
  assert.deepEqual(arrange(data).categories.map((c) => c.values.join()), ["Mia,Ben,Lea", "Katze,Hund,Hase", "Rot,Blau,Grün"]);
});

test("sorting the values changes no clue", () => {
  for (const d of examples) {
    const drafts = arrange(d);
    assert.deepEqual(validate(drafts), d);
    const solution = analyze(d).found[0]!;
    assert.ok(d.clues.every((clue) => holds(clue, ([c, v]) => solution[c]![v]!)));
  }
});

test("clue kinds", () => {
  const at = (a: number, b: number) => ([c]: readonly [number, number]) => (c === 0 ? a : b);
  const pair = (kind: "same" | "apart" | "next" | "left" | "before", a: number, b: number) => holds({ kind, a: [0, 0], b: [1, 0] }, at(a, b));
  assert.deepEqual([pair("same", 1, 1), pair("same", 1, 2), pair("apart", 1, 1), pair("apart", 1, 2)], [true, false, false, true]);
  assert.deepEqual([pair("next", 1, 0), pair("next", 1, 2), pair("next", 0, 2), pair("next", 1, 1)], [true, true, false, false]);
  assert.deepEqual([pair("left", 0, 1), pair("left", 1, 0), pair("left", 0, 2), pair("before", 0, 2), pair("before", 2, 0), pair("before", 1, 1)], [true, false, false, true, false, false]);
  assert.deepEqual([holds({ kind: "at", a: [0, 0], place: 2 }, at(2, 0)), holds({ kind: "not-at", a: [0, 0], place: 2 }, at(2, 0))], [true, false]);
});

const put = (d: EinsteinData, state: EinsteinState, category: number, place: number, value: number, mark: EinsteinMove["mark"] = "o") => applyMove(d, state, { category, place, value, mark })!;

test("a value is chosen once per cell and category; ruled out ones stay", () => {
  let state = put(data, initState(data), 0, 0, 1);
  state = put(data, state, 0, 1, 2, "x");
  state = put(data, state, 0, 1, 1);
  assert.equal(chosenIn(data, state, 0, 0), -1);
  assert.equal(cellMarks(data, state, 0, 1), ".ox");
  state = put(data, state, 0, 1, 0);
  assert.equal(cellMarks(data, state, 0, 1), "o.x");
  state = put(data, state, 0, 1, 0, ".");
  assert.equal(chosenIn(data, state, 0, 1), -1);
  assert.equal(applyMove(data, state, { category: 0, place: 1, value: 0, mark: "." }), null);
});

test("solved when everything is filled in and every clue holds", () => {
  const fill = (rows: number[][]) => rows.reduce((s, row, c) => row.reduce((s2, v, p) => put(data, s2, c, p, v), s), initState(data));
  const solution = analyze(data).found[0]!;
  const rows = solution.map((placeOf) => placeOf.map((_, p) => placeOf.indexOf(p)));
  assert.ok(isSolved(data, fill(rows)));
  assert.ok(!isSolved(data, initState(data)));
  const wrong = fill([rows[0]!, rows[1]!, [...rows[2]!].reverse()]);
  assert.ok(isFull(data, wrong) && !isSolved(data, wrong));
  assert.ok(brokenClues(data, wrong).length > 0);
});

test("impossible moves are refused", () => {
  const state = initState(data);
  for (const move of [null, {}, { category: 3, place: 0, value: 0, mark: "o" }, { category: 0, place: -1, value: 0, mark: "o" }, { category: 0, place: 0, value: 3, mark: "o" }, { category: 0, place: 0, value: 0.5, mark: "o" }, { category: 0, place: 0, value: 0, mark: "?" }]) {
    assert.equal(applyMove(data, state, move as never), null);
  }
});

test("problems", () => {
  const codes = (d: EinsteinData) => findProblems(d).map((p) => p.code);
  parseDraft(createDefault());
  assert.deepEqual(codes(createDefault()), ["empty", "ambiguous"]);
  const arranged = arrange(data);
  assert.deepEqual(codes(arranged), []);
  assert.deepEqual(codes({ ...arranged, clues: arranged.clues.slice(1) }), ["ambiguous"]);
  const wrong: Clue = { kind: "at", a: [0, 0], place: 2 };
  assert.deepEqual(findProblems({ ...arranged, clues: [...arranged.clues, wrong] }), [{ code: "wrong-clue", clue: 4 }]);
  assert.throws(() => validate({ ...arranged, clues: [...arranged.clues, wrong] }));
  assert.deepEqual(codes({ ...data, clues: [...data.clues, { kind: "same", a: [0, 0], b: [0, 1] }] }), ["impossible"]);
  const twice = structuredClone(arranged);
  twice.categories[1]!.values[0] = " mia ";
  assert.deepEqual(codes(twice), ["twice"]);
});

test("malformed data is refused, unknown fields and empty sentences are dropped", () => {
  const clue = data.clues[0]!;
  const bad = [null, {}, { ...data, places: 2 }, { ...data, places: 4 }, { ...data, categories: data.categories.slice(0, 1) }, { ...data, place: "x".repeat(25) }, { ...data, clues: Array(31).fill(clue) },
    { ...data, clues: [{ ...clue, kind: "above" }] }, { ...data, clues: [{ ...clue, a: [3, 0] }] }, { ...data, clues: [{ ...clue, b: undefined }] }, { ...data, clues: [{ kind: "at", a: [0, 0], place: 3 }] }, { ...data, clues: [{ ...clue, text: 5 }] }, { ...data, arranged: false }];
  for (const raw of bad) assert.throws(() => parseDraft(raw), JSON.stringify(raw));
  assert.deepEqual(parseDraft({ ...data, extra: 1 }), data);
  assert.ok(!("text" in parseDraft({ ...data, clues: [{ ...clue, text: "" }] }).clues[0]!));
});

test("texts for escape rooms read the rows of the solution", () => {
  assert.ok(texts(data).includes("MiaBenLea"));
});
