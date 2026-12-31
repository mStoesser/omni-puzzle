import { test } from "node:test";
import assert from "node:assert/strict";
import { addGroup, addItem, addPair, moveItem, removeGroup, removeItem, removePair, setGroupItems, setGroupName, setItem, setMistakes, setMode, setPair, setTask } from "./edit.ts";
import { sortingExamples } from "./examples.ts";
import { LIMITS, MODES, createDefault, parseDraft } from "./logic.ts";
import type { SortingData } from "./logic.ts";

type Of<M> = Extract<SortingData, { mode: M }>;
const [pairs, order, groups, hidden] = sortingExamples.map((e) => e.doc.data) as [Of<"pairs">, Of<"order">, Of<"groups" | "hidden">, Of<"groups" | "hidden">];

test("every mode can become every other and stays well-formed", () => {
  for (const data of [createDefault(), pairs, order, groups, hidden]) {
    for (const mode of MODES) {
      const next = setMode(data, mode);
      assert.equal(next.mode, mode);
      assert.equal(next.mistakes, data.mistakes);
      assert.deepEqual(parseDraft(next), next);
    }
    assert.equal(setMode(data, data.mode), data);
  }
  assert.deepEqual((setMode(groups, "hidden") as Of<"groups" | "hidden">).groups, groups.groups);
  assert.deepEqual((setMode(pairs, "groups") as Of<"groups" | "hidden">).groups[0], { name: "Kuh", items: ["Kalb"] });
  assert.deepEqual((setMode(pairs, "order") as Of<"order">).items[1], "Pferd");
});

test("pairs and terms: set, add, remove, move", () => {
  assert.deepEqual(setPair(pairs, 1, 1, " Pony ").pairs[1], ["Pferd", "Pony"]);
  assert.equal(removePair(addPair(pairs), 0).pairs.length, 5);
  assert.deepEqual(moveItem(order, 0, 1).items.slice(0, 2), [order.items[1], "Rad"]);
  assert.equal(moveItem(order, 0, -1), order);
  assert.equal(moveItem(order, 7, 1), order);
  assert.equal(setItem(removeItem(addItem(order), 0), 7, " neu ").items[7], "neu");
  const full = { ...order, items: Array(LIMITS.maxOrder).fill("a") };
  assert.equal(addItem(full), full);
});

test("groups: one term per line, within the limits", () => {
  assert.deepEqual(setGroupItems(groups, 0, " a \n\n b\r\nc").groups[0]!.items, ["a", "b", "c"]);
  const long = setGroupItems(groups, 0, Array(20).fill("x".repeat(80)).join("\n"));
  assert.equal(parseDraft(long).mode, "groups");
  assert.equal(long.groups[0]!.items.length, LIMITS.maxItems);
  assert.equal(setGroupName(groups, 2, " Tee ").groups[2]!.name, "Tee");
  assert.equal(removeGroup(addGroup(groups), 0).groups.length, 3);
});

test("task and mistakes", () => {
  assert.equal(setTask(pairs, pairs.task), pairs);
  assert.equal(setTask(pairs, "x".repeat(200)).task.length, LIMITS.maxTask);
  assert.equal(setMistakes(pairs, 3).mistakes, 3);
  assert.ok(!("mistakes" in setMistakes(hidden, 0)));
});
