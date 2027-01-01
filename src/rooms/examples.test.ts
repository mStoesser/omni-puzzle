import { test } from "node:test";
import assert from "node:assert/strict";
import { rulesRegistry } from "../puzzles/rules.ts";
import { checkEscapeRoom } from "./check.ts";
import { escapeRoomExample, escapeRoomExamples } from "./examples.ts";
import { loadEscapeRoom, roomVersion } from "./logic.ts";

test("every example loads, can be won without problems, and is in its language", () => {
  for (const example of escapeRoomExamples) {
    const doc = loadEscapeRoom(example.doc, rulesRegistry);
    assert.equal(doc.meta.lang, example.lang, example.id);
    const result = checkEscapeRoom(doc.data, rulesRegistry);
    assert.equal(result.status, "winnable", example.id);
    assert.deepEqual(result.problems, [], example.id);
  }
});

test("the examples in both languages have the same structure", () => {
  const keep = ["id", "do", "puzzle", "lock", "view", "scene", "flag", "builtin", "start", "code", "type", "part", "color", "state", "kind", "icon", "have", "used", "thing"];
  const shape = (id: string) => JSON.stringify(escapeRoomExample(id)!.doc.data, (key, value) => (typeof value === "string" && !keep.includes(key) ? "" : value));
  const german = escapeRoomExamples.filter((e) => e.lang === "de");
  assert.equal(german.length * 2, escapeRoomExamples.length);
  for (const { id } of german) assert.equal(shape(id), shape(`${id}-en`), id);
  assert.equal(escapeRoomExample("room-study-en")?.lang, "en");
  assert.equal(escapeRoomExample("nope"), undefined);
});

test("the villa shows states, light, inventory and the locks with symbols, without dead ends", () => {
  const { data, version } = escapeRoomExample("room-villa")!.doc;
  assert.equal(version, roomVersion(data));
  assert.equal(version, 5);
  assert.deepEqual(new Set(data.locks.map((l) => l.kind)), new Set(["directions", "colors", undefined]));
  assert.equal(checkEscapeRoom(data, rulesRegistry).deadEnds, 0);
});
