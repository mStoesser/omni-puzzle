import type { Tutorial } from "../../core/tutorial.ts";
import type { DifferencesData, DifferencesMove } from "./logic.ts";

export const tutorial = (): Tutorial<DifferencesData, DifferencesMove> => ({
  data: {
    format: "landscape",
    scene: [
      { shape: "sun", x: 180, y: 170, size: 190, color: 3 },
      { shape: "cloud", x: 680, y: 170, size: 220, color: 1, change: "gone" },
      { shape: "house", x: 250, y: 540, size: 240, color: 0, change: "color" },
      { shape: "tree", x: 720, y: 540, size: 240, color: 5 },
    ],
  },
  steps: [{ text: "tuDifferences1", moves: 1 }, { text: "tuDifferences2" }],
});
