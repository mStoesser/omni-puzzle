import { createRegistry } from "../core/registry.ts";
import type { AnyPuzzleRules } from "../core/types.ts";
import { cipherRules } from "./cipher/rules.ts";
import { wordSearchRules } from "./wordsearch/rules.ts";
import { tentsRules } from "./tents/rules.ts";
import { slidingRules } from "./sliding/rules.ts";
import { binairoRules } from "./binairo/rules.ts";
import { minesRules } from "./mines/rules.ts";
import { onestrokeRules } from "./onestroke/rules.ts";
import { hanoiRules } from "./hanoi/rules.ts";
import { bridgesRules } from "./bridges/rules.ts";
import { loopRules } from "./loop/rules.ts";
import { kenkenRules } from "./kenken/rules.ts";
import { kakuroRules } from "./kakuro/rules.ts";
import { gatesRules } from "./gates/rules.ts";
import { differencesRules } from "./differences/rules.ts";
import { crosswordRules } from "./crossword/rules.ts";
import { sortingRules } from "./sorting/rules.ts";
import { robotRules } from "./robot/rules.ts";
import { einsteinRules } from "./einstein/rules.ts";
import { shapesRules } from "./shapes/rules.ts";
import { mastermindRules } from "./mastermind/rules.ts";
import { gearsRules } from "./gears/rules.ts";
import { flowRules } from "./flow/rules.ts";
import { iceRules } from "./ice/rules.ts";
import { klotskiRules } from "./klotski/rules.ts";
import { laserRules } from "./laser/rules.ts";
import { lightsOutRules } from "./lightsout/rules.ts";
import { sokobanRules } from "./sokoban/rules.ts";
import { nonogramRules } from "./nonogram/rules.ts";
import { pipesRules } from "./pipes/rules.ts";
import { quizRules } from "./quiz/rules.ts";
import { rushHourRules } from "./rushhour/rules.ts";
import { sudokuRules } from "./sudoku/rules.ts";
import { watersortRules } from "./watersort/rules.ts";

// The rules of every puzzle type, without UI: used by the publish function on the server.
// Each type registered in index.ts must be listed here too (checked by rules.test.ts).
export const rulesRegistry = createRegistry<AnyPuzzleRules>([rushHourRules, laserRules, iceRules, sokobanRules, klotskiRules, lightsOutRules, pipesRules, flowRules, watersortRules, sudokuRules, cipherRules, wordSearchRules, tentsRules, slidingRules, binairoRules, minesRules, onestrokeRules, hanoiRules, bridgesRules, loopRules, kenkenRules, kakuroRules, gatesRules, differencesRules, crosswordRules, sortingRules, robotRules, einsteinRules, shapesRules, mastermindRules, gearsRules, nonogramRules, quizRules]);
