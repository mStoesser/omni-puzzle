import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const bridgesInfo: PuzzleTypeInfo = {
  id: "bridges",
  name: "bridgesName",
  description: "bridgesDescription",
  group: "logic",
  // Three islands with bridges.
  icon: svg`<circle cx="5.5" cy="5.5" r="3.5"/><circle cx="18.5" cy="5.5" r="3.5"/><circle cx="5.5" cy="18.5" r="3.5"/><path d="M9 5.5h6M4.2 9v6M6.8 9v6"/>`,
  color: { dark: "#88BFD0", light: "#2E6A7C" },
};
