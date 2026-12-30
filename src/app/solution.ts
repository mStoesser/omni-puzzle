// The solver's solution, played in the editor (M52).

import { currentData } from "../core/editor-session.ts";
import { createSolution, stepSolution, tickSolution, togglePlaying } from "../core/solution.ts";
import type { Solution, SolutionStep } from "../core/solution.ts";
import { patch, store } from "./context.ts";
import { cachedSolve } from "./editor.ts";

const STEP_MS = 700;
let timer: ReturnType<typeof setInterval> | undefined;

export function openSolution() {
  const editor = store.get().editor;
  if (!editor) return;
  const data = currentData(editor.session);
  const solve = cachedSolve(data);
  if (solve?.status !== "solved") return;
  show(createSolution(editor.type, data, solve.moves));
}

/** Sets the solution shown; the clock runs only while it plays (each step or button starts a full interval). */
function show(solution: Solution | null) {
  patch({ solution });
  clearInterval(timer);
  if (!solution?.playing) return;
  timer = setInterval(() => {
    const current = store.get().solution;
    const next = current && tickSolution(current);
    if (next !== current) patch({ solution: next });
    if (!next?.playing) clearInterval(timer);
  }, STEP_MS);
}

function change(update: (solution: Solution) => Solution) {
  const { solution } = store.get();
  if (solution) show(update(solution));
}

export const solutionActions = {
  step: (step: SolutionStep) => change((s) => stepSolution(s, step)),
  toggle: () => change(togglePlaying),
  close: () => show(null),
};
