import { DELTA, DIRS } from "../../core/grid.ts";
import { breadthFirst } from "../../core/search.ts";
import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { LIMITS, goalsOf, initState, isSolved, runProgram } from "./logic.ts";
import type { Command, Program, RobotData, RobotMove, RobotState } from "./logic.ts";

/**
 * The shortest program, as the moves that write it and start it. From a program already begun: what has to be added to
 * it, or if that is not shorter, what has to be removed and written instead.
 */
export function solve(data: RobotData, limits: SolveLimits, hintFrom?: RobotState): SolveResult<RobotMove> {
  const from = hintFrom ?? initState(data);
  if (isSolved(data, from)) return { status: "solved", moves: [] };
  if (!reachable(data)) return { status: "unsolvable" };
  if (runProgram(data, from.program).outcome === "done") return { status: "solved", moves: [{ run: true }] };
  const begun = from.program.some((commands) => commands !== "");
  const whole = search(data, ["", "", ""], limits.maxNodes);
  const added = begun ? search(data, from.program, limits.maxNodes) : whole;
  const ways = [added, whole].flatMap((found) => (typeof found === "string" ? [] : [edits(from.program, found)]));
  if (ways.length > 0) return { status: "solved", moves: ways.reduce((a, b) => (b.length < a.length ? b : a)) };
  if (hintFrom && whole === "aborted") {
    // For a hint any program will do, also one without functions. It says nothing about the shortest one.
    const walk = shortestWalk(data, limits.maxNodes);
    if (typeof walk !== "string") return { status: "solved", moves: edits(from.program, walk) };
  }
  return { status: whole as "unsolvable" | "aborted" };
}

/** Whether the robot could walk to every goal at all. */
function reachable(data: RobotData): boolean {
  const { width, height, cells, start } = data;
  if (!start) return false;
  const seen = new Set([start.y * width + start.x]);
  for (const cell of seen) {
    for (const dir of DIRS) {
      const [x, y] = [(cell % width) + DELTA[dir][0], Math.floor(cell / width) + DELTA[dir][1]];
      if (x >= 0 && y >= 0 && x < width && y < height && cells[y * width + x] !== "#") seen.add(y * width + x);
    }
  }
  return goalsOf(data).every((g) => seen.has(g.y * width + g.x));
}

/** From one program to another: the common beginning of each part stays, the rest is removed from the end and written anew. */
function edits(from: Program, to: Program): RobotMove[] {
  const removed: RobotMove[] = [];
  const written: RobotMove[] = [];
  for (const part of [0, 1, 2] as const) {
    let same = 0;
    while (same < from[part].length && from[part][same] === to[part][same]) same++;
    for (let at = from[part].length - 1; at >= same; at--) removed.push({ part, at, command: "" });
    for (let at = same; at < to[part].length; at++) written.push({ part, at, command: to[part][at] as Command });
  }
  return [...removed, ...written, { run: true }];
}

type Found = Program | "unsolvable" | "aborted";

function search(data: RobotData, begin: Program, maxNodes: number): Found {
  return data.slots[1] + data.slots[2] === 0 && begin[0] === "" ? shortestWalk(data, maxNodes) : shortestProgram(data, begin, maxNodes);
}

/** Without functions the program is a walk: breadth-first over place, direction and visited goals. */
function shortestWalk(data: RobotData, maxNodes: number): Found {
  const { width, height, cells } = data;
  const goals = goalsOf(data).map((g) => g.y * width + g.x);
  const start = data.start!;
  type Node = readonly [cell: number, dir: number, visited: number];
  const all = 2 ** goals.length - 1;
  const result = breadthFirst<Node, Command>(
    {
      start: [start.y * width + start.x, DIRS.indexOf(start.dir), 0],
      key: ([cell, dir, visited]) => `${cell},${dir},${visited}`,
      next: function* ([cell, dir, visited]) {
        const [dx, dy] = DELTA[DIRS[dir]!];
        const [x, y] = [(cell % width) + dx, Math.floor(cell / width) + dy];
        if (x >= 0 && y >= 0 && x < width && y < height && cells[y * width + x] !== "#") {
          const goal = goals.indexOf(y * width + x);
          yield ["F", [y * width + x, dir, goal < 0 ? visited : visited | (1 << goal)]] as const;
        }
        yield ["L", [cell, (dir + 3) % 4, visited]] as const;
        yield ["R", [cell, (dir + 1) % 4, visited]] as const;
      },
      isGoal: ([, , visited]) => visited === all,
    },
    { maxNodes },
  );
  if (result.status !== "solved") return result.status;
  return result.moves.length > data.slots[0] ? "unsolvable" : [result.moves.join(""), "", ""];
}

/** Calls still open, the innermost first. Shared between branches, never changed. */
type Calls = { part: number; at: number; below: Calls } | null;

/**
 * With functions: runs a program that is not written yet. Whenever the robot comes to an empty place, every command is
 * tried there, or that the part ends here. Tried with ever more commands in total, so the first find is the shortest.
 */
function shortestProgram(data: RobotData, begin: Program, maxNodes: number): Found {
  const { width, height, cells, slots } = data;
  const start = data.start!;
  const goalBit = new Map(goalsOf(data).map((g, i) => [g.y * width + g.x, 1 << i]));
  const all = 2 ** goalBit.size - 1;
  const program = begin.map((commands) => [...commands]) as [string[], string[], string[]];
  const closed = [false, false, false];
  const most = slots[0] + slots[1] + slots[2];
  let nodes = 0;
  let left = 0; // commands that may still be written
  let cut = false; // whether more commands could have helped

  const run = (cell: number, dir: number, visited: number, steps: number, calls: Calls): boolean => {
    for (;;) {
      if (calls === null) return false;
      const { part, at, below } = calls;
      const own = program[part]!;
      if (at < own.length) {
        if (++steps > LIMITS.maxSteps) return false;
        const command = own[at]!;
        calls = { part, at: at + 1, below };
        if (command === "L") dir = (dir + 3) % 4;
        else if (command === "R") dir = (dir + 1) % 4;
        else if (command === "F") {
          const [dx, dy] = DELTA[DIRS[dir]!];
          const [x, y] = [(cell % width) + dx, Math.floor(cell / width) + dy];
          if (x < 0 || y < 0 || x >= width || y >= height || cells[y * width + x] === "#") return false;
          cell = y * width + x;
          visited |= goalBit.get(cell) ?? 0;
          if (visited === all) return true;
        } else calls = { part: Number(command), at: 0, below: calls };
        continue;
      }
      if (closed[part] || at >= slots[part]!) {
        calls = below;
        continue;
      }
      if (++nodes > maxNodes) return false;
      if (left === 0) cut = true;
      else {
        left--;
        for (const command of candidates(part)) {
          own.push(command);
          if (run(cell, dir, visited, steps, calls)) return true;
          own.pop();
          if (nodes > maxNodes) return false;
        }
        left++;
      }
      // The part ends here. For the main part that is the end of all, and an empty function is good for nothing.
      if (part === 0 || own.length === 0) return false;
      closed[part] = true;
      if (run(cell, dir, visited, steps, below)) return true;
      closed[part] = false;
      return false;
    }
  };

  const candidates = (part: number): Command[] => {
    const own = program[part]!;
    const last = own.at(-1);
    const list: Command[] = ["F"];
    // Turning back and forth is never needed, and two turns to the right are written as two to the left.
    if (last !== "R" && !(last === "L" && own.at(-2) === "L")) list.push("L");
    if (last !== "L" && last !== "R") list.push("R");
    if (slots[1] > 0) list.push("1");
    // Two functions of the same size are interchangeable as long as neither is used.
    if (slots[2] > 0 && !(slots[1] === slots[2] && begin[1] === "" && begin[2] === "" && program.every((p) => !p.includes("1") && !p.includes("2")))) list.push("2");
    return list;
  };

  const used = begin.join("").length;
  for (let total = 0; total <= most - used; total++) {
    left = total;
    cut = false;
    if (run(start.y * width + start.x, DIRS.indexOf(start.dir), 0, 0, { part: 0, at: 0, below: null })) return program.map((p) => p.join("")) as unknown as Program;
    if (nodes > maxNodes) return "aborted";
    if (!cut) break;
  }
  return "unsolvable";
}
