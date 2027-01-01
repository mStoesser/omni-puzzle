import type { ExampleTitle, PuzzleDocument } from "../../core/types.ts";
import type { FixedGear, GearsData, Size } from "./logic.ts";

// Own boards: o = free axle; a goal or the drive as its size and direction, e.g. "G1+" (small, clockwise) or "D2-".
// minMoves (the fewest gears) is checked by solver.test.ts.

function example(id: string, title: ExampleTitle, minMoves: number, stock: GearsData["stock"], rows: readonly string[]) {
  const cells = rows.map((r) => r.trim().split(/\s+/));
  const gears: FixedGear[] = [];
  const axles: GearsData["axles"] = [];
  cells.forEach((row, y) => row.forEach((c, x) => {
    if (c === "o") axles.push({ x, y });
    else if (c !== ".") gears.push({ x, y, size: Number(c[1]) as Size, kind: c[0] === "D" ? "drive" : "goal", spin: c[2] === "+" ? 1 : -1 });
  }));
  const doc: PuzzleDocument<GearsData> = {
    format: 1,
    type: "gears",
    typeVersion: 1,
    meta: { title: title.de, createdAt: "2027-01-01T00:00:00.000Z", verified: true, minMoves },
    data: { width: cells[0]!.length, height: cells.length, gears, axles, stock },
  };
  return { id, doc, title };
}

export const gearsExamples = [
  example("gears-1", { de: "Anlasser", en: "Starter" }, 2, [2, 2, 0], [
    "o    .  .  o    .",
    ".    o  .  .    .",
    ".    .  .  D1-  .",
    "G1+  .  .  .    .",
  ]),
  example("gears-2", { de: "Zwei auf einmal", en: "Two at Once" }, 4, [4, 2, 0], [
    "o  .  .  G1-  .    .  .",
    ".  .  .  .    .    .  G1-",
    ".  .  .  .    .    .  .",
    "o  .  o  .    D1-  .  o",
    ".  .  .  .    .    .  .",
  ]),
  example("gears-3", { de: "Die Turmuhr", en: "The Tower Clock" }, 5, [4, 2, 1], [
    "D1+  .  .  o  .  .  G1+",
    ".    .  .  .  .  .  .",
    "o    .  .  .  .  .  o",
    ".    .  .  .  o  .  .",
    ".    o  .  .  .  .  G1-",
    ".    .  .  .  .  .  .",
    "o    .  o  .  o  .  o",
  ]),
  example("gears-4", { de: "Der lange Weg", en: "The Long Way" }, 7, [5, 3, 1], [
    "o  .  o  .    o  .  D1+  .",
    ".  .  .  .    .  .  .    .",
    "o  .  .  .    .  .  .    .",
    ".  .  .  G1+  .  o  .    .",
    "o  .  .  .    .  .  .    .",
    ".  .  .  o    .  .  .    .",
    "o  .  .  .    .  o  .    .",
  ]),
];
