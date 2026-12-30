import type { ExampleTitle, PuzzleDocument } from "../../core/types.ts";
import type { Line, OneStrokeData } from "./logic.ts";

// Own figures (the house is a traditional one); solver.test.ts checks them.

function example(id: string, title: ExampleTitle, data: OneStrokeData) {
  const doc: PuzzleDocument<OneStrokeData> = {
    format: 1,
    type: "onestroke",
    typeVersion: 1,
    meta: { title: title.de, createdAt: "2026-12-30T00:00:00.000Z", verified: true },
    data,
  };
  return { id, doc, title };
}

/** "a-b c>d": lines and one-way streets between points numbered row by row. */
const lines = (text: string): Line[] =>
  text.split(" ").map((s): Line => {
    const [a, b] = s.split(/[->]/).map(Number) as [number, number];
    return s.includes(">") ? [a, b, 1] : [a, b];
  });

export const onestrokeExamples = [
  example("onestroke-1", { de: "Der Drachen", en: "The Kite" }, { width: 4, height: 4, lines: lines("1-4 1-6 4-5 5-6 4-9 6-9 9-13 13-14 9-14 14-15 11-15 11-14") }),
  example("onestroke-2", { de: "Das Haus", en: "The House" }, { width: 3, height: 4, lines: lines("1-3 1-5 3-4 4-5 3-6 6-9 5-8 8-11 9-10 10-11 3-7 7-11 5-7 7-9") }),
  example("onestroke-3", { de: "Einbahnstraßen", en: "One-Way Streets" }, { width: 3, height: 3, lines: lines("0>1 1-2 2-5 5>8 8-7 7-6 6>3 3-0 1-4 4-7 3-4 4>5 1-3 5-7") }),
  example("onestroke-4", { de: "Das Netz", en: "The Net" }, {
    width: 5,
    height: 5,
    lines: lines("2-6 2-8 6-10 8-14 10-16 14-18 16-22 18-22 6-7 7-8 6-11 11-16 8-13 13-18 16-17 17-18 10-11 11-12 12-13 13-14 7-11 7-13 11-17 13-17"),
  }),
];
