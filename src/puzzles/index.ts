import { createRegistry } from "../core/registry.ts";
import type { AnyPuzzleType, ExampleTitle, PuzzleDocument, PuzzleLang } from "../core/types.ts";
import { cipher } from "./cipher/index.ts";
import { cipherExamples } from "./cipher/examples.ts";
import { wordSearch } from "./wordsearch/index.ts";
import { wordSearchExamples } from "./wordsearch/examples.ts";
import { tents } from "./tents/index.ts";
import { tentsExamples } from "./tents/examples.ts";
import { sliding } from "./sliding/index.ts";
import { slidingExamples } from "./sliding/examples.ts";
import { binairo } from "./binairo/index.ts";
import { binairoExamples } from "./binairo/examples.ts";
import { mines } from "./mines/index.ts";
import { minesExamples } from "./mines/examples.ts";
import { onestroke } from "./onestroke/index.ts";
import { onestrokeExamples } from "./onestroke/examples.ts";
import { hanoi } from "./hanoi/index.ts";
import { hanoiExamples } from "./hanoi/examples.ts";
import { bridges } from "./bridges/index.ts";
import { bridgesExamples } from "./bridges/examples.ts";
import { loop } from "./loop/index.ts";
import { loopExamples } from "./loop/examples.ts";
import { kenken } from "./kenken/index.ts";
import { kenkenExamples } from "./kenken/examples.ts";
import { kakuro } from "./kakuro/index.ts";
import { kakuroExamples } from "./kakuro/examples.ts";
import { gates } from "./gates/index.ts";
import { gatesExamples } from "./gates/examples.ts";
import { differences } from "./differences/index.ts";
import { differencesExamples } from "./differences/examples.ts";
import { crossword } from "./crossword/index.ts";
import { crosswordExamples } from "./crossword/examples.ts";
import { sorting } from "./sorting/index.ts";
import { sortingExamples } from "./sorting/examples.ts";
import { robot } from "./robot/index.ts";
import { robotExamples } from "./robot/examples.ts";
import { einstein } from "./einstein/index.ts";
import { einsteinExamples } from "./einstein/examples.ts";
import { shapes } from "./shapes/index.ts";
import { shapesExamples } from "./shapes/examples.ts";
import { mastermind } from "./mastermind/index.ts";
import { mastermindExamples } from "./mastermind/examples.ts";
import { gears } from "./gears/index.ts";
import { gearsExamples } from "./gears/examples.ts";
import { flow } from "./flow/index.ts";
import { flowExamples } from "./flow/examples.ts";
import { ice } from "./ice/index.ts";
import { iceExamples } from "./ice/examples.ts";
import { klotski } from "./klotski/index.ts";
import { klotskiExamples } from "./klotski/examples.ts";
import { lightsOut } from "./lightsout/index.ts";
import { lightsOutExamples } from "./lightsout/examples.ts";
import { laser } from "./laser/index.ts";
import { sokoban } from "./sokoban/index.ts";
import { sokobanExamples } from "./sokoban/examples.ts";
import { laserExamples } from "./laser/examples.ts";
import { nonogram } from "./nonogram/index.ts";
import { nonogramExamples } from "./nonogram/examples.ts";
import { pipes } from "./pipes/index.ts";
import { pipesExamples } from "./pipes/examples.ts";
import { quiz } from "./quiz/index.ts";
import { quizExamples } from "./quiz/examples.ts";
import { rushHour } from "./rushhour/index.ts";
import { rushHourExamples } from "./rushhour/examples.ts";
import { sudoku } from "./sudoku/index.ts";
import { sudokuExamples } from "./sudoku/examples.ts";
import { watersort } from "./watersort/index.ts";
import { watersortExamples } from "./watersort/examples.ts";

// Every puzzle type is registered here and nowhere else.
export const registry = createRegistry<AnyPuzzleType>([rushHour, laser, ice, sokoban, klotski, lightsOut, pipes, flow, watersort, sudoku, cipher, wordSearch, tents, sliding, binairo, mines, onestroke, hanoi, bridges, loop, kenken, kakuro, gates, differences, crossword, sorting, robot, einstein, shapes, mastermind, gears, nonogram, quiz]);

/**
 * A built-in puzzle. `title`: its title in every language (puzzles without text); `lang`: the one language
 * of a puzzle written in it (the quiz), whose document then carries its own title.
 */
export type Example = { id: string; doc: PuzzleDocument; title?: ExampleTitle; lang?: PuzzleLang };

/** Built-in puzzles, playable via #/play/<id>. Titles in German; see examplesIn() for the app's language. */
export const examples: readonly Example[] = [...rushHourExamples, ...laserExamples, ...iceExamples, ...sokobanExamples, ...klotskiExamples, ...lightsOutExamples, ...pipesExamples, ...flowExamples, ...watersortExamples, ...sudokuExamples, ...cipherExamples, ...wordSearchExamples, ...tentsExamples, ...slidingExamples, ...binairoExamples, ...minesExamples, ...onestrokeExamples, ...hanoiExamples, ...bridgesExamples, ...loopExamples, ...kenkenExamples, ...kakuroExamples, ...gatesExamples, ...differencesExamples, ...crosswordExamples, ...sortingExamples, ...robotExamples, ...einsteinExamples, ...shapesExamples, ...mastermindExamples, ...gearsExamples, ...nonogramExamples, ...quizExamples];

const localized = new Map<PuzzleLang, readonly Example[]>();

/**
 * All examples with their titles in `lang`. `listed` leaves out those written in another language: they stay
 * playable by their link, but the home page and level lists show only examples a player can read.
 */
export function examplesIn(lang: PuzzleLang, which: "all" | "listed" = "listed"): readonly Example[] {
  let all = localized.get(lang);
  if (!all) {
    all = examples.map((e) => (e.title ? { ...e, doc: { ...e.doc, meta: { ...e.doc.meta, title: e.title[lang] } } } : e));
    localized.set(lang, all);
  }
  return which === "all" ? all : all.filter((e) => !e.lang || e.lang === lang);
}
