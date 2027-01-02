import type { Level } from "../core/difficulty.ts";
import { createTypeLoader } from "../core/type-loader.ts";
import type { PuzzleLang, PuzzleTypeInfo } from "../core/types.ts";
import { EXAMPLE_INDEX } from "./example-index.ts";
import { rushHourInfo } from "./rushhour/info.ts";
import { laserInfo } from "./laser/info.ts";
import { iceInfo } from "./ice/info.ts";
import { sokobanInfo } from "./sokoban/info.ts";
import { klotskiInfo } from "./klotski/info.ts";
import { lightsOutInfo } from "./lightsout/info.ts";
import { pipesInfo } from "./pipes/info.ts";
import { flowInfo } from "./flow/info.ts";
import { watersortInfo } from "./watersort/info.ts";
import { sudokuInfo } from "./sudoku/info.ts";
import { cipherInfo } from "./cipher/info.ts";
import { wordSearchInfo } from "./wordsearch/info.ts";
import { tentsInfo } from "./tents/info.ts";
import { slidingInfo } from "./sliding/info.ts";
import { binairoInfo } from "./binairo/info.ts";
import { minesInfo } from "./mines/info.ts";
import { onestrokeInfo } from "./onestroke/info.ts";
import { hanoiInfo } from "./hanoi/info.ts";
import { bridgesInfo } from "./bridges/info.ts";
import { loopInfo } from "./loop/info.ts";
import { kenkenInfo } from "./kenken/info.ts";
import { kakuroInfo } from "./kakuro/info.ts";
import { gatesInfo } from "./gates/info.ts";
import { differencesInfo } from "./differences/info.ts";
import { crosswordInfo } from "./crossword/info.ts";
import { sortingInfo } from "./sorting/info.ts";
import { robotInfo } from "./robot/info.ts";
import { einsteinInfo } from "./einstein/info.ts";
import { shapesInfo } from "./shapes/info.ts";
import { mastermindInfo } from "./mastermind/info.ts";
import { gearsInfo } from "./gears/info.ts";
import { nonogramInfo } from "./nonogram/info.ts";
import { quizInfo } from "./quiz/info.ts";

// Every puzzle type is registered here and nowhere else: what lists show of it, and how its code is loaded (M86).
// Everything else of a type (rules, views, examples) must not be imported by the app directly.

const INFOS: readonly PuzzleTypeInfo[] = [rushHourInfo, laserInfo, iceInfo, sokobanInfo, klotskiInfo, lightsOutInfo, pipesInfo, flowInfo, watersortInfo, sudokuInfo, cipherInfo, wordSearchInfo, tentsInfo, slidingInfo, binairoInfo, minesInfo, onestrokeInfo, hanoiInfo, bridgesInfo, loopInfo, kenkenInfo, kakuroInfo, gatesInfo, differencesInfo, crosswordInfo, sortingInfo, robotInfo, einsteinInfo, shapesInfo, mastermindInfo, gearsInfo, nonogramInfo, quizInfo];
const infoById = new Map(INFOS.map((info) => [info.id, info]));

export type TypeInfos = { get(id: string): PuzzleTypeInfo | undefined; all(): readonly PuzzleTypeInfo[] };

/** All types, loaded or not: name, symbol, color, group. */
export const typeInfos: TypeInfos = { get: (id) => infoById.get(id), all: () => INFOS };

/** The code of the types. The keys are the type ids (checked by index.test.ts). */
export const typeLoader = createTypeLoader({
  rushhour: () => import("./rushhour/index.ts"),
  laser: () => import("./laser/index.ts"),
  ice: () => import("./ice/index.ts"),
  sokoban: () => import("./sokoban/index.ts"),
  klotski: () => import("./klotski/index.ts"),
  lightsout: () => import("./lightsout/index.ts"),
  pipes: () => import("./pipes/index.ts"),
  flow: () => import("./flow/index.ts"),
  watersort: () => import("./watersort/index.ts"),
  sudoku: () => import("./sudoku/index.ts"),
  cipher: () => import("./cipher/index.ts"),
  wordsearch: () => import("./wordsearch/index.ts"),
  tents: () => import("./tents/index.ts"),
  sliding: () => import("./sliding/index.ts"),
  binairo: () => import("./binairo/index.ts"),
  mines: () => import("./mines/index.ts"),
  onestroke: () => import("./onestroke/index.ts"),
  hanoi: () => import("./hanoi/index.ts"),
  bridges: () => import("./bridges/index.ts"),
  loop: () => import("./loop/index.ts"),
  kenken: () => import("./kenken/index.ts"),
  kakuro: () => import("./kakuro/index.ts"),
  gates: () => import("./gates/index.ts"),
  differences: () => import("./differences/index.ts"),
  crossword: () => import("./crossword/index.ts"),
  sorting: () => import("./sorting/index.ts"),
  robot: () => import("./robot/index.ts"),
  einstein: () => import("./einstein/index.ts"),
  shapes: () => import("./shapes/index.ts"),
  mastermind: () => import("./mastermind/index.ts"),
  gears: () => import("./gears/index.ts"),
  nonogram: () => import("./nonogram/index.ts"),
  quiz: () => import("./quiz/index.ts"),
});

/** The loaded types, see TypeLoader.registry: load a document's type before checking it. */
export const registry = typeLoader.registry;

/**
 * What lists need to know of a built-in puzzle without loading its type: example-index.ts, written by
 * `npm run examples`. `key` is its progress key.
 */
export type ExampleEntry = { id: string; type: string; title: string | Record<PuzzleLang, string>; lang?: PuzzleLang; minMoves?: number; level?: Level; key: string };
export type ExampleInfo = Omit<ExampleEntry, "title"> & { title: string };

const localized = new Map<PuzzleLang, readonly ExampleInfo[]>();

/**
 * All examples with their titles in `lang`. `listed` leaves out those written in another language: they stay
 * playable by their link (#/play/<id>), but the home page and level lists show only examples a player can read.
 */
export function examplesIn(lang: PuzzleLang, which: "all" | "listed" = "listed"): readonly ExampleInfo[] {
  let all = localized.get(lang);
  if (!all) {
    all = EXAMPLE_INDEX.map((e) => ({ ...e, title: typeof e.title === "string" ? e.title : e.title[lang] }));
    localized.set(lang, all);
  }
  return which === "all" ? all : all.filter((e) => !e.lang || e.lang === lang);
}
