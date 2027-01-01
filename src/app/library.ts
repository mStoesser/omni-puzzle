// The library with each entry's status (M35).

import { loadDocument } from "../core/document.ts";
import { SHARED_KEYS_KEY, addSharedKey, libraryStatus, parseSharedKeys } from "../core/library-status.ts";
import type { LibraryFilter } from "../core/library-status.ts";
import { ownPublishedKeys } from "../core/published.ts";
import { formatRoute } from "../core/router.ts";
import { copyRecord, newPuzzleId, progressKey } from "../core/storage.ts";
import { t } from "../i18n/t.ts";
import { registry, typeInfos } from "../puzzles/index.ts";
import * as roomsApi from "../rooms/published.ts";
import type { LibraryItem } from "../ui/views/library.ts";
import { api, now, patch, storage, store } from "./context.ts";
import { removeUnusedImages } from "./images.ts";
import { clearResume } from "./resume.ts";
import { createRoom } from "./room-editor.ts";
import { loadRoomChunk } from "./room-loader.ts";
import { save } from "./saving.ts";
import { isTypeNotLoaded } from "./share.ts";
import type { AppState } from "./state.ts";
import { loadRoomTypes, loadTypesOf } from "./type-loading.ts";

let libraryLoads = 0; // a load overtaken by a later one (e.g. after sync, M48) drops its older result

export async function loadLibrary() {
  const load = ++libraryLoads;
  void loadPublishedKeys();
  const records = await (await storage).listPuzzles();
  await loadTypesOf(records.map((r) => r.doc));
  const items = records.flatMap((record): LibraryItem[] => {
    try {
      const { type } = loadDocument(record.doc, registry, { draft: true });
      // The content key (M35) is that of the checked document, as when sharing or publishing; drafts with problems have none.
      let contentKey: string | null = null;
      try {
        contentKey = progressKey(loadDocument(record.doc, registry).doc);
      } catch {
        contentKey = null;
      }
      return [{ record, type, playable: contentKey !== null, contentKey }];
    } catch (error) {
      // M86: listed without its preview and, like rooms without their chunk, as ready or draft.
      const info = isTypeNotLoaded(error) ? typeInfos.get(record.doc.type) : undefined;
      if (info) return [{ record, type: info, playable: record.doc.meta.verified === true, contentKey: null }];
      return []; // unknown or broken entries stay in storage but are not listed
    }
  });
  const rooms = await (await storage).listRooms().catch(() => []);
  // The content key (M46) needs the room logic; without the chunk (offline, not cached) the rooms show ready or draft.
  const chunk = rooms.length > 0 ? await loadRoomChunk().catch(() => null) : null;
  if (chunk) await loadRoomTypes(rooms.map((r) => r.doc));
  const roomKey = (doc: unknown): string | null => {
    try {
      return chunk ? chunk.roomContentKey(chunk.loadEscapeRoom(doc, registry)) : null;
    } catch {
      return null; // a draft: neither shared nor published in this form
    }
  };
  if (load !== libraryLoads) return;
  patch({
    library: items,
    libraryRooms: rooms.map((r) => {
      const meta = (typeof r.doc.meta === "object" && r.doc.meta !== null ? r.doc.meta : {}) as Record<string, unknown>;
      const verified = meta.verified === true;
      return { id: r.id, title: typeof meta.title === "string" ? meta.title : "", updatedAt: r.updatedAt, verified, contentKey: verified ? roomKey(r.doc) : null };
    }),
  });
  void removeUnusedImages(items, rooms);
}

/**
 * "In der Galerie" (M35): loaded with the library, kept until the user changes. Best effort. Puzzles and escape rooms
 * (M46) share one set: their content keys are hashes of different things and never meet.
 */
export async function loadPublishedKeys() {
  const user = store.get().account.user;
  if (!api || !user) return;
  const results = await Promise.allSettled([ownPublishedKeys(api, user.id), roomsApi.ownPublishedRoomKeys(api, user.id)]);
  const keys = new Set<string>();
  for (const result of results) {
    if (result.status === "fulfilled") for (const key of result.value) keys.add(key);
    else console.warn("published keys", result.reason); // the library shows link and draft badges only
  }
  if (results.every((r) => r.status === "rejected")) return;
  if (store.get().account.user?.id === user.id) patch({ publishedKeys: { userId: user.id, keys } });
}

export function addPublishedKey(key: string) {
  store.set((state) => {
    const known = state.publishedKeys;
    const user = state.account.user;
    if (!user || (known && known.userId !== user.id)) return state;
    return { ...state, publishedKeys: { userId: user.id, keys: new Set([...(known?.keys ?? []), key]) } };
  });
}

export async function loadSharedKeys() {
  try {
    patch({ sharedKeys: parseSharedKeys(await (await storage).getMeta(SHARED_KEYS_KEY)) });
  } catch (error) {
    console.warn(error);
  }
}

/** A link was copied or sent (M35): the puzzle in exactly this form counts as shared on this device. */
export function markShared(key: string) {
  const list = addSharedKey(store.get().sharedKeys, key);
  if (list === store.get().sharedKeys) return;
  patch({ sharedKeys: list });
  void storage.then((s) => s.putMeta(SHARED_KEYS_KEY, list)).catch((error: unknown) => console.warn(error));
}

/** The library with each puzzle's status (M35). */
export function libraryWithStatus(state: AppState) {
  if (!state.library) return null;
  const user = state.account.user;
  const known = {
    published: user && state.publishedKeys?.userId === user.id ? state.publishedKeys.keys : null,
    shared: new Set(state.sharedKeys),
  };
  return state.library.map((item) => ({ ...item, status: libraryStatus(item.contentKey, item.record.doc.meta.verified === true, known) }));
}

/** The own escape rooms with the same status as puzzles (M46). */
export function libraryRoomsWithStatus(state: AppState) {
  if (!state.libraryRooms) return null;
  const user = state.account.user;
  const known = {
    published: user && state.publishedKeys?.userId === user.id ? state.publishedKeys.keys : null,
    shared: new Set(state.sharedKeys),
  };
  return state.libraryRooms.map((room) => ({ ...room, status: libraryStatus(room.contentKey, room.verified, known) }));
}

export const libraryActions = {
  newRoom: () => void createRoom(),
  removeRoom: async (id: string) => {
    if (store.get().roomEditor?.id === id) patch({ roomEditor: null });
    if (await save((s) => s.deleteRoom(id, now()))) await loadLibrary();
  },
  openBuild: () => patch({ buildSheet: true, buildGroup: null }),
  setFilter: (filter: LibraryFilter) => location.replace(formatRoute({ name: "library", filter })),
  setQuery: (query: string) => patch({ libraryQuery: query }),
  duplicate: async (id: string) => {
    const record = store.get().library?.find((item) => item.record.id === id)?.record;
    if (!record) return;
    const title = t("copyTitle", { title: record.doc.meta.title || t("untitled") });
    if (await save((s) => s.putPuzzle(copyRecord(record, newPuzzleId(), title, now())))) await loadLibrary();
  },
  remove: async (id: string) => {
    if (store.get().editor?.id === id) patch({ editor: null });
    if (store.get().resume?.route === formatRoute({ name: "play", id })) clearResume();
    if (await save((s) => s.deletePuzzle(id, now()))) await loadLibrary();
  },
};
