// Tutorials (M85): a type explains itself when it is played for the first time on this device, and on request.

import { moveFeedback } from "../core/feedback.ts";
import { pauseTimer } from "../core/timer.ts";
import { restartTutorial, showTutorialMove, startTutorial, tutorialMove, undoTutorial } from "../core/tutorial.ts";
import type { TutorialRun } from "../core/tutorial.ts";
import { language } from "../i18n/t.ts";
import { examples } from "../puzzles/index.ts";
import { giveFeedback } from "../ui/feedback.ts";
import { patch, store } from "./context.ts";
import { progressLoaded } from "./progress.ts";
import { rememberLearnedType } from "./type-prefs.ts";

/** In place of the open puzzle, which waits behind it with its moves and its time. */
export function openTutorial() {
  const { play } = store.get();
  if (!play || play.origin === "test") return;
  const { type } = play.session;
  patch({ tutorial: startTutorial(type, language()), play: { ...play, timer: pauseTimer(play.timer, performance.now()) } });
  rememberLearnedType(type.id);
}

/** Whether this device has seen the type: its tutorial, a move in it, or (before M84) a solved example. */
function isLearned(id: string): boolean {
  const { typePrefs, progress, exampleKeys } = store.get();
  return typePrefs.learned.includes(id) || examples.some((e) => e.doc.type === id && progress.get(exampleKeys.get(e.id) ?? "")?.solved === true);
}

/** After a puzzle was opened. Not in full screen or escape mode: those links are made to show nothing but the puzzle. */
export async function offerTutorial() {
  const before = store.get().play;
  if (!before || before.origin === "test" || store.get().mode !== null) return;
  await progressLoaded;
  const { play, tutorial, mode } = store.get();
  if (!play || tutorial || mode !== null || play.session !== before.session) return; // left, or already playing
  if (play.session.history.length === 1 && !isLearned(play.session.type.id)) openTutorial();
}

function update(change: (run: TutorialRun) => TutorialRun) {
  const { tutorial, feedback } = store.get();
  if (!tutorial) return;
  const next = change(tutorial);
  patch({ tutorial: next });
  return feedback ? { before: tutorial.session, after: next.session } : undefined;
}

export const tutorialActions = {
  dispatch: (move: unknown) => {
    const sessions = update((run) => tutorialMove(run, move));
    const kind = sessions && moveFeedback(sessions.before, sessions.after);
    if (kind) giveFeedback(kind);
  },
  show: () => void update(showTutorialMove),
  undo: () => void update(undoTutorial),
  restart: () => void update(restartTutorial),
  close: () => patch({ tutorial: null }),
};
