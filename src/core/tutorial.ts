import type { MessageKey } from "../i18n/t.ts";
import { createSession, currentState, dispatch, restart, undo } from "./session.ts";
import type { AnyPlaySession } from "./session.ts";
import type { AnyPuzzleType, PuzzleLang } from "./types.ts";

// How a puzzle type is played (M85): a tiny puzzle, played for real, with a text per step. Pure.

/** `moves`: after that many moves the next step follows; the last step has none, it ends with the solution. */
export type TutorialStep = { text: MessageKey; moves?: number };

export type Tutorial<D, M> = {
  data: D;
  steps: readonly TutorialStep[];
  /** The solution, only for types without a solver. */
  solution?: readonly M[];
};

export type TutorialRun = {
  readonly tutorial: Tutorial<unknown, unknown>;
  readonly session: AnyPlaySession;
  readonly step: number;
  readonly made: number; // moves made in this step, also those taken back
};

/** The boards are tiny, so the solver runs at once, without the worker. */
const MAX_NODES = 20_000;

export function startTutorial(type: AnyPuzzleType, lang: PuzzleLang): TutorialRun {
  const tutorial = type.tutorial(lang);
  return { tutorial, session: createSession(type, tutorial.data), step: 0, made: 0 };
}

/** The same run if the move is invalid. Solving ends the explanation, whatever the step. */
export function tutorialMove(run: TutorialRun, move: unknown): TutorialRun {
  const session = dispatch(run.session, move);
  if (session === run.session) return run;
  const last = run.tutorial.steps.length - 1;
  if (session.solved) return { ...run, session, step: last, made: run.made + 1 };
  const needed = run.tutorial.steps[run.step]?.moves;
  const made = run.made + 1;
  return needed !== undefined && made >= needed && run.step < last ? { ...run, session, step: run.step + 1, made: 0 } : { ...run, session, made };
}

export const undoTutorial = (run: TutorialRun): TutorialRun => ({ ...run, session: undo(run.session) });
export const restartTutorial = (run: TutorialRun): TutorialRun => ({ ...run, session: restart(run.session) });

/** "Show me": makes the next move of a solution; from a dead end it starts over. */
export function showTutorialMove(run: TutorialRun): TutorialRun {
  const { session, tutorial } = run;
  if (session.solved) return run;
  const { type, data } = session;
  if (type.solve) {
    const result = type.solve(data, { maxNodes: MAX_NODES }, currentState(session));
    if (result.status === "solved" && result.moves.length > 0) {
      const next = tutorialMove(run, result.moves[0]);
      if (next !== run) return next;
    }
  } else {
    for (const move of tutorial.solution ?? []) {
      const next = tutorialMove(run, move);
      if (next !== run) return next;
    }
  }
  return restartTutorial(run);
}
