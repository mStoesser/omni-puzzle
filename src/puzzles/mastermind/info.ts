import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const mastermindInfo: PuzzleTypeInfo = {
  id: "mastermind",
  name: "mastermindName",
  description: "mastermindDescription",
  group: "logic",
  // A padlock with three places for signs.
  icon: svg`<rect width="20" height="11" x="2" y="10" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/><path d="M7 15.5h.01M12 15.5h.01M17 15.5h.01"/>`,
  color: { dark: "#9FB6E8", light: "#3A5596" },
};
