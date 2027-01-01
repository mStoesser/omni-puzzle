import { analyze } from "./solver.ts";

// Mastermind, read backwards: the tries and how they were rated are given, and exactly one code fits them all. The
// shared puzzle holds only the tries; the code stays in the draft.

export type Kind = "digits" | "letters" | "colors";
export const KINDS: readonly Kind[] = ["digits", "letters", "colors"];

/** `right`: signs in the right place; `near`: further signs of the code that stand in the wrong place. */
export type Try = { code: string; right: number; near: number };

export type MastermindData = {
  kind: Kind;
  /** How many different signs there are, see signsOf. */
  signs: number;
  length: number;
  /** Whether a sign can be in the code more than once. Tries may always repeat signs. */
  repeats: boolean;
  tries: Try[];
  /** Editor only. */
  code?: string;
};

/** `entry`: the code so far, "." = open. `marks`: per place and sign "x" = ruled out, "." = not. */
export type MastermindState = { entry: string; marks: string };

/** Enter a sign ("" = clear), or rule one out at a place (or not any more); `at: null` = everywhere. */
export type MastermindMove = { at: number; sign: string } | { at: number | null; out: string };

export const LIMITS = { minLength: 3, maxLength: 5, minSigns: 4, maxTries: 10 } as const;

/** The six colors have the letters of a color lock in an escape room, so a code found here opens one there. */
const ALL: Record<Kind, string> = { digits: "123456789", letters: "ABCDEFGHIJ", colors: "RBGYOP" };

export const maxSigns = (kind: Kind): number => (kind === "colors" ? 6 : 10);
export const minSigns = (data: Pick<MastermindData, "repeats" | "length">): number => (data.repeats ? LIMITS.minSigns : Math.max(LIMITS.minSigns, data.length));

/** The signs of a puzzle. Ten digits start with 0, fewer with 1. */
export const signsOf = ({ kind, signs }: Pick<MastermindData, "kind" | "signs">): string =>
  kind === "digits" && signs === 10 ? "0123456789" : ALL[kind].slice(0, signs);

export function rate(code: string, attempt: string): Pick<Try, "right" | "near"> {
  let right = 0;
  let common = 0;
  const open = [...code];
  for (const [i, c] of [...attempt].entries()) {
    if (code[i] === c) right++;
    const at = open.indexOf(c);
    if (at >= 0) {
      open.splice(at, 1);
      common++;
    }
  }
  return { right, near: common - right };
}

export const fitsTry = (code: string, t: Try): boolean => {
  const { right, near } = rate(code, t.code);
  return right === t.right && near === t.near;
};

export type ProblemCode = "no-tries" | "given-away" | "ambiguous" | "impossible";

export function findProblems(data: MastermindData): { code: ProblemCode; number?: number }[] {
  if (data.tries.length === 0) return [{ code: "no-tries" }];
  const given = data.tries.findIndex((t) => t.right === data.length);
  if (given >= 0) return [{ code: "given-away", number: given + 1 }];
  const { length } = analyze(data);
  return length === 1 ? [] : [{ code: length === 0 ? "impossible" : "ambiguous" }];
}

const isCount = (value: unknown, min: number, max: number): value is number => Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

export function parseDraft(raw: unknown): MastermindData {
  const { kind, signs, length, repeats, tries, code } = (raw ?? {}) as Record<string, unknown>;
  if (!KINDS.includes(kind as Kind) || typeof repeats !== "boolean" || !isCount(length, LIMITS.minLength, LIMITS.maxLength)) throw new Error("mastermind: bad kind");
  if (!isCount(signs, minSigns({ repeats, length }), maxSigns(kind as Kind))) throw new Error("mastermind: bad signs");
  const data: MastermindData = { kind: kind as Kind, signs, length, repeats, tries: [] };
  const all = signsOf(data);
  const isCode = (value: unknown): value is string => typeof value === "string" && value.length === length && [...value].every((c) => all.includes(c));
  if (!Array.isArray(tries) || tries.length > LIMITS.maxTries) throw new Error("mastermind: bad tries");
  data.tries = tries.map((t: unknown) => {
    const { code: attempt, right, near } = (t ?? {}) as Record<string, unknown>;
    if (!isCode(attempt) || !isCount(right, 0, length) || !isCount(near, 0, length - right)) throw new Error("mastermind: bad try");
    return { code: attempt, right, near };
  });
  if (code !== undefined) {
    if (!isCode(code) || (!repeats && new Set(code).size < length)) throw new Error("mastermind: bad code");
    data.code = code;
    data.tries = data.tries.map((t) => ({ code: t.code, ...rate(code, t.code) }));
  }
  return data;
}

export function validate(raw: unknown): MastermindData {
  const { code: _, ...data } = parseDraft(raw);
  const [problem] = findProblems(data);
  if (problem) throw new Error(`mastermind: ${problem.code}`);
  return data;
}

export const createDefault = (): MastermindData => ({ kind: "digits", signs: 6, length: 4, repeats: false, tries: [], code: "3152" });

export const initState = (data: MastermindData): MastermindState => ({ entry: ".".repeat(data.length), marks: ".".repeat(data.length * data.signs) });

const put = (text: string, i: number, c: string) => text.slice(0, i) + c + text.slice(i + 1);

export const isOut = (data: MastermindData, state: MastermindState, at: number, sign: string): boolean => state.marks[at * data.signs + signsOf(data).indexOf(sign)] === "x";

export function applyMove(data: MastermindData, state: MastermindState, move: MastermindMove): MastermindState | null {
  const all = signsOf(data);
  const { at } = move;
  if (at !== null && !isCount(at, 0, data.length - 1)) return null;
  if ("out" in move) {
    const sign = typeof move.out === "string" && move.out.length === 1 ? all.indexOf(move.out) : -1;
    if (sign < 0) return null;
    const places = at === null ? Array.from({ length: data.length }, (_, i) => i) : [at];
    const next = places.every((p) => state.marks[p * data.signs + sign] === "x") ? "." : "x";
    return { ...state, marks: places.reduce((marks, p) => put(marks, p * data.signs + sign, next), state.marks) };
  }
  if (at === null || typeof move.sign !== "string") return null;
  if (move.sign === "") return state.entry[at] === "." ? null : { ...state, entry: put(state.entry, at, ".") };
  if (move.sign.length !== 1 || !all.includes(move.sign) || state.entry[at] === move.sign) return null;
  // Where signs cannot repeat, one that is entered again moves.
  const cleared = data.repeats ? state.entry : state.entry.replace(move.sign, ".");
  return { ...state, entry: put(cleared, at, move.sign) };
}

export const isFull = (state: MastermindState): boolean => !state.entry.includes(".");

/** Tries whose rating does not fit the entered code; only for a full one. */
export const mismatches = (data: MastermindData, state: MastermindState): number[] =>
  isFull(state) ? data.tries.flatMap((t, i) => (fitsTry(state.entry, t) ? [] : [i])) : [];

export const isSolved = (data: MastermindData, state: MastermindState): boolean =>
  isFull(state) && mismatches(data, state).length === 0 && (data.repeats || new Set(state.entry).size === data.length);

/** The code, for the locks of an escape room. */
export function texts(data: MastermindData): string[] {
  const found = analyze(data);
  return found.length === 1 ? [found[0]!] : [];
}
