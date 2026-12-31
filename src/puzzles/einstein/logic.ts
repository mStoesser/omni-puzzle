import { solutions } from "./solver.ts";

// Einstein puzzle: things in a row of places (houses, days …). Every category (name, pet, color) has one value per
// place. Clues say what belongs together or stands beside something; exactly one arrangement fits them all. The
// arrangement itself is never shared: it follows from the clues.

export type Category = { name: string; values: string[] };

/** A value: its category and its index there. */
export type Item = readonly [category: number, value: number];

/**
 * same / apart: at the same place, or not · next: side by side · left: directly to the left of · before: anywhere to the
 * left of · at / not-at: at a place (counted from 0), or not
 */
export type Clue = { a: Item; text?: string } & ({ kind: PairKind; b: Item } | { kind: PlaceKind; place: number });
export type PairKind = "same" | "apart" | "next" | "left" | "before";
export type PlaceKind = "at" | "not-at";
export type ClueKind = PairKind | PlaceKind;
export const CLUE_KINDS: readonly ClueKind[] = ["same", "apart", "next", "left", "before", "at", "not-at"];
export const isPlaceKind = (kind: ClueKind): kind is PlaceKind => kind === "at" || kind === "not-at";

export type EinsteinData = {
  /** What the places are called, e.g. "House"; "" = just "place". */
  place: string;
  places: number;
  categories: Category[];
  clues: Clue[];
  /** Only in editor drafts: the values stand in the order of their places, so this is the solution. validate hides it. */
  arranged?: true;
};

/** For every category, place and value (in this order): "." open, "x" ruled out, "o" chosen. */
export type EinsteinState = { marks: string };
export type EinsteinMove = { category: number; place: number; value: number; mark: "." | "x" | "o" };

export const LIMITS = { minPlaces: 3, maxPlaces: 5, minCategories: 2, maxCategories: 5, maxClues: 30, maxName: 24, maxText: 140 } as const;

export type ProblemCode = "empty" | "twice" | "wrong-clue" | "ambiguous" | "impossible";
export type Problem = { code: ProblemCode; text?: string; clue?: number };

export function createDefault(): EinsteinData {
  return { place: "", places: 4, categories: Array.from({ length: 3 }, () => ({ name: "", values: ["", "", "", ""] })), clues: [], arranged: true };
}

/** Whether a clue is true when `placeOf` tells the place of every value. */
export function holds(clue: Clue, placeOf: (item: Item) => number): boolean {
  const a = placeOf(clue.a);
  if ("place" in clue) return (a === clue.place) === (clue.kind === "at");
  const b = placeOf(clue.b);
  if (clue.kind === "same") return a === b;
  if (clue.kind === "apart") return a !== b;
  if (clue.kind === "next") return Math.abs(a - b) === 1;
  return clue.kind === "left" ? a + 1 === b : a < b;
}

const analyses = new WeakMap<EinsteinData, ReturnType<typeof solutions>>();

/** The solutions of the clues (at most two are looked for); remembered, because the editor asks at every change. */
export function analyze(data: EinsteinData) {
  let found = analyses.get(data);
  if (!found) analyses.set(data, (found = solutions(data)));
  return found;
}

export function findProblems(data: EinsteinData): Problem[] {
  const problems: Problem[] = [];
  const values = data.categories.flatMap((c) => c.values);
  const texts = [...data.categories.map((c) => c.name), ...values];
  if (texts.some((s) => s.trim() === "")) problems.push({ code: "empty" });
  const keys = values.map((s) => s.trim().toLowerCase());
  for (const [i, key] of keys.entries()) if (key !== "" && keys.indexOf(key) < i) problems.push({ code: "twice", text: values[i]!.trim() });
  const wrong = data.arranged ? data.clues.flatMap((clue, i) => (holds(clue, (item) => item[1]) ? [] : [i])) : [];
  if (wrong.length > 0) return [...problems, ...wrong.map((clue): Problem => ({ code: "wrong-clue", clue }))];
  const { found, complete } = analyze(data);
  if (found.length !== 1 || !complete) problems.push({ code: found.length === 0 && complete ? "impossible" : "ambiguous" });
  return problems;
}

export function validate(raw: unknown): EinsteinData {
  const data = hideSolution(parseDraft(raw));
  const problems = findProblems(data);
  if (problems.length > 0) throw new Error(`invalid puzzle: ${problems.map((p) => p.code).join(", ")}`);
  return data;
}

/** Sorts the values, so their order no longer tells where they belong. */
function hideSolution(data: EinsteinData): EinsteinData {
  if (!data.arranged) return data;
  const { arranged: _, ...rest } = data;
  const problems = findProblems(data).filter((p) => p.code === "wrong-clue");
  if (problems.length > 0) throw new Error("wrong clue");
  return reorder(
    rest,
    data.categories.map(({ values }) => {
      const key = (i: number) => values[i]!.toLowerCase();
      return values.map((_, i) => i).sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : a - b));
    }),
  );
}

/** The values of each category in a new order (`order[category]` lists the old indexes); the clues follow. */
export function reorder(data: EinsteinData, order: readonly (readonly number[])[]): EinsteinData {
  const item = ([c, v]: Item): Item => [c, order[c]!.indexOf(v)];
  return {
    ...data,
    categories: data.categories.map((c, i) => ({ ...c, values: order[i]!.map((v) => c.values[v]!) })),
    clues: data.clues.map((clue): Clue => ("b" in clue ? { ...clue, a: item(clue.a), b: item(clue.b) } : { ...clue, a: item(clue.a) })),
  };
}

function text(raw: unknown, max: number): string {
  if (typeof raw !== "string" || raw.length > max) throw new Error("text");
  return raw;
}

function int(raw: unknown, min: number, max: number): number {
  if (!Number.isInteger(raw) || (raw as number) < min || (raw as number) > max) throw new Error("number");
  return raw as number;
}

/** Checks the structure; drafts may still have problems. */
export function parseDraft(raw: unknown): EinsteinData {
  const data = (raw ?? {}) as Partial<Record<keyof EinsteinData, unknown>>;
  const places = int(data.places, LIMITS.minPlaces, LIMITS.maxPlaces);
  if (!Array.isArray(data.categories) || data.categories.length < LIMITS.minCategories || data.categories.length > LIMITS.maxCategories) throw new Error("categories");
  const categories = data.categories.map((c: unknown): Category => {
    const { name, values } = (c ?? {}) as Partial<Record<keyof Category, unknown>>;
    if (!Array.isArray(values) || values.length !== places) throw new Error("values");
    return { name: text(name, LIMITS.maxName), values: values.map((v) => text(v, LIMITS.maxName)) };
  });
  const item = (i: unknown): Item => {
    if (!Array.isArray(i) || i.length !== 2) throw new Error("item");
    return [int(i[0], 0, categories.length - 1), int(i[1], 0, places - 1)];
  };
  if (!Array.isArray(data.clues) || data.clues.length > LIMITS.maxClues) throw new Error("clues");
  const clues = data.clues.map((raw: unknown): Clue => {
    const { kind, a, b, place, text: own } = (raw ?? {}) as Record<string, unknown>;
    if (!CLUE_KINDS.includes(kind as ClueKind)) throw new Error("clue");
    const rest = { a: item(a), ...(own !== undefined && own !== "" && { text: text(own, LIMITS.maxText) }) };
    return isPlaceKind(kind as ClueKind) ? { kind: kind as PlaceKind, ...rest, place: int(place, 0, places - 1) } : { kind: kind as PairKind, ...rest, b: item(b) };
  });
  if (data.arranged !== undefined && data.arranged !== true) throw new Error("arranged");
  return { place: text(data.place, LIMITS.maxName), places, categories, clues, ...(data.arranged && { arranged: true as const }) };
}

// --- Play ---

export const markIndex = ({ places }: EinsteinData, category: number, place: number, value: number): number => (category * places + place) * places + value;

export const initState = (data: EinsteinData): EinsteinState => ({ marks: ".".repeat(data.categories.length * data.places ** 2) });

/** The marks of all values in one cell. */
export function cellMarks(data: EinsteinData, state: EinsteinState, category: number, place: number): string {
  const from = markIndex(data, category, place, 0);
  return state.marks.slice(from, from + data.places);
}

/** The value chosen in a cell, or -1. */
export const chosenIn = (data: EinsteinData, state: EinsteinState, category: number, place: number): number => cellMarks(data, state, category, place).indexOf("o");

export function applyMove(data: EinsteinData, state: EinsteinState, move: EinsteinMove): EinsteinState | null {
  // Moves also come from links and the server, so nothing about them is certain.
  const { category, place, value, mark } = (move ?? {}) as Partial<Record<keyof EinsteinMove, unknown>>;
  const within = (n: unknown, count: number): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < count;
  if (!within(category, data.categories.length) || !within(place, data.places) || !within(value, data.places)) return null;
  if (mark !== "." && mark !== "x" && mark !== "o") return null;
  const marks = [...state.marks];
  const index = markIndex(data, category, place, value);
  if (marks[index] === mark) return null;
  if (mark === "o") {
    // One value per cell, and each value only once in its category.
    for (let i = 0; i < data.places; i++) {
      for (const other of [markIndex(data, category, place, i), markIndex(data, category, i, value)]) if (marks[other] === "o") marks[other] = ".";
    }
  }
  marks[index] = mark;
  return { marks: marks.join("") };
}

/** The place of a value as chosen so far, or -1. */
export function placeOf(data: EinsteinData, state: EinsteinState, [category, value]: Item): number {
  for (let place = 0; place < data.places; place++) if (state.marks[markIndex(data, category, place, value)] === "o") return place;
  return -1;
}

export const isFull = (data: EinsteinData, state: EinsteinState): boolean => data.categories.every((_, c) => Array.from({ length: data.places }, (_, p) => chosenIn(data, state, c, p)).every((v) => v >= 0));

/** The clues that a completely filled board breaks. */
export function brokenClues(data: EinsteinData, state: EinsteinState): number[] {
  return data.clues.flatMap((clue, i) => (holds(clue, (item) => placeOf(data, state, item)) ? [] : [i]));
}

export const isSolved = (data: EinsteinData, state: EinsteinState): boolean => isFull(data, state) && brokenClues(data, state).length === 0;

/** What the solved board says, row by row, for codes in an escape room. */
export function texts(data: EinsteinData): string[] {
  const solution = analyze(data).found[0];
  if (!solution) return [];
  return data.categories.flatMap((c, i) => {
    const row = Array.from({ length: data.places }, (_, place) => c.values[solution[i]!.indexOf(place)]!);
    return [row.join(""), ...row];
  });
}
