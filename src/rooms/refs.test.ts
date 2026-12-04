import { test } from "node:test";
import assert from "node:assert/strict";
import { rulesRegistry } from "../puzzles/rules.ts";
import { escapeRoomExamples } from "./examples.ts";
import { loadEscapeRoom } from "./logic.ts";
import { buildRefs, conditionRefs, effectRefs, effectTarget, refCount, referringSpots, refsTo } from "./refs.ts";

const data = loadEscapeRoom(escapeRoomExamples[0]!.doc, rulesRegistry).data;
const refs = buildRefs(data);

test("effects point to their targets", () => {
  assert.deepEqual(effectTarget({ do: "go", scene: "hall" }), { kind: "scene", id: "hall" });
  assert.equal(effectTarget({ do: "win" }), null);
  assert.deepEqual(effectRefs(refs, "lock", "safe"), [{ kind: "spot", scene: "study", spot: "safe" }]);
  assert.deepEqual(effectRefs(refs, "scene", "hall"), [{ kind: "spot", scene: "study", spot: "door" }]);
  assert.deepEqual(effectRefs(refs, "view", "key"), [{ kind: "puzzle", id: "parking" }]);
});

test("switches: what turns them on and which tap areas ask for them", () => {
  assert.deepEqual(effectRefs(refs, "flag", "safe-open"), [{ kind: "lock", id: "safe" }]);
  assert.deepEqual(conditionRefs(refs, "safe-open"), [
    { scene: "study", spot: "door-locked", on: false },
    { scene: "study", spot: "door", on: true },
  ]);
  assert.equal(refsTo(refs, "flag", "safe-open").length, 3);
});

test("unknown targets have no references", () => {
  assert.deepEqual(refsTo(refs, "puzzle", "nope"), []);
  assert.equal(refCount(refs, "view", "nope"), 0);
});

test("referring tap areas, also through the lock or puzzle that opens a view", () => {
  assert.deepEqual([...referringSpots(refs, "lock", "safe")], ["study/safe"]);
  assert.deepEqual([...referringSpots(refs, "view", "safe-open")], ["study/safe"]);
  assert.deepEqual([...referringSpots(refs, "view", "key")], ["hall/box"]);
  assert.deepEqual([...referringSpots(refs, "flag", "box-open")].sort(), ["hall/box", "hall/exit", "hall/exit-locked"]);
});

test("one place counts once", () => {
  assert.equal(refCount(refs, "flag", "safe-open"), 3); // the lock and two tap areas
  const both = { ...data, scenes: data.scenes.map((s) => (s.id !== "study" ? s : { ...s, spots: s.spots.map((p) => (p.id === "door" ? { ...p, action: [{ do: "flag" as const, flag: "safe-open" }] } : p)) })) };
  assert.equal(refCount(buildRefs(both), "flag", "safe-open"), 3); // "door" has a condition and an effect: still one place
});
