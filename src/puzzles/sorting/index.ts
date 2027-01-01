import { svg } from "lit-html";
import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import type { SortingData, SortingMove, SortingState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { sortingRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const sorting: PuzzleType<SortingData, SortingState, SortingMove> = {
  ...sortingRules,
  name: "sortingName",
  description: "sortingDescription",
  group: "words",
  // Two terms on each side, connected crosswise.
  icon: svg`<rect x="2" y="4" width="6" height="5" rx="1.5"/><rect x="2" y="15" width="6" height="5" rx="1.5"/><rect x="16" y="4" width="6" height="5" rx="1.5"/><rect x="16" y="15" width="6" height="5" rx="1.5"/><path d="M8 6.5l8 11M8 17.5l8-11"/>`,
  color: { dark: "#86D3C0", light: "#1F6E60" },
  // Taking back a wrong try would make guessing free.
  controls: { undo: false },
  problems,
  themeParts: { board: "soPartBoard", line: "soPartLine", figure: "soPartFigure", accent: "soPartAccent", done: "soPartDone", fixed: "soPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};
