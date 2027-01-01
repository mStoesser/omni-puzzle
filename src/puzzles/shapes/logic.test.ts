import { test } from "node:test";
import assert from "node:assert/strict";
import { shapesExamples } from "./examples.ts";
import { applyMove, areasOf, createDefault, findProblems, firstForm, fits, fromCut, initState, isSolved, occupied, parseDraft, pieceOf, shapeOf, turnsOf, validate } from "./logic.ts";
import type { ShapesData, ShapesState } from "./logic.ts";

const SQUARE = fromCut(["AAAB", "ACBB", "CCDB", "CDDD"], false);
const data = validate(SQUARE);

test("examples are valid, survive a round trip and do not show their solution", () => {
  for (const { doc } of shapesExamples) {
    assert.deepEqual(validate(JSON.parse(JSON.stringify(doc.data))), doc.data);
    assert.ok(!("cut" in doc.data));
    for (const p of doc.data.pieces) assert.equal(p, firstForm(p, doc.data.flip));
  }
  const pentominoes = shapesExamples[3]!.doc.data.pieces;
  assert.equal(new Set(pentominoes).size, 12);
  assert.ok(pentominoes.every((p) => shapeOf(p, 0).cells.length === 5));
});

test("turning and flipping", () => {
  const cells = (turn: number) => {
    const { width, height, cells: list } = shapeOf("###/#..", turn);
    return pieceOf(list.map(([x, y]) => y * width + x), width) + ` ${width}x${height}`;
  };
  assert.deepEqual([0, 1, 2, 3].map(cells), ["###/#.. 3x2", "##/.#/.# 2x3", "..#/### 3x2", "#./#./## 2x3"]);
  assert.equal(cells(4), "###/..# 3x2");
  assert.deepEqual([turnsOf("##/##", true).length, turnsOf("#####", true).length, turnsOf("##./.##", false).length, turnsOf("##./.##", true).length, turnsOf("###/#..", true).length], [1, 2, 2, 4, 8]);
  assert.equal(firstForm("###/#..", false) === firstForm("###/..#", false), false);
  assert.equal(firstForm("###/#..", true), firstForm("###/..#", true));
});

test("a piece lies only inside the figure and on free cells", () => {
  const d: ShapesData = { figure: ["###", "#.#", "###"], pieces: ["##/#.", "##/#.", "#", "#"], flip: false };
  const start = initState(d);
  const one = applyMove(d, start, { piece: 0, to: { x: 0, y: 0, turn: 0 } })!;
  assert.deepEqual(start.placed, [null, null, null, null]); // unchanged
  assert.deepEqual(occupied(d, one), [0, 0, -1, 0, -1, -1, -1, -1, -1]);
  assert.equal(applyMove(d, one, { piece: 1, to: { x: 0, y: 0, turn: 0 } }), null); // taken
  assert.equal(applyMove(d, one, { piece: 1, to: { x: 0, y: 1, turn: 1 } }), null); // over the hole
  assert.equal(applyMove(d, one, { piece: 1, to: { x: 2, y: 0, turn: 0 } }), null); // outside
  assert.equal(applyMove(d, one, { piece: 0, to: { x: 0, y: 0, turn: 0 } }), null); // nothing changes
  assert.ok(fits(d, one, 0, { x: 1, y: 0, turn: 1 })); // may overlap its own old place
  const two = applyMove(d, one, { piece: 1, to: { x: 1, y: 1, turn: 2 } })!;
  const back = applyMove(d, two, { piece: 0, to: null })!;
  assert.deepEqual(back.placed, [null, { x: 1, y: 1, turn: 2 }, null, null]);
  assert.equal(applyMove(d, back, { piece: 0, to: null }), null);
});

test("moves from outside are checked", () => {
  const state = initState(data);
  for (const to of [{ x: 0.5, y: 0, turn: 0 }, { x: 0, y: 0, turn: 4 }, { x: 0, y: 0, turn: -1 }, { x: -1, y: 0, turn: 0 }, { x: "0", y: 0, turn: 0 }] as never[]) assert.equal(applyMove(data, state, { piece: 0, to }), null);
  for (const piece of [-1, 4, 0.5]) assert.equal(applyMove(data, state, { piece, to: null }), null);
});

test("solved when every piece lies", () => {
  let state: ShapesState = initState({ ...data });
  const areas = areasOf(SQUARE.cut!);
  for (const area of areas) {
    assert.equal(isSolved(data, state), false);
    const form = firstForm(pieceOf(area, 4), false);
    const piece = data.pieces.findIndex((p, i) => p === form && !state.placed[i]);
    const [x, y] = [Math.min(...area.map((c) => c % 4)), Math.floor(area[0]! / 4)];
    const turn = [0, 1, 2, 3].find((r) => JSON.stringify(shapeOf(form, r).cells.map(([dx, dy]) => (y + dy) * 4 + x + dx)) === JSON.stringify(area))!;
    state = applyMove(data, state, { piece, to: { x, y, turn } })!;
  }
  assert.equal(isSolved(data, state), true);
});

test("problems of a draft", () => {
  assert.deepEqual(findProblems(createDefault()), ["loose"]);
  assert.deepEqual(findProblems(fromCut(["...", ".##"], true)), ["too-small"]);
  assert.deepEqual(findProblems(fromCut(["AAAA"], true)), ["too-few"]);
  assert.deepEqual(findProblems(fromCut(["ABCDEFG", "HIJKLMN"], true)), ["too-many"]);
  assert.deepEqual(findProblems(fromCut(Array(7).fill("##########"), true)), ["too-large", "loose"]);
  assert.deepEqual(findProblems(SQUARE), []);
});

test("validate drops the cut and empty edges; drafts keep both", () => {
  const draft = parseDraft({ cut: ["....", ".AA.", ".AB.", "..B."], flip: true });
  assert.deepEqual(draft.cut, ["....", ".AA.", ".AB.", "..B."]);
  assert.deepEqual(validate(draft), { figure: ["##", "##", ".#"], pieces: ["##/#.", "#/#"].map((p) => firstForm(p, true)), flip: true });
});

test("bad data is refused", () => {
  const bad: unknown[] = [
    null, {}, { ...data, flip: 1 }, { ...data, figure: [] }, { ...data, figure: ["##", "#"] }, { ...data, figure: ["#x"] },
    { ...data, figure: ["###########"] }, { ...data, pieces: "x" }, { ...data, pieces: ["#.#", "##"] }, { ...data, pieces: ["#######"] },
    { ...data, pieces: ["##/#"] }, { ...data, pieces: ["##.", "##."] }, { ...data, pieces: [""] }, { ...data, pieces: [...data.pieces, "#"] },
    { ...data, pieces: data.pieces.slice(1) }, { flip: true, cut: ["A.A", "BBB"] }, { flip: true, cut: ["AAAAAAA"] },
  ];
  for (const raw of bad) assert.throws(() => validate(raw), JSON.stringify(raw));
});
