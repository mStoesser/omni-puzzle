// Towers of Hanoi with any start and goal: one disc at a time, never a larger one on a smaller one.

/** Which peg every disc is on, from the smallest disc to the largest, e.g. "0002". Discs always lie in order. */
export type Position = string;

export type HanoiData = { pegs: number; start: Position; goal: Position };
export type HanoiState = { discs: Position };
/** Moves the top disc of a peg. */
export type HanoiMove = { from: number; to: number };

export const LIMITS = { minPegs: 3, maxPegs: 4, minDiscs: 2, maxDiscs: 7 } as const;

export type ProblemCode = "already-solved";

/** The smallest disc on a peg; -1 if it is empty. */
export const topDisc = (discs: Position, peg: number) => discs.indexOf(String(peg));

/** The discs on a peg, from the bottom up. */
export const discsOn = (discs: Position, peg: number) => [...discs].flatMap((p, i) => (p === String(peg) ? [i] : [])).reverse();

export const place = (discs: Position, disc: number, peg: number): Position => discs.slice(0, disc) + peg + discs.slice(disc + 1);

export const findProblems = (data: HanoiData): ProblemCode[] => (data.start === data.goal ? ["already-solved"] : []);

export const createDefault = (): HanoiData => ({ pegs: 3, start: "0000", goal: "2222" });

export function parseDraft(raw: unknown): HanoiData {
  const { pegs, start, goal } = (raw ?? {}) as Record<string, unknown>;
  if (typeof pegs !== "number" || !Number.isInteger(pegs) || pegs < LIMITS.minPegs || pegs > LIMITS.maxPegs) throw new Error("hanoi: bad pegs");
  const position = (v: unknown): v is Position =>
    typeof v === "string" && v.length >= LIMITS.minDiscs && v.length <= LIMITS.maxDiscs && [...v].every((p) => p >= "0" && p < String(pegs));
  if (!position(start) || !position(goal) || start.length !== goal.length) throw new Error("hanoi: bad discs");
  return { pegs, start, goal };
}

export function validate(raw: unknown): HanoiData {
  const data = parseDraft(raw);
  const [problem] = findProblems(data);
  if (problem) throw new Error(`hanoi: ${problem}`);
  return data;
}

export const initState = (data: HanoiData): HanoiState => ({ discs: data.start });

export function canMove(discs: Position, from: number, to: number): boolean {
  const [disc, below] = [topDisc(discs, from), topDisc(discs, to)];
  return from !== to && disc >= 0 && (below < 0 || disc < below);
}

export function applyMove(data: HanoiData, { discs }: HanoiState, move: HanoiMove): HanoiState | null {
  const { from, to } = (move ?? {}) as Partial<HanoiMove>;
  const peg = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < data.pegs;
  return peg(from) && peg(to) && canMove(discs, from, to) ? { discs: place(discs, topDisc(discs, from), to) } : null;
}

export const isSolved = (data: HanoiData, state: HanoiState) => state.discs === data.goal;
