// What the play view can do.

import { moveFeedback } from "../core/feedback.ts";
import { formatAddress, formatRoute, takesMode } from "../core/router.ts";
import * as session from "../core/session.ts";
import { newPuzzleId } from "../core/storage.ts";
import type { PuzzleRecord } from "../core/storage.ts";
import { language } from "../i18n/t.ts";
import { giveFeedback } from "../ui/feedback.ts";
import { hideBrowserBars, showBrowserBars } from "../ui/fullscreen.ts";
import type { PlayViewModel } from "../ui/views/play.ts";
import { now, patch, store } from "./context.ts";
import { askHint } from "./hint.ts";
import { fullScreen } from "./full-screen.ts";
import { downloadImages } from "./images.ts";
import { leaderboardActions } from "./leaderboard.ts";
import { updateSession } from "./play.ts";
import { openReport, rate, reportActions, toggleLike } from "./published.ts";
import { save } from "./saving.ts";
import { openPlayShare } from "./share.ts";
import { openTutorial } from "./tutorial.ts";

export const playActions = {
  dispatch: (move: unknown) => {
    const before = store.get().play?.session;
    updateSession((s) => session.dispatch(s, move));
    const after = store.get().play?.session;
    if (!before || !after || !store.get().feedback) return;
    const kind = moveFeedback(before, after);
    if (kind) giveFeedback(kind);
  },
  hint: () => void askHint(),
  undo: () => updateSession(session.undo),
  redo: () => updateSession(session.redo),
  restart: () => updateSession(session.restart, { restart: true }),
  dismissSolved: () =>
    store.set((state) =>
      state.play?.showSolved ? { ...state, play: { ...state.play, showSolved: false } } : state,
    ),
  backToEditor: () => patch({ play: null }),
  toggleLike,
  rate,
  openReport,
  openShortcuts: () => patch({ shortcuts: true }),
  openShare: () => void openPlayShare(),
  openTutorial,
  // M41: full screen gets its own history entry, so the back gesture leaves it instead of the puzzle.
  enterFull: () => {
    const { route, play, mode } = store.get();
    if (!play || play.origin === "test" || !takesMode(route) || mode !== null) return;
    fullScreen.pushed = true;
    location.hash = formatAddress(route, "full");
    hideBrowserBars(); // still in the tap or key press: the browser allows it only there
  },
  exitFull: () => {
    const { route, mode } = store.get();
    if (mode !== "full" || fullScreen.leaving) return;
    fullScreen.leaving = true;
    showBrowserBars();
    if (fullScreen.pushed) history.back();
    else location.replace(formatAddress(route, null)); // opened by a link: the same puzzle, normal view
  },
  hideBrowserBars: () => {
    hideBrowserBars();
  },
  report: reportActions,
  leaderboard: leaderboardActions,
  // Remixing: the copy is a new, unverified draft of the creator.
  copyToLibrary: async () => {
    const play = store.get().play;
    if (!play) return;
    const { type, data } = play.session;
    if (play.published) await downloadImages(play.published.id, type.imageKeys?.(data) ?? []);
    const record: PuzzleRecord = {
      id: newPuzzleId(),
      doc: { format: 1, type: type.id, typeVersion: type.version, meta: { title: play.title, createdAt: now(), lang: play.lang ?? language(), ...(play.theme ? { theme: play.theme } : {}), ...remixDescription(play) }, data },
      updatedAt: now(),
    };
    if (await save((s) => s.putPuzzle(record))) location.hash = formatRoute({ name: "edit", id: record.id });
  },
};

/** A remix keeps the description (M34): a published puzzle has it in its own column, others in meta. */
function remixDescription(play: PlayViewModel): { description?: string } {
  const description = (play.published?.description || play.description || "").trim();
  return description ? { description } : {};
}
