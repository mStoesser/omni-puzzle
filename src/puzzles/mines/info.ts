import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const minesInfo: PuzzleTypeInfo = {
  id: "mines",
  name: "minesName",
  description: "minesDescription",
  group: "logic",
  // A mine.
  icon: svg`<circle cx="12" cy="12" r="5.5"/><path d="M12 2v4.5M12 17.5V22M2 12h4.5M17.5 12H22M4.9 4.9l3.2 3.2M15.9 15.9l3.2 3.2M19.1 4.9l-3.2 3.2M8.1 15.9l-3.2 3.2"/>`,
  color: { dark: "#D8A0B8", light: "#8F4468" },
};
