// What a player solved, by type and level, and the badges that follow from it (M88). Pure.
//
// Nothing of this is stored: the numbers and badges are computed from the progress entries, the days of the daily
// puzzle and the number of escape rooms won. None of these ever shrinks, so a badge is never lost.

import { longestStreak } from "./daily.ts";
import { LEVELS } from "./difficulty.ts";
import type { Level } from "./difficulty.ts";
import type { ProgressRecord, PuzzleKind } from "./storage.ts";

/** Solved puzzles and the fastest solution among them (null: no time known). */
export type Tally = { solved: number; bestTimeMs: number | null };

/** `levels` has every level; `unrated` are the puzzles whose level nobody measured. */
export type TypeStats = { type: string; total: Tally; levels: Readonly<Record<Level, Tally>>; unrated: Tally };

export type PlayerStats = {
  solved: number; // all solved puzzles, also those of an unknown type
  unknown: number; // of these: the type is not known
  levels: Readonly<Record<Level, number>>;
  types: readonly TypeStats[]; // only types with a solved puzzle, most solved first
  days: number; // daily puzzles solved
  longestStreak: number;
  rooms: number; // escape rooms won
};

const NONE: Tally = { solved: 0, bestTimeMs: null };

function add(tally: Tally, timeMs: number | undefined): Tally {
  const times = [tally.bestTimeMs, timeMs ?? null].filter((t) => t !== null);
  return { solved: tally.solved + 1, bestTimeMs: times.length > 0 ? Math.min(...times) : null };
}

/** `kindOf`: type and level of an entry, from the entry itself or from somewhere that knows better. */
export function playerStats(
  records: Iterable<ProgressRecord>,
  kindOf: (record: ProgressRecord) => PuzzleKind,
  days: readonly string[],
  rooms: number,
): PlayerStats {
  let solved = 0;
  let unknown = 0;
  const levels: Record<Level, number> = { 1: 0, 2: 0, 3: 0 };
  const types = new Map<string, TypeStats>();
  for (const record of records) {
    if (!record.solved) continue;
    solved++;
    const { type, level } = kindOf(record);
    if (level !== undefined) levels[level]++;
    if (type === undefined) {
      unknown++;
      continue;
    }
    const before = types.get(type) ?? { type, total: NONE, levels: { 1: NONE, 2: NONE, 3: NONE }, unrated: NONE };
    types.set(type, {
      type,
      total: add(before.total, record.bestTimeMs),
      levels: level === undefined ? before.levels : { ...before.levels, [level]: add(before.levels[level], record.bestTimeMs) },
      unrated: level === undefined ? add(before.unrated, record.bestTimeMs) : before.unrated,
    });
  }
  return {
    solved,
    unknown,
    levels,
    types: [...types.values()].sort((a, b) => b.total.solved - a.total.solved || (a.type < b.type ? -1 : 1)),
    days: new Set(days).size,
    longestStreak: longestStreak(days),
    rooms,
  };
}

// --- Badges ---

/** Each badge has steps; `value` is what counts towards them. */
const BADGES = {
  solved: { steps: [1, 10, 50, 100, 250, 500], value: (s: PlayerStats) => s.solved },
  hard: { steps: [1, 10, 50, 100], value: (s: PlayerStats) => s.levels[LEVELS[LEVELS.length - 1]!] },
  types: { steps: [5, 15, 30], value: (s: PlayerStats) => s.types.length },
  specialist: { steps: [5, 20, 50], value: (s: PlayerStats) => s.types[0]?.total.solved ?? 0 },
  streak: { steps: [3, 7, 30, 100], value: (s: PlayerStats) => s.longestStreak },
  rooms: { steps: [1, 3, 10], value: (s: PlayerStats) => s.rooms },
} as const;

export type BadgeId = keyof typeof BADGES;
export const BADGE_IDS = Object.keys(BADGES) as BadgeId[];

/** `step` of `steps` reached (0 = not earned yet); `goal` is what the next step needs, null = all reached. */
export type Badge = { id: BadgeId; value: number; step: number; steps: number; goal: number | null };

export function badges(stats: PlayerStats): Badge[] {
  return BADGE_IDS.map((id) => {
    const steps: readonly number[] = BADGES[id].steps;
    const value = BADGES[id].value(stats);
    const step = steps.filter((s) => value >= s).length;
    return { id, value, step, steps: steps.length, goal: steps[step] ?? null };
  });
}

/** The badges that reached another step between two states, e.g. by solving a puzzle. */
export function newBadges(before: PlayerStats, after: PlayerStats): Badge[] {
  const old = badges(before);
  return badges(after).filter((badge, i) => badge.step > old[i]!.step);
}
