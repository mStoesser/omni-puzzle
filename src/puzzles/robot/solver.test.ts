import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { robotExamples } from "./examples.ts";
import { COMMANDS, applyMove, findProblems, hasCommand, initState, isSolved, runProgram, validate } from "./logic.ts";
import type { Program, RobotData, RobotState, Slots } from "./logic.ts";
import { solve } from "./solver.ts";

const limits = { maxNodes: 40_000 }; // as on the server

function finish(data: RobotData, from: RobotState = initState(data)): number {
  const result = solve(data, limits, from);
  assert.equal(result.status, "solved");
  if (result.status !== "solved") return -1;
  const end = result.moves.reduce<RobotState>((s, m) => applyMove(data, s, m)!, from);
  assert.ok(isSolved(data, end));
  return result.moves.length;
}

test("examples are valid, solvable within the server's limit in minMoves, and sorted", () => {
  for (const { id, doc } of robotExamples) {
    assert.deepEqual(validate(doc.data), doc.data);
    assert.equal(finish(doc.data), doc.meta.minMoves, id);
  }
  const moves = robotExamples.map((e) => e.doc.meta.minMoves!);
  assert.deepEqual(moves, [...moves].sort((a, b) => a - b));
});

/** The fewest commands of any program, by trying all of them. */
function bruteForce(data: RobotData): number {
  const parts = data.slots.map((slots) => {
    let all = [""];
    let last = [""];
    for (let i = 0; i < slots; i++) all = all.concat((last = last.flatMap((p) => COMMANDS.filter((c) => hasCommand(data, c)).map((c) => p + c))));
    return all;
  });
  let best = Infinity;
  for (const a of parts[0]!) for (const b of parts[1]!) for (const c of parts[2]!) {
    const length = a.length + b.length + c.length;
    if (length < best && runProgram(data, [a, b, c]).outcome === "done") best = length;
  }
  return best;
}

test("finds the shortest program, or that there is none (compared with trying all)", () => {
  const random = seeded(11);
  const seen = { solved: 0, unsolvable: 0 };
  for (const slots of [[4, 0, 0], [2, 3, 0], [1, 2, 2], [2, 1, 2]] as Slots[]) {
    for (let i = 0; i < 25; i++) {
      const cells = Array.from({ length: 12 }, () => (random() < 0.2 ? "#" : random() < 0.2 ? "G" : "."));
      cells[0] = ".";
      const data: RobotData = { width: 4, height: 3, cells: cells.join(""), start: { x: 0, y: 0, dir: random() < 0.5 ? "E" : "S" }, slots };
      if (findProblems(data).length > 0) continue;
      const best = bruteForce(data);
      const result = solve(data, limits);
      if (best === Infinity) assert.equal(result.status, "unsolvable", JSON.stringify(data));
      else assert.equal(finish(data), best + 1, JSON.stringify(data));
      seen[result.status as keyof typeof seen]++;
    }
  }
  assert.ok(seen.solved > 15 && seen.unsolvable > 15, JSON.stringify(seen));
});

test("goes on from a begun program, right or wrong", () => {
  const { data } = robotExamples[2]!.doc;
  const from = (program: Program, ran = false) => finish(data, { program, ran });
  assert.equal(from(["1", "FFF", ""]), 4);
  assert.equal(from(["1", "FFFFR1", ""]), 1);
  assert.equal(from(["1", "FFFFL", ""], true), 4); // remove L, write R and the call, start
  assert.ok(from(["LLL", "RRRRRR", ""]) > 8);
});

test("a goal behind walls is unsolvable, a huge search is given up", () => {
  const closed: RobotData = { width: 3, height: 3, cells: "..#.#.#.G", start: { x: 0, y: 0, dir: "E" }, slots: [12, 8, 8] };
  assert.equal(solve({ ...closed, cells: "..#.##.#G" }, limits).status, "unsolvable");
  const far: RobotData = { width: 10, height: 10, cells: ".".repeat(37) + "G" + ".".repeat(22) + "G" + ".".repeat(38) + "G", start: { x: 0, y: 0, dir: "W" }, slots: [12, 8, 8] };
  assert.equal(solve(far, { maxNodes: 2000 }).status, "aborted");
});

test("for a hint a program without functions will do when the shortest is too far to find", () => {
  const data: RobotData = { width: 10, height: 3, cells: "...#......" + ".#...###.." + ".....G....", start: { x: 0, y: 0, dir: "N" }, slots: [12, 8, 8] };
  assert.equal(solve(data, { maxNodes: 200 }).status, "aborted");
  const hint = solve(data, { maxNodes: 200 }, initState(data));
  assert.equal(hint.status, "solved");
});
