import { svg } from "lit-html";
import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import type { FlowData, FlowMove, FlowState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { flowRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const flow: PuzzleType<FlowData, FlowState, FlowMove> = {
  ...flowRules,
  name: "flowName",
  description: "flowDescription",
  group: "connect",
  icon: svg`<circle cx="5" cy="5" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M7.5 5H16a3 3 0 0 1 0 6.5H8A3 3 0 0 0 8 19h8.5"/>`,
  color: { dark: "#5FE0B8", light: "#0B7A5B" },
  problems,
  themeParts: { board: "flPartBoard", line: "flPartLine", wall: "flPartWall", fixed: "flPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};
