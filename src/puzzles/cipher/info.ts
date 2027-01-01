import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const cipherInfo: PuzzleTypeInfo = {
  id: "cipher",
  name: "cipherName",
  description: "cipherDescription",
  group: "words",
  // A key.
  icon: svg`<circle cx="7.5" cy="15.5" r="5.5"/><path d="m11.4 11.6 9.6-9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>`,
  color: { dark: "#CDBFA0", light: "#6E6038" },
};
