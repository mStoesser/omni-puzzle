import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, createDefault, depths, evaluate, findProblems, initState, isSolved, parseDraft, solutionsOf, validate } from "./logic.ts";
import type { GateType, GatesData } from "./logic.ts";

const data = createDefault();

test("every kind of gate", () => {
  const table = (type: GateType) => ["00", "01", "10", "11"].map((on) => Number(evaluate({ switches: 2, gates: [{ type, from: type === "not" ? [0] : [0, 1] }], lamps: [] }, on)[2])).join("");
  assert.deepEqual((["and", "or", "xor", "nand", "nor", "not"] as const).map(table), ["0001", "0111", "0110", "1110", "1000", "1100"]);
});

test("validate returns a clean copy and refuses broken data", () => {
  assert.deepEqual(validate({ ...data, extra: 1 }), data);
  assert.deepEqual(validate({ ...data, dark: true }), { ...data, dark: true });
  assert.deepEqual(parseDraft({ ...data, dark: "yes" }), data);
  const gate = (g: unknown) => ({ ...data, gates: [data.gates[0], g, data.gates[2]] });
  const bad = [null, {}, { ...data, switches: 1 }, { ...data, switches: 9 }, { ...data, gates: [] }, { ...data, lamps: [] }, gate({ type: "maybe", from: [0, 1] }), gate({ type: "not", from: [0, 1] }), gate({ type: "or", from: [2] }), gate({ type: "or", from: [2, 2] }), gate({ type: "or", from: [2, 4] }), gate({ type: "or", from: [2, -1] }), gate(null), { ...data, lamps: [{ from: 6, on: true }] }, { ...data, lamps: [{ from: 5, on: 1 }] }];
  for (const raw of bad) assert.throws(() => validate(raw), JSON.stringify(raw));
});

test("findProblems names what is wrong", () => {
  const codes = (next: Partial<GatesData>) => findProblems({ ...data, ...next });
  assert.deepEqual(codes({ switches: 2, gates: [{ type: "not", from: [0] }], lamps: [{ from: 2, on: true }] }), [{ code: "unused-switch", name: "2" }]);
  assert.deepEqual(codes({ switches: 2, gates: [{ type: "or", from: [0, 1] }, { type: "and", from: [0, 1] }], lamps: [{ from: 2, on: true }] }), [{ code: "unused-gate", name: "B" }]);
  assert.deepEqual(codes({ switches: 2, gates: [{ type: "nor", from: [0, 1] }], lamps: [{ from: 2, on: true }] }), [{ code: "already-solved" }]);
  assert.deepEqual(codes({ lamps: [{ from: 5, on: true }, { from: 4, on: false }] }), [{ code: "unsolvable" }]);
  const chain: GatesData = { switches: 2, gates: Array.from({ length: 7 }, (_, i) => ({ type: "and" as const, from: [0, i + 1] })), lamps: [{ from: 8, on: true }] };
  assert.deepEqual(depths(chain).at(-1), 7);
  assert.deepEqual(findProblems(chain), [{ code: "too-deep" }]);
});

test("switches and the end", () => {
  assert.deepEqual(solutionsOf(data), ["010", "100", "110"]);
  const one = applyMove(data, initState(data), { switch: 1 })!;
  assert.equal(one.on, "010");
  assert.ok(isSolved(data, one));
  assert.deepEqual(applyMove(data, one, { switch: 1 }), initState(data));
  for (const move of [null, {}, { switch: 3 }, { switch: -1 }, { switch: "0" }]) assert.equal(applyMove(data, one, move as never), null);
});
