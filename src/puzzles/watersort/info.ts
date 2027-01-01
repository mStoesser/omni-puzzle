import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const watersortInfo: PuzzleTypeInfo = {
  id: "watersort",
  name: "watersortName",
  description: "watersortDescription",
  group: "move",
  // Two glasses with different levels.
  icon: svg`<path d="M3 3v14.5a3.5 3.5 0 0 0 7 0V3"/><path d="M14 3v14.5a3.5 3.5 0 0 0 7 0V3"/><path d="M3 9h7"/><path d="M3 14h7"/><path d="M14 13h7"/>`,
  color: { dark: "#E8A6A0", light: "#9C4A45" },
};
