// Weiterspielen (M36): the unfinished attempt is saved and continued.

import { RESUME_KEY, parseResume, replay, resumeAction } from "../core/resume.ts";
import type { Resume } from "../core/resume.ts";
import { formatRoute } from "../core/router.ts";
import * as session from "../core/session.ts";
import { continuedTimer, elapsedMs } from "../core/timer.ts";
import { now, patch, storage, store } from "./context.ts";
import type { AppState } from "./state.ts";

/** The attempt to save, from the current play view and route; null for test play, puzzles without key or without moves. */
function resumeEntry(state: AppState): Resume | null {
  const play = state.play;
  if (!play || play.origin === "test" || play.progressKey === null) return null;
  const { type, data } = play.session;
  const moves = session.path(play.session);
  if (moves.length === 0 || play.session.solved) return null;
  return {
    route: formatRoute(state.route),
    contentKey: play.progressKey,
    moves,
    elapsedMs: Math.round(elapsedMs(play.timer, performance.now())),
    savedAt: now(),
    type: type.id,
    title: play.title,
    typeVersion: type.minVersion?.(data) ?? type.version,
    data,
    ...(play.hinted ? { hinted: true as const } : {}),
    ...(play.theme ? { theme: play.theme } : {}),
  };
}

let resumeSaveTimer: ReturnType<typeof setTimeout> | undefined;
const RESUME_DELAY_MS = 1000;

/** After a move, undo, restart or solve: save the attempt (soon), or drop the saved one if this puzzle is done. */
export function afterAttemptChange() {
  const state = store.get();
  const play = state.play;
  if (!play || play.origin === "test" || play.progressKey === null) return;
  const action = resumeAction({ contentKey: play.progressKey, moves: session.moveCount(play.session), solved: play.session.solved }, state.resume);
  if (action === "clear") return clearResume();
  if (action === "save" && resumeSaveTimer === undefined) resumeSaveTimer = setTimeout(() => void writeResume(), RESUME_DELAY_MS);
}

/** Saves the current attempt now: when leaving the puzzle or hiding the page (the time since the last move counts too). */
export function flushResume() {
  const state = store.get();
  if (resumeSaveTimer !== undefined || (state.resume && state.play?.progressKey === state.resume.contentKey)) void writeResume();
}

async function writeResume() {
  clearTimeout(resumeSaveTimer);
  resumeSaveTimer = undefined;
  const entry = resumeEntry(store.get());
  if (!entry) return;
  patch({ resume: entry });
  await storage.then((s) => s.putMeta(RESUME_KEY, entry)).catch((error: unknown) => console.warn("resume", error));
}

export function clearResume() {
  clearTimeout(resumeSaveTimer);
  resumeSaveTimer = undefined;
  if (store.get().resume === null) return;
  patch({ resume: null });
  void storage.then((s) => s.putMeta(RESUME_KEY, null)).catch((error: unknown) => console.warn("resume", error));
}

const resumeLoaded = (async () => {
  try {
    patch({ resume: parseResume(await (await storage).getMeta(RESUME_KEY)) });
  } catch (error) {
    console.warn("resume", error);
  }
})();

/**
 * Opening the saved puzzle (same content, by any route) continues the attempt: the moves are replayed and the time
 * goes on with the next move. If the moves no longer fit, the puzzle starts fresh and the saved attempt is dropped.
 * Waits for the stored entry, so reopening a tab on the puzzle's address continues too.
 */
export async function continueAttempt() {
  await resumeLoaded;
  const { play, resume } = store.get();
  if (!play || !resume || play.origin === "test" || play.progressKey !== resume.contentKey) return;
  if (play.session.history.length > 1) return; // the player already started over before the entry was loaded
  const continued = replay(play.session.type, play.session.data, resume.moves);
  if (!continued) return clearResume();
  patch({ play: { ...play, session: continued, timer: continuedTimer(resume.elapsedMs), hinted: resume.hinted === true } });
}
