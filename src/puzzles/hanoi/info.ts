import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const hanoiInfo: PuzzleTypeInfo = {
  id: "hanoi",
  name: "hanoiName",
  description: "hanoiDescription",
  group: "move",
  // A tower of three discs.
  icon: svg`<path d="M12 3v3M2 21h20"/><rect x="9" y="6" width="6" height="5" rx="1.5"/><rect x="6.5" y="11" width="11" height="5" rx="1.5"/><rect x="4" y="16" width="16" height="5" rx="1.5"/>`,
  color: { dark: "#E5B08A", light: "#96552A" },
};
