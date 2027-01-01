import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const sortingInfo: PuzzleTypeInfo = {
  id: "sorting",
  name: "sortingName",
  description: "sortingDescription",
  group: "words",
  // Two terms on each side, connected crosswise.
  icon: svg`<rect x="2" y="4" width="6" height="5" rx="1.5"/><rect x="2" y="15" width="6" height="5" rx="1.5"/><rect x="16" y="4" width="6" height="5" rx="1.5"/><rect x="16" y="15" width="6" height="5" rx="1.5"/><path d="M8 6.5l8 11M8 17.5l8-11"/>`,
  color: { dark: "#86D3C0", light: "#1F6E60" },
};
