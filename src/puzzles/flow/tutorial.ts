import type { Tutorial } from "../../core/tutorial.ts";
import type { FlowData, FlowMove } from "./logic.ts";

export const tutorial = (): Tutorial<FlowData, FlowMove> => ({
  data: { rows: ["ab.", "...", "a.b"] },
  steps: [{ text: "tuFlow1", moves: 1 }, { text: "tuFlow2" }],
});
