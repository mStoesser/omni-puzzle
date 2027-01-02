// Author pages (M87): everything one author published. The profile's id is the address, so links survive a new name.

import type { Api } from "./api.ts";
import type { GalleryCursor } from "./gallery.ts";

/** The author's current display name; null if the account is gone. */
export async function fetchAuthorName(api: Api, id: string): Promise<string | null> {
  const rows = await api.rest<{ username: string }[]>("profiles", { query: { id: `eq.${id}`, select: "username" } });
  return rows[0]?.username ?? null;
}

/** One kind of publication on the page, loaded in pages like the gallery. */
export type AuthorList<T> = { items: readonly T[]; next: GalleryCursor | null };
export const EMPTY_LIST: AuthorList<never> = { items: [], next: null };

/** A page appended. Items already listed are left out: something published meanwhile can shift the pages. */
export function appendPage<T extends { id: string }>(list: AuthorList<T>, page: AuthorList<T>): AuthorList<T> {
  const known = new Set(list.items.map((item) => item.id));
  return { items: [...list.items, ...page.items.filter((item) => !known.has(item.id))], next: page.next };
}
