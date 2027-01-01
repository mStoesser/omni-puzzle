import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const binairoInfo: PuzzleTypeInfo = {
  id: "binairo",
  name: "binairoName",
  description: "binairoDescription",
  group: "logic",
  // A sun above a moon.
  icon: svg`<circle cx="7.5" cy="7.5" r="2.5"/><path d="M7.5 2v1M7.5 12v1M2 7.5h1M12 7.5h1M3.6 3.6l.7.7M10.7 10.7l.7.7M11.4 3.6l-.7.7M4.3 10.7l-.7.7"/><path d="M22 17.4A5 5 0 1 1 16.6 12a4 4 0 0 0 5.4 5.4z"/>`,
  color: { dark: "#B0B6C2", light: "#565D6B" },
};
