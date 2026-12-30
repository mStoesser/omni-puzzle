import type { Level } from "../../core/difficulty.ts";
import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { gridOf, initState, numbersOf, sizeOf, wordCells } from "./logic.ts";
import type { CrosswordData, CrosswordMove, CrosswordState } from "./logic.ts";

/** Wrong letters first, then the missing ones word by word: the first is what a hint shows. */
export function solve(data: CrosswordData, _limits: SolveLimits, from: CrosswordState = initState(data)): SolveResult<CrosswordMove> {
  const grid = gridOf(data.words)!;
  const { width } = sizeOf(data.words);
  const numbers = numbersOf(data.words);
  const order = data.words.map((_, i) => i).sort((a, b) => numbers[a]! - numbers[b]! || Number(data.words[a]!.down ?? false) - Number(data.words[b]!.down ?? false));
  const open = [...new Set(order.flatMap((i) => wordCells(data.words[i]!, width)))].filter((cell) => from.cells[cell] !== grid[cell]);
  const wrong = open.filter((cell) => from.cells[cell] !== ".");
  return { status: "solved", moves: [...wrong, ...open.filter((cell) => !wrong.includes(cell))].map((cell) => ({ cell, letter: grid[cell]! })) };
}

/** How hard the questions are, nobody can compute; larger grids take longer. */
export function measure(data: CrosswordData): Level {
  const letters = gridOf(data.words)!.replaceAll(".", "").length;
  return letters <= 30 ? 1 : letters <= 65 ? 2 : 3;
}
