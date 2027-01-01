import type { PuzzleLang } from "../../core/types.ts";
import type { Tutorial } from "../../core/tutorial.ts";
import type { Category, EinsteinData, EinsteinMove } from "./logic.ts";

const puzzle = (place: string, categories: Category[], texts: readonly string[]): EinsteinData => ({
  place,
  places: 3,
  categories,
  clues: [
    { kind: "at", a: [0, 0], place: 0, text: texts[0]! },
    { kind: "left", a: [0, 2], b: [0, 1], text: texts[1]! },
    { kind: "same", a: [0, 0], b: [1, 1], text: texts[2]! },
    { kind: "at", a: [1, 0], place: 2, text: texts[3]! },
  ],
});

const PUZZLES: Record<PuzzleLang, EinsteinData> = {
  de: puzzle(
    "Haus",
    [{ name: "Kind", values: ["Ben", "Lea", "Mia"] }, { name: "Haustier", values: ["Hase", "Hund", "Katze"] }],
    ["Ben wohnt im ersten Haus.", "Mia wohnt direkt links neben Lea.", "Ben hat einen Hund.", "Im letzten Haus lebt ein Hase."],
  ),
  en: puzzle(
    "House",
    [{ name: "Child", values: ["Ben", "Lea", "Mia"] }, { name: "Pet", values: ["Rabbit", "Dog", "Cat"] }],
    ["Ben lives in the first house.", "Mia lives directly to the left of Lea.", "Ben has a dog.", "A rabbit lives in the last house."],
  ),
};

export const tutorial = (lang: PuzzleLang): Tutorial<EinsteinData, EinsteinMove> => ({
  data: PUZZLES[lang],
  steps: [{ text: "tuEinstein1", moves: 1 }, { text: "tuEinstein2" }],
});
