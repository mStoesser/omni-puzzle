// Favorite and recently played puzzle types (M84), and those whose tutorial is not needed any more (M85). Only on this device (localStorage), not synced. Pure.

export const TYPE_PREFS_KEY = "knobelkiste-types";

/** `favorites` in the order they were added, `recent` newest first, `learned`: played before or
 * tutorial shown. Ids may belong to types this version lacks. */
export type TypePrefs = { favorites: readonly string[]; recent: readonly string[]; learned: readonly string[] };
export const NO_TYPE_PREFS: TypePrefs = { favorites: [], recent: [], learned: [] };

/** More are stored than shown, so some are left when a recent type becomes a favorite. */
const MAX_RECENT = 8;
export const SHOWN_RECENT = 4;
const MAX_LEARNED = 200;
const MAX_FAVORITES = 100;
const TYPE_ID = /^[a-z0-9-]{1,32}$/;

function ids(value: unknown, max: number): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => typeof id === "string" && TYPE_ID.test(id)))].slice(0, max);
}

/** The stored value; anything malformed is left out. */
export function parseTypePrefs(raw: string | null): TypePrefs {
  if (raw === null) return NO_TYPE_PREFS;
  try {
    const value = JSON.parse(raw) as { favorites?: unknown; recent?: unknown; learned?: unknown } | null;
    const recent = ids(value?.recent, MAX_RECENT);
    return { favorites: ids(value?.favorites, MAX_FAVORITES), recent, learned: ids([...recent, ...ids(value?.learned, MAX_LEARNED)], MAX_LEARNED) };
  } catch {
    return NO_TYPE_PREFS;
  }
}

export function toggleFavorite(prefs: TypePrefs, id: string): TypePrefs {
  const favorites = prefs.favorites.includes(id) ? prefs.favorites.filter((x) => x !== id) : [...prefs.favorites, id];
  return { ...prefs, favorites };
}

/** Puts a played type first; the same object if it already is. */
export function addRecent(prefs: TypePrefs, id: string): TypePrefs {
  if (prefs.recent[0] === id) return prefs;
  return { ...addLearned(prefs, id), recent: [id, ...prefs.recent.filter((x) => x !== id)].slice(0, MAX_RECENT) };
}

/** The tutorial of this type does not open by itself any more; the same object if it already did not. */
export function addLearned(prefs: TypePrefs, id: string): TypePrefs {
  return prefs.learned.includes(id) ? prefs : { ...prefs, learned: [...prefs.learned, id].slice(-MAX_LEARNED) };
}

/** The player's own row on the home page: favorites, then the last played other types. */
export function ownTypes<T extends { id: string }>(prefs: TypePrefs, types: readonly T[]): { type: T; favorite: boolean }[] {
  const find = (list: readonly string[]) => list.flatMap((id) => types.find((type) => type.id === id) ?? []);
  const recent = find(prefs.recent.filter((id) => !prefs.favorites.includes(id))).slice(0, SHOWN_RECENT);
  return [...find(prefs.favorites).map((type) => ({ type, favorite: true })), ...recent.map((type) => ({ type, favorite: false }))];
}
