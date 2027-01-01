import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const einsteinInfo: PuzzleTypeInfo = {
  id: "einstein",
  name: "einsteinName",
  description: "einsteinDescription",
  group: "logic",
  // Two houses, side by side, one with a question mark.
  icon: svg`<path d="M2 20v-9l5-5 5 5v9zM12 11l5-5 5 5v9H12"/><path d="M15.8 12.6a1.3 1.3 0 1 1 1.8 1.4c-.5.3-.6.5-.6 1M17 17.4h.01M7 20v-4"/>`,
  color: { dark: "#E0B4C8", light: "#86506B" },
};
