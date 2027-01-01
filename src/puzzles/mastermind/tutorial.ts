import type { Tutorial } from "../../core/tutorial.ts";
import { rate } from "./logic.ts";
import type { MastermindData, MastermindMove } from "./logic.ts";

export const tutorial = (): Tutorial<MastermindData, MastermindMove> => ({
  data: {
    kind: "digits",
    signs: 4,
    length: 3,
    repeats: false,
    tries: ["124", "132"].map((code) => ({ code, ...rate("213", code) })),
  },
  steps: [{ text: "tuMastermind1", moves: 1 }, { text: "tuMastermind2" }],
});
