import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, connected, createDefault, findProblems, gridOf, initState, isSolved, numbersOf, parseDraft, sizeOf, texts, validate, wordAt } from "./logic.ts";
import type { CrosswordData, CrosswordMove } from "./logic.ts";

// K Ä S E  written KAESE, crossed by ESEL at its last letter and by AST at its second:
//   KAESE
//   .S..S
//   .T..E
//   ....L
const data: CrosswordData = {
  words: [
    { answer: "Käse", clue: "Gelb mit Löchern", x: 0, y: 0 },
    { answer: "Ast", clue: "Am Baum", x: 1, y: 0, down: true },
    { answer: "Esel", clue: "I-A", x: 4, y: 0, down: true },
  ],
  solution: { text: "Akt", cells: [1, 0, 11] },
};

test("the grid, its size, the numbers and the words at a cell", () => {
  assert.deepEqual(sizeOf(data.words), { width: 5, height: 4 });
  assert.equal(gridOf(data.words), "KAESE.S..S.T..E....L");
  assert.deepEqual(numbersOf(data.words), [1, 2, 3]);
  assert.equal(wordAt(data.words, 5, 1, false), 0);
  assert.equal(wordAt(data.words, 5, 1, true), 1);
  assert.equal(wordAt(data.words, 5, 2, true), -1);
  assert.deepEqual(texts(data), ["Akt", "Käse", "Ast", "Esel"]);
});

test("validate returns a clean copy without the draft", () => {
  const draft = { items: [{ answer: "Käse", clue: "x" }, { answer: "Ast", clue: "y" }], size: 12, solution: "Akt" };
  assert.deepEqual(validate({ ...data, draft, extra: 1 }), data);
  assert.deepEqual(parseDraft({ ...data, draft }), { ...data, draft });
  assert.deepEqual(parseDraft(createDefault()), createDefault());
});

test("words that do not fit together are refused", () => {
  const [a, b, c] = data.words as [CrosswordData["words"][0], CrosswordData["words"][0], CrosswordData["words"][0]];
  const bad: unknown[] = [null, {}, { words: [null] }, { words: [{ ...a, x: -1 }] }, { words: [{ ...a, x: 11 }] }, { words: [{ ...a, down: false }] }, { words: [{ ...a, answer: "!" }] }, { words: [{ ...a, clue: "x".repeat(141) }] },
    { words: [a, { ...b, x: 2 }] }, // letters differ
    { words: [a, { ...c, x: 5, y: 1 }] , solution: 1 },
    { words: [a, { answer: "Ast", clue: "", x: 0, y: 1 }] }, // side by side: reads KA, AS … downwards
    { words: [a, { answer: "Esel", clue: "", x: 4, y: 0 }] }, // both across, overlapping
    { words: [a, { answer: "Ast", clue: "", x: 5, y: 0 }] }, // one runs into the other
    { ...data, solution: { text: "Akt", cells: [1, 0, 10] } }, { ...data, solution: { text: "ss", cells: [6, 6] } }, { ...data, draft: { items: [], size: 99, solution: "" } }];
  for (const raw of bad) assert.throws(() => parseDraft(raw), JSON.stringify(raw));
  const apart = { words: [a, { ...b, x: 0, y: 2, answer: "Tor" }] };
  assert.ok(parseDraft(apart));
  assert.ok(!connected(parseDraft(apart).words));
  assert.throws(() => validate(apart));
});

test("findProblems names the word", () => {
  const of = (items: [string, string][], solution = "Akt") => findProblems({ ...data, draft: { items: items.map(([answer, clue]) => ({ answer, clue })), size: 6, solution } });
  assert.deepEqual(of([["Käse", "x"], ["", " "]]), [{ code: "too-few-words" }]);
  assert.deepEqual(of([["Käse", "x"], ["Ast", ""], ["A", "a"], ["Kartoffel", "k"], ["KAESE", "x"], ["Tor", "t"], ["", "clue only"]]), [
    { code: "no-clue", word: "Ast" }, { code: "word-too-short", word: "A" }, { code: "word-too-long", word: "Kartoffel" }, { code: "word-twice", word: "KAESE" }, { code: "no-room", word: "Tor" }, { code: "word-too-short", word: "clue only" }]);
  assert.deepEqual(of([["Käse", "x"], ["Ast", "y"]], "Zoo"), [{ code: "solution-letters" }]);
  assert.deepEqual(of([["Käse", "x"], ["Ast", "y"]]), []);
});

test("entering letters", () => {
  let state = initState(data);
  assert.equal(state.cells, ".".repeat(20));
  for (const move of [null, {}, { cell: 5, letter: "A" }, { cell: 20, letter: "A" }, { cell: -1, letter: "A" }, { cell: 0.5, letter: "A" }, { cell: 0, letter: "a" }, { cell: 0, letter: "AB" }, { cell: 0, letter: "" }, { cell: 0, letter: "." }]) assert.equal(applyMove(data, state, move as CrosswordMove), null);
  state = applyMove(data, state, { cell: 0, letter: "X" })!;
  assert.equal(applyMove(data, state, { cell: 0, letter: "X" }), null);
  assert.deepEqual(applyMove(data, state, { cell: 0, letter: "" }), initState(data));
  for (const [cell, letter] of [...gridOf(data.words)!].entries()) if (letter !== ".") state = applyMove(data, state, { cell, letter }) ?? state;
  assert.ok(isSolved(data, state));
});
