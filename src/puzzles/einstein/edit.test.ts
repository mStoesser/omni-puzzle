import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { addClue, arrange, drawClues, dropNeedless, makeUnique, removeClue, setCategories, setCategoryName, setClue, setClueText, setPlaceName, setPlaces, setValue } from "./edit.ts";
import { einsteinExamples } from "./examples.ts";
import { LIMITS, analyze, createDefault, findProblems, holds, parseDraft, validate } from "./logic.ts";
import type { EinsteinData } from "./logic.ts";

const data = arrange(einsteinExamples[2]!.doc.data);

function table(places: number, categories: number): EinsteinData {
  let d = setCategories(setPlaces(createDefault(), places), categories);
  for (let c = 0; c < categories; c++) {
    d = setCategoryName(d, c, `Category ${c}`);
    for (let v = 0; v < places; v++) d = setValue(d, [c, v], `${c}/${v}`);
  }
  return parseDraft(d);
}

test("drawn clues are true, few, needed and lead to one solution, for every size", () => {
  for (let places = LIMITS.minPlaces; places <= LIMITS.maxPlaces; places++) {
    for (let categories = LIMITS.minCategories; categories <= LIMITS.maxCategories; categories++) {
      for (let seed = 1; seed <= 3; seed++) {
        const drawn = drawClues(table(places, categories), seeded(seed * 100));
        assert.deepEqual(findProblems(drawn), [], `${places}×${categories}`);
        assert.ok(drawn.clues.length <= LIMITS.maxClues);
        assert.equal(dropNeedless(drawn), drawn);
        validate(drawn);
      }
    }
  }
});

test("makeUnique keeps the clues there are; wrong ones stop it", () => {
  const few = { ...data, clues: data.clues.slice(0, 2) };
  const more = makeUnique(few, seeded(4));
  assert.deepEqual(more.clues.slice(0, 2), few.clues);
  assert.equal(analyze(more).found.length, 1);
  assert.equal(makeUnique(more, seeded(4)), more);
  const wrong: EinsteinData = { ...data, clues: [{ kind: "at", a: [0, 0], place: 3 }] };
  assert.equal(makeUnique(wrong, seeded(4)), wrong);
});

test("dropNeedless removes extra clues, plain ones before own sentences", () => {
  const extra: EinsteinData = { ...data, clues: [{ kind: "at", a: [0, 0], place: 0 }, ...data.clues] };
  const less = dropNeedless(extra);
  assert.ok(less.clues.length < extra.clues.length);
  assert.equal(analyze(less).found.length, 1);
  assert.ok(less.clues.every((c) => c.text !== undefined));
});

test("arrange restores the order of a shared puzzle and is stable", () => {
  assert.equal(arrange(data), data);
  assert.ok(data.clues.every((clue) => holds(clue, (item) => item[1])));
});

test("size changes drop clues about what is gone", () => {
  const small = parseDraft(setPlaces(data, 3));
  assert.ok(small.clues.length < data.clues.length && small.clues.length > 0);
  const narrow = parseDraft(setCategories(data, 2));
  assert.ok(narrow.clues.every((c) => c.a[0] < 2 && (!("b" in c) || c.b[0] < 2)));
  assert.equal(parseDraft(setPlaces(data, 5)).categories[0]!.values[4], "");
  assert.equal(setPlaces(data, 6), data);
  assert.equal(setCategories(data, 1), data);
});

test("clues: add, change, own sentence, remove", () => {
  const added = parseDraft(addClue(data));
  const i = added.clues.length - 1;
  const at = parseDraft(setClue(added, i, { kind: "at" }));
  assert.deepEqual(at.clues[i], { kind: "at", a: [0, 0], place: 0 });
  assert.deepEqual(parseDraft(setClue(at, i, { kind: "next" })).clues[i], { kind: "next", a: [0, 0], b: [1, 0] });
  const own = setClueText(added, i, " Nora loves red. ");
  assert.equal(own.clues[i]!.text, "Nora loves red.");
  assert.ok(!("text" in setClueText(own, i, " ").clues[i]!));
  assert.ok(!("text" in setClue(own, i, { b: [1, 1] }).clues[i]!));
  assert.deepEqual(removeClue(added, i).clues, data.clues);
  const full = { ...data, clues: Array(LIMITS.maxClues).fill(data.clues[0]) };
  assert.equal(addClue(full), full);
  assert.equal(setPlaceName(data, " Tent ").place, "Tent");
});
