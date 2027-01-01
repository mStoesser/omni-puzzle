import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const laserInfo: PuzzleTypeInfo = {
  id: "laser",
  name: "laserName",
  description: "laserDescription",
  group: "connect",
  icon: svg`<circle cx="4.5" cy="15.5" r="2"/><path d="M6.5 15.5H13l6-6"/><path d="M14 9.5h5v5"/>`,
  color: { dark: "#4FD8E8", light: "#0E7C8C" },
};
