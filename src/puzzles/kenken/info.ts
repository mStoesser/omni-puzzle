import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const kenkenInfo: PuzzleTypeInfo = {
  id: "kenken",
  name: "kenkenName",
  description: "kenkenDescription",
  group: "numbers",
  // Plus, minus, times and divided by in four cells.
  icon: svg`<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18M3 12h18M7.5 5.5v4M5.5 7.5h4M14.5 7.5h4M6 15l3 3M9 15l-3 3M14.5 16.5h4M16.5 14.2h.01M16.5 18.8h.01"/>`,
  color: { dark: "#C4B4F0", light: "#6350A8" },
};
