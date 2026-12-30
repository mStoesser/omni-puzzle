import type { ExampleTitle, PuzzleDocument } from "../../core/types.ts";
import type { HanoiData } from "./logic.ts";

// The classic tower and own positions; solver.test.ts checks the number of moves.

function example(id: string, title: ExampleTitle, minMoves: number, data: HanoiData) {
  const doc: PuzzleDocument<HanoiData> = {
    format: 1,
    type: "hanoi",
    typeVersion: 1,
    meta: { title: title.de, createdAt: "2026-12-30T00:00:00.000Z", verified: true, minMoves },
    data,
  };
  return { id, doc, title };
}

export const hanoiExamples = [
  example("hanoi-1", { de: "Der kleine Turm", en: "The Small Tower" }, 7, { pegs: 3, start: "000", goal: "222" }),
  example("hanoi-2", { de: "Durcheinander", en: "Mixed Up" }, 15, { pegs: 3, start: "0210", goal: "1111" }),
  example("hanoi-3", { de: "Vier Stäbe", en: "Four Pegs" }, 17, { pegs: 4, start: "000000", goal: "333333" }),
  example("hanoi-4", { de: "Gerade und ungerade", en: "Odd and Even" }, 54, { pegs: 3, start: "000000", goal: "020202" }),
];
