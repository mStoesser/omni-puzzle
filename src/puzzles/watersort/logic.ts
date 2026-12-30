// Water sort: pour colored water between glasses until every glass holds one color or nothing. Only the same color
// can be poured onto water, and as much of it goes over as fits.

/** The glasses from left to right, each from bottom to top, one letter ("a"–"j") per portion; `size` = portions per glass. */
export type WaterData = { size: number; glasses: string[] };

/** What is in the glasses now (same form as the data). */
export type WaterState = { glasses: readonly string[] };

/** Pour from one glass into another (indices). */
export type WaterMove = { from: number; to: number };

export const LIMITS = { minSize: 2, maxSize: 6, minGlasses: 3, maxGlasses: 12, maxColors: 10 } as const;

export const COLOR_IDS = "abcdefghij";

export type ProblemCode = "no-water" | "color-count" | "already-solved" | "no-space";

export type Problem = { code: ProblemCode; color?: string; missing?: number };

export function createDefault(): WaterData {
  return { size: 4, glasses: ["abca", "bcab", "cabc", "", ""] };
}

/** Portions per color, in the order of the colors. */
export function portions(glasses: readonly string[]): Map<string, number> {
  const count = new Map<string, number>();
  for (const color of [...glasses.join("")].sort()) count.set(color, (count.get(color) ?? 0) + 1);
  return count;
}

/** What keeps the glasses from being playable. Whether there is a solution is the solver's business. */
export function findProblems(data: WaterData): Problem[] {
  const count = portions(data.glasses);
  if (count.size === 0) return [{ code: "no-water" }];
  const problems: Problem[] = [];
  // Every color has to fill whole glasses in the end.
  for (const [color, n] of count) if (n % data.size !== 0) problems.push({ code: "color-count", color, missing: data.size - (n % data.size) });
  if (problems.length > 0) return problems;
  if (isSolved(data, initState(data))) return [{ code: "already-solved" }];
  if (data.glasses.every((g) => g.length === data.size)) return [{ code: "no-space" }];
  return [];
}

export function validate(raw: unknown): WaterData {
  const data = parseDraft(raw);
  const problems = findProblems(data);
  if (problems.length > 0) throw new Error(`invalid puzzle: ${problems.map((p) => p.code).join(", ")}`);
  return data;
}

/** Checks only the structure and returns a clean copy; editor drafts may still have problems. */
export function parseDraft(raw: unknown): WaterData {
  if (typeof raw !== "object" || raw === null) throw new Error("data must be an object");
  const { size, glasses } = raw as Record<string, unknown>;
  if (typeof size !== "number" || !Number.isInteger(size) || size < LIMITS.minSize || size > LIMITS.maxSize) throw new Error("size");
  if (!Array.isArray(glasses) || glasses.length < LIMITS.minGlasses || glasses.length > LIMITS.maxGlasses) throw new Error("glasses");
  for (const glass of glasses) {
    if (typeof glass !== "string" || glass.length > size || [...glass].some((c) => !COLOR_IDS.includes(c))) throw new Error("glass");
  }
  return { size, glasses: glasses as string[] };
}

export function initState(data: WaterData): WaterState {
  return { glasses: [...data.glasses] };
}

/** Portions of the same color on top. */
export function topRun(glass: string): number {
  let n = 0;
  while (n < glass.length && glass[glass.length - 1 - n] === glass.at(-1)) n++;
  return n;
}

/** Full with one color: nothing is poured out of it any more. */
export function isDone(glass: string, size: number): boolean {
  return glass.length === size && topRun(glass) === size;
}

/** How many portions go over from `a` to `b`; 0 = not allowed. */
export function pourable(a: string, b: string, size: number): number {
  if (a === "" || isDone(a, size) || (b !== "" && b.at(-1) !== a.at(-1))) return 0;
  return Math.min(topRun(a), size - b.length);
}

/** The glasses after pouring, or null if nothing can go over. */
export function pour(glasses: readonly string[], from: number, to: number, size: number): string[] | null {
  const a = glasses[from];
  const b = glasses[to];
  if (a === undefined || b === undefined || from === to) return null;
  const n = pourable(a, b, size);
  if (n === 0) return null;
  const next = [...glasses];
  next[from] = a.slice(0, -n);
  next[to] = b + a.slice(-n);
  return next;
}

export function applyMove(data: WaterData, state: WaterState, move: WaterMove): WaterState | null {
  // Moves also come from links and the server, so nothing about them is certain.
  const { from, to } = (move ?? {}) as Partial<WaterMove>;
  if (!Number.isInteger(from) || !Number.isInteger(to)) return null;
  const glasses = pour(state.glasses, from!, to!, data.size);
  return glasses && { glasses };
}

export function isSolved(data: WaterData, state: WaterState): boolean {
  return state.glasses.every((g) => g === "" || isDone(g, data.size));
}

/** Whether any glass can still be poured into another. */
export function hasMove(data: WaterData, state: WaterState): boolean {
  return state.glasses.some((a, i) => state.glasses.some((b, j) => i !== j && pourable(a, b, data.size) > 0));
}
