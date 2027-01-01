import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const gatesInfo: PuzzleTypeInfo = {
  id: "gates",
  name: "gatesName",
  description: "gatesDescription",
  group: "connect",
  // An and-gate with its wires.
  icon: svg`<path d="M7 4h5a8 8 0 0 1 0 16H7zM2 9h5M2 15h5M20 12h2"/>`,
  color: { dark: "#F0A0D0", light: "#A03A7C" },
};
