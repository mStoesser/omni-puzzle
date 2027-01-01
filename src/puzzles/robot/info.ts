import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const robotInfo: PuzzleTypeInfo = {
  id: "robot",
  name: "robotName",
  description: "robotDescription",
  group: "move",
  // A robot's head with an antenna.
  icon: svg`<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M9 13v2M15 13v2M2 13v3M22 13v3"/><circle cx="12" cy="3" r="1"/>`,
  color: { dark: "#A9C7D9", light: "#3D6478" },
};
