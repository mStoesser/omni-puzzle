import { shuffled } from "../../core/random.ts";
import type { Random } from "../../core/random.ts";
import { LIMITS, analyze, holds, isPlaceKind, reorder } from "./logic.ts";
import type { Clue, ClueKind, EinsteinData, Item } from "./logic.ts";
import { solutions } from "./solver.ts";

// Pure changes for the editor. In the editor the values always stand in the order of their places (`arranged`).

/** A shared puzzle has its values sorted by name: puts them in the order of its solution. */
export function arrange(data: EinsteinData): EinsteinData {
  if (data.arranged) return data;
  const solution = analyze(data).found[0];
  if (!solution) return { ...data, arranged: true };
  const order = solution.map((placeOf) => placeOf.map((_, place) => placeOf.indexOf(place)));
  return { ...reorder(data, order), arranged: true };
}

const replace = <T>(list: readonly T[], index: number, entry: T): T[] => list.map((old, i) => (i === index ? entry : old));

export const setPlaceName = (data: EinsteinData, place: string): EinsteinData => ({ ...data, place: place.trim().slice(0, LIMITS.maxName) });
export const setCategoryName = (data: EinsteinData, index: number, name: string): EinsteinData => ({ ...data, categories: replace(data.categories, index, { ...data.categories[index]!, name: name.trim() }) });
export function setValue(data: EinsteinData, [category, value]: Item, text: string): EinsteinData {
  const old = data.categories[category]!;
  return { ...data, categories: replace(data.categories, category, { ...old, values: replace(old.values, value, text.trim()) }) };
}

const itemsOf = (clue: Clue): Item[] => ("b" in clue ? [clue.a, clue.b] : [clue.a]);

/** More or fewer places; clues about what is gone go too. */
export function setPlaces(data: EinsteinData, count: number): EinsteinData {
  if (count === data.places || count < LIMITS.minPlaces || count > LIMITS.maxPlaces) return data;
  return {
    ...data,
    places: count,
    categories: data.categories.map((c) => ({ ...c, values: Array.from({ length: count }, (_, i) => c.values[i] ?? "") })),
    clues: data.clues.filter((clue) => itemsOf(clue).every(([, v]) => v < count) && !("place" in clue && clue.place >= count)),
  };
}

export function setCategories(data: EinsteinData, count: number): EinsteinData {
  if (count === data.categories.length || count < LIMITS.minCategories || count > LIMITS.maxCategories) return data;
  return {
    ...data,
    categories: Array.from({ length: count }, (_, i) => data.categories[i] ?? { name: "", values: Array<string>(data.places).fill("") }),
    clues: data.clues.filter((clue) => itemsOf(clue).every(([c]) => c < count)),
  };
}

export const addClue = (data: EinsteinData): EinsteinData => (data.clues.length >= LIMITS.maxClues ? data : { ...data, clues: [...data.clues, { kind: "same", a: [0, 0], b: [1, 0] }] });
export const removeClue = (data: EinsteinData, index: number): EinsteinData => ({ ...data, clues: data.clues.filter((_, i) => i !== index) });

/** Changes a clue. An own sentence no longer fits then, so it is dropped. */
export function setClue(data: EinsteinData, index: number, change: { kind?: ClueKind; a?: Item; b?: Item; place?: number }): EinsteinData {
  const old = data.clues[index]!;
  const kind = change.kind ?? old.kind;
  const a = change.a ?? old.a;
  const clue: Clue = isPlaceKind(kind) ? { kind, a, place: change.place ?? ("place" in old ? old.place : a[1]) } : { kind, a, b: change.b ?? ("b" in old ? old.b : [(a[0] + 1) % data.categories.length, a[1]]) };
  return { ...data, clues: replace(data.clues, index, clue) };
}

export function setClueText(data: EinsteinData, index: number, text: string): EinsteinData {
  const { text: _, ...clue } = data.clues[index]!;
  const own = text.trim().slice(0, LIMITS.maxText);
  return { ...data, clues: replace(data.clues, index, (own === "" ? clue : { ...clue, text: own }) as Clue) };
}

// --- Finding clues ---

const unique = (data: EinsteinData, clues: readonly Clue[]): boolean => {
  const { found, complete } = solutions({ ...data, clues: [...clues] });
  return complete && found.length === 1;
};

/** Clues that are true and worth saying, in random order: some that belong together first, given places last. */
function trueClues(data: EinsteinData, random: Random): Clue[] {
  const items = data.categories.flatMap((_, c) => Array.from({ length: data.places }, (_, v): Item => [c, v]));
  const clues: Clue[] = [];
  const add = (clue: Clue, chance: number) => holds(clue, (item) => item[1]) && random() < chance && clues.push(clue);
  for (const [i, a] of items.entries()) {
    add({ kind: "at", a, place: a[1] }, 1);
    for (let place = 0; place < data.places; place++) add({ kind: "not-at", a, place }, 0.1);
    for (const [j, b] of items.entries()) {
      if (i === j) continue;
      if (a[0] < b[0]) {
        add({ kind: "same", a, b }, 0.45);
        add({ kind: "apart", a, b }, 0.1);
      }
      if (i < j) add({ kind: "next", a, b }, 0.5);
      add({ kind: "left", a, b }, 0.35);
      add({ kind: "before", a, b }, 0.25);
    }
  }
  // Plain clues first and few of the rest: a list of nothing but "left of" is no fun to read.
  const late: Partial<Record<ClueKind, number>> = { at: 0.9, same: -0.55 };
  return shuffled(clues, random)
    .map((clue) => ({ clue, rank: random() + (late[clue.kind] ?? 0) }))
    .sort((x, y) => x.rank - y.rank)
    .map(({ clue }) => clue);
}

/** Leaves out every clue that is not needed. Own sentences are kept longest. */
export function dropNeedless(data: EinsteinData): EinsteinData {
  if (!unique(data, data.clues)) return data;
  let clues = data.clues;
  const order = [...data.clues].reverse().sort((a, b) => Number(a.text !== undefined) - Number(b.text !== undefined));
  for (const clue of order) {
    const less = clues.filter((c) => c !== clue);
    if (unique(data, less)) clues = less;
  }
  return clues === data.clues ? data : { ...data, clues };
}

/** Adds true clues until only one solution is left; the clues there are stay. Same object if that is not possible. */
export function makeUnique(data: EinsteinData, random: Random): EinsteinData {
  if (data.clues.some((clue) => !holds(clue, (item) => item[1])) || unique(data, data.clues)) return data;
  const pool = trueClues(data, random);
  // How many of them are needed at most (bisection), then what is not needed goes again.
  let [low, high] = [0, pool.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (unique(data, [...data.clues, ...pool.slice(0, middle)])) high = middle;
    else low = middle + 1;
  }
  let added = pool.slice(0, low);
  for (const clue of [...added].reverse()) {
    const less = added.filter((c) => c !== clue);
    if (unique(data, [...data.clues, ...less])) added = less;
  }
  return data.clues.length + added.length > LIMITS.maxClues ? data : { ...data, clues: [...data.clues, ...added] };
}

/** A new set of clues for this solution. */
export const drawClues = (data: EinsteinData, random: Random): EinsteinData => {
  const next = makeUnique({ ...data, clues: [] }, random);
  return next.clues.length === 0 ? data : { ...next, clues: shuffled(next.clues, random) };
};
