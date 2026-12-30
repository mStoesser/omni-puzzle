import type { Level } from "../../core/difficulty.ts";
import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { DIRECTION_COUNT, initState, wordCells } from "./logic.ts";
import type { WordSearchData, WordSearchMove, WordSearchState } from "./logic.ts";

/** The lines of the words that are still missing. */
export function solve(data: WordSearchData, _limits: SolveLimits, from: WordSearchState = initState(data)): SolveResult<WordSearchMove> {
  const moves = data.words.flatMap((word, i) => {
    if (from.found[i] !== null) return [];
    const cells = wordCells(word, data.rows[0]!.length, data.rows.length)!;
    return [{ from: cells[0]!, to: cells.at(-1)! }];
  });
  return { status: "solved", moves };
}

/** Goes by the directions of the words: only right and down, also diagonally, also backwards. */
export function measure(data: WordSearchData): Level {
  const furthest = Math.max(...data.words.map((w) => w.dir));
  return furthest < DIRECTION_COUNT[1] ? 1 : furthest < DIRECTION_COUNT[2] ? 2 : 3;
}
