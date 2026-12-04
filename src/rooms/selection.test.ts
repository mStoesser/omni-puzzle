import { test } from "node:test";
import assert from "node:assert/strict";
import { rulesRegistry } from "../puzzles/rules.ts";
import * as compose from "./compose.ts";
import * as edit from "./edit.ts";
import { escapeRoomExamples } from "./examples.ts";
import { loadEscapeRoom } from "./logic.ts";
import { sameTarget, sceneOfSelection, validSelection } from "./selection.ts";

const data = loadEscapeRoom(escapeRoomExamples[0]!.doc, rulesRegistry).data;

test("an existing selection stays", () => {
  for (const sel of [
    { kind: "spot", scene: "study", spot: "desk" },
    { kind: "lock", id: "safe" },
    { kind: "puzzle", id: "lights" },
    { kind: "view", id: "key", item: null },
    { kind: "flags", flag: "safe-open" },
    { kind: "story" },
    { kind: "picture", scene: "hall", item: null },
  ] as const) {
    assert.equal(validSelection(data, sel), sel);
  }
  assert.equal(validSelection(data, null), null);
});

test("a selection that no longer exists falls back", () => {
  const without = edit.removeSpot(data, "study", "desk");
  assert.equal(validSelection(without, { kind: "spot", scene: "study", spot: "desk" }), null);
  assert.equal(validSelection(edit.removeLock(data, "safe"), { kind: "lock", id: "safe" }), null);
  assert.deepEqual(validSelection(edit.removeFlag(data, "safe-open"), { kind: "flags", flag: "safe-open" }), { kind: "flags", flag: null });
  assert.equal(validSelection(data, { kind: "picture", scene: "nope", item: null }), null);
});

test("a missing item falls back to its picture", () => {
  const built = edit.updateScene(data, "study", { image: { compose: compose.addItem(compose.newComposition(), "desk").composition } });
  assert.deepEqual(validSelection(built, { kind: "picture", scene: "study", item: 0 }), { kind: "picture", scene: "study", item: 0 });
  assert.deepEqual(validSelection(built, { kind: "picture", scene: "study", item: 3 }), { kind: "picture", scene: "study", item: null });
  assert.deepEqual(validSelection(data, { kind: "view", id: "key", item: 0 }), { kind: "view", id: "key", item: null });
});

test("scene of a selection and comparing selections", () => {
  assert.equal(sceneOfSelection({ kind: "spot", scene: "hall", spot: "box" }), "hall");
  assert.equal(sceneOfSelection({ kind: "lock", id: "safe" }), null);
  assert.equal(sceneOfSelection(null), null);
  assert.ok(sameTarget({ kind: "picture", scene: "s", item: 1 }, { kind: "picture", scene: "s", item: null }));
  assert.ok(!sameTarget({ kind: "lock", id: "a" }, { kind: "lock", id: "b" }));
  assert.ok(!sameTarget({ kind: "lock", id: "a" }, null));
  assert.ok(sameTarget(null, null));
});
