import { lettersOf } from "../../core/letters.ts";
import { shuffled } from "../../core/random.ts";
import type { Random } from "../../core/random.ts";
import { LIMITS, connected, gridOf, sizeOf, typedItems, wordCells } from "./logic.ts";
import type { CrosswordData, CrosswordDraft, Item, Word } from "./logic.ts";

const replaced = <T>(list: readonly T[], index: number, item: T): T[] => list.map((old, i) => (i === index ? item : old));
const without = <T>(list: readonly T[], index: number): T[] => list.filter((_, i) => i !== index);

/** What the editor shows: from the draft, or worked out from a finished puzzle (a remix). */
export function draftOf(data: CrosswordData): CrosswordDraft {
  if (data.draft) return data.draft;
  const { width, height } = sizeOf(data.words);
  return { items: data.words.map(({ answer, clue }) => ({ answer, clue })), size: Math.max(LIMITS.defaultSize, width, height), solution: data.solution?.text ?? "" };
}

// --- Changing the list. Words that have a place keep it if possible. ---

export function setItem(data: CrosswordData, index: number, change: Partial<Item>, random: Random): CrosswordData {
  const draft = draftOf(data);
  const item = { ...draft.items[index]!, ...change };
  const items = replaced(draft.items, index, { answer: item.answer.slice(0, LIMITS.maxAnswer), clue: item.clue.slice(0, LIMITS.maxClue) });
  return renew(data, { ...draft, items }, random);
}

export function addItem(data: CrosswordData): CrosswordData {
  const draft = draftOf(data);
  return draft.items.length >= LIMITS.maxWords ? data : { ...data, draft: { ...draft, items: [...draft.items, { answer: "", clue: "" }] } };
}

export function removeItem(data: CrosswordData, index: number, random: Random): CrosswordData {
  const draft = draftOf(data);
  return renew(data, { ...draft, items: without(draft.items, index) }, random);
}

export function setSize(data: CrosswordData, size: number, random: Random): CrosswordData {
  if (size < LIMITS.minSize || size > LIMITS.maxSize) return data;
  return renew(data, { ...draftOf(data), size }, random);
}

export function setSolution(data: CrosswordData, solution: string, random: Random): CrosswordData {
  return finish(data.words, { ...draftOf(data), solution: solution.trim().slice(0, LIMITS.maxSolution) }, random);
}

/** A new solution cell for every letter, where there is a choice. */
export function pickCells(words: readonly Word[], solution: string, random: Random): number[] | null {
  const grid = gridOf(words)!;
  const free = new Set([...grid].map((_, i) => i));
  const cells = [...lettersOf(solution)].map((letter): number | undefined => {
    const cell = shuffled([...free].filter((c) => grid[c] === letter), random)[0];
    if (cell !== undefined) free.delete(cell);
    return cell;
  });
  return cells.length === 0 || cells.includes(undefined) ? null : (cells as number[]);
}

function finish(words: Word[], draft: CrosswordDraft, random: Random, old?: CrosswordData): CrosswordData {
  const base = { words, draft };
  const same = old?.solution?.text === draft.solution && gridOf(old.words) === gridOf(words) && sizeOf(old.words).width === sizeOf(words).width;
  if (same) return { ...base, solution: old!.solution! };
  const cells = pickCells(words, draft.solution, random);
  return cells ? { ...base, solution: { text: draft.solution, cells } } : base;
}

/** The items that can stand in the grid, each word once. */
function playable(draft: CrosswordDraft): Item[] {
  const seen = new Set<string>();
  return typedItems(draft.items).filter(({ answer }) => {
    const letters = lettersOf(answer);
    if (letters.length < LIMITS.minWord || letters.length > draft.size || seen.has(letters)) return false;
    seen.add(letters);
    return true;
  });
}

/** Brings the grid in line with the list: known words stay, new ones are added; if that does not work, all anew. */
function renew(data: CrosswordData, draft: CrosswordDraft, random: Random): CrosswordData {
  const items = playable(draft);
  const kept = items.flatMap((item): Word[] => {
    const word = data.words.find((w) => lettersOf(w.answer) === lettersOf(item.answer));
    return word ? [{ ...word, ...item }] : [];
  });
  const { width, height } = sizeOf(kept);
  if (kept.length > 0 && connected(kept) && width <= draft.size && height <= draft.size) {
    const more = extend(kept, items, draft.size, random);
    if (more.length === items.length) return finish(inOrder(more, items), draft, random, data);
  }
  return finish(arrange(items, draft.size, random), draft, random, data);
}

/** All words anew. */
export function rearrange(data: CrosswordData, random: Random): CrosswordData {
  const draft = draftOf(data);
  return finish(arrange(playable(draft), draft.size, random), draft, random);
}

// --- Placing words ---

type Grid = Map<number, { letter: string; across: boolean; down: boolean }>;
type Place = { x: number; y: number; down: boolean };

// Places are counted from a point far from the edge, so the grid can grow in all directions.
const ROW = 1000;
const key = (x: number, y: number) => (y + 100) * ROW + x + 100;

function gridMap(words: readonly Word[]): Grid {
  const grid: Grid = new Map();
  for (const word of words) put(grid, lettersOf(word.answer), { x: word.x, y: word.y, down: word.down === true });
  return grid;
}

function put(grid: Grid, letters: string, { x, y, down }: Place) {
  for (const [i, letter] of [...letters].entries()) {
    const at = key(down ? x : x + i, down ? y + i : y);
    const old = grid.get(at);
    grid.set(at, { letter, across: !down || old?.across === true, down: down || old?.down === true });
  }
}

/** How many words a word crosses at a place; 0 if it does not fit there. */
function crossings(grid: Grid, letters: string, { x, y, down }: Place): number {
  const [dx, dy] = down ? [0, 1] : [1, 0];
  if (grid.has(key(x - dx, y - dy)) || grid.has(key(x + dx * letters.length, y + dy * letters.length))) return 0;
  let count = 0;
  for (let i = 0; i < letters.length; i++) {
    const [cx, cy] = [x + dx * i, y + dy * i];
    const old = grid.get(key(cx, cy));
    if (old) {
      if (old.letter !== letters[i] || (down ? old.down : old.across)) return 0;
      count++;
    } else if (grid.has(key(cx - dy, cy - dx)) || grid.has(key(cx + dy, cy + dx))) return 0;
  }
  return count;
}

type Box = { left: number; top: number; right: number; bottom: number };

const boxOf = (words: readonly Word[]): Box => {
  const { width, height } = sizeOf(words);
  return { left: Math.min(...words.map((w) => w.x)), top: Math.min(...words.map((w) => w.y)), right: width, bottom: height };
};

const grown = (box: Box, length: number, { x, y, down }: Place): Box => ({
  left: Math.min(box.left, x),
  top: Math.min(box.top, y),
  right: Math.max(box.right, down ? x + 1 : x + length),
  bottom: Math.max(box.bottom, down ? y + length : y + 1),
});

/** All places where a word crosses at least one other and the grid stays within `size`. */
function places(grid: Grid, box: Box, letters: string, size: number): { place: Place; crossed: number; box: Box }[] {
  const out: { place: Place; crossed: number; box: Box }[] = [];
  const seen = new Set<string>();
  for (const [at, cell] of grid) {
    if (cell.across && cell.down) continue;
    const [cx, cy] = [(at % ROW) - 100, Math.floor(at / ROW) - 100];
    const down = cell.across;
    for (let i = letters.indexOf(cell.letter); i >= 0; i = letters.indexOf(cell.letter, i + 1)) {
      const place = { x: down ? cx : cx - i, y: down ? cy - i : cy, down };
      const id = `${place.x},${place.y},${down}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const next = grown(box, letters.length, place);
      if (next.right - next.left > size || next.bottom - next.top > size) continue;
      const crossed = crossings(grid, letters, place);
      if (crossed > 0) out.push({ place, crossed, box: next });
    }
  }
  return out;
}

const wordOf = ({ answer, clue }: Item, { x, y, down }: Place): Word => ({ answer, clue, x, y, ...(down && { down }) });

/** Moves everything to the upper left corner. */
function atOrigin(words: readonly Word[]): Word[] {
  if (words.length === 0) return [];
  const { left, top } = boxOf(words);
  return words.map((w) => ({ ...w, x: w.x - left, y: w.y - top }));
}

const inOrder = (words: readonly Word[], items: readonly Item[]) => items.flatMap((item) => words.find((w) => w.answer === item.answer) ?? []);

/** Adds the items that have no place yet, long ones first, as long as one fits. */
function extend(words: readonly Word[], items: readonly Item[], size: number, random: Random): Word[] {
  const out = [...words];
  const grid = gridMap(out);
  let box = boxOf(out);
  const area = (b: Box) => (b.right - b.left) * (b.bottom - b.top) + 2 * Math.abs(b.right - b.left - (b.bottom - b.top));
  let left = items
    .filter((item) => !out.some((w) => w.answer === item.answer))
    .map((item) => ({ item, rank: lettersOf(item.answer).length + 3 * random() }))
    .sort((a, b) => b.rank - a.rank)
    .map((o) => o.item);
  for (let before = -1; before !== left.length; ) {
    before = left.length;
    left = left.filter((item) => {
      const letters = lettersOf(item.answer);
      let best: { score: number; place: Place; box: Box } | null = null;
      for (const option of places(grid, box, letters, size)) {
        const score = option.crossed * 8 - (area(option.box) - area(box)) / 4 + 4 * random();
        if (!best || score > best.score) best = { score, ...option };
      }
      if (!best) return true;
      put(grid, letters, best.place);
      box = best.box;
      out.push(wordOf(item, best.place));
      return false;
    });
  }
  return atOrigin(out);
}

/** Whole tries before the best one is taken; more of them while a word is still left over. */
const TRIES = 60;
const MORE_TRIES = 240;

/** Places the words: as many as possible, with many crossings on a small and roughly square grid. */
export function arrange(items: readonly Item[], size: number, random: Random): Word[] {
  let best: { score: number; words: Word[] } = { score: -Infinity, words: [] };
  for (let i = 0; i < (best.words.length === items.length ? TRIES : MORE_TRIES) && items.length > 0; i++) {
    const longest = [...items].sort((a, b) => lettersOf(b.answer).length - lettersOf(a.answer).length);
    const first = longest[Math.floor(random() * Math.min(3, longest.length))]!;
    const words = extend([wordOf(first, { x: 0, y: 0, down: random() < 0.3 })], items, size, random);
    const { width, height } = sizeOf(words);
    const letters = gridOf(words)!.replaceAll(".", "").length;
    const crossed = words.reduce((n, w) => n + lettersOf(w.answer).length, 0) - letters;
    const score = words.length * 1000 + crossed * 10 - width * height - 3 * Math.abs(width - height);
    if (score > best.score) best = { score, words };
  }
  return inOrder(best.words, items);
}

/** Puts one word to the next place where it fits, if there is another one; the other words stay. */
export function movePlace(data: CrosswordData, index: number, random: Random): CrosswordData {
  const word = data.words[index];
  const others = without(data.words, index);
  if (!word || others.length === 0 || !connected(others)) return data;
  const { size } = draftOf(data);
  const options = places(gridMap(others), boxOf(others), lettersOf(word.answer), size).map((o) => o.place);
  const order = (p: Place) => (p.down ? 1e6 : 0) + p.y * 1000 + p.x;
  options.sort((a, b) => order(a) - order(b));
  const now = order({ x: word.x, y: word.y, down: word.down === true });
  const next = options.find((p) => order(p) > now) ?? options[0];
  if (!next || order(next) === now) return data;
  return finish(atOrigin(replaced(data.words, index, wordOf(word, next))), draftOf(data), random);
}

/** Whether movePlace can do anything for a word. */
export function canMove(data: CrosswordData, index: number): boolean {
  return movePlace(data, index, () => 0) !== data;
}

/** The word through a cell, the one across first; -1 for none. */
export function wordOn(data: CrosswordData, cell: number): number {
  const { width } = sizeOf(data.words);
  const hits = data.words.flatMap((w, i) => (wordCells(w, width).includes(cell) ? [i] : []));
  return hits.find((i) => !data.words[i]!.down) ?? hits[0] ?? -1;
}
