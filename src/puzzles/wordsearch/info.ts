import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const wordSearchInfo: PuzzleTypeInfo = {
  id: "wordsearch",
  name: "wordsearchName",
  description: "wordsearchDescription",
  group: "words",
  // Lines of text with a magnifying glass.
  icon: svg`<path d="M21 6H3"/><path d="M10 12H3"/><path d="M10 18H3"/><circle cx="16.5" cy="14.5" r="3.5"/><path d="m21.5 19.5-2.4-2.4"/>`,
  color: { dark: "#9BD5D0", light: "#2F6F6B" },
};
