// Statistics and badges (M88): what the numbers are made of, and finding out the type of old and synced progress.

import { fetchDailyDays } from "../core/daily.ts";
import { levelFromMoves } from "../core/difficulty.ts";
import type { Level } from "../core/difficulty.ts";
import { loadDocument } from "../core/document.ts";
import { fetchKinds } from "../core/published.ts";
import { newBadges, playerStats } from "../core/stats.ts";
import type { Badge, PlayerStats } from "../core/stats.ts";
import { progressKey } from "../core/storage.ts";
import type { ProgressRecord, PuzzleKind } from "../core/storage.ts";
import { withKind } from "../core/sync.ts";
import { language } from "../i18n/t.ts";
import { examplesIn, registry } from "../puzzles/index.ts";
import type { PlayViewModel } from "../ui/views/play.ts";
import type { StatsViewModel } from "../ui/views/stats.ts";
import { api, patch, storage, store } from "./context.ts";
import { dailyNow, loadDaily } from "./daily.ts";
import { progressLoaded } from "./progress.ts";
import type { AppState } from "./state.ts";
import { loadTypesOf } from "./type-loading.ts";

let exampleKinds: ReadonlyMap<string, PuzzleKind> | undefined;

/** Built-in puzzles are in the example index, so their type is always known. */
function exampleKind(key: string): PuzzleKind | undefined {
  exampleKinds ??= new Map(examplesIn(language(), "all").map(({ key, type, level }) => [key, { type, ...(level !== undefined ? { level } : {}) }]));
  return exampleKinds.get(key);
}

const kindOf = (record: ProgressRecord): PuzzleKind => exampleKind(record.key) ?? record;

/** What is stored with the result of a solved puzzle: its type, and the level if somebody measured it. */
export function playedKind(play: PlayViewModel): PuzzleKind {
  const { type, data } = play.session;
  return { type: type.id, ...levelField(play.published?.level ?? levelHere(play, data)) };
}

const levelField = (level: Level | null) => (level !== null ? { level } : {});

function levelHere(play: PlayViewModel, data: unknown): Level | null {
  const { type } = play.session;
  if (!type.measure) return play.minMoves !== null ? levelFromMoves(type, play.minMoves) : null;
  try {
    return type.measure(data);
  } catch (error) {
    console.warn("level", error);
    return null;
  }
}

// --- Days of the daily puzzle ---

/** Signed in, the account's days count (this device may have been used by others); otherwise those of this device. */
function dailyDaysOf(state: AppState): readonly string[] {
  const { user } = state.account;
  return user && state.accountDays?.userId === user.id ? state.accountDays.days : state.dailyDays;
}

/** Loaded with the daily puzzle and the statistics. Best effort: without them, the days of this device count. */
export async function loadAccountDays() {
  const { user } = store.get().account;
  if (!api || !user) return;
  try {
    const days = await fetchDailyDays(api);
    if (store.get().account.user?.id === user.id) patch({ accountDays: { userId: user.id, days } });
  } catch (error) {
    console.warn("daily days", error);
  }
}

// --- The numbers ---

function statsOf(state: AppState, progress: AppState["progress"] = state.progress, days = dailyDaysOf(state)): PlayerStats {
  return playerStats(progress.values(), kindOf, days, state.wonRooms);
}

/**
 * The badges a solution brings. `state` is from before it, `progress` from after it; `day`: solved as the puzzle of that
 * day. Signed in, the streak only counts here once the account's days are known.
 */
export function earnedBadges(state: AppState, progress: AppState["progress"], day: string | null): Badge[] {
  const days = dailyDaysOf(state);
  const counts = day !== null && (!state.account.user || days === state.accountDays?.days);
  return newBadges(statsOf(state), statsOf(state, progress, counts ? [...days, day] : days));
}

/** The solution of the day counts at once, before the server knows it. */
export function rememberAccountDay(day: string) {
  store.set((state) => {
    const { accountDays } = state;
    if (!accountDays || accountDays.days.includes(day)) return state;
    return { ...state, accountDays: { ...accountDays, days: [...accountDays.days, day] } };
  });
}

export function statsModel(state: AppState): StatsViewModel {
  const stats = statsOf(state);
  const streak = dailyNow(state)?.streak ?? null;
  // The account's current streak can be newer than the loaded days (or the days missing, offline).
  return { stats: { ...stats, longestStreak: Math.max(stats.longestStreak, streak ?? 0) }, streak, daily: api !== null };
}

export async function openStats() {
  void loadAccountDays();
  void loadDaily(); // the current streak
  void storage
    .then((s) => s.countWonRooms())
    .then((wonRooms) => patch({ wonRooms }))
    .catch((error: unknown) => console.warn("rooms won", error));
  await describeProgress({ library: true });
}

// --- Type and level of progress without them ---

const MAX_LOOKUP = 500; // per call; the rest waits for the next one
const asked = new Set<string>(); // not in the gallery: not asked again until the app restarts

/**
 * Progress from before M88 and from other devices knows only the puzzle's key. The own puzzles and, signed in (the
 * account has these keys anyway), the gallery can tell which puzzle that is. What neither knows stays "unknown".
 */
export async function describeProgress(options: { library?: boolean } = {}) {
  await progressLoaded;
  const missing = new Set([...store.get().progress.values()].filter((r) => r.solved && kindOf(r).type === undefined).map((r) => r.key));
  if (missing.size === 0) return;
  const found = new Map<string, PuzzleKind>();
  try {
    if (options.library) {
      for (const [key, kind] of await libraryKinds()) if (missing.delete(key)) found.set(key, kind);
    }
    const ask = [...missing].filter((key) => !asked.has(key)).slice(0, MAX_LOOKUP);
    if (api && store.get().account.user && ask.length > 0) {
      for (const [key, kind] of await fetchKinds(api, ask)) found.set(key, kind);
      for (const key of ask) asked.add(key);
    }
  } catch (error) {
    console.warn("progress kinds", error); // offline: what was found so far is kept
  }
  if (found.size === 0) return;
  store.set((state) => {
    const progress = new Map(state.progress);
    for (const [key, kind] of found) {
      const record = progress.get(key);
      if (record) progress.set(key, withKind(record, record, kind));
    }
    return { ...state, progress };
  });
  await storage.then((s) => s.describeProgress(found)).catch((error: unknown) => console.warn("progress kinds", error));
}

async function libraryKinds(): Promise<Map<string, PuzzleKind>> {
  const docs = (await (await storage).listPuzzles()).map((r) => r.doc);
  await loadTypesOf(docs);
  const kinds = new Map<string, PuzzleKind>();
  for (const raw of docs) {
    try {
      const { type, doc } = loadDocument(raw, registry);
      const level = type.measure ? type.measure(doc.data) : doc.meta.minMoves !== undefined ? levelFromMoves(type, doc.meta.minMoves) : null;
      kinds.set(progressKey(doc), { type: type.id, ...levelField(level) });
    } catch {
      // a draft: nobody solved it in this form
    }
  }
  return kinds;
}
