import { isLetter, lettersOf } from "../../core/letters.ts";

// Word search: words are hidden in a grid of letters, in a straight line in one of eight directions. A line over the
// letters of a word finds it, wherever it is. The letters that belong to no word can spell a solution word.

/** `text` as written; its letters A–Z start at x, y and go on in direction `dir` (see DIRECTIONS). */
export type HiddenWord = { text: string; x: number; y: number; dir: number };

/** What only the editor needs: the words as typed (also those without a place) and the directions they may take. */
export type WordSearchDraft = { list: string; level: DirectionLevel };

export type WordSearchData = {
  /** Letters A–Z, "." = an empty cell (only with a solution word). */
  rows: string[];
  words: HiddenWord[];
  /** The letters that belong to no word, row by row, as a word or sentence. */
  secret?: string;
  draft?: WordSearchDraft;
};

/** Per word the first and last cell of the line that found it, or null. */
export type WordSearchState = { found: readonly (readonly [from: number, to: number] | null)[] };

export type WordSearchMove = { from: number; to: number };

/** Right and down first, then the diagonals to the right, then everything backwards. */
export const DIRECTIONS: readonly (readonly [dx: number, dy: number])[] = [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]];

/** 1 = right and down, 2 = also diagonally, 3 = also backwards. */
export type DirectionLevel = 1 | 2 | 3;
export const DIRECTION_COUNT: Readonly<Record<DirectionLevel, number>> = { 1: 2, 2: 4, 3: 8 };

export const LIMITS = { minSize: 5, maxSize: 14, minWord: 3, minWords: 2, maxWords: 20, maxText: 40, maxSecret: 60, maxList: 900 } as const;

export type ProblemCode = "too-few-words" | "too-many-words" | "word-too-short" | "word-twice" | "word-inside" | "word-no-room" | "secret-no-room";
export type Problem = { code: ProblemCode; word?: string };

/** The words of the editor's list: one per line or separated by commas. */
export function listedWords(list: string): string[] {
  return list.split(/[\n,;]+/).map((w) => w.trim()).filter((w) => w !== "");
}

const turned = (word: string) => [...word].reverse().join("");

/** What is wrong with a list of words, whatever the grid. */
export function wordProblems(texts: readonly string[]): Problem[] {
  if (texts.length < LIMITS.minWords) return [{ code: "too-few-words" }];
  if (texts.length > LIMITS.maxWords) return [{ code: "too-many-words" }];
  const problems: Problem[] = [];
  const words = texts.map(lettersOf);
  for (const [i, word] of words.entries()) {
    if (word.length < LIMITS.minWord) problems.push({ code: "word-too-short", word: texts[i]! });
    else if (words.some((w, j) => j < i && (w === word || w === turned(word)))) problems.push({ code: "word-twice", word: texts[i]! });
    // A word inside another one would be there twice.
    else if (words.some((w) => w.length > word.length && (w.includes(word) || w.includes(turned(word))))) problems.push({ code: "word-inside", word: texts[i]! });
  }
  return problems;
}

/** The cells of a word, or null if it leaves the grid. */
export function wordCells(word: HiddenWord, width: number, height: number): number[] | null {
  const [dx, dy] = DIRECTIONS[word.dir]!;
  const last = lettersOf(word.text).length - 1;
  const [x, y] = [word.x + dx * last, word.y + dy * last];
  if (x < 0 || y < 0 || x >= width || y >= height) return null;
  return Array.from({ length: last + 1 }, (_, i) => (word.y + dy * i) * width + word.x + dx * i);
}

/** The cells that belong to no word, in reading order, without the empty ones. */
export function restCells(data: WordSearchData): number[] {
  const width = data.rows[0]!.length;
  const used = new Set(data.words.flatMap((w) => wordCells(w, width, data.rows.length) ?? []));
  return [...data.rows.join("")].flatMap((c, i) => (c === "." || used.has(i) ? [] : [i]));
}

export function createDefault(): WordSearchData {
  return { rows: Array<string>(10).fill(".".repeat(10)), words: [], draft: { list: "", level: 2 } };
}

export function findProblems(data: WordSearchData): Problem[] {
  const listed = data.draft ? listedWords(data.draft.list) : data.words.map((w) => w.text);
  const problems = wordProblems(listed);
  if (problems.length > 0) return problems;
  const missing = listed.filter((text) => !data.words.some((w) => w.text === text));
  if (missing.length > 0) return missing.map((word) => ({ code: "word-no-room", word }));
  const cells = data.rows.join("");
  if (data.secret !== undefined && restCells(data).map((c) => cells[c]).join("") !== lettersOf(data.secret)) return [{ code: "secret-no-room" }];
  return [];
}

export function validate(raw: unknown): WordSearchData {
  const { draft: _, ...data } = parseDraft(raw);
  const problems = findProblems(data);
  if (problems.length > 0) throw new Error(`invalid puzzle: ${problems.map((p) => p.code).join(", ")}`);
  if (data.secret === undefined && data.rows.some((r) => r.includes("."))) throw new Error("empty cells");
  return data;
}

/** Checks the structure and that every placed word stands where it says; drafts may still have problems. */
export function parseDraft(raw: unknown): WordSearchData {
  const { rows, words, secret, draft } = (raw ?? {}) as Partial<Record<keyof WordSearchData, unknown>>;
  const { minSize, maxSize } = LIMITS;
  if (!Array.isArray(rows) || rows.length < minSize || rows.length > maxSize) throw new Error("rows");
  const width = typeof rows[0] === "string" ? rows[0].length : 0;
  if (width < minSize || width > maxSize) throw new Error("width");
  for (const row of rows) if (typeof row !== "string" || row.length !== width || [...row].some((c) => c !== "." && !isLetter(c))) throw new Error("row");
  if (!Array.isArray(words) || words.length > LIMITS.maxWords) throw new Error("words");
  const cells = (rows as string[]).join("");
  const data: WordSearchData = {
    rows: rows as string[],
    words: words.map((w: unknown) => {
      const { text, x, y, dir } = (w ?? {}) as Partial<Record<keyof HiddenWord, unknown>>;
      if (typeof text !== "string" || text.length > LIMITS.maxText || lettersOf(text) === "") throw new Error("word");
      if (![x, y, dir].every((n) => Number.isInteger(n) && (n as number) >= 0) || (dir as number) >= DIRECTIONS.length) throw new Error("place");
      const word = { text, x, y, dir } as HiddenWord;
      if (word.x >= width || word.y >= rows.length) throw new Error("place");
      if (wordCells(word, width, rows.length)?.map((c) => cells[c]).join("") !== lettersOf(text)) throw new Error("word is not there");
      return word;
    }),
  };
  if (secret !== undefined) {
    if (typeof secret !== "string" || secret.length > LIMITS.maxSecret || lettersOf(secret) === "") throw new Error("secret");
    data.secret = secret;
  }
  if (draft !== undefined) {
    const { list, level } = (draft ?? {}) as Partial<Record<keyof WordSearchDraft, unknown>>;
    if (typeof list !== "string" || list.length > LIMITS.maxList || (level !== 1 && level !== 2 && level !== 3)) throw new Error("draft");
    data.draft = { list, level };
  }
  return data;
}

export function initState(data: WordSearchData): WordSearchState {
  return { found: data.words.map(() => null) };
}

/** The cells of a straight line from one cell to another; null if they are not in one of the eight directions. */
export function lineBetween(from: number, to: number, width: number): number[] | null {
  const [dx, dy] = [(to % width) - (from % width), Math.floor(to / width) - Math.floor(from / width)];
  if (dx !== 0 && dy !== 0 && Math.abs(dx) !== Math.abs(dy)) return null;
  const step = Math.sign(dy) * width + Math.sign(dx);
  return Array.from({ length: Math.max(Math.abs(dx), Math.abs(dy)) + 1 }, (_, i) => from + i * step);
}

/** The cell nearest to `dx`, `dy` cells away that lies in one of the eight directions and on the board. */
export function snap(from: number, dx: number, dy: number, width: number, height: number): number {
  if (dx === 0 && dy === 0) return from;
  const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
  const [ux, uy] = [Math.round(Math.cos(angle)), Math.round(Math.sin(angle))];
  const [x, y] = [from % width, Math.floor(from / width)];
  const room = (pos: number, dir: number, size: number) => (dir === 0 ? Infinity : dir > 0 ? size - 1 - pos : pos);
  const length = Math.min(Math.round(Math.max(Math.abs(dx), Math.abs(dy))), room(x, ux, width), room(y, uy, height));
  return (y + uy * length) * width + x + ux * length;
}

/** The word a line finds, or -1. */
export function wordOnLine(data: WordSearchData, state: WordSearchState, { from, to }: WordSearchMove): number {
  const cells = data.rows.join("");
  const line = lineBetween(from, to, data.rows[0]!.length)?.map((c) => cells[c]).join("") ?? "";
  return data.words.findIndex((w, i) => state.found[i] === null && [line, turned(line)].includes(lettersOf(w.text)));
}

export function applyMove(data: WordSearchData, state: WordSearchState, move: WordSearchMove): WordSearchState | null {
  // Moves also come from links and the server, so nothing about them is certain.
  const { from, to } = (move ?? {}) as Partial<WordSearchMove>;
  const count = data.rows.length * data.rows[0]!.length;
  if (![from, to].every((c) => Number.isInteger(c) && c! >= 0 && c! < count)) return null;
  const word = wordOnLine(data, state, { from: from!, to: to! });
  return word < 0 ? null : { found: state.found.map((f, i) => (i === word ? [from!, to!] : f)) };
}

export function isSolved(_data: WordSearchData, state: WordSearchState): boolean {
  return state.found.every((f) => f !== null);
}
