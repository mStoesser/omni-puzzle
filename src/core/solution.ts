import { canRedo, createSession, dispatch, redo, restart, undo } from "./session.ts";
import type { AnyPlaySession } from "./session.ts";
import type { AnyPuzzleType } from "./types.ts";

/**
 * M52: the solver's solution shown step by step in the editor. A play session with all moves made, moved through its
 * history; it is never the creator's own attempt, so it verifies nothing.
 */
export type Solution = { readonly session: AnyPlaySession; readonly playing: boolean };

export type SolutionStep = "first" | "back" | "forward";

/** At the start, playing; null if the moves do not solve the puzzle (then there is nothing to show). */
export function createSolution(type: AnyPuzzleType, data: unknown, moves: readonly unknown[]): Solution | null {
  let session = createSession(type, data);
  for (const move of moves) {
    const next = dispatch(session, move);
    if (next === session) return null;
    session = next;
  }
  if (!session.solved || moves.length === 0) return null;
  return { session: toStart(session), playing: true };
}

/** A step by hand; it pauses. */
export function stepSolution(solution: Solution, step: SolutionStep): Solution {
  const { session } = solution;
  return { session: step === "first" ? toStart(session) : step === "back" ? undo(session) : redo(session), playing: false };
}

/** Play or pause; playing at the end starts over. */
export function togglePlaying({ session, playing }: Solution): Solution {
  if (playing) return { session, playing: false };
  return { session: canRedo(session) ? session : toStart(session), playing: true };
}

/** The next move while playing; stops with the last one. */
export function tickSolution(solution: Solution): Solution {
  if (!solution.playing) return solution;
  const session = redo(solution.session);
  return { session, playing: canRedo(session) };
}

/** Back to the start, keeping the moves (restart would drop them). */
function toStart(session: AnyPlaySession): AnyPlaySession {
  const start = restart(session);
  return { ...start, history: session.history, moves: session.moves };
}
