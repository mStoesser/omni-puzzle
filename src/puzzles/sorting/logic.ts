import { seeded, shuffled } from "../../core/random.ts";

// Match & sort: own terms in four modes. Every try is one move with an immediate answer, so nothing is taken back:
//   pairs   choose two terms that belong together
//   order   choose what comes next
//   groups  put every term into one of the named groups
//   hidden  choose all terms of one group; its name is shown once it is found

export type Group = { name: string; items: string[] };

type Common = {
  /** What to do, e.g. "Oldest first". */
  task: string;
  /** Mistakes allowed; one more ends the attempt. Without it, any number. */
  mistakes?: number;
};

export type SortingData = Common &
  (
    | { mode: "pairs"; pairs: [string, string][] }
    | { mode: "order"; items: string[] } // in the right order
    | { mode: "groups" | "hidden"; groups: Group[] }
  );

export type Mode = SortingData["mode"];
export const MODES: readonly Mode[] = ["pairs", "order", "groups", "hidden"];

export type SortingState = {
  /** What is solved, in that order: pairs, terms (order, groups) or groups (hidden), by their index in the data. */
  done: number[];
  mistakes: number;
  /** The last try, if it was wrong. */
  wrong?: number[];
};

/** pairs: [left, right]; order: [term]; groups: [term, group]; hidden: all terms of a group. Terms are counted over all groups. */
export type SortingMove = { pick: number[] };

export const LIMITS = {
  minPairs: 2,
  maxPairs: 12,
  minOrder: 3,
  maxOrder: 12,
  minGroups: 2,
  maxGroups: 8,
  minHidden: 2, // terms per hidden group
  maxItems: 12, // terms per group
  maxTerms: 40, // in all groups
  maxText: 60,
  maxTask: 140,
  maxMistakes: 10,
} as const;

export type ProblemCode = "empty" | "twice" | "too-few" | "no-task" | "no-name" | "no-items" | "hidden-size" | "too-many";
export type Problem = { code: ProblemCode; text?: string };

export const termsOf = (groups: readonly Group[]): string[] => groups.flatMap((g) => g.items);

/** The group each term belongs to. */
export const groupsOfTerms = (groups: readonly Group[]): number[] => groups.flatMap((g, i) => g.items.map(() => i));

/** The terms of one group, as indexes over all groups. */
export const membersOf = (groups: readonly Group[], group: number): number[] =>
  groupsOfTerms(groups).flatMap((g, term) => (g === group ? [term] : []));

/** How many entries `done` has in the end. */
export function goalOf(data: SortingData): number {
  if (data.mode === "pairs") return data.pairs.length;
  if (data.mode === "order") return data.items.length;
  return data.mode === "groups" ? termsOf(data.groups).length : data.groups.length;
}

export function createDefault(): SortingData {
  return { mode: "pairs", task: "", pairs: Array.from({ length: 4 }, () => ["", ""]) };
}

const same = (text: string) => text.trim().toLowerCase();

/** Terms a player could not tell apart. */
function twice(list: readonly string[]): Problem[] {
  const keys = list.map(same);
  return list.filter((text, i) => same(text) !== "" && keys.indexOf(keys[i]!) < i).map((text) => ({ code: "twice", text: text.trim() }));
}

export function findProblems(data: SortingData): Problem[] {
  const problems: Problem[] = [];
  const blank = (list: readonly string[]) => list.some((text) => text.trim() === "");
  if (data.mode === "pairs") {
    if (data.pairs.length < LIMITS.minPairs) problems.push({ code: "too-few" });
    if (blank(data.pairs.flat())) problems.push({ code: "empty" });
    for (const side of [0, 1] as const) problems.push(...twice(data.pairs.map((p) => p[side])));
  } else if (data.mode === "order") {
    if (data.task.trim() === "") problems.push({ code: "no-task" });
    if (data.items.length < LIMITS.minOrder) problems.push({ code: "too-few" });
    if (blank(data.items)) problems.push({ code: "empty" });
    problems.push(...twice(data.items));
  } else {
    const { groups } = data;
    if (groups.length < LIMITS.minGroups) problems.push({ code: "too-few" });
    if (blank(groups.map((g) => g.name))) problems.push({ code: "no-name" });
    if (groups.some((g) => g.items.length === 0)) problems.push({ code: "no-items" });
    else if (data.mode === "hidden" && groups.some((g) => g.items.length !== groups[0]!.items.length || g.items.length < LIMITS.minHidden)) problems.push({ code: "hidden-size" });
    if (blank(termsOf(groups))) problems.push({ code: "empty" });
    if (termsOf(groups).length > LIMITS.maxTerms) problems.push({ code: "too-many" });
    problems.push(...twice(groups.map((g) => g.name)), ...twice(termsOf(groups)));
  }
  return problems;
}

export function validate(raw: unknown): SortingData {
  const data = parseDraft(raw);
  const problems = findProblems(data);
  if (problems.length > 0) throw new Error(`invalid puzzle: ${problems.map((p) => p.code).join(", ")}`);
  return data;
}

function text(raw: unknown, max: number = LIMITS.maxText): string {
  if (typeof raw !== "string" || raw.length > max) throw new Error("text");
  return raw;
}

function list<T>(raw: unknown, max: number, parse: (entry: unknown) => T): T[] {
  if (!Array.isArray(raw) || raw.length > max) throw new Error("list");
  return raw.map(parse);
}

/** Checks only the structure; drafts may still have problems. */
export function parseDraft(raw: unknown): SortingData {
  const { mode, task, mistakes, pairs, items, groups } = (raw ?? {}) as Partial<Record<string, unknown>>;
  if (mistakes !== undefined && (!Number.isInteger(mistakes) || (mistakes as number) < 1 || (mistakes as number) > LIMITS.maxMistakes)) throw new Error("mistakes");
  const common: Common = { task: text(task, LIMITS.maxTask), ...(mistakes !== undefined && { mistakes: mistakes as number }) };
  switch (mode) {
    case "pairs":
      return {
        mode,
        ...common,
        pairs: list(pairs, LIMITS.maxPairs, (p) => {
          if (!Array.isArray(p) || p.length !== 2) throw new Error("pair");
          return [text(p[0]), text(p[1])];
        }),
      };
    case "order":
      return { mode, ...common, items: list(items, LIMITS.maxOrder, (i) => text(i)) };
    case "groups":
    case "hidden":
      return {
        mode,
        ...common,
        groups: list(groups, LIMITS.maxGroups, (g) => {
          const { name, items: own } = (g ?? {}) as Partial<Record<keyof Group, unknown>>;
          return { name: text(name), items: list(own, LIMITS.maxItems, (i) => text(i)) };
        }),
      };
    default:
      throw new Error("mode");
  }
}

// --- Play ---

/**
 * In which order the terms are shown: shuffled, but always the same for the same puzzle, and never already right.
 * For pairs these are the right halves.
 */
export function shownOrder(data: SortingData): number[] {
  const terms = data.mode === "pairs" ? data.pairs.map((p) => p[1]) : data.mode === "order" ? data.items : termsOf(data.groups);
  let seed = 7;
  for (const c of terms.join("\n")) seed = (seed * 31 + c.codePointAt(0)!) % 2147483647;
  const random = seeded(seed);
  const indexes = terms.map((_, i) => i);
  for (;;) {
    const order = shuffled(indexes, random);
    if (terms.length < 2 || order.some((n, i) => n !== i)) return order;
  }
}

export const initState = (_data: SortingData): SortingState => ({ done: [], mistakes: 0 });

export const isSolved = (data: SortingData, state: SortingState): boolean => state.done.length === goalOf(data);

/** More mistakes than allowed: only starting over helps. */
export const isLost = (data: SortingData, state: SortingState): boolean => data.mistakes !== undefined && state.mistakes > data.mistakes;

/** What a try solves (an entry for `done`), null if it is wrong, undefined if it is no possible try. */
function answer(data: SortingData, { done }: SortingState, pick: readonly number[]): number | null | undefined {
  const [a, b] = pick;
  const open = (i: number | undefined, count: number): i is number => i !== undefined && i >= 0 && i < count && !done.includes(i);
  switch (data.mode) {
    case "pairs":
      if (pick.length !== 2 || !open(a, data.pairs.length) || !open(b, data.pairs.length)) return undefined;
      return a === b ? a : null;
    case "order":
      if (pick.length !== 1 || !open(a, data.items.length)) return undefined;
      return a === done.length ? a : null;
    case "groups": {
      const groups = groupsOfTerms(data.groups);
      if (pick.length !== 2 || !open(a, groups.length) || b === undefined || b < 0 || b >= data.groups.length) return undefined;
      return groups[a] === b ? a : null;
    }
    case "hidden": {
      const groups = groupsOfTerms(data.groups);
      if (pick.length !== data.groups[0]!.items.length || new Set(pick).size !== pick.length) return undefined;
      if (pick.some((i) => i < 0 || i >= groups.length || done.includes(groups[i]!))) return undefined;
      return pick.every((i) => groups[i] === groups[a!]) ? groups[a!]! : null;
    }
  }
}

export const samePick = (a: readonly number[], b: readonly number[] | undefined): boolean =>
  b !== undefined && a.length === b.length && a.every((n) => b.includes(n)) && b.every((n) => a.includes(n));

export function applyMove(data: SortingData, state: SortingState, move: SortingMove): SortingState | null {
  // Moves also come from links and the server, so nothing about them is certain.
  const pick = (move as { pick?: unknown } | null)?.pick;
  if (!Array.isArray(pick) || !pick.every((n) => Number.isInteger(n)) || isSolved(data, state) || isLost(data, state)) return null;
  const found = answer(data, state, pick);
  if (found === undefined) return null;
  if (found === null) return { done: state.done, mistakes: state.mistakes + 1, wrong: [...pick] };
  const done = [...state.done, found];
  // The last one left needs no thinking. (In named groups it does: it could belong to any of them.)
  if (data.mode !== "groups" && done.length === goalOf(data) - 1) done.push(Array.from({ length: goalOf(data) }, (_, i) => i).find((i) => !done.includes(i))!);
  return { done, mistakes: state.mistakes };
}

/** Hidden groups: the last try was right but for one term. */
export function almost(data: SortingData, state: SortingState): boolean {
  if (data.mode !== "hidden" || !state.wrong || state.wrong.length < 3) return false;
  const groups = groupsOfTerms(data.groups);
  const counts = data.groups.map((_, g) => state.wrong!.filter((i) => groups[i] === g).length);
  return Math.max(...counts) === state.wrong.length - 1;
}

/** Texts a player knows after solving, for codes in an escape room: also the sorted terms read in a row. */
export function texts(data: SortingData): string[] {
  if (data.mode === "pairs") return data.pairs.flat();
  if (data.mode === "order") return [data.items.join(""), ...data.items];
  return data.groups.flatMap((g) => [g.name, ...g.items]);
}
