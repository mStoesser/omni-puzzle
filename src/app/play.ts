// Playing a puzzle: opening it, moves, play time (M25).

import { loadDocument } from "../core/document.ts";
import { formatRoute } from "../core/router.ts";
import type { Route } from "../core/router.ts";
import * as session from "../core/session.ts";
import type { AnyPlaySession } from "../core/session.ts";
import { decodeDocument } from "../core/share.ts";
import { progressKey, recordSolve } from "../core/storage.ts";
import { IDLE_TIMER, elapsedMs, isRunning, pauseTimer, resumeTimer, startTimer } from "../core/timer.ts";
import type { AnyPuzzleType, ImageSource, PuzzleDocument } from "../core/types.ts";
import { language } from "../i18n/t.ts";
import { examplesIn, registry, typeLoader } from "../puzzles/index.ts";
import type { ExampleInfo } from "../puzzles/index.ts";
import type { PlayLevel, PlayOrigin, PlayViewModel } from "../ui/views/play.ts";
import { fail, isCurrent, patch, storage, store } from "./context.ts";
import { rememberDailyDay } from "./daily.ts";
import { localImages } from "./images.ts";
import { setLeaderboard, submitResult } from "./leaderboard.ts";
import { scheduleRender } from "./render-queue.ts";
import { afterAttemptChange, continueAttempt } from "./resume.ts";
import { editorChanged, save } from "./saving.ts";
import { TYPE_UNAVAILABLE, linkError } from "./share.ts";
import type { AppState } from "./state.ts";
import { earnedBadges, playedKind, rememberAccountDay } from "./stats.ts";
import { offerTutorial } from "./tutorial.ts";
import { loadTypesOf } from "./type-loading.ts";
import { rememberPlayedType } from "./type-prefs.ts";

export async function openPlay(route: Route & { name: "play" }) {
  patch({ pending: true });
  if (exampleById(route.id)) {
    try {
      const doc = await exampleDoc(route.id);
      if (isCurrent(route)) await startPlay(route, doc, "example");
    } catch (error) {
      console.warn(error);
      fail(route, TYPE_UNAVAILABLE);
    }
    return;
  }
  const record = await (await storage).getPuzzle(route.id);
  if (!isCurrent(route)) return;
  if (!record) return fail(route, { text: "puzzleNotFound" });
  await startPlay(route, record.doc, "own", { localId: record.id });
}

export async function openShared(route: Route & { name: "shared" }) {
  patch({ pending: true });
  try {
    const doc = await decodeDocument(route.code);
    if (isCurrent(route)) await startPlay(route, doc, "shared");
  } catch (error) {
    console.warn(error);
    fail(route, linkError(error));
  }
}

/** An example by id, with its title in the app's language; also one written in another language. */
function exampleById(id: string): ExampleInfo | undefined {
  return examplesIn(language(), "all").find((e) => e.id === id);
}

/** The puzzle of an example, null if there is none with this id; rejects if its type cannot be loaded. */
export async function exampleDoc(id: string): Promise<PuzzleDocument | null> {
  const info = exampleById(id);
  const example = info && (await typeLoader.load(info.type))?.examples.find((e) => e.id === id);
  return example ? { ...example.doc, meta: { ...example.doc.meta, title: info.title } } : null;
}

/** The examples of the same type and in the same language as `current`, in their order. */
function sameKindExamples(current: ExampleInfo): ExampleInfo[] {
  const lang = current.lang ?? language();
  return examplesIn(language(), "all").filter((e) => e.type === current.type && (!e.lang || e.lang === lang));
}

/** All examples of the same type with their progress, for the level list beside the board. */
export function exampleLevels(state: AppState, id: string): PlayLevel[] {
  const current = exampleById(id);
  if (!current) return [];
  return sameKindExamples(current)
    .map((e) => ({
      href: formatRoute({ name: "play", id: e.id }),
      title: e.title,
      current: e.id === id,
      solved: state.progress.get(e.key)?.solved === true,
      minMoves: e.minMoves ?? null,
    }));
}

/** Level position and the following example of the same type. */
function exampleNeighbours(route: Route): Pick<PlayViewModel, "level" | "next"> {
  if (route.name !== "play") return {};
  const current = exampleById(route.id);
  if (!current) return {};
  const own = sameKindExamples(current);
  const index = own.indexOf(current);
  const next = own[index + 1];
  return {
    level: { index: index + 1, total: own.length },
    ...(next ? { next: { href: formatRoute({ name: "play", id: next.id }), title: next.title } } : {}),
  };
}

/** Loads the puzzle's type and opens it; false if that failed or the player left meanwhile. */
export async function startPlay(
  route: Route,
  raw: unknown,
  origin: PlayOrigin,
  extra: Pick<PlayViewModel, "localId" | "published" | "backHref" | "daily"> & { title?: string; images?: ImageSource } = {},
): Promise<boolean> {
  await loadTypesOf([raw]);
  if (!isCurrent(route)) return false;
  let loaded: { type: AnyPuzzleType; doc: PuzzleDocument };
  try {
    loaded = loadDocument(raw, registry);
  } catch (error) {
    console.warn(error);
    const info = linkError(error);
    if (origin === "own" && !info.reload) {
      fail(route, { text: "notPlayable", action: { href: `#/edit/${extra.localId}`, label: "edit" } });
    } else {
      fail(route, info);
    }
    return false;
  }
  const { type, doc } = loaded;
  const play: PlayViewModel = {
    title: extra.title ?? doc.meta.title,
    session: session.createSession(type, doc.data),
    showSolved: false,
    presentation: "standard",
    origin,
    progressKey: progressKey(doc),
    ...(doc.meta.lang ? { lang: doc.meta.lang } : {}),
    ...(doc.meta.theme ? { theme: doc.meta.theme } : {}),
    ...(doc.meta.description ? { description: doc.meta.description } : {}),
    ...(doc.meta.result ? { result: doc.meta.result } : {}),
    images: extra.images ?? localImages,
    minMoves: doc.meta.minMoves ?? null,
    timer: IDLE_TIMER,
    // Own puzzles like in the editor: only once the creator solved them. Hidden ones are not in the gallery.
    shareable: origin === "own" ? doc.meta.verified === true : extra.published?.hidden !== true,
  };
  if (origin === "example") Object.assign(play, exampleNeighbours(route));
  if (extra.localId !== undefined) play.localId = extra.localId;
  if (extra.published !== undefined) play.published = extra.published;
  if (extra.backHref !== undefined) play.backHref = extra.backHref;
  if (extra.daily !== undefined) play.daily = extra.daily;
  patch({ pending: false, play });
  void continueAttempt().then(offerTutorial);
  return true;
}

/** `restart`: a new attempt, so the time starts again with the next move. `hinted` (M53): the move is a hint. */
export function updateSession(change: (s: AnyPlaySession) => AnyPlaySession, options: { restart?: boolean; hinted?: boolean } = {}) {
  const state = store.get();
  if (!state.play) return;
  const prev = state.play.session;
  const next = change(prev);
  if (next === prev) return;

  if (state.play.origin !== "test") rememberPlayedType(next.type.id);

  const justSolved = next.solved && !prev.solved;
  // The dialog appears when the puzzle becomes solved and stays until dismissed or unsolved.
  const showSolved = next.solved && (state.play.showSolved || !prev.solved);
  const hinted = !options.restart && (options.hinted || state.play.hinted === true);
  const play = { ...state.play, session: next, showSolved, hinted, hint: null, timer: nextTimer(state.play.timer, prev, next, options.restart === true) };
  ensureTicking(play.timer);

  if (justSolved && play.origin === "test" && state.editor) {
    patch({ play, editor: { ...state.editor, verifiedData: next.data } });
    editorChanged();
    return;
  }
  if (justSolved && play.progressKey !== null) {
    const timeMs = solveTime(play.timer);
    const day = play.daily?.day ?? null;
    const record = recordSolve(state.progress.get(play.progressKey), play.progressKey, session.moveCount(next), timeMs, playedKind(play));
    const progress = new Map(state.progress).set(record.key, record);
    patch({ play: { ...play, badges: earnedBadges(state, progress, hinted && state.account.user ? null : day) }, progress });
    void save(async (s) => s.putProgress(record));
    if (day !== null) rememberDailyDay(day);
    if (day !== null && !hinted) rememberAccountDay(day); // with a hint, the account does not count it
    if (play.published?.leaderboard && hinted) setLeaderboard({ submit: { status: "hinted" } }, play.published.id);
    else if (play.published?.leaderboard) void submitResult(play.published.id, session.path(next), timeMs, play.daily?.day);
    afterAttemptChange();
    return;
  }
  patch({ play });
  afterAttemptChange();
}

/** Runs from the first move until solved; restarting starts a new attempt, undoing a solution continues it. */
function nextTimer(timer: PlayViewModel["timer"], prev: AnyPlaySession, next: AnyPlaySession, restart: boolean) {
  const at = performance.now();
  if (restart) return IDLE_TIMER;
  if (next.solved) return pauseTimer(startTimer(timer, at), at);
  if (prev.solved) return resumeTimer(timer, at);
  // A continued attempt (M36) is started but paused until its next move.
  return document.visibilityState === "hidden" ? timer : resumeTimer(startTimer(timer, at), at);
}

/** Whole milliseconds, at least 1 (a one-move puzzle can be solved within the same millisecond). */
function solveTime(timer: PlayViewModel["timer"]) {
  return Math.max(1, Math.round(elapsedMs(timer, performance.now())));
}

// While the time runs, the page renders once a second, so the "time" tile counts up (not when it is hidden, M34).
let tick: ReturnType<typeof setInterval> | undefined;

function ensureTicking(timer: PlayViewModel["timer"]) {
  if (isRunning(timer) && tick === undefined) {
    tick = setInterval(() => {
      const play = store.get().play;
      if (!play || !isRunning(play.timer)) {
        clearInterval(tick);
        tick = undefined;
        return;
      }
      if (store.get().showTimer) scheduleRender();
    }, 1000);
  }
}

/** The time pauses while the page is hidden (other tab, app in the background, screen off). */
export function onVisibility() {
  store.set((state) => {
    if (!state.play || state.tutorial) return state; // M85: paused behind the tutorial
    const at = performance.now();
    const timer =
      document.visibilityState === "hidden" ? pauseTimer(state.play.timer, at) : state.play.session.solved ? state.play.timer : resumeTimer(state.play.timer, at);
    return timer === state.play.timer ? state : { ...state, play: { ...state.play, timer } };
  });
  const play = store.get().play;
  if (play) ensureTicking(play.timer);
}
