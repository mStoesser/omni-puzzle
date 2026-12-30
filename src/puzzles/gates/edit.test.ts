import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { addGate, addLamp, randomize, removeGate, removeLamp, setDark, setGate, setLamp, setSwitches } from "./edit.ts";
import { LIMITS, createDefault, parseDraft, validate } from "./logic.ts";

const data = createDefault(); // A = or(1, 2), B = not(3), C = and(A, B)

test("gates are added, changed and taken away; wires follow", () => {
  assert.deepEqual(addGate(data).gates[3], { type: "and", from: [4, 5] });
  assert.deepEqual(setGate(data, 0, { type: "not" }).gates[0], { type: "not", from: [0] });
  assert.deepEqual(setGate(data, 1, { type: "xor" }).gates[1], { type: "xor", from: [2, 0] });
  assert.deepEqual(setGate(data, 0, { input: { slot: 0, source: 2 } }).gates[0], { type: "or", from: [2, 1] });
  assert.deepEqual(setGate(data, 0, { input: { slot: 0, source: 1 } }).gates[0], { type: "or", from: [1, 0] }, "swapped");
  const less = removeGate(data, 1);
  assert.deepEqual(less.gates[1], { type: "and", from: [3, 2] });
  assert.deepEqual(less.lamps, [{ from: 4, on: true }]);
  assert.equal(removeGate(removeGate(less, 0), 0).gates.length, 1);
});

test("switches and lamps", () => {
  assert.deepEqual(setSwitches(data, 5).gates[2], { type: "and", from: [5, 6] });
  assert.deepEqual(parseDraft(setSwitches(data, 2)).gates[1], { type: "not", from: [1] });
  assert.equal(setSwitches(data, 9), data);
  const two = setLamp(addLamp(data), 1, { from: 0, on: false });
  assert.deepEqual(two.lamps[1], { from: 0, on: false });
  assert.deepEqual(removeLamp(two, 1), data);
  assert.equal(removeLamp(data, 0), data);
  assert.deepEqual(setDark(setDark(data, true), false), data);
});

test("every way of editing keeps valid drafts", () => {
  const random = seeded(4);
  let next = data;
  for (let i = 0; i < 2000; i++) {
    const g = Math.floor(random() * next.gates.length);
    const step = Math.floor(random() * 7);
    if (step === 0) next = addGate(next);
    else if (step === 1) next = removeGate(next, g);
    else if (step === 2) next = setSwitches(next, 2 + Math.floor(random() * 7));
    else if (step === 3) next = setGate(next, g, { type: (["and", "not", "xor"] as const)[Math.floor(random() * 3)]! });
    else if (step === 4) next = setGate(next, g, { input: { slot: Math.floor(random() * next.gates[g]!.from.length), source: Math.floor(random() * (next.switches + g)) } });
    else if (step === 5) next = addLamp(next);
    else next = removeLamp(next, 0);
    assert.deepEqual(parseDraft(next), next);
  }
});

test("random circuits work for every number of switches", () => {
  for (let n = LIMITS.minSwitches; n <= LIMITS.maxSwitches; n++) {
    const next = validate(randomize(setSwitches(data, n), seeded(n)));
    assert.equal(next.switches, n);
  }
});
