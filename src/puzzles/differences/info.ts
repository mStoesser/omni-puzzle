import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const differencesInfo: PuzzleTypeInfo = {
  id: "differences",
  name: "differencesName",
  description: "differencesDescription",
  group: "pictures",
  // Two pictures, one with something more in it.
  icon: svg`<rect x="2.5" y="4" width="8.5" height="16" rx="1.5"/><rect x="13" y="4" width="8.5" height="16" rx="1.5"/><circle cx="6.75" cy="9" r="1.6"/><circle cx="17.25" cy="9" r="1.6"/><path d="M15.5 15.5h3.5"/>`,
  color: { dark: "#C2C98F", light: "#666E2E" },
};
