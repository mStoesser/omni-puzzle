import type { Tutorial } from "../../core/tutorial.ts";
import type { KakuroData, KakuroMove } from "./logic.ts";

export const tutorial = (): Tutorial<KakuroData, KakuroMove> => ({
  data: { rows: ["####", "##..", "##..", "####"], across: [3, 4], down: [4, 3] },
  steps: [{ text: "tuKakuro1", moves: 1 }, { text: "tuKakuro2" }],
});
