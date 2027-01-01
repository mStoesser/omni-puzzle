import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const tentsInfo: PuzzleTypeInfo = {
  id: "tents",
  name: "tentsName",
  description: "tentsDescription",
  group: "logic",
  // A tent.
  icon: svg`<path d="M12 4 2 20h20z"/><path d="m12 11-5 9"/><path d="m12 11 5 9"/>`,
  color: { dark: "#A8C98A", light: "#4F7031" },
};
