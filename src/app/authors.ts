// Author pages (M87).

import { apiErrorText } from "../core/api.ts";
import { EMPTY_LIST, appendPage, fetchAuthorName } from "../core/authors.ts";
import { fetchChainPage } from "../core/chains.ts";
import { DEFAULT_FILTER, PAGE_SIZE, fetchGalleryPage } from "../core/gallery.ts";
import { formatRoute } from "../core/router.ts";
import type { Route } from "../core/router.ts";
import { tn } from "../i18n/t.ts";
import { fetchRoomPage } from "../rooms/published.ts";
import type { AuthorActions, AuthorKind, AuthorViewModel } from "../ui/views/author.ts";
import { api, fail, isCurrent, patch, store } from "./context.ts";
import { loadRoomCardStatus } from "./gallery.ts";
import { appUrl } from "./share.ts";

const pages = {
  puzzles: (id: string, list: AuthorViewModel["puzzles"]) => fetchGalleryPage(api!, DEFAULT_FILTER, list.next, PAGE_SIZE, [], id),
  chains: (id: string, list: AuthorViewModel["chains"]) => fetchChainPage(api!, "new", list.next, null, PAGE_SIZE, id),
  rooms: (id: string, list: AuthorViewModel["rooms"]) => fetchRoomPage(api!, DEFAULT_FILTER, list.next, PAGE_SIZE, id),
};

export async function openAuthor(route: Route & { name: "author" }) {
  if (!api) return fail(route, { text: "galleryUnavailable" });
  if (store.get().author?.id === route.id) return; // back from a puzzle: keep what was loaded
  patch({ author: null, pending: true });
  try {
    const [name, puzzles, chains, rooms] = await Promise.all([
      fetchAuthorName(api, route.id),
      pages.puzzles(route.id, EMPTY_LIST),
      pages.chains(route.id, EMPTY_LIST),
      pages.rooms(route.id, EMPTY_LIST),
    ]);
    if (!isCurrent(route)) return;
    if (name === null) return fail(route, { text: "authorNotFound", action: { href: "#/gallery", label: "gallery" } });
    patch({ pending: false, author: { id: route.id, name, puzzles, chains, rooms, busy: null, error: null, announcement: "" } });
    void loadRoomCardStatus(rooms.items);
  } catch (error) {
    console.warn("author", error);
    fail(route, { text: apiErrorText(error), reload: true });
  }
}

const LOADED = { puzzles: "galleryLoaded", chains: "galleryChainsLoaded", rooms: "galleryRoomsLoaded" } as const;

async function loadMore(kind: AuthorKind) {
  const before = store.get().author;
  if (!api || !before || before.busy || before[kind].next === null) return;
  const change = (update: Partial<AuthorViewModel>) =>
    store.set((state) => (state.author?.id === before.id ? { ...state, author: { ...state.author, ...update } } : state));
  change({ busy: kind, error: null, announcement: "" });
  try {
    let list: Partial<AuthorViewModel>;
    if (kind === "puzzles") list = { puzzles: appendPage(before.puzzles, await pages.puzzles(before.id, before.puzzles)) };
    else if (kind === "chains") list = { chains: appendPage(before.chains, await pages.chains(before.id, before.chains)) };
    else {
      const page = await pages.rooms(before.id, before.rooms);
      void loadRoomCardStatus(page.items);
      list = { rooms: appendPage(before.rooms, page) };
    }
    change({ ...list, busy: null, announcement: tn(LOADED[kind], list[kind]!.items.length - before[kind].items.length) });
  } catch (error) {
    console.warn("author", error);
    change({ busy: null, error: { kind, text: apiErrorText(error) } });
  }
}

export const authorActions: AuthorActions = {
  loadMore: (kind) => void loadMore(kind),
  share: () => {
    const { author, route } = store.get();
    if (!author || route.name !== "author") return;
    patch({ share: { title: author.name, url: appUrl(route, false), copy: "idle", contentKey: null, hasImages: false, qr: false, author: true } });
  },
};

/** Where "back" leads from a puzzle, chain or room: to the author page the player came from, else to `galleryHref`. */
export function backToList(galleryHref: string): string {
  const { fromAuthor } = store.get();
  return fromAuthor === null ? galleryHref : formatRoute({ name: "author", id: fromAuthor });
}

/** Back from an author page: the gallery as the player left it. */
export function authorBackHref(): string {
  return formatRoute({ name: "gallery", filter: store.get().gallery?.filter ?? DEFAULT_FILTER });
}
