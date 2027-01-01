import { svg } from "lit-html";
import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import type { RobotData, RobotMove, RobotState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { robotRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const robot: PuzzleType<RobotData, RobotState, RobotMove> = {
  ...robotRules,
  name: "robotName",
  description: "robotDescription",
  group: "move",
  // A robot's head with an antenna.
  icon: svg`<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M9 13v2M15 13v2M2 13v3M22 13v3"/><circle cx="12" cy="3" r="1"/>`,
  color: { dark: "#A9C7D9", light: "#3D6478" },
  problems,
  themeParts: { board: "rbPartBoard", line: "rbPartLine", wall: "rbPartWall", figure: "rbPartFigure", accent: "rbPartAccent", target: "rbPartTarget", done: "rbPartDone" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};
