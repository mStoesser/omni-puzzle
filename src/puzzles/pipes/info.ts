import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const pipesInfo: PuzzleTypeInfo = {
  id: "pipes",
  name: "pipesName",
  description: "pipesDescription",
  group: "connect",
  // A pipe with a bend and a T-junction.
  icon: svg`<path d="M3 7h6a4 4 0 0 1 4 4v10"/><path d="M13 14h8"/><path d="M3 4v6"/><path d="M21 11v6"/>`,
  color: { dark: "#93A0FF", light: "#4152B8" },
};
