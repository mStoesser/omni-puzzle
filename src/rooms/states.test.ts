import { test } from "node:test";
import assert from "node:assert/strict";
import { rulesRegistry } from "../puzzles/rules.ts";
import { ITEMS, ITEM_STATES, addItem, atStart, itemStates, lookChanges, newComposition, parseComposition, removeItem, stateNow, unknownParts, updateItem } from "./compose.ts";
import type { Composition } from "./compose.ts";
import { addFlag, removeFlag, setLight, updateScene } from "./edit.ts";
import { escapeRoomExamples } from "./examples.ts";
import { loadEscapeRoom, roomVersion, sceneChanges } from "./logic.ts";
import type { EscapeRoomData } from "./logic.ts";
import { prepareRoomPublication } from "./publish.ts";
import { buildRefs, lookRefs, refCount, referringSpots } from "./refs.ts";
import { roomSaveKey } from "./save.ts";

// M55: items and light that follow switches.

const example = escapeRoomExamples[0]!.doc;
const safe = (): Composition => updateItem(addItem(newComposition(), "safe").composition, 0, { states: { changes: [{ flag: "safe-open", state: "open" }] } });
const withSafe = (): EscapeRoomData => setLight(updateScene(example.data, "study", { image: { compose: safe() } }), "study", { state: "dark", changes: [{ flag: "box-open", state: "normal" }] });
const load = (data: unknown) => loadEscapeRoom({ ...example, version: 3, data }, rulesRegistry);

test("the last change whose switch is on counts; without one the state at the start", () => {
  const showcase = { changes: [{ flag: "a", state: "open" }, { flag: "b", state: "empty" }] };
  assert.equal(stateNow(showcase, []), "normal");
  assert.equal(stateNow(showcase, ["a"]), "open");
  assert.equal(stateNow(showcase, ["b", "a"]), "empty");
  assert.equal(stateNow({ state: "gone", changes: [{ flag: "a", state: "normal" }] }, ["a"]), "normal");
});

test("parsing keeps well-formed states, drops defaults and refuses broken ones", () => {
  const item = { part: "safe", x: 50, color: "stone" };
  const parse = (extra: object) => parseComposition({ ...newComposition(), items: [{ ...item, ...extra }] })?.items[0];
  assert.deepEqual(parse({ state: "normal", changes: [] }), item);
  assert.deepEqual(parse({ state: "from-the-future" }), { ...item, state: "from-the-future" });
  assert.deepEqual(parse({ changes: [{ flag: "f", state: "open", x: 1 }] }), { ...item, changes: [{ flag: "f", state: "open" }] });
  for (const bad of [{ state: 1 }, { state: "A B" }, { changes: {} }, { changes: [null] }, { changes: [{ flag: "f" }] }, { changes: Array(4).fill({ flag: "f", state: "open" }) }]) {
    assert.equal(parse(bad), undefined, JSON.stringify(bad));
  }
});

test("moving or recoloring an item keeps its states", () => {
  const c = updateItem(updateItem(safe(), 0, { x: 20, color: "red" }), 0, { flip: true });
  assert.deepEqual(c.items[0], { part: "safe", x: 20, color: "red", flip: true, changes: [{ flag: "safe-open", state: "open" }] });
  assert.deepEqual(updateItem(c, 0, { states: {} }).items[0], { part: "safe", x: 20, color: "red", flip: true });
});

test("a room gets version 3 only with states or a light; others keep version and saved game", () => {
  assert.equal(roomVersion(example.data), 1);
  assert.equal(roomVersion(updateScene(example.data, "study", { image: { compose: newComposition() } })), 2);
  assert.equal(roomVersion(updateScene(example.data, "study", { image: { compose: safe() } })), 3);
  assert.equal(roomVersion(setLight(example.data, "study", { state: "dark" })), 3);
  const reset = setLight(setLight(example.data, "study", { state: "dark" }), "study", { state: "normal" });
  assert.equal(roomVersion(reset), 1);
  assert.equal(roomSaveKey({ ...example, data: reset }), roomSaveKey(example));
});

test("loading keeps states and light, and refuses switches that do not exist", () => {
  const doc = load(withSafe());
  assert.equal(doc.version, 3);
  assert.deepEqual(doc.data, load(doc.data).data);
  assert.deepEqual(doc.data.scenes[0]!.light, { state: "dark", changes: [{ flag: "box-open", state: "normal" }] });
  assert.throws(() => load(setLight(example.data, "study", { changes: [{ flag: "nope", state: "dark" }] })));
  const wrong = updateItem(safe(), 0, { states: { changes: [{ flag: "nope", state: "open" }] } });
  assert.throws(() => load(updateScene(example.data, "study", { image: { compose: wrong } })));
});

test("references: what changes with a switch is found and goes when the switch is deleted", () => {
  const data = withSafe();
  const refs = buildRefs(data);
  assert.deepEqual(lookRefs(refs, "safe-open"), [{ kind: "item", owner: "scene", id: "study", item: 0 }]);
  assert.deepEqual(lookRefs(refs, "box-open"), [{ kind: "light", id: "study" }]);
  assert.equal(refCount(refs, "flag", "safe-open"), refCount(buildRefs(example.data), "flag", "safe-open") + 1);
  assert.deepEqual(referringSpots(refs, "flag", "safe-open"), referringSpots(buildRefs(example.data), "flag", "safe-open"));
  const without = removeFlag(removeFlag(data, "safe-open"), "box-open");
  const scene = without.scenes[0]!;
  assert.ok("compose" in scene.image && scene.image.compose.items[0]!.changes === undefined);
  assert.deepEqual(scene.light, { state: "dark" });
  load(without);
  assert.equal(addFlag(data, "x").data.scenes, data.scenes);
});

test("publishing: only known states and lights; the gallery card shows the start without switches", () => {
  const publish = (data: EscapeRoomData) => prepareRoomPublication({ doc: { ...load(data), meta: { ...example.meta, verified: true } }, title: "T" }, rulesRegistry);
  const ready: EscapeRoomData = { ...withSafe(), puzzles: example.data.puzzles };
  const cover = publish(ready).cover;
  assert.ok("compose" in cover);
  assert.deepEqual(cover.compose, atStart(safe()));
  assert.equal(cover.compose.items[0]!.changes, undefined);
  assert.throws(() => publish(setLight(ready, "study", { state: "disco" })), /unknown light|invalid-document/);
  const odd = updateItem(safe(), 0, { states: { state: "off" } });
  assert.deepEqual(unknownParts(odd), ["off"], "a safe cannot be off");
  assert.throws(() => publish(updateScene(ready, "study", { image: { compose: odd } })));
});

test("every item has states, and can be gone", () => {
  for (const part of ITEMS) assert.deepEqual([itemStates(part)[0], itemStates(part).at(-1)], ["normal", "gone"], part);
  assert.deepEqual(Object.keys(ITEM_STATES).sort(), [...ITEMS].sort());
  assert.deepEqual(itemStates("constructor"), []);
  assert.equal(removeItem(safe(), 0).items.length, 0);
});

test("a picture changes only through switches that change a look (M58)", () => {
  assert.equal(lookChanges({ changes: [{ flag: "a", state: "open" }] }, [], ["a"]), true);
  assert.equal(lookChanges({ changes: [{ flag: "a", state: "open" }, { flag: "b", state: "empty" }] }, ["b"], ["a", "b"]), false, "the last change still counts");
  const scene = withSafe().scenes.find((s) => s.id === "study")!;
  assert.equal(sceneChanges(scene, [], ["safe-open"]), true, "item");
  assert.equal(sceneChanges(scene, [], ["box-open"]), true, "light");
  assert.equal(sceneChanges(scene, [], ["other"]), false);
  assert.equal(sceneChanges(example.data.scenes[0]!, [], ["safe-open"]), false, "a drawn picture");
});
