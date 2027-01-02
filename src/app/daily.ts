// The puzzle of the day (M26).

import { apiErrorText } from "../core/api.ts";
import * as dailies from "../core/daily.ts";
import type { Daily } from "../core/daily.ts";
import { fetchCardPreview } from "../core/preview.ts";
import { fetchPublished } from "../core/published.ts";
import type { Route } from "../core/router.ts";
import type { HomeDaily } from "../ui/views/home.ts";
import { DAILY_DAYS_KEY, api, browserStore, fail, isCurrent, patch, store } from "./context.ts";
import { publishedImages } from "./images.ts";
import { openLeaderboard } from "./leaderboard.ts";
import { startPlay } from "./play.ts";
import { countPlayOnce, loadReaction, publishedInfoOf } from "./published.ts";
import type { AppState } from "./state.ts";
import { loadAccountDays } from "./stats.ts";

/** Loads today's puzzle for the home card; a loaded one stays visible while reloading. */
export async function loadDaily(): Promise<Daily | null> {
  if (!api) return null;
  try {
    const daily = await dailies.fetchDaily(api);
    patch({ daily });
    if (daily.puzzle) void loadDailyPreview(daily.puzzle.id);
    return daily;
  } catch (error) {
    console.warn("daily", error);
    if (typeof store.get().daily === "string") patch({ daily: "failed" });
    return null;
  }
}

/** Theme and preview for the home card; not awaited, the card shows the type symbol until then. */
async function loadDailyPreview(id: string) {
  if (!api || store.get().dailyPreview?.id === id) return;
  try {
    const preview = await fetchCardPreview(api, id);
    patch({ dailyPreview: { id, preview } });
  } catch (error) {
    console.warn("daily preview", error); // only a picture: try again with the next load
  }
}

/** #/daily plays today's puzzle in place, with the leaderboard of the day. */
export async function openDaily(route: Route & { name: "daily" }) {
  if (!api) return fail(route, { text: "publishedUnavailable" });
  patch({ pending: true });
  void loadAccountDays(); // for the streak badge
  try {
    const daily = await loadDaily();
    if (!isCurrent(route)) return;
    if (!daily) return fail(route, { text: "dailyFailed" });
    const puzzle = daily.puzzle ? await fetchPublished(api, daily.puzzle.id) : null;
    if (!isCurrent(route)) return;
    if (!puzzle || puzzle.hidden) return fail(route, { text: "dailyNone", action: { href: "#/gallery", label: "gallery" } });
    const extra = { title: puzzle.title, published: publishedInfoOf(puzzle), images: publishedImages(puzzle.id), daily: { day: daily.day } };
    if (await startPlay(route, puzzle.doc, "published", extra)) {
      countPlayOnce(puzzle.id);
      void loadReaction();
      openLeaderboard();
    }
  } catch (error) {
    console.warn("daily", error);
    fail(route, { text: apiErrorText(error) });
  }
}

/** Remembers a solved day on this device (the streak when signed out, and until the server knows). */
export function rememberDailyDay(day: string) {
  const days = dailies.addLocalDay(store.get().dailyDays, day);
  if (days === store.get().dailyDays) return;
  patch({ dailyDays: days });
  browserStore.set(DAILY_DAYS_KEY, JSON.stringify(days));
}

/** Streak and solved state of today, combining the server and this device. */
export function dailyNow(state: AppState) {
  return typeof state.daily === "string" ? null : { day: state.daily.day, ...dailies.dailyStatus(state.daily, state.dailyDays) };
}

export function homeDaily(state: AppState): HomeDaily | null {
  if (!api || state.daily === "failed") return null;
  if (state.daily === "loading") return { status: "loading" };
  const now = dailyNow(state)!;
  const { puzzle } = state.daily;
  if (!puzzle) return { status: "none" };
  const preview = state.dailyPreview?.id === puzzle.id ? state.dailyPreview.preview : null;
  return { status: "ready", puzzle, solved: now.solved, streak: now.streak, preview };
}
