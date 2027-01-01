import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const shapesInfo: PuzzleTypeInfo = {
  id: "shapes",
  name: "shapesName",
  description: "shapesDescription",
  group: "pictures",
  // An S and an L that interlock to a rectangle.
  icon: svg`<path d="M3 4h12v5.3H9v5.4H3z"/><path d="M21 20H9v-5.3h6V4h6z"/>`,
  color: { dark: "#E6C08A", light: "#7F5F1E" },
};
