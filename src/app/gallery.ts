// The gallery and its search.

import { backend } from "../backend.ts";
import { apiErrorText } from "../core/api.ts";
import * as chains from "../core/chains.ts";
import { DEFAULT_FILTER, PAGE_SIZE, fetchGalleryPage, normalizeSearch } from "../core/gallery.ts";
import type { GalleryFilter } from "../core/gallery.ts";
import { publishedImageUrl } from "../core/images.ts";
import { groupTypes } from "../core/puzzle-groups.ts";
import { formatRoute, parseRoute } from "../core/router.ts";
import type { Route } from "../core/router.ts";
import { t, tn } from "../i18n/t.ts";
import { typeInfos } from "../puzzles/index.ts";
import * as roomsApi from "../rooms/published.ts";
import type { RoomItem } from "../rooms/published.ts";
import type { RoomCardModel } from "../ui/components/room-card.ts";
import { api, fail, isCurrent, patch, storage, store } from "./context.ts";
import { scheduleRender } from "./render-queue.ts";
import { loadRoomChunk, roomChunk } from "./room-loader.ts";
import type { AppState } from "./state.ts";

const NEWEST_ON_HOME = 4;

export async function loadNewest() {
  if (!api) return;
  try {
    const { items } = await fetchGalleryPage(api, DEFAULT_FILTER, null, NEWEST_ON_HOME);
    patch({ newest: items });
  } catch (error) {
    console.warn("gallery", error); // the home page then only links to the gallery
  }
}

export async function openGallery(route: Route & { name: "gallery" }) {
  if (!api) return fail(route, { text: "galleryUnavailable" });
  const keep = store.get().gallery;
  // Back from a puzzle to the same filter: keep what was loaded instead of starting over.
  if (keep && keep.status !== "error" && JSON.stringify(keep.filter) === JSON.stringify(route.filter)) return;
  patch({
    gallery: { filter: route.filter, items: [], chains: [], rooms: [], status: "loading", error: null, hasMore: false, announcement: "", next: null },
  });
  await loadGalleryPage(route);
}

async function loadGalleryPage(route: Route & { name: "gallery" }) {
  const gallery = store.get().gallery;
  if (!api || !gallery) return;
  const more = gallery.items.length + gallery.chains.length + gallery.rooms.length > 0;
  patch({ gallery: { ...gallery, status: more ? "loading-more" : "loading", error: null, announcement: "" } });
  const { view, group } = route.filter;
  const typeIds = group ? groupTypes(typeInfos.all(), group).flatMap((g) => g.types.map((type) => type.id)) : [];
  try {
    const page =
      view === "chains"
        ? { chains: await chains.fetchChainPage(api, route.filter.sort, gallery.next, route.filter.q) }
        : view === "rooms"
          ? { rooms: await roomsApi.fetchRoomPage(api, route.filter, gallery.next) }
          : { puzzles: await fetchGalleryPage(api, route.filter, gallery.next, PAGE_SIZE, typeIds) };
    if (!isCurrent(route)) return;
    const next = page.chains?.next ?? page.rooms?.next ?? page.puzzles?.next ?? null;
    const count = page.chains?.items.length ?? page.rooms?.items.length ?? page.puzzles?.items.length ?? 0;
    const loadedKey = view === "chains" ? "galleryChainsLoaded" : view === "rooms" ? "galleryRoomsLoaded" : "galleryLoaded";
    patch({
      gallery: {
        ...gallery,
        items: [...gallery.items, ...(page.puzzles?.items ?? [])],
        chains: [...gallery.chains, ...(page.chains?.items ?? [])],
        rooms: [...gallery.rooms, ...(page.rooms?.items ?? [])],
        next,
        hasMore: next !== null,
        status: "idle",
        error: null,
        announcement: more ? tn(loadedKey, count) : "",
      },
    });
    if (page.rooms) void loadRoomCardStatus(page.rooms.items);
  } catch (error) {
    console.warn("gallery", error);
    if (isCurrent(route)) patch({ gallery: { ...gallery, status: "error", error: apiErrorText(error) } });
  }
}

function currentGalleryRoute() {
  const { route } = store.get();
  return route.name === "gallery" ? route : null;
}

export const galleryActions = {
  // Filters are part of the route; replace, so the back button leaves the gallery instead of undoing filters.
  setFilter: (filter: GalleryFilter) => location.replace(formatRoute({ name: "gallery", filter })),
  loadMore: () => {
    const route = currentGalleryRoute();
    if (route && store.get().gallery?.status === "idle") void loadGalleryPage(route);
  },
  retry: () => {
    const route = currentGalleryRoute();
    if (route) void loadGalleryPage(route);
  },
  joinRound: (value: string) => {
    const route = parseRoute(`#/j/${value.replace(/[\s-]+/g, "")}`);
    if (route.name !== "round") return false;
    location.hash = formatRoute(route);
    return true;
  },
};

/** How far this device got in the rooms of the gallery (M46): read from the saved games, without the rooms themselves. */
async function loadRoomCardStatus(items: readonly RoomItem[]) {
  const s = await storage.catch(() => null);
  void loadRoomChunk().then(scheduleRender, () => {}); // the built-in pictures of the cards
  if (!s) return;
  const status = new Map(store.get().roomCardStatus);
  for (const item of items) {
    const raw = (await s.getMeta(`room:${item.contentKey}`).catch(() => null)) as { wonAfterMs?: unknown } | null;
    if (raw && typeof raw === "object") status.set(item.contentKey, typeof raw.wonAfterMs === "number" ? "won" : "started");
  }
  patch({ roomCardStatus: status });
}

export function roomCardOf(item: RoomItem, state: AppState): RoomCardModel {
  const { cover } = item;
  let picture: RoomCardModel["picture"] = null;
  if (cover && "key" in cover) picture = backend ? { url: publishedImageUrl(backend.url, item.id, cover.key) } : null;
  else if (cover && roomChunk) picture = roomChunk.coverPicture(cover);
  const by = item.author === null ? t("galleryByUnknown") : t("galleryBy", { author: item.author });
  return {
    href: formatRoute({ name: "publishedRoom", id: item.id }),
    title: item.title,
    picture,
    sub: [by, tn("roomScenes", item.sceneCount), tn("galleryPlays", item.playCount)].join(" · "),
    status: state.roomCardStatus.get(item.contentKey) ?? "new",
  };
}

/** Search from the home page or the navigation (M37): the gallery with the search, puzzles view, no other filters. */
export function searchGallery(value: string) {
  location.hash = formatRoute({ name: "gallery", filter: { ...DEFAULT_FILTER, q: normalizeSearch(value) } });
}
