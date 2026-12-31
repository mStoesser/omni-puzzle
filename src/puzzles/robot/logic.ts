import { inBounds, isDir, rotateCCW, rotateCW, step } from "../../core/grid.ts";
import type { Dir, Point } from "../../core/grid.ts";

// Program a robot: build a program from commands, then let it run. It has to visit every goal; walls and the edge break
// it off. A program has a main part and up to two functions, which are called like commands. A function may call
// itself: that is how something is repeated.

/** F = forward, L and R = turn on the spot, 1 and 2 = run function P1 or P2. */
export type Command = "F" | "L" | "R" | "1" | "2";
export const COMMANDS: readonly Command[] = ["F", "L", "R", "1", "2"];

export type Start = { x: number; y: number; dir: Dir };

export type RobotData = {
  width: number;
  height: number;
  /** Row by row: "." free, "#" wall, "G" goal. */
  cells: string;
  /** Missing only in editor drafts. */
  start?: Start;
  /** How many commands fit into the main part, P1 and P2; 0 = there is no such function. */
  slots: Slots;
};
export type Slots = [number, number, number];

/** The commands of the main part, P1 and P2. */
export type Program = readonly [string, string, string];

/** `ran`: the program was started as it is now. */
export type RobotState = { program: Program; ran: boolean };

/** Insert a command before place `at` (= the length: at the end), remove the one there (""), or start the program. */
export type RobotMove = { part: number; at: number; command: Command | "" } | { run: true };

export const LIMITS = { minSize: 3, maxSize: 10, minMain: 1, maxMain: 12, maxFunction: 8, maxGoals: 10, maxSteps: 400 } as const;

export type ProblemCode = "no-start" | "no-goal" | "too-many-goals";

export const EMPTY_PROGRAM: Program = ["", "", ""];

export function createDefault(): RobotData {
  return { width: 5, height: 5, cells: "...G...#.........#.......", start: { x: 0, y: 4, dir: "N" }, slots: [8, 0, 0] };
}

export const cellOf = (data: RobotData, p: Point): string => (inBounds(p, data.width, data.height) ? data.cells[p.y * data.width + p.x]! : "#");

export function goalsOf(data: RobotData): Point[] {
  return [...data.cells].flatMap((c, i) => (c === "G" ? [{ x: i % data.width, y: Math.floor(i / data.width) }] : []));
}

export function findProblems(data: RobotData): ProblemCode[] {
  const goals = goalsOf(data).length;
  return [...(data.start ? [] : ["no-start" as const]), ...(goals === 0 ? ["no-goal" as const] : goals > LIMITS.maxGoals ? ["too-many-goals" as const] : [])];
}

export function validate(raw: unknown): RobotData {
  const data = parseDraft(raw);
  const problems = findProblems(data);
  if (problems.length > 0) throw new Error(`invalid puzzle: ${problems.join(", ")}`);
  return data;
}

function int(raw: unknown, min: number, max: number, field: string): number {
  if (!Number.isInteger(raw) || (raw as number) < min || (raw as number) > max) throw new Error(field);
  return raw as number;
}

/** Checks the structure; drafts may lack the start or goals. */
export function parseDraft(raw: unknown): RobotData {
  const { width: w, height: h, cells, start, slots } = (raw ?? {}) as Partial<Record<keyof RobotData, unknown>>;
  const width = int(w, LIMITS.minSize, LIMITS.maxSize, "width");
  const height = int(h, LIMITS.minSize, LIMITS.maxSize, "height");
  if (typeof cells !== "string" || cells.length !== width * height || !/^[.#G]+$/.test(cells)) throw new Error("cells");
  if (!Array.isArray(slots) || slots.length !== 3) throw new Error("slots");
  const data: RobotData = {
    width,
    height,
    cells,
    slots: [int(slots[0], LIMITS.minMain, LIMITS.maxMain, "main"), int(slots[1], 0, LIMITS.maxFunction, "P1"), int(slots[2], 0, LIMITS.maxFunction, "P2")],
  };
  if (start !== undefined) {
    const { x, y, dir } = (start ?? {}) as Partial<Record<keyof Start, unknown>>;
    if (!isDir(dir)) throw new Error("direction");
    data.start = { x: int(x, 0, width - 1, "start x"), y: int(y, 0, height - 1, "start y"), dir };
    if (cellOf(data, data.start) !== ".") throw new Error("start is not free");
  }
  return data;
}

// --- Running a program ---

/** One command carried out: where it stands in the program, and the robot afterwards. */
export type Step = Start & { part: number; at: number };

/** done = all goals visited; crashed = into a wall; ended = no command left; endless = too many steps */
export type Outcome = "done" | "crashed" | "ended" | "endless";
/** `failed`: the command that ran into a wall. */
export type Run = { steps: Step[]; outcome: Outcome; failed?: { part: number; at: number } };

/** The robot stops as soon as it has visited the last goal. */
export function runProgram(data: RobotData, program: Program): Run {
  const start = data.start!;
  let robot: Start = { ...start };
  const goals = goalsOf(data);
  const visited: Point[] = [];
  const steps: Step[] = [];
  const calls = [{ part: 0, at: 0 }];
  while (calls.length > 0) {
    const place = calls.at(-1)!;
    const command = program[place.part]![place.at];
    if (command === undefined) {
      calls.pop();
      continue;
    }
    if (steps.length >= LIMITS.maxSteps) return { steps, outcome: "endless" };
    const { part, at } = place;
    place.at++;
    if (command === "1" || command === "2") calls.push({ part: Number(command), at: 0 });
    else if (command === "L") robot = { ...robot, dir: rotateCCW(robot.dir) };
    else if (command === "R") robot = { ...robot, dir: rotateCW(robot.dir) };
    else {
      const to = step(robot, robot.dir);
      if (cellOf(data, to) === "#") return { steps, outcome: "crashed", failed: { part, at } };
      robot = { ...to, dir: robot.dir };
      const goal = goals.find((g) => g.x === to.x && g.y === to.y);
      if (goal && !visited.includes(goal)) visited.push(goal);
    }
    steps.push({ ...robot, part, at });
    if (visited.length === goals.length) return { steps, outcome: "done" };
  }
  return { steps, outcome: "ended" };
}

// --- Play ---

export const initState = (_data: RobotData): RobotState => ({ program: EMPTY_PROGRAM, ran: false });

export const isSolved = (data: RobotData, state: RobotState): boolean => state.ran && runProgram(data, state.program).outcome === "done";

/** Whether the puzzle offers this command (a function without slots does not exist). */
export const hasCommand = (data: RobotData, command: Command): boolean => (command === "1" || command === "2" ? data.slots[Number(command) as 1 | 2] > 0 : true);

export function applyMove(data: RobotData, state: RobotState, move: RobotMove): RobotState | null {
  // Moves also come from links and the server, so nothing about them is certain.
  const { run, part, at, command } = (move ?? {}) as { run?: unknown; part?: unknown; at?: unknown; command?: unknown };
  if (run === true) return state.ran || state.program[0] === "" ? null : { program: state.program, ran: true };
  if (part !== 0 && part !== 1 && part !== 2) return null;
  const commands = state.program[part];
  if (!Number.isInteger(at) || (at as number) < 0 || (at as number) > commands.length) return null;
  const place = at as number;
  let next: string;
  if (command === "") {
    if (place === commands.length) return null;
    next = commands.slice(0, place) + commands.slice(place + 1);
  } else {
    if (!COMMANDS.includes(command as Command) || !hasCommand(data, command as Command) || commands.length >= data.slots[part]) return null;
    next = commands.slice(0, place) + (command as Command) + commands.slice(place);
  }
  return { program: state.program.map((old, i) => (i === part ? next : old)) as unknown as Program, ran: false };
}
