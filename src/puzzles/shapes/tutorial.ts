import type { Tutorial } from "../../core/tutorial.ts";
import { fromCut, validate } from "./logic.ts";
import type { ShapesData, ShapesMove } from "./logic.ts";

export const tutorial = (): Tutorial<ShapesData, ShapesMove> => ({
  data: validate(fromCut(["AAB", "ABB"], false)),
  steps: [{ text: "tuShapes1", moves: 1 }, { text: "tuShapes2" }],
});
