import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const sudokuInfo: PuzzleTypeInfo = {
  id: "sudoku",
  name: "sudokuName",
  description: "sudokuDescription",
  group: "numbers",
  // A 3×3 box with a 1 in it.
  icon: svg`<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/><path d="M15 3v18"/><path d="M3 9h18"/><path d="M3 15h18"/>`,
  color: { dark: "#A9BCD0", light: "#4A6078" },
};
