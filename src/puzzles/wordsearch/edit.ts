import { lettersOf } from "../../core/letters.ts";
import { DIRECTIONS, DIRECTION_COUNT, LIMITS, lineBetween, listedWords, wordCells, wordProblems } from "./logic.ts";
import type { DirectionLevel, HiddenWord, WordSearchData, WordSearchDraft } from "./logic.ts";

type Random = () => number;

const pick = <T>(list: readonly T[], random: Random): T => list[Math.floor(random() * list.length)]!;

/** What the editor shows: from the draft, or worked out from a finished puzzle (a remix). */
export function draftOf(data: WordSearchData): WordSearchDraft {
  if (data.draft) return data.draft;
  const furthest = Math.max(0, ...data.words.map((w) => w.dir));
  return { list: data.words.map((w) => w.text).join("\n"), level: furthest < 2 ? 1 : furthest < 4 ? 2 : 3 };
}

export type Change = Partial<WordSearchDraft> & { width?: number; height?: number; secret?: string };

/** Changes the settings and hides all words anew. */
export function change(data: WordSearchData, next: Change, random: Random): WordSearchData {
  const old = draftOf(data);
  const draft = { list: (next.list ?? old.list).slice(0, LIMITS.maxList), level: next.level ?? old.level };
  const clamp = (n: number) => Math.min(LIMITS.maxSize, Math.max(LIMITS.minSize, n));
  const width = clamp(next.width ?? data.rows[0]!.length);
  const height = clamp(next.height ?? data.rows.length);
  const secret = (next.secret ?? data.secret ?? "").slice(0, LIMITS.maxSecret);
  return { ...hide(listedWords(draft.list), width, height, draft.level, secret, random), draft };
}

/** Whole tries to find a place for every word before the best one is taken. */
const TRIES = 60;

/**
 * Hides the words in a grid. Words without a place (or that cannot be played, see wordProblems) are left out. With a
 * `secret`, its letters take the free cells in reading order and the rest stays empty; else random letters fill them.
 */
export function hide(texts: readonly string[], width: number, height: number, level: DirectionLevel, secret: string, random: Random): WordSearchData {
  const bad = new Set(wordProblems(texts).map((p) => p.word));
  const words = texts.filter((t) => t.length <= LIMITS.maxText && !bad.has(t)).slice(0, LIMITS.maxWords);
  const needed = lettersOf(secret).length;
  let best: { score: number; grid: string[]; placed: HiddenWord[] } | null = null;
  for (let i = 0; i < TRIES; i++) {
    const { grid, placed } = place(words, width, height, level, needed > 0, random);
    const free = grid.filter((c) => c === ".").length;
    // All words first, then room for the secret; with a secret, few empty cells look best.
    const score = placed.length * 1000 + (needed === 0 ? 0 : free >= needed ? 500 - free : 0);
    if (!best || score > best.score) best = { score, grid, placed };
    if (needed === 0 && placed.length === words.length) break;
  }
  const { grid, placed } = best!;
  const order = words.flatMap((text) => placed.filter((w) => w.text === text));
  const rows = (cells: readonly string[]) => Array.from({ length: height }, (_, y) => cells.slice(y * width, (y + 1) * width).join(""));
  if (needed > 0) return { rows: rows(withSecret(grid, lettersOf(secret), random)), words: order, secret };
  let filled = withLetters(grid, order, random);
  for (let i = 0; i < 30 && order.some((w) => occurrences(filled, lettersOf(w.text), width) > 1); i++) filled = withLetters(grid, order, random);
  return { rows: rows(filled), words: order };
}

/** Long words first, each at a random place; `dense` prefers places that share letters with other words. */
function place(words: readonly string[], width: number, height: number, level: DirectionLevel, dense: boolean, random: Random) {
  const grid = Array<string>(width * height).fill(".");
  const placed: HiddenWord[] = [];
  const order = words.map((text) => ({ text, letters: lettersOf(text), tie: random() })).sort((a, b) => b.letters.length - a.letters.length || a.tie - b.tie);
  for (const { text, letters } of order) {
    let best: { shared: number; options: { word: HiddenWord; cells: number[] }[] } = { shared: -1, options: [] };
    for (let dir = 0; dir < DIRECTION_COUNT[level]; dir++) {
      for (let at = 0; at < grid.length; at++) {
        const word: HiddenWord = { text, x: at % width, y: Math.floor(at / width), dir };
        const cells = wordCells(word, width, height);
        if (!cells?.every((c, i) => grid[c] === "." || grid[c] === letters[i])) continue;
        const shared = cells.filter((c) => grid[c] !== ".").length;
        if (shared === cells.length) continue;
        const worth = dense ? shared : Math.min(shared, 1);
        if (worth > best.shared) best = { shared: worth, options: [] };
        if (worth === best.shared) best.options.push({ word, cells });
      }
    }
    if (best.options.length === 0) continue;
    // Every direction gets the same chance, although there are more places for the straight ones.
    const dir = pick([...new Set(best.options.map((o) => o.word.dir))], random);
    const { word, cells } = pick(best.options.filter((o) => o.word.dir === dir), random);
    for (const [i, c] of cells.entries()) grid[c] = letters[i]!;
    placed.push(word);
  }
  return { grid, placed };
}

function withSecret(grid: readonly string[], secret: string, random: Random): string[] {
  const free = grid.flatMap((c, i) => (c === "." ? [i] : []));
  while (free.length > secret.length) free.splice(Math.floor(random() * free.length), 1);
  const cells = [...grid];
  for (const [i, c] of free.entries()) cells[c] = secret[i]!;
  return cells;
}

/** Fills the free cells with letters of the words, so the filling does not give them away. */
function withLetters(grid: readonly string[], words: readonly HiddenWord[], random: Random): string[] {
  const letters = words.map((w) => lettersOf(w.text)).join("") || "ABCDEFGHIKLMNOPRSTUVWZ";
  return grid.map((c) => (c === "." ? pick([...letters], random) : c));
}

/** In how many places a word stands in the grid; a palindrome counts once per place. */
export function occurrences(cells: readonly string[], word: string, width: number): number {
  const height = cells.length / width;
  const seen = new Set<string>();
  for (let at = 0; at < cells.length; at++) {
    if (cells[at] !== word[0]) continue;
    for (const [dx, dy] of DIRECTIONS) {
      const x = (at % width) + dx * (word.length - 1);
      const y = Math.floor(at / width) + dy * (word.length - 1);
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const end = y * width + x;
      if (lineBetween(at, end, width)!.every((c, i) => cells[c] === word[i])) seen.add([at, end].sort((a, b) => a - b).join());
    }
  }
  return seen.size;
}
