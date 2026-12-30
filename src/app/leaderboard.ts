// Leaderboards (M25): showing them, sending results, the queue for results solved offline.

import { apiErrorText } from "../core/api.ts";
import * as dailies from "../core/daily.ts";
import * as scores from "../core/scores.ts";
import type { LeaderboardModel, LeaderboardViewer } from "../ui/components/leaderboard.ts";
import type { PublishedInfo } from "../ui/views/play.ts";
import { api, browserStore, store } from "./context.ts";
import { setPublished } from "./published.ts";
import type { AppState } from "./state.ts";

export function setLeaderboard(change: Partial<LeaderboardModel>, puzzleId: string) {
  store.set((state) => {
    const published = state.play?.published;
    if (!state.play || published?.id !== puzzleId || !published.leaderboard) return state;
    return { ...state, play: { ...state.play, published: { ...published, leaderboard: { ...published.leaderboard, ...change } } } };
  });
}

/** After a published puzzle was opened: a leaderboard if its type has one; the day's one for the puzzle of the day. */
export function openLeaderboard() {
  const play = store.get().play;
  const ranking = play?.session.type.ranking;
  if (!play?.published || !ranking) return;
  const leaderboard: LeaderboardModel = {
    ranking,
    day: play.daily?.day ?? null,
    board: null,
    error: null,
    submit: { status: "idle" },
    confirmClear: null,
    busy: false,
  };
  setPublished({ leaderboard }, play.published.id);
  void loadLeaderboard(play.published.id);
}

/** (Re)loads the leaderboard shown for the open puzzle. */
export async function loadLeaderboard(puzzleId: string) {
  const published = store.get().play?.published;
  if (!api || published?.id !== puzzleId || !published.leaderboard) return;
  const { day } = published.leaderboard;
  try {
    const board = day ? await dailies.fetchDailyLeaderboard(api, day) : await scores.fetchLeaderboard(api, puzzleId);
    setLeaderboard({ board, error: null }, puzzleId);
  } catch (error) {
    console.warn("leaderboard", error);
    setLeaderboard({ error: apiErrorText(error) }, puzzleId);
  }
}

export function leaderboardViewer(published: PublishedInfo, state: AppState): LeaderboardViewer {
  const { user, profile } = state.account;
  if (!user) return "signed-out";
  if (published.authorId === user.id) return "own";
  return profile?.isModerator ? "moderator" : "player";
}

/**
 * Sends a solution of the open puzzle; offline it waits in the queue. Signed out and own puzzles only get a hint;
 * the author's solution of the puzzle of the day is still sent, for the streak.
 */
export async function submitResult(puzzleId: string, moves: unknown[], timeMs: number, daily: string | undefined) {
  const state = store.get();
  const published = state.play?.published;
  const user = state.account.user;
  if (!api || !published || !user || (published.authorId === user.id && !daily)) return;
  const request: scores.ScoreRequest = { puzzle: puzzleId, moves, timeMs };
  if (daily) request.daily = daily;
  setLeaderboard({ submit: { status: "sending" } }, puzzleId);
  try {
    const result = await scores.submitScore(api, request);
    setLeaderboard({ submit: submitDone(result) }, puzzleId);
    await loadLeaderboard(puzzleId);
  } catch (error) {
    console.warn("submit score", error);
    if (scores.isRetryable(error)) {
      writeQueue(scores.enqueue(readQueue(), { ...request, userId: user.id }));
      setLeaderboard({ submit: { status: "queued" } }, puzzleId);
    } else {
      setLeaderboard({ submit: { status: "error", text: scores.scoreErrorText(error) } }, puzzleId);
    }
  }
}

// Results solved offline wait in localStorage and are sent on start, when the connection returns and after signing in.
const SCORE_QUEUE_KEY = "raetsel-score-queue";

function readQueue() {
  return scores.parseQueue(browserStore.get(SCORE_QUEUE_KEY));
}

function writeQueue(queue: scores.PendingScore[]) {
  if (queue.length === 0) browserStore.remove(SCORE_QUEUE_KEY);
  else browserStore.set(SCORE_QUEUE_KEY, JSON.stringify(queue));
}

function submitDone(result: scores.ScoreResult): LeaderboardModel["submit"] {
  return result.daily ? { status: "done", improved: result.improved, daily: result.daily } : { status: "done", improved: result.improved };
}

let flushing = false;

export async function flushScoreQueue() {
  const user = store.get().account.user;
  if (!api || !user || flushing) return;
  flushing = true;
  try {
    for (const item of readQueue().filter((q) => q.userId === user.id)) {
      let result: scores.ScoreResult = { improved: false };
      try {
        const { userId: _, ...request } = item;
        result = await scores.submitScore(api, request);
      } catch (error) {
        if (scores.isRetryable(error)) return; // still offline: try again later
        console.warn("queued score refused", error); // dropped, like a refused direct submission
      }
      const sent = JSON.stringify(item);
      writeQueue(readQueue().filter((q) => JSON.stringify(q) !== sent));
      const published = store.get().play?.published;
      if (published?.id === item.puzzle && published.leaderboard) {
        if (published.leaderboard.submit.status === "queued") setLeaderboard({ submit: submitDone(result) }, item.puzzle);
        void loadLeaderboard(item.puzzle);
      }
    }
  } finally {
    flushing = false;
  }
}

export const leaderboardActions = {
  askClear: (userId: string | null) => {
    const id = store.get().play?.published?.id;
    if (id) setLeaderboard({ confirmClear: userId }, id);
  },
  clear: async (userId: string) => {
    const id = store.get().play?.published?.id;
    if (!api || !id) return;
    setLeaderboard({ busy: true }, id);
    try {
      await scores.clearScores(api, userId);
      setLeaderboard({ busy: false, confirmClear: null }, id);
      await loadLeaderboard(id);
    } catch (error) {
      console.warn("clear scores", error);
      setLeaderboard({ busy: false, confirmClear: null, error: apiErrorText(error) }, id);
    }
  },
};
