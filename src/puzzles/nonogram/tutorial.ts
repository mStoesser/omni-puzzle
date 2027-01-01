import type { Tutorial } from "../../core/tutorial.ts";
import { fromImage } from "./logic.ts";
import type { NonogramData, NonogramMove } from "./logic.ts";

const { image: _, ...clues } = fromImage([".#.", "###", ".#."]);

export const tutorial = (): Tutorial<NonogramData, NonogramMove> => ({
  data: clues,
  steps: [{ text: "tuNonogram1", moves: 1 }, { text: "tuNonogram2" }],
  solution: [{ cells: [3, 4, 5], mark: "#" }, { cells: [1], mark: "#" }, { cells: [7], mark: "#" }],
});
