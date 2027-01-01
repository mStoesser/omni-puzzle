// Favorite and recently played puzzle types (M84).

import { TYPE_PREFS_KEY, addRecent, toggleFavorite } from "../core/type-prefs.ts";
import type { TypePrefs } from "../core/type-prefs.ts";
import { browserStore, patch, store } from "./context.ts";

function update(next: TypePrefs) {
  if (next === store.get().typePrefs) return;
  patch({ typePrefs: next });
  browserStore.set(TYPE_PREFS_KEY, JSON.stringify(next));
}

export function toggleFavoriteType(id: string) {
  update(toggleFavorite(store.get().typePrefs, id));
}

/** Called with every move; only a change of type writes anything. */
export function rememberPlayedType(id: string) {
  update(addRecent(store.get().typePrefs, id));
}
