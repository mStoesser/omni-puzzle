import { svg } from "lit-html";
import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import type { GearsData, GearsMove, GearsState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { gearsRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const gears: PuzzleType<GearsData, GearsState, GearsMove> = {
  ...gearsRules,
  name: "gearsName",
  description: "gearsDescription",
  group: "connect",
  // A large and a small gear that mesh.
  icon: svg`<circle cx="9" cy="14" r="5"/><circle cx="9" cy="14" r="1"/><path d="M9 7v2M9 19v2M2 14h2M4.1 9.1l1.4 1.4M4.1 18.9l1.4-1.4M13.9 18.9l-1.4-1.4"/><circle cx="17.5" cy="6.5" r="2.5"/><path d="M17.5 2v2M22 6.5h-2M20.7 9.7l-1.4-1.4M14.3 3.3l1.4 1.4"/>`,
  color: { dark: "#C9B79C", light: "#6F5B3E" },
  problems,
  themeParts: { board: "grPartBoard", line: "grPartLine", wall: "grFixed", piece: "grPartPiece", accent: "grDrive", target: "grPartTarget", done: "grPartDone", fixed: "eiPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};
