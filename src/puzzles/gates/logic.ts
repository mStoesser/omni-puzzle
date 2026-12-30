// Logic gates: switches at the top, gates in the middle, lamps at the bottom. Set the switches so that exactly the
// right lamps are on.

export type GateType = "and" | "or" | "xor" | "nand" | "nor" | "not";
export const GATE_TYPES: readonly GateType[] = ["and", "or", "xor", "nand", "nor", "not"];

/** Where a wire begins: 0 … switches − 1 is a switch, then follow the gates in their order. */
export type Source = number;

/** A gate only takes wires from switches and earlier gates, so there are no circles. "not" has one input, the others two. */
export type Gate = { type: GateType; from: Source[] };
export type Lamp = { from: Source; on: boolean };

export type GatesData = {
  switches: number;
  gates: Gate[];
  /** `on`: whether the lamp has to be on in the end. */
  lamps: Lamp[];
  /** The wires do not show where current flows. */
  dark?: true;
};

/** "0" or "1" per switch. */
export type GatesState = { on: string };
export type GatesMove = { switch: number };

export const LIMITS = { minSwitches: 2, maxSwitches: 8, maxGates: 14, maxLamps: 4, maxDepth: 6 } as const;

export type Problem = { code: "too-deep" | "unused-switch" | "unused-gate" | "already-solved" | "unsolvable"; name?: string };

export const isSwitch = (data: GatesData, source: Source) => source < data.switches;
/** Switches have numbers, gates letters. */
export const nameOf = (data: GatesData, source: Source) => (isSwitch(data, source) ? String(source + 1) : String.fromCharCode(65 + source - data.switches));

const RESULT: Record<GateType, (a: boolean, b: boolean) => boolean> = {
  and: (a, b) => a && b,
  or: (a, b) => a || b,
  xor: (a, b) => a !== b,
  nand: (a, b) => !(a && b),
  nor: (a, b) => !(a || b),
  not: (a) => !a,
};

/** For every switch and gate whether current leaves it. */
export function evaluate(data: GatesData, on: string): boolean[] {
  const out = [...on].map((c) => c === "1");
  for (const { type, from } of data.gates) out.push(RESULT[type](out[from[0]!]!, out[from[1] ?? from[0]!]!));
  return out;
}

export const lampsRight = (data: GatesData, on: string) => {
  const current = evaluate(data, on);
  return data.lamps.map((l) => current[l.from] === l.on);
};

/** How many gates lie one after the other up to each switch and gate. */
export function depths(data: GatesData): number[] {
  const out = Array<number>(data.switches).fill(0);
  for (const { from } of data.gates) out.push(1 + Math.max(...from.map((s) => out[s]!)));
  return out;
}

/** All settings of the switches that solve the puzzle. */
export function solutionsOf(data: GatesData): string[] {
  return Array.from({ length: 2 ** data.switches }, (_, i) => i.toString(2).padStart(data.switches, "0")).filter((on) => lampsRight(data, on).every(Boolean));
}

export function findProblems(data: GatesData): Problem[] {
  if (Math.max(...depths(data)) > LIMITS.maxDepth) return [{ code: "too-deep" }];
  const used = new Set([...data.gates.flatMap((g) => g.from), ...data.lamps.map((l) => l.from)]);
  for (let s = 0; s < data.switches + data.gates.length; s++) {
    if (!used.has(s)) return [{ code: isSwitch(data, s) ? "unused-switch" : "unused-gate", name: nameOf(data, s) }];
  }
  const solutions = solutionsOf(data);
  if (solutions.length === 0) return [{ code: "unsolvable" }];
  return solutions.includes(initState(data).on) ? [{ code: "already-solved" }] : [];
}

export const createDefault = (): GatesData => ({
  switches: 3,
  gates: [
    { type: "or", from: [0, 1] },
    { type: "not", from: [2] },
    { type: "and", from: [3, 4] },
  ],
  lamps: [{ from: 5, on: true }],
});

const isInt = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

export function parseDraft(raw: unknown): GatesData {
  const { switches, gates, lamps, dark } = (raw ?? {}) as Record<string, unknown>;
  if (!isInt(switches, LIMITS.minSwitches, LIMITS.maxSwitches)) throw new Error("gates: bad switches");
  if (!Array.isArray(gates) || gates.length < 1 || gates.length > LIMITS.maxGates) throw new Error("gates: bad gates");
  if (!Array.isArray(lamps) || lamps.length < 1 || lamps.length > LIMITS.maxLamps) throw new Error("gates: bad lamps");
  const data: GatesData = {
    switches,
    gates: gates.map((gate: unknown, i): Gate => {
      const { type, from } = (gate ?? {}) as Partial<Gate>;
      if (!GATE_TYPES.includes(type!) || !Array.isArray(from) || from.length !== (type === "not" ? 1 : 2)) throw new Error("gates: bad gate");
      if (!from.every((s) => isInt(s, 0, switches + i - 1)) || from[0] === from[1]) throw new Error("gates: bad wire");
      return { type: type!, from: [...from] };
    }),
    lamps: lamps.map((lamp: unknown): Lamp => {
      const { from, on } = (lamp ?? {}) as Partial<Lamp>;
      if (!isInt(from, 0, switches + gates.length - 1) || typeof on !== "boolean") throw new Error("gates: bad lamp");
      return { from, on };
    }),
  };
  if (dark === true) data.dark = true;
  return data;
}

export function validate(raw: unknown): GatesData {
  const data = parseDraft(raw);
  const [problem] = findProblems(data);
  if (problem) throw new Error(`gates: ${problem.code}`);
  return data;
}

export const initState = (data: GatesData): GatesState => ({ on: "0".repeat(data.switches) });

export function applyMove(data: GatesData, { on }: GatesState, move: GatesMove): GatesState | null {
  const s = (move as Partial<GatesMove> | null)?.switch;
  return isInt(s, 0, data.switches - 1) ? { on: on.slice(0, s) + (on[s] === "1" ? "0" : "1") + on.slice(s + 1) } : null;
}

export const isSolved = (data: GatesData, { on }: GatesState) => lampsRight(data, on).every(Boolean);
