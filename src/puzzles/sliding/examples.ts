import type { ExampleTitle, PuzzleDocument } from "../../core/types.ts";
import type { SlidingData } from "./logic.ts";

// Shuffled with edit.ts, so every board can be solved. Without photos: a document only names the key of a picture.

function example(id: string, title: ExampleTitle, width: number, height: number, start: number[]) {
  const doc: PuzzleDocument<SlidingData> = {
    format: 1,
    type: "sliding",
    typeVersion: 1,
    meta: { title: title.de, createdAt: "2026-12-30T00:00:00.000Z", verified: true },
    data: { width, height, start },
  };
  return { id, doc, title };
}

export const slidingExamples = [
  example("sliding-1", { de: "Aufwärmen", en: "Warm-Up" }, 3, 3, [1, 8, 0, 4, 6, 2, 7, 5, 3]),
  example("sliding-2", { de: "Acht Kacheln", en: "Eight Tiles" }, 3, 3, [6, 5, 1, 0, 2, 8, 7, 3, 4]),
  example("sliding-3", { de: "Das Fünfzehnerspiel", en: "The Fifteen Puzzle" }, 4, 4, [7, 5, 8, 2, 1, 10, 12, 15, 0, 9, 6, 13, 4, 14, 3, 11]),
  example("sliding-4", { de: "Vierundzwanzig", en: "Twenty-Four" }, 5, 5, [4, 13, 2, 18, 19, 0, 12, 15, 16, 1, 21, 14, 11, 23, 7, 10, 20, 6, 3, 9, 17, 22, 5, 8, 24]),
];
