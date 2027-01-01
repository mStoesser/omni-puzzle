import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const loopInfo: PuzzleTypeInfo = {
  id: "loop",
  name: "loopName",
  description: "loopDescription",
  group: "logic",
  // A closed line along a grid.
  icon: svg`<path d="M3 3h12v6h6v12H9v-6H3z"/><path d="M15 15h.01M9 9h.01"/>`,
  color: { dark: "#A3D9B5", light: "#35704C" },
};
