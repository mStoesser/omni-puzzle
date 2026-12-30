import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, createDefault, findProblems, initState, isSolved, lineBetween, listedWords, parseDraft, restCells, snap, validate, wordProblems } from "./logic.ts";
import type { WordSearchData } from "./logic.ts";

const data: WordSearchData = {
  rows: ["HAUSX", "XÖXXX".replace("Ö", "O"), "XXRXX", "XXXTX", "TUHXX"],
  words: [{ text: "Haus", x: 0, y: 0, dir: 0 }, { text: "Hut", x: 2, y: 4, dir: 4 }, { text: "Ort", x: 1, y: 1, dir: 2 }],
};

test("validate returns a clean copy without what only the editor needs", () => {
  assert.deepEqual(validate({ ...data, extra: 1, draft: { list: "Haus, Hut, Ort", level: 3 } }), data);
  const word = (change: object) => ({ ...data, words: [{ ...data.words[0], ...change }, ...data.words.slice(1)] });
  const bad: unknown[] = [null, {}, { rows: data.rows }, { ...data, rows: data.rows.slice(1) }, { ...data, rows: ["HAUS1", ...data.rows.slice(1)] }, { ...data, rows: ["HAUS", ...data.rows.slice(1)] }, { ...data, rows: ["HAUS.", ...data.rows.slice(1)] },
    word({ x: 1 }), word({ x: -1 }), word({ dir: 8 }), word({ dir: 0.5 }), word({ text: "Hai" }), word({ text: "" }), word({ x: 9 }), { ...data, words: data.words.slice(0, 1) }, { ...data, secret: "X" }, { ...data, secret: "" }, { ...data, draft: 1 }];
  for (const raw of bad) assert.throws(() => (raw as { draft?: unknown })?.draft === 1 ? parseDraft(raw) : validate(raw), JSON.stringify(raw));
  assert.deepEqual(findProblems(parseDraft(createDefault())), [{ code: "too-few-words" }]);
});

test("problems of word lists", () => {
  assert.deepEqual(listedWords(" Haus\nTür, Dach;\n\n"), ["Haus", "Tür", "Dach"]);
  const codes = (...words: string[]) => wordProblems(words).map((p) => `${p.code}:${p.word ?? ""}`);
  assert.deepEqual(codes("Haus", "Hut"), []);
  assert.deepEqual(codes("Haus", "ab", "HAUS", "suah"), ["word-too-short:ab", "word-twice:HAUS", "word-twice:suah"]);
  assert.deepEqual(codes("Haustür", "Haus", "Reut"), ["word-inside:Haus", "word-inside:Reut"]);
  assert.deepEqual(codes(...Array<string>(21).fill("x")), ["too-many-words:"]);
  assert.deepEqual(findProblems({ ...data, draft: { list: "Haus\nHut\nOrt\nBaum", level: 1 } }), [{ code: "word-no-room", word: "Baum" }]);
});

test("a line in either direction finds a word once", () => {
  const start = initState(data);
  const one = applyMove(data, start, { from: 3, to: 0 })!;
  assert.deepEqual(one.found, [[3, 0], null, null]);
  assert.deepEqual(start.found, [null, null, null]);
  assert.equal(applyMove(data, one, { from: 0, to: 3 }), null, "already found");
  const two = applyMove(data, one, { from: 6, to: 18 })!;
  const three = applyMove(data, two, { from: 20, to: 22 })!;
  assert.ok(isSolved(data, three) && !isSolved(data, two));
  for (const move of [null, {}, { from: 0, to: 2 }, { from: 0, to: 99 }, { from: -1, to: 3 }, { from: 0, to: 7 }, { from: "0", to: 3 }]) assert.equal(applyMove(data, start, move as never), null);
});

test("lines and the nearest cell in one of eight directions", () => {
  assert.deepEqual(lineBetween(0, 12, 5), [0, 6, 12]);
  assert.deepEqual(lineBetween(12, 8, 5), [12, 8]);
  assert.deepEqual(lineBetween(4, 4, 5), [4]);
  assert.equal(lineBetween(0, 7, 5), null);
  assert.equal(snap(0, 3.2, 0.4, 5, 5), 3);
  assert.equal(snap(0, 2.8, 2.2, 5, 5), 18);
  assert.equal(snap(6, -4, -4, 5, 5), 0, "stops at the edge");
  assert.equal(snap(6, 0, 0, 5, 5), 6);
});

test("the rest without the words' letters", () => {
  const secret: WordSearchData = { rows: ["HAUSN", "..O..", "U.HUT", ".....", "R...."], words: [data.words[0]!, { text: "Hut", x: 2, y: 2, dir: 0 }], secret: "Nour" };
  assert.deepEqual(restCells(secret), [4, 7, 10, 20]);
  validate(secret);
  assert.throws(() => validate({ ...secret, secret: "Nur" }));
});
