import { svg } from "lit-html";
import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import type { WaterData, WaterMove, WaterState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { watersortRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const watersort: PuzzleType<WaterData, WaterState, WaterMove> = {
  ...watersortRules,
  name: "watersortName",
  description: "watersortDescription",
  group: "move",
  // Two glasses with different levels.
  icon: svg`<path d="M3 3v14.5a3.5 3.5 0 0 0 7 0V3"/><path d="M14 3v14.5a3.5 3.5 0 0 0 7 0V3"/><path d="M3 9h7"/><path d="M3 14h7"/><path d="M14 13h7"/>`,
  color: { dark: "#E8A6A0", light: "#9C4A45" },
  problems,
  themeParts: { board: "wsPartBoard", wall: "wsPartWall", fixed: "wsPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};
