import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { addCell, clear, cutOf, eraseCell, joinPiece, randomCut, resize, setFlip, startPiece } from "./edit.ts";
import { shapesExamples } from "./examples.ts";
import { findProblems, fromCut, parseDraft, validate } from "./logic.ts";

test("cells come and go", () => {
  const d = fromCut(["#..", "AAA"], true);
  assert.deepEqual(addCell(d, 1).cut, ["##.", "AAA"]);
  assert.equal(addCell(d, 3), d); // belongs to a piece already
  assert.equal(eraseCell(d, 2), d);
  const split = eraseCell(d, 4); // both ends become pieces of their own
  assert.deepEqual(split.cut, ["#..", "A.B"]);
  assert.deepEqual(split.pieces, ["#", "#"]);
  assert.deepEqual(clear(d).cut, ["...", "..."]);
});

test("drawing a piece, also over the edge of the figure and through other pieces", () => {
  let d = fromCut(["###", "AAA"], true);
  d = startPiece(d, 1);
  assert.equal(startPiece(d, 1), d);
  assert.deepEqual(d.cut, ["#A#", "BBB"]);
  d = joinPiece(d, 1, 4); // takes the middle of the other piece
  assert.deepEqual(d.cut, ["#A#", "BAC"]);
  assert.equal(joinPiece(d, 1, 4), d);
  assert.equal(joinPiece(d, 0, 1), d); // no piece there
  assert.equal(joinPiece(fromCut(["A##"], true), 0, 2).cut![0], "A##"); // not a neighbor
  assert.deepEqual(joinPiece(fromCut(["A.."], true), 0, 1).cut, ["AA."]); // the figure grows along
  const full = fromCut(["AAAAAA#"], true);
  assert.equal(joinPiece(full, 0, 6), full);
});

test("size and flipping", () => {
  const d = fromCut(["AAB", "ABB"], true);
  assert.deepEqual(resize(d, 2, 3).cut, ["AA", "AB", ".."]);
  assert.deepEqual(resize(d, 4, 2).cut, ["AAB.", "ABB."]);
  assert.equal(setFlip(d, true), d);
  assert.equal(setFlip(d, false).flip, false);
});

test("random pieces are whole and few; the rest leaves drawn pieces alone", () => {
  const random = seeded(8);
  for (const rows of [Array(4).fill("####"), Array(6).fill("##########"), ["#.#.#", "#####", "#.#.#"]] as string[][]) {
    for (let i = 0; i < 10; i++) {
      const d = randomCut(fromCut(rows, true), random);
      assert.deepEqual(findProblems(d), []);
      assert.deepEqual(parseDraft(d), d);
    }
  }
  const part = fromCut(["AAA#", "A###", "####"], true);
  const rest = randomCut(part, random, true);
  assert.deepEqual([rest.cut![0]!.slice(0, 3), rest.cut![1]![0]], ["AAA", "A"]);
  assert.equal([...rest.cut!.join("")].filter((c) => c === "A").length, 4);
  assert.deepEqual(findProblems(rest), []);
  assert.equal(randomCut(rest, random, true), rest);
});

test("remixing cuts a finished puzzle up again", () => {
  for (const { doc } of shapesExamples) {
    const cut = cutOf(doc.data);
    assert.ok(!cut.join("").includes("#"));
    assert.deepEqual(validate(fromCut(cut, doc.data.flip)), doc.data);
  }
});
