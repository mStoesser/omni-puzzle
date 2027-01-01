import { test } from "node:test";
import assert from "node:assert/strict";
import { rulesRegistry } from "../puzzles/rules.ts";
import { checkEscapeRoom } from "./check.ts";
import * as edit from "./edit.ts";
import { escapeRoomExamples } from "./examples.ts";
import { loadEscapeRoom } from "./logic.ts";
import type { EscapeRoomData } from "./logic.ts";
import { checkStage, checkStatus, collectIssues, issueLevels, targetKey } from "./issues.ts";

const example = (): EscapeRoomData => loadEscapeRoom(escapeRoomExamples[0]!.doc, rulesRegistry).data;
const issuesOf = (data: EscapeRoomData, ignored: string[] = []) => {
  const problems = edit.draftProblems(data, rulesRegistry);
  return collectIssues(data, problems, problems.length === 0 ? checkEscapeRoom(data, rulesRegistry) : null, ignored);
};

test("the example has no errors: playable, then verified", () => {
  const issues = issuesOf(example());
  assert.deepEqual(issues.filter((i) => i.level === "error"), []);
  assert.equal(checkStatus(issues, false), "playable");
  assert.equal(checkStatus(issues, true), "verified");
});

test("draft problems must be fixed and point to their object", () => {
  const data = edit.updateSpot(example(), "study", "desk", { action: [] });
  const issues = issuesOf(data);
  assert.deepEqual(issues[0], { level: "error", code: "spot-action", target: { kind: "spot", scene: "study", spot: "desk" } });
  assert.equal(checkStatus(issues, true), "problems");
  assert.equal(checkStage(edit.draftProblems(data, rulesRegistry), null, false), 1);
});

test("an unwinnable room names the switch nothing turns on", () => {
  // The lock no longer turns "safe-open" on: the door to the hall never appears.
  const data = edit.updateLock(example(), "safe", { onOpen: [{ do: "view", view: "safe-open" }] });
  const issues = issuesOf(data);
  const unwinnable = issues.find((i) => i.code === "unwinnable")!;
  assert.equal(unwinnable.level, "error");
  assert.deepEqual(unwinnable.cause, { flag: "safe-open", spot: { scene: "study", spot: "door" }, scene: "hall" });
  assert.deepEqual(unwinnable.target, { kind: "flag", id: "safe-open" });
  assert.equal(issues.find((i) => i.code === "scene-unreachable")!.level, "hint");
  const check = checkEscapeRoom(data, rulesRegistry);
  assert.equal(checkStage([], check, false), 2);
});

test("stages: complete, winnable, won, share", () => {
  const check = checkEscapeRoom(example(), rulesRegistry);
  assert.equal(checkStage([], check, false), 3);
  assert.equal(checkStage([], check, true), 4);
});

test("editor hints: scenes without text or hints; errors come first", () => {
  const data = edit.updateScene(edit.updateSpot(example(), "hall", "box", { label: "" }), "hall", { text: undefined, hints: [] });
  const issues = issuesOf(data);
  assert.ok(issues.some((i) => i.code === "scene-no-text" && targetKey(i.target) === "scene:hall"));
  assert.ok(issues.some((i) => i.code === "scene-no-hints" && i.level === "hint"));
  const firstHint = issues.findIndex((i) => i.level === "hint");
  assert.ok(issues.slice(firstHint).every((i) => i.level === "hint"));
});

test("a dismissed code hint is left out", () => {
  const data = edit.updateLock(example(), "safe", { code: "999" }); // appears nowhere
  assert.ok(issuesOf(data).some((i) => i.code === "lock-code-hidden"));
  assert.ok(!issuesOf(data, ["safe"]).some((i) => i.code === "lock-code-hidden"));
});

test("markers per object keep the strongest level, without the quiet scene hints", () => {
  const levels = issueLevels([
    { level: "hint", code: "spot-unreachable", target: { kind: "spot", scene: "a", spot: "b" } },
    { level: "error", code: "spot-label", target: { kind: "spot", scene: "a", spot: "b" } },
    { level: "hint", code: "spot-unreachable", target: { kind: "spot", scene: "a", spot: "b" } },
    { level: "hint", code: "scene-no-text", target: { kind: "scene", id: "a" } },
    { level: "error", code: "no-win", target: null },
  ]);
  assert.deepEqual([...levels], [["spot:a/b", "error"]]);
});
