import { test } from "node:test";
import assert from "node:assert/strict";
import { rulesRegistry } from "../puzzles/rules.ts";
import { hiddenCodes } from "./check.ts";
import * as edit from "./edit.ts";
import { escapeRoomExamples } from "./examples.ts";
import { SYMBOL_CODE_MAX, applyEvent, loadEscapeRoom, roomVersion, startProgress } from "./logic.ts";
import type { EscapeRoomData, Lock } from "./logic.ts";

// M57: locks opened with directions or colors.

const example = escapeRoomExamples[0]!.doc;
const withLock = (change: Partial<Lock>): EscapeRoomData => edit.updateLock(example.data, "safe", change);
const load = (data: unknown) => loadEscapeRoom({ ...example, version: 5, data }, rulesRegistry).data;

test("symbol locks load as version 5, broken ones are refused", () => {
  const data = load(withLock({ kind: "directions", code: "URDL" }));
  assert.equal(data.locks[0]!.kind, "directions");
  assert.equal(roomVersion(data), 5);
  assert.equal(roomVersion(example.data), 1);
  const bad: object[] = [{ kind: "smell", code: "A" }, { kind: "directions", code: "UX" }, { kind: "colors", code: "ULR" }, { kind: "colors", code: "R".repeat(SYMBOL_CODE_MAX + 1) }, { kind: "colors", code: "" }];
  for (const change of bad) assert.throws(() => load(withLock(change)), JSON.stringify(change));
});

test("the right sequence opens the lock, another one does not", () => {
  const data = load(withLock({ kind: "colors", code: "RGB" }));
  const code = (code: string) => applyEvent(data, startProgress(data), { kind: "code", lock: "safe", code }).accepted;
  assert.equal(code("RBG"), false);
  assert.equal(code("RG"), false);
  assert.equal(code("RGB"), true);
});

test("changing the kind clears the code; the same kind changes nothing", () => {
  const colors = edit.setLockKind(example.data, "safe", "colors");
  assert.deepEqual([colors.locks[0]!.kind, colors.locks[0]!.code], ["colors", ""]);
  assert.equal(edit.setLockKind(withLock({ kind: "colors", code: "RG" }), "safe", "colors").locks[0]!.code, "RG");
  assert.equal("kind" in edit.setLockKind(colors, "safe", undefined).locks[0]!, false);
});

test("directions are looked for as arrows, colors are not looked for", () => {
  const directions = withLock({ kind: "directions", code: "URD" });
  assert.deepEqual(hiddenCodes(directions, rulesRegistry), ["safe"]);
  assert.deepEqual(hiddenCodes({ ...directions, intro: "Erst ↑ → dann ↓: ↑ → ↓" }, rulesRegistry), []);
  assert.deepEqual(hiddenCodes(withLock({ kind: "colors", code: "RGB" }), rulesRegistry), []);
});

test("a code in a text that a puzzle reveals counts as found (M63)", () => {
  const data = withLock({ code: "Sesam" });
  assert.deepEqual(hiddenCodes(data, rulesRegistry), ["safe"]);
  const cipher = { format: 1 as const, type: "cipher", typeVersion: 1, meta: { title: "x", createdAt: "" }, data: { text: "Das Wort heißt SESAM.", kind: "shift", key: "", given: "" } };
  assert.deepEqual(hiddenCodes({ ...data, puzzles: [...data.puzzles, { ...data.puzzles[0]!, doc: cipher }] }, rulesRegistry), []);
});
