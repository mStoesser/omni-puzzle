import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const iceInfo: PuzzleTypeInfo = {
  id: "ice",
  name: "iceName",
  description: "iceDescription",
  group: "move",
  // A figure sliding over the ground, with motion lines.
  icon: svg`<circle cx="16" cy="13" r="4"/><path d="M2 20h20"/><path d="M3 10h6"/><path d="M5 14h5"/>`,
  color: { dark: "#7DB4FF", light: "#2F62C8" },
};
