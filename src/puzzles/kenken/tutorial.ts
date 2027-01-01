import type { Tutorial } from "../../core/tutorial.ts";
import type { KenKenData, KenKenMove } from "./logic.ts";

export const tutorial = (): Tutorial<KenKenData, KenKenMove> => ({
  data: { cages: ["aab", "cdb", "cde"], clues: ["3+", "2-", "1-", "2-", "2"] },
  steps: [{ text: "tuKenKen1", moves: 1 }, { text: "tuKenKen2" }],
});
