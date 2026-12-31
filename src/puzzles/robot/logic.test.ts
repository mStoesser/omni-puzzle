import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, createDefault, findProblems, initState, isSolved, parseDraft, runProgram, validate } from "./logic.ts";
import type { Program, RobotData, RobotMove, RobotState } from "./logic.ts";

const board = (rows: string[], slots: RobotData["slots"], dir: "N" | "E" = "E"): RobotData => {
  const all = rows.join("");
  const at = all.indexOf("S");
  const width = rows[0]!.length;
  return { width, height: rows.length, cells: all.replace("S", "."), start: { x: at % width, y: Math.floor(at / width), dir }, slots };
};
const data = board(["S.G", ".#.", "G.."], [6, 4, 0]);

function play(moves: RobotMove[], from: RobotState = initState(data)): RobotState {
  return moves.reduce((state, move) => {
    const next = applyMove(data, state, move);
    assert.ok(next, JSON.stringify(move));
    return next;
  }, from);
}

test("the default is a valid puzzle", () => {
  assert.deepEqual(validate(createDefault()), createDefault());
});

test("commands move and turn the robot; it stops with the last goal", () => {
  const run = runProgram(data, ["FFRFFRFFFFF", "", ""]);
  assert.equal(run.outcome, "done");
  assert.equal(run.steps.length, 8);
  assert.deepEqual(run.steps.at(-1), { x: 0, y: 2, dir: "W", part: 0, at: 7 });
});

test("walls and the edge break it off at the failing command", () => {
  assert.deepEqual(runProgram(data, ["LF", "", ""]), { steps: [{ x: 0, y: 0, dir: "N", part: 0, at: 0 }], outcome: "crashed", failed: { part: 0, at: 1 } });
  assert.equal(runProgram(data, ["FRF", "", ""]).outcome, "crashed");
});

test("functions return to where they were called, or repeat themselves", () => {
  assert.equal(runProgram(data, ["111", "FFR", ""]).outcome, "done");
  assert.equal(runProgram(data, ["1", "FFR1", ""]).outcome, "done");
  assert.equal(runProgram(data, ["1", "FFR", ""]).outcome, "ended");
  assert.equal(runProgram(data, ["1", "R1", ""]).outcome, "endless");
  assert.equal(runProgram(data, ["1", "1", ""]).outcome, "endless");
  assert.equal(runProgram(data, ["12", "", ""]).outcome, "ended");
});

test("moves insert, remove and start; a change needs a new start", () => {
  const written = play([{ part: 0, at: 0, command: "F" }, { part: 0, at: 0, command: "R" }, { part: 0, at: 1, command: "1" }]);
  assert.deepEqual(written, { program: ["R1F", "", ""], ran: false });
  assert.deepEqual(play([{ part: 0, at: 1, command: "" }], written).program, ["RF", "", ""]);
  const ran = play([{ run: true }], written);
  assert.equal(ran.ran, true);
  assert.equal(isSolved(data, ran), false);
  assert.equal(applyMove(data, ran, { run: true }), null);
  assert.equal(play([{ part: 1, at: 0, command: "F" }], ran).ran, false);
  const right: RobotState = { program: ["111", "FFR", ""], ran: false };
  assert.equal(isSolved(data, right), false);
  assert.equal(isSolved(data, play([{ run: true }], right)), true);
});

test("impossible moves are refused", () => {
  const start = initState(data);
  const full: RobotState = { program: ["FFFFFF", "", ""], ran: false };
  const bad = [null, {}, { run: true }, { run: 1 }, { part: 0, at: 1, command: "F" }, { part: 0, at: -1, command: "F" }, { part: 0, at: 0.5, command: "F" }, { part: 0, at: 0, command: "" },
    { part: 0, at: 0, command: "X" }, { part: 0, at: 0, command: "FF" }, { part: 0, at: 0, command: "2" }, { part: 2, at: 0, command: "F" }, { part: 3, at: 0, command: "F" }, { part: "0", at: 0, command: "F" }];
  for (const move of bad) assert.equal(applyMove(data, start, move as never), null, JSON.stringify(move));
  assert.equal(applyMove(data, full, { part: 0, at: 0, command: "F" }), null);
});

test("problems and malformed data", () => {
  const { start: _, ...none } = data;
  assert.deepEqual(findProblems({ ...none, cells: "." .repeat(9) }), ["no-start", "no-goal"]);
  parseDraft(none);
  assert.throws(() => validate(none));
  assert.throws(() => validate(board(["S..G", "GGGG", "GGGG", "GGGG"], [3, 0, 0])));
  const bad = [null, {}, { ...data, width: 2 }, { ...data, height: 11 }, { ...data, cells: "" }, { ...data, cells: "S........" }, { ...data, slots: [0, 0, 0] }, { ...data, slots: [1, 9, 0] }, { ...data, slots: [1, 0] },
    { ...data, start: { x: 3, y: 0, dir: "N" } }, { ...data, start: { x: 0, y: 0, dir: "X" } }, { ...data, start: { x: 1, y: 1, dir: "N" } }, { ...data, start: null }];
  for (const raw of bad) assert.throws(() => parseDraft(raw), JSON.stringify(raw));
  assert.deepEqual(parseDraft({ ...data, extra: 1 }), data);
});

test("running does not change program or data", () => {
  const program: Program = ["1", "FFR1", ""];
  const before = JSON.stringify([data, program]);
  runProgram(data, program);
  assert.equal(JSON.stringify([data, program]), before);
});
