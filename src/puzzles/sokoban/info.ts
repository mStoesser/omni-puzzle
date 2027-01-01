import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const sokobanInfo: PuzzleTypeInfo = {
  id: "sokoban",
  name: "sokobanName",
  description: "sokobanDescription",
  group: "move",
  // A crate with a slat, pushed by an arrow.
  icon: svg`<rect x="10" y="7" width="11" height="11" rx="1.5"/><path d="M10 7l11 11"/><path d="M2 12.5h5"/><path d="m5 10 2.5 2.5L5 15"/><path d="M3 21h18"/>`,
  color: { dark: "#F48FB1", light: "#B83270" },
};
