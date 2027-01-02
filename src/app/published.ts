// The open published puzzle: loading, play counter, likes, ratings, reports.

import { ApiError, apiErrorText } from "../core/api.ts";
import type { Api } from "../core/api.ts";
import { DEFAULT_FILTER } from "../core/gallery.ts";
import { reportPuzzle } from "../core/moderation.ts";
import type { ReportReason } from "../core/moderation.ts";
import { fetchPublished, registerPlay } from "../core/published.ts";
import type { PublishedPuzzle } from "../core/published.ts";
import { applyRating, fetchMyReaction, setLike, setRating } from "../core/reactions.ts";
import { formatRoute } from "../core/router.ts";
import type { Route } from "../core/router.ts";
import type { PublishedInfo } from "../ui/views/play.ts";
import { backToList } from "./authors.ts";
import { api, browserStore, fail, isCurrent, patch, store } from "./context.ts";
import { publishedImages } from "./images.ts";
import { openLeaderboard } from "./leaderboard.ts";
import { startPlay } from "./play.ts";

export async function openPublished(route: Route & { name: "published" }) {
  if (!api) return fail(route, { text: "publishedUnavailable" });
  patch({ pending: true });
  try {
    const puzzle = await fetchPublished(api, route.id);
    if (!isCurrent(route)) return;
    if (!puzzle) return fail(route, { text: "publishedNotFound" });
    const published = publishedInfoOf(puzzle);
    // Back to the author page or the gallery with the filter the player came from.
    const gallery = store.get().gallery;
    const backHref = backToList(formatRoute({ name: "gallery", filter: gallery?.filter ?? DEFAULT_FILTER }));
    const images = publishedImages(puzzle.id);
    if (await startPlay(route, puzzle.doc, "published", { title: puzzle.title, published, backHref, images })) {
      countPlayOnce(puzzle.id);
      void loadReaction();
      openLeaderboard();
    }
  } catch (error) {
    console.warn(error);
    fail(route, { text: apiErrorText(error) });
  }
}

export function publishedInfoOf(puzzle: PublishedPuzzle): PublishedInfo {
  return {
    id: puzzle.id,
    author: puzzle.author,
    authorId: puzzle.authorId,
    description: puzzle.description,
    hidden: puzzle.hidden,
    level: puzzle.level,
    likeCount: puzzle.likeCount,
    ratingSum: puzzle.ratingSum,
    ratingCount: puzzle.ratingCount,
    me: null,
    busy: false,
    report: null,
    leaderboard: null,
  };
}

export function setPublished(change: Partial<PublishedInfo>, id: string) {
  store.set((state) => {
    const published = state.play?.published;
    if (!state.play || published?.id !== id) return state; // the player moved on
    return { ...state, play: { ...state.play, published: { ...published, ...change } } };
  });
}

/** Loads the own like and rating of the open puzzle, if signed in. */
export async function loadReaction() {
  const { play, account } = store.get();
  const published = play?.published;
  if (!api || !published || !account.user) return;
  try {
    setPublished({ me: await fetchMyReaction(api, account.user.id, published.id) }, published.id);
  } catch (error) {
    console.warn("reactions", error);
  }
}

export function reactionAccess(published: PublishedInfo, user: { id: string } | null): NonNullable<PublishedInfo["access"]> {
  if (published.hidden) return "hidden";
  if (!user) return "signed-out";
  if (published.authorId === user.id) return "own";
  return published.me === null ? "loading" : "yes";
}

/** Runs a like or rating change optimistically; reverts and shows a notice if the server refuses. */
async function react(change: (p: PublishedInfo) => Partial<PublishedInfo>, send: (p: PublishedInfo, userId: string) => Promise<void>) {
  const { play, account } = store.get();
  const published = play?.published;
  if (!api || !published || !account.user || published.busy || reactionAccess(published, account.user) !== "yes") return;
  setPublished({ ...change(published), busy: true }, published.id);
  try {
    await send(published, account.user.id);
    setPublished({ busy: false }, published.id);
  } catch (error) {
    console.warn("reactions", error);
    setPublished({ ...published, busy: false }, published.id);
    patch({ notice: apiErrorText(error) });
  }
}

export function toggleLike() {
  void react(
    (p) => ({ me: { ...p.me!, liked: !p.me!.liked }, likeCount: p.likeCount + (p.me!.liked ? -1 : 1) }),
    (p, userId) => setLike(api!, userId, p.id, !p.me!.liked),
  );
}

export function rate(value: number) {
  void react(
    (p) => ({ me: { ...p.me!, rating: value }, ...applyRating(p, p.me!.rating, value) }),
    (p, userId) => (p.me!.rating === value ? Promise.resolve() : setRating(api!, userId, p.id, value, p.me!.rating !== null)),
  );
}

export function openReport() {
  const published = store.get().play?.published;
  if (published && !published.me?.reported) setPublished({ report: { state: "form", error: null } }, published.id);
}

async function sendReport(reason: ReportReason, comment: string) {
  const { play, account } = store.get();
  const published = play?.published;
  if (!api || !published?.report || !published.me || !account.user || published.report.state !== "form") return;
  setPublished({ report: { state: "busy", error: null } }, published.id);
  try {
    await reportPuzzle(api, account.user.id, published.id, reason, comment);
    setPublished({ report: { state: "done", error: null }, me: { ...published.me, reported: true } }, published.id);
  } catch (error) {
    console.warn("report", error);
    const already = error instanceof ApiError && error.kind === "conflict";
    setPublished({ report: { state: "form", error: already ? "reportAlready" : apiErrorText(error) } }, published.id);
  }
}

export const reportActions = {
  send: (reason: ReportReason, comment: string) => void sendReport(reason, comment),
  close: () => {
    const published = store.get().play?.published;
    if (published) setPublished({ report: null }, published.id);
  },
};

// Plays are counted once per device and puzzle; the ids are remembered in localStorage.
const PLAYS_KEY = "raetsel-plays";
const MAX_REMEMBERED_PLAYS = 500;

/** Puzzle and chain ids share the list; uuids do not collide. */
export function countPlayOnce(id: string, register: (api: Api, id: string) => Promise<void> = registerPlay) {
  let ids: unknown;
  try {
    ids = JSON.parse(browserStore.get(PLAYS_KEY) ?? "[]");
  } catch {
    ids = [];
  }
  const played = Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string") : [];
  if (played.includes(id)) return;
  browserStore.set(PLAYS_KEY, JSON.stringify([...played, id].slice(-MAX_REMEMBERED_PLAYS)));
  register(api!, id).catch((error: unknown) => console.warn("play counter", error));
}
