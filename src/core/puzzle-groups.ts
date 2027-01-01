import type { AnyPuzzleType } from "./types.ts";

/** What a puzzle type is about (M84), in the order the app lists the groups. */
export const PUZZLE_GROUPS = ["move", "connect", "logic", "numbers", "words", "pictures"] as const;
export type PuzzleGroup = (typeof PUZZLE_GROUPS)[number];

export function isPuzzleGroup(value: unknown): value is PuzzleGroup {
  return (PUZZLE_GROUPS as readonly unknown[]).includes(value);
}

export type GroupedTypes = { group: PuzzleGroup; types: readonly AnyPuzzleType[] };

/** The types by group, without empty groups; `only` = just this one. Types keep their order. */
export function groupTypes(types: readonly AnyPuzzleType[], only: PuzzleGroup | null = null): GroupedTypes[] {
  return PUZZLE_GROUPS.filter((group) => only === null || group === only)
    .map((group) => ({ group, types: types.filter((type) => type.group === group) }))
    .filter((entry) => entry.types.length > 0);
}
