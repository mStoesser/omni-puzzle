import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { addItem, arrange, canMove, draftOf, movePlace, rearrange, removeItem, setItem, setSize, setSolution, wordOn } from "./edit.ts";
import { crosswordExamples } from "./examples.ts";
import { connected, createDefault, findProblems, gridOf, parseDraft, sizeOf, validate } from "./logic.ts";
import type { CrosswordData } from "./logic.ts";

const random = seeded(3);
const examples = crosswordExamples.map((e) => e.doc.data);

/** A list typed row by row, as in the editor. */
function typed(list: string[]): CrosswordData {
  let data = createDefault();
  for (const [i, answer] of list.entries()) {
    if (i >= draftOf(data).items.length) data = addItem(data);
    data = setItem(setItem(data, i, { answer }, random), i, { clue: `clue ${i}` }, random);
    parseDraft(data);
  }
  return data;
}

test("typing words builds a valid puzzle step by step", () => {
  const data = typed(["Hund", "Katze", "Esel", "Ente", "Tiger", "Hase"]);
  assert.deepEqual(findProblems(data), []);
  assert.equal(validate(data).words.length, 6);
  assert.deepEqual(data.words.map((w) => w.answer), ["Hund", "Katze", "Esel", "Ente", "Tiger", "Hase"]);
});

test("changing a question or adding a word leaves the others where they are", () => {
  const data = examples[1]!;
  const next = setItem(data, 2, { clue: "New" }, random);
  assert.deepEqual(next.words, data.words.map((w, i) => (i === 2 ? { ...w, clue: "New" } : w)));
  assert.deepEqual(next.solution, data.solution);
  const small = removeItem(setSize(typed(["Hund", "Ente", "Katze"]), 12, random), 2, random);
  const shape = (d: CrosswordData) => new Set(d.words.slice(0, 2).map((w, _, all) => `${w.x - all[0]!.x},${w.y - all[0]!.y}`));
  const more = setItem(small, 2, { answer: "Tiger", clue: "t" }, random);
  assert.equal(more.words.length, 3);
  assert.deepEqual(shape(more), shape(small));
});

test("arrange places all words of the examples in small, connected grids", () => {
  for (const data of examples) {
    for (let seed = 0; seed < 5; seed++) {
      const size = data.words.length > 12 ? 14 : 12;
      const words = arrange(data.words, size, seeded(seed));
      assert.equal(words.length, data.words.length);
      assert.ok(connected(words));
      const { width, height } = sizeOf(words);
      assert.ok(width <= size && height <= size);
      parseDraft({ words });
    }
  }
});

test("words without a common letter find no room", () => {
  const data = typed(["Hund", "Kaff"]);
  assert.equal(data.words.length, 1);
  assert.deepEqual(findProblems(data).map((p) => p.code), ["no-room"]);
});

test("movePlace goes through all places of a word and leaves the others alone", () => {
  let moved = 0;
  for (const data of examples) {
    for (const index of data.words.keys()) {
      let next = data;
      for (let i = 0; i < 10; i++) {
        next = movePlace(next, index, random);
        validate(next);
      }
      if (!canMove(data, index)) assert.equal(next, data);
      else {
        moved++;
        const one = movePlace(data, index, random);
        assert.notDeepEqual(one.words[index], data.words[index]);
        const [d1, d2] = [one, data].map((d) => d.words.filter((_, i) => i !== index).map((w, _, all) => [w.x - all[0]!.x, w.y - all[0]!.y, w.down]));
        assert.deepEqual(d1, d2);
      }
    }
  }
  assert.ok(moved > 10);
});

test("the solution word takes different cells with the right letters", () => {
  const data = setSolution(examples[0]!, "Neue See", random);
  assert.equal(data.solution!.cells.map((c) => gridOf(data.words)![c]).join(""), "NEUESEE");
  assert.deepEqual(findProblems(setSolution(data, "Zoo", random)).map((p) => p.code), ["solution-letters"]);
  assert.equal(setSolution(data, " ", random).solution, undefined);
  parseDraft(rearrange(data, random));
});

test("wordOn finds the word at a cell", () => {
  const { words } = examples[0]!;
  const { width } = sizeOf(words);
  for (const [i, w] of words.entries()) if (!w.down) assert.equal(wordOn(examples[0]!, w.y * width + w.x), i);
  assert.equal(wordOn(examples[0]!, gridOf(words)!.indexOf(".")), -1);
});
