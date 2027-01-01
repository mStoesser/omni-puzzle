import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const lightsOutInfo: PuzzleTypeInfo = {
  id: "lightsout",
  name: "lightsOutName",
  description: "lightsOutDescription",
  group: "connect",
  // Five tiles in a plus: what one tap switches.
  icon: svg`<rect x="9.5" y="3.5" width="5" height="5" rx="1"/><rect x="3.5" y="9.5" width="5" height="5" rx="1"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/><rect x="15.5" y="9.5" width="5" height="5" rx="1"/><rect x="9.5" y="15.5" width="5" height="5" rx="1"/>`,
  color: { dark: "#E08CF0", light: "#9C2BB0" },
};
