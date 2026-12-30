import { isLetter, lettersOf } from "../../core/letters.ts";

// Crossword: words with questions, placed across and down so that they cross. The grid is nothing but the words: a cell
// exists where a word has a letter. Some cells can spell a solution word.

/** `answer` as written; its letters A–Z start at x, y and go right, or down. */
export type Word = { answer: string; clue: string; x: number; y: number; down?: true };

export type Item = { answer: string; clue: string };

/** What only the editor needs: all words as typed (also those without a place), the largest grid and the solution word. */
export type CrosswordDraft = { items: Item[]; size: number; solution: string };

export type CrosswordData = {
  words: Word[];
  /** The cells whose letters spell `text`, in this order. */
  solution?: { text: string; cells: number[] };
  draft?: CrosswordDraft;
};

/** The letters entered so far, row by row; "." = none (also where there is no cell). */
export type CrosswordState = { cells: string };

/** letter "" = clear */
export type CrosswordMove = { cell: number; letter: string };

export const LIMITS = { minSize: 6, maxSize: 15, defaultSize: 12, minWord: 2, minWords: 2, maxWords: 25, maxAnswer: 30, maxClue: 140, maxSolution: 30 } as const;

export type ProblemCode = "too-few-words" | "word-too-short" | "word-too-long" | "word-twice" | "no-clue" | "no-room" | "solution-letters";
export type Problem = { code: ProblemCode; word?: string };

/** Rows of the editor in which something was typed. */
export const typedItems = (items: readonly Item[]) => items.filter((item) => item.answer.trim() !== "" || item.clue.trim() !== "");

export function sizeOf(words: readonly Word[]): { width: number; height: number } {
  const end = (word: Word, down: boolean) => (down ? word.y : word.x) + (Boolean(word.down) === down ? lettersOf(word.answer).length : 1);
  return { width: Math.max(1, ...words.map((w) => end(w, false))), height: Math.max(1, ...words.map((w) => end(w, true))) };
}

export function wordCells(word: Word, width: number): number[] {
  return Array.from({ length: lettersOf(word.answer).length }, (_, i) => (word.y + (word.down ? i : 0)) * width + word.x + (word.down ? 0 : i));
}

/** The finished grid: a letter for every cell, "." where there is none. Null if two words disagree. */
export function gridOf(words: readonly Word[]): string | null {
  const { width, height } = sizeOf(words);
  const grid = Array<string>(width * height).fill(".");
  for (const word of words) {
    const letters = lettersOf(word.answer);
    for (const [i, cell] of wordCells(word, width).entries()) {
      if (grid[cell] !== "." && grid[cell] !== letters[i]) return null;
      grid[cell] = letters[i]!;
    }
  }
  return grid.join("");
}

/** The word through a cell in one direction, or -1. */
export function wordAt(words: readonly Word[], width: number, cell: number, down: boolean): number {
  return words.findIndex((word) => Boolean(word.down) === down && wordCells(word, width).includes(cell));
}

/** Whether letters that stand next to each other always belong to one word, so nothing else can be read in the grid. */
function readsWell(words: readonly Word[], grid: string): boolean {
  const { width } = sizeOf(words);
  const at = [false, true].map((down) => {
    const owner = new Map<number, number>();
    for (const [i, word] of words.entries()) {
      if (Boolean(word.down) !== down) continue;
      for (const cell of wordCells(word, width)) {
        if (owner.has(cell)) return null;
        owner.set(cell, i);
      }
    }
    return owner;
  });
  return at.every((owner, down) => {
    if (!owner) return false;
    return [...grid].every((c, cell) => {
      const next = down ? cell + width : cell + 1;
      if (c === "." || (!down && next % width === 0) || (grid[next] ?? ".") === ".") return true;
      return owner.has(cell) && owner.get(cell) === owner.get(next);
    });
  });
}

/** Whether all words hang together. */
export function connected(words: readonly Word[]): boolean {
  if (words.length === 0) return true;
  const { width } = sizeOf(words);
  const cells = words.map((word) => new Set(wordCells(word, width)));
  const seen = new Set([0]);
  for (const i of seen) for (const [j, other] of cells.entries()) if (!seen.has(j) && [...other].some((c) => cells[i]!.has(c))) seen.add(j);
  return seen.size === words.length;
}

/** The number of every word: cells where words begin are counted in reading order. */
export function numbersOf(words: readonly Word[]): number[] {
  const { width } = sizeOf(words);
  const starts = [...new Set(words.map((w) => w.y * width + w.x))].sort((a, b) => a - b);
  return words.map((w) => starts.indexOf(w.y * width + w.x) + 1);
}

export function createDefault(): CrosswordData {
  return { words: [], draft: { items: Array.from({ length: 4 }, () => ({ answer: "", clue: "" })), size: LIMITS.defaultSize, solution: "" } };
}

export function findProblems(data: CrosswordData): Problem[] {
  const items = data.draft ? typedItems(data.draft.items) : data.words;
  if (items.length < LIMITS.minWords) return [{ code: "too-few-words" }];
  const problems: Problem[] = [];
  const all = items.map((item) => lettersOf(item.answer));
  const size = data.draft?.size ?? LIMITS.maxSize;
  for (const [i, { answer, clue }] of items.entries()) {
    const letters = all[i]!;
    const word = answer.trim();
    if (letters.length < LIMITS.minWord) problems.push({ code: "word-too-short", word: word || clue.trim() });
    else if (letters.length > size) problems.push({ code: "word-too-long", word });
    else if (all.indexOf(letters) < i) problems.push({ code: "word-twice", word });
    else if (!data.words.some((w) => lettersOf(w.answer) === letters)) problems.push({ code: "no-room", word });
    else if (clue.trim() === "") problems.push({ code: "no-clue", word });
  }
  const wanted = data.draft ? data.draft.solution : (data.solution?.text ?? "");
  if (problems.length === 0 && lettersOf(wanted) !== "" && data.solution?.text !== wanted) problems.push({ code: "solution-letters" });
  return problems;
}

export function validate(raw: unknown): CrosswordData {
  const { draft: _, ...data } = parseDraft(raw);
  const problems = findProblems(data);
  if (problems.length > 0) throw new Error(`invalid puzzle: ${problems.map((p) => p.code).join(", ")}`);
  if (!connected(data.words)) throw new Error("not connected");
  return data;
}

function parseItem(raw: unknown): Item {
  const { answer, clue } = (raw ?? {}) as Partial<Record<keyof Item, unknown>>;
  if (typeof answer !== "string" || answer.length > LIMITS.maxAnswer) throw new Error("answer");
  if (typeof clue !== "string" || clue.length > LIMITS.maxClue) throw new Error("clue");
  return { answer, clue };
}

/** Checks the structure and that the placed words fit together; drafts may still have problems. */
export function parseDraft(raw: unknown): CrosswordData {
  const { words, solution, draft } = (raw ?? {}) as Partial<Record<keyof CrosswordData, unknown>>;
  if (!Array.isArray(words) || words.length > LIMITS.maxWords) throw new Error("words");
  const data: CrosswordData = {
    words: words.map((w: unknown) => {
      const item = parseItem(w);
      const { x, y, down } = w as Partial<Record<keyof Word, unknown>>;
      if (![x, y].every((n) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < LIMITS.maxSize)) throw new Error("place");
      if (down !== undefined && down !== true) throw new Error("direction");
      if (lettersOf(item.answer).length < LIMITS.minWord) throw new Error("word");
      return { ...item, x: x as number, y: y as number, ...(down && { down }) };
    }),
  };
  const { width, height } = sizeOf(data.words);
  if (width > LIMITS.maxSize || height > LIMITS.maxSize) throw new Error("size");
  const grid = gridOf(data.words);
  if (grid === null || !readsWell(data.words, grid)) throw new Error("words do not fit");
  if (solution !== undefined) {
    const { text, cells } = (solution ?? {}) as { text?: unknown; cells?: unknown };
    if (typeof text !== "string" || text.length > LIMITS.maxSolution || lettersOf(text) === "") throw new Error("solution");
    if (!Array.isArray(cells) || new Set(cells).size !== cells.length || cells.some((c) => !Number.isInteger(c) || c < 0)) throw new Error("solution cells");
    if (cells.map((c: number) => grid[c]).join("") !== lettersOf(text)) throw new Error("solution letters");
    data.solution = { text, cells: [...cells] as number[] };
  }
  if (draft !== undefined) {
    const { items, size, solution: wanted } = (draft ?? {}) as Partial<Record<keyof CrosswordDraft, unknown>>;
    if (!Array.isArray(items) || items.length > LIMITS.maxWords) throw new Error("items");
    if (!Number.isInteger(size) || (size as number) < LIMITS.minSize || (size as number) > LIMITS.maxSize) throw new Error("draft size");
    if (typeof wanted !== "string" || wanted.length > LIMITS.maxSolution) throw new Error("draft solution");
    data.draft = { items: items.map(parseItem), size: size as number, solution: wanted };
  }
  return data;
}

export function initState(data: CrosswordData): CrosswordState {
  return { cells: gridOf(data.words)!.replace(/./g, ".") };
}

export function applyMove(data: CrosswordData, state: CrosswordState, move: CrosswordMove): CrosswordState | null {
  // Moves also come from links and the server, so nothing about them is certain.
  const { cell, letter } = (move ?? {}) as { cell?: unknown; letter?: unknown };
  if (typeof cell !== "number" || typeof letter !== "string" || (letter !== "" && !isLetter(letter))) return null;
  const next = letter || ".";
  if ((gridOf(data.words)![cell] ?? ".") === "." || state.cells[cell] === next) return null;
  return { cells: state.cells.slice(0, cell) + next + state.cells.slice(cell + 1) };
}

export function isSolved(data: CrosswordData, state: CrosswordState): boolean {
  return state.cells === gridOf(data.words);
}

/** Texts to be read in the solved puzzle, for codes in an escape room. */
export const texts = (data: CrosswordData): string[] => [...(data.solution ? [data.solution.text] : []), ...data.words.map((w) => w.answer)];
