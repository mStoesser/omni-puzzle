import { test } from "node:test";
import assert from "node:assert/strict";
import { sortingExamples } from "./examples.ts";
import { almost, applyMove, createDefault, findProblems, initState, isLost, isSolved, parseDraft, shownOrder, texts, validate } from "./logic.ts";
import type { SortingData, SortingState } from "./logic.ts";

const [pairs, order, groups, hidden] = sortingExamples.map((e) => e.doc.data) as [SortingData, SortingData, SortingData, SortingData];

function play(data: SortingData, picks: number[][], from: SortingState = initState(data)): SortingState {
  return picks.reduce((state, pick) => {
    const next = applyMove(data, state, { pick });
    assert.ok(next, JSON.stringify(pick));
    return next;
  }, from);
}

test("examples are valid and survive a round trip", () => {
  for (const { id, doc } of sortingExamples) assert.deepEqual(validate(JSON.parse(JSON.stringify(doc.data))), doc.data, id);
});

test("pairs: wrong tries count, the last pair follows by itself", () => {
  const wrong = play(pairs, [[0, 1]]);
  assert.deepEqual(wrong, { done: [], mistakes: 1, wrong: [0, 1] });
  const end = play(pairs, [[3, 3], [0, 0], [1, 1], [2, 2]], wrong);
  assert.deepEqual(end, { done: [3, 0, 1, 2, 4], mistakes: 1 });
  assert.ok(isSolved(pairs, end));
  assert.equal(applyMove(pairs, end, { pick: [0, 0] }), null);
});

test("order: only the next term is right", () => {
  assert.equal(play(order, [[1]]).mistakes, 1);
  assert.ok(isSolved(order, play(order, [0, 1, 2, 3, 4, 5, 6].map((i) => [i]))));
});

test("groups: every term needs its group, also the last", () => {
  const all = Array.from({ length: 12 }, (_, i) => [i, Math.floor(i / 4)]);
  assert.ok(!isSolved(groups, play(groups, all.slice(0, 11))));
  assert.ok(isSolved(groups, play(groups, all)));
  assert.equal(play(groups, [[0, 2]]).mistakes, 1);
});

test("hidden groups: all terms of one group in any order", () => {
  const near = play(hidden, [[0, 1, 2, 4]]);
  assert.ok(almost(hidden, near));
  assert.ok(!almost(hidden, play(hidden, [[0, 1, 4, 5]])));
  assert.ok(isSolved(hidden, play(hidden, [[7, 5, 6, 4], [3, 2, 1, 0], [8, 9, 10, 11]], near)));
});

test("too many mistakes end the attempt", () => {
  const wrong = [0, 1, 2, 4];
  const four = play(hidden, [wrong, wrong, wrong, wrong]);
  assert.ok(!isLost(hidden, four));
  const five = play(hidden, [wrong], four);
  assert.ok(isLost(hidden, five));
  assert.equal(applyMove(hidden, five, { pick: [0, 1, 2, 3] }), null);
});

test("impossible moves are refused and never change the state", () => {
  const bad: [SortingData, unknown[]][] = [
    [pairs, [null, {}, { pick: "00" }, { pick: [0] }, { pick: [0, 9] }, { pick: [-1, 0] }, { pick: [0.5, 0] }]],
    [order, [{ pick: [] }, { pick: [8] }, { pick: [0, 1] }]],
    [groups, [{ pick: [0, 3] }, { pick: [12, 0] }]],
    [hidden, [{ pick: [0, 1, 2] }, { pick: [0, 0, 1, 2] }, { pick: [0, 1, 2, 16] }]],
  ];
  for (const [data, moves] of bad) for (const move of moves) assert.equal(applyMove(data, initState(data), move as never), null, JSON.stringify(move));
  const one = play(pairs, [[0, 0]]);
  assert.equal(applyMove(pairs, one, { pick: [0, 1] }), null);
  const group = play(hidden, [[0, 1, 2, 3]]);
  assert.equal(applyMove(hidden, group, { pick: [0, 4, 5, 6] }), null);
});

test("the shown order is shuffled, complete and always the same", () => {
  for (const { doc } of sortingExamples) {
    const shown = shownOrder(doc.data);
    assert.deepEqual(shown, shownOrder(structuredClone(doc.data)));
    const sorted = [...shown].sort((a, b) => a - b);
    assert.deepEqual(sorted, sorted.map((_, i) => i));
    assert.notDeepEqual(shown, sorted);
  }
  assert.deepEqual(shownOrder({ mode: "pairs", task: "", pairs: [["a", "b"], ["c", "d"]] }), [1, 0]);
});

test("problems", () => {
  const codes = (data: SortingData) => findProblems(data).map((p) => p.code);
  parseDraft(createDefault());
  assert.deepEqual(codes(createDefault()), ["empty"]);
  assert.deepEqual(codes({ mode: "pairs", task: "", pairs: [["a", "x"], ["b", " X "]] }), ["twice"]);
  assert.deepEqual(codes({ mode: "order", task: " ", items: ["a", "b"] }), ["no-task", "too-few"]);
  const two = (a: string[], b: string[], names = ["A", "B"]) => [{ name: names[0]!, items: a }, { name: names[1]!, items: b }];
  assert.deepEqual(codes({ mode: "groups", task: "", groups: two(["a"], ["b", "c"]) }), []);
  assert.deepEqual(codes({ mode: "hidden", task: "", groups: two(["a", "d"], ["b", "c", "e"]) }), ["hidden-size"]);
  assert.deepEqual(codes({ mode: "hidden", task: "", groups: two(["a"], ["b"]) }), ["hidden-size"]);
  assert.deepEqual(codes({ mode: "groups", task: "", groups: two([], ["b"], ["", "B"]) }), ["no-name", "no-items"]);
  assert.deepEqual(codes({ mode: "groups", task: "", groups: two(["a"], ["A"]) }), ["twice"]);
  const many = Array.from({ length: 4 }, (_, g) => ({ name: `g${g}`, items: Array.from({ length: 11 }, (_, i) => `${g}/${i}`) }));
  assert.deepEqual(codes({ mode: "groups", task: "", groups: many }), ["too-many"]);
});

test("malformed data is refused, unknown fields are dropped", () => {
  const bad = [
    null, {}, { mode: "x", task: "" }, { mode: "pairs", task: "" }, { mode: "pairs", task: 1, pairs: [] }, { mode: "pairs", task: "", pairs: [["a"]] },
    { mode: "order", task: "", items: Array(13).fill("a") }, { mode: "order", task: "", items: ["a".repeat(61)] }, { mode: "groups", task: "", groups: [null] },
    { ...pairs, mistakes: 0 }, { ...pairs, mistakes: 11 }, { ...pairs, mistakes: "3" },
  ];
  for (const raw of bad) assert.throws(() => parseDraft(raw), JSON.stringify(raw));
  assert.deepEqual(parseDraft({ ...pairs, extra: 1 }), pairs);
});

test("texts for escape rooms include the ordered terms read in a row", () => {
  assert.equal(texts({ mode: "order", task: "x", items: ["4", "7", "1"] })[0], "471");
  assert.ok(texts(hidden).includes("Kartenspiele"));
});
