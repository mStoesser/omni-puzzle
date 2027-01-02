// Syncing this device with the account (M27, M48).

import { apiErrorText } from "../core/api.ts";
import { DocumentError, loadDocument } from "../core/document.ts";
import type { RoomRecord, Storage } from "../core/storage.ts";
import { createSyncApi, mergeProgress, ownerDecision, readSyncMeta, syncOnce } from "../core/sync.ts";
import type { PuzzleDocument } from "../core/types.ts";
import { registry } from "../puzzles/index.ts";
import type { SyncViewModel } from "../ui/views/account.ts";
import { setAccount } from "./account.ts";
import { api, now, patch, storage, store } from "./context.ts";
import { localImageUrls } from "./images.ts";
import { loadLibrary } from "./library.ts";
import { loadRoomChunk, rooms } from "./room-loader.ts";
import { loadRoomStatus, setRoom, tickRoom } from "./room-play.ts";
import { flushSave, saveEditor, saveTimer } from "./saving.ts";
import { isTypeNotLoaded } from "./share.ts";
import { describeProgress } from "./stats.ts";
import { loadRoomTypes, loadTypesOf } from "./type-loading.ts";

export const SYNC_DELAY_MS = 3000; // after a local change, so a burst of edits is sent once

export const syncApi = api ? createSyncApi(api) : null;
export const OWNER_KEY = "owner"; // the account this device's data last synced with

export let syncTimer: ReturnType<typeof setTimeout> | undefined;
let syncRunning = false;
let syncAgain = false;

export function setSync(change: Partial<SyncViewModel>) {
  store.set((state) => ({ ...state, account: { ...state.account, sync: { ...state.account.sync, ...change } } }));
}

/** Syncs soon (or right away); several requests in a row lead to one run. */
export function requestSync(delayMs = 0) {
  if (!syncApi || !store.get().account.user) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => void runSync(), delayMs);
}

/** Whether the document can be kept: readable as a draft, made by a newer app version (shown after updating), or of a type that cannot be loaded now. */
function acceptSynced(doc: unknown) {
  try {
    loadDocument(doc, registry, { draft: true });
    return true;
  } catch (error) {
    return error instanceof DocumentError && ["unsupported", "unknown-type", "type-not-loaded"].includes(error.code);
  }
}

/** The pictures of a synced puzzle; null while its type cannot be loaded (offline): the puzzle waits. */
async function imageKeysOf(doc: PuzzleDocument) {
  await loadTypesOf([doc]);
  try {
    const { type, doc: checked } = loadDocument(doc, registry, { draft: true });
    return type.imageKeys?.(checked.data) ?? [];
  } catch (error) {
    return isTypeNotLoaded(error) ? null : [];
  }
}

/** The pictures of a synced room (M48); null while the room code cannot be loaded (offline): the room waits. */
async function roomImageKeysOf(doc: RoomRecord["doc"]) {
  const chunk = await loadRoomChunk().catch(() => null);
  if (!chunk) return null;
  await loadRoomTypes([doc]);
  try {
    return chunk.roomImageKeys(chunk.loadEscapeRoom(doc, registry, { draft: true }).data, registry);
  } catch (error) {
    return isTypeNotLoaded(error) ? null : [];
  }
}

async function hasLocalData(s: Storage) {
  return (
    (await s.listPuzzles()).length > 0 ||
    (await s.listProgress()).length > 0 ||
    (await s.listTombstones()).length > 0 ||
    (await s.listRooms()).length > 0
  );
}

/** The device's data goes into `userId`'s account: everything is sent, and everything is pulled again. */
async function takeOver(s: Storage, userId: string) {
  await s.markAllDirty();
  await s.putMeta(`sync:${userId}`, { ...(await readSyncMeta(s, userId)), cursor: 0 });
  await s.putMeta(OWNER_KEY, userId);
}

export async function runSync() {
  const user = store.get().account.user;
  if (!syncApi || !user) return;
  if (syncRunning) {
    syncAgain = true;
    return;
  }
  syncRunning = true;
  clearTimeout(syncTimer);
  try {
    const s = await storage;
    const owner = await s.getMeta(OWNER_KEY);
    const decision = ownerDecision(typeof owner === "string" ? owner : null, user.id, await hasLocalData(s));
    if (decision === "ask") {
      setSync({ status: "choice" });
      return;
    }
    if (decision === "adopt") await takeOver(s, user.id);
    setSync({ status: "running" });
    if (saveTimer !== undefined) await saveEditor(); // pending edits go along
    const outcome = await syncOnce({ api: syncApi, storage: s, userId: user.id, accept: acceptSynced, prepare: loadTypesOf, imageKeys: imageKeysOf, roomImageKeys: roomImageKeysOf, now });
    if (store.get().account.user?.id !== user.id) return; // signed out or switched meanwhile
    const { lastSync } = await readSyncMeta(s, user.id);
    setSync({ status: "idle", lastSync, error: null, rejected: outcome.rejected, rejectedRooms: outcome.rejectedRooms });
    if (outcome.changed) await reloadLocal(false);
    void describeProgress(); // M88: results from other devices come without their type
  } catch (error) {
    console.warn("sync", error);
    if (store.get().account.user?.id === user.id) setSync({ status: "error", error: apiErrorText(error) });
  } finally {
    syncRunning = false;
    if (syncAgain) {
      syncAgain = false;
      requestSync();
    }
  }
}

/**
 * M48: a saved game merged by sync while its room is open (played on another device meanwhile) is taken over: what was
 * reached there counts here too. Rounds and test play have their own state.
 */
async function reloadRoomSave() {
  const room = store.get().room;
  if (!room || room.test || room.group || !room.key.startsWith("room:")) return;
  const raw = await storage.then((s) => s.getMeta(room.key)).catch(() => null);
  const current = store.get().room;
  if (current?.key !== room.key) return;
  const save = rooms().parseRoomSave(raw, current.doc.data);
  if (!save || JSON.stringify(save) === JSON.stringify(current.save)) return;
  setRoom((r) => ({ ...r, save }));
  tickRoom();
}

/** Shows what sync changed: the library (if loaded) and the progress. `replace` drops progress kept in memory. */
async function reloadLocal(replace: boolean) {
  // Also while the library is still loading: that load may have read the data from before the sync.
  if (store.get().library !== null || store.get().route.name === "library") await loadLibrary();
  await reloadRoomSave();
  if (store.get().route.name === "home") void loadRoomStatus();
  const records = await (await storage).listProgress();
  store.set((state) => {
    const progress = new Map(replace ? [] : state.progress);
    for (const record of records) progress.set(record.key, mergeProgress(progress.get(record.key), record));
    return { ...state, progress };
  });
}

export async function resolveSync(choice: "merge" | "replace") {
  const user = store.get().account.user;
  if (!user) return;
  try {
    const s = await storage;
    if (choice === "merge") {
      await takeOver(s, user.id);
    } else {
      flushSave();
      await s.clearLocal();
      await s.putMeta(`sync:${user.id}`, { ...(await readSyncMeta(s, user.id)), cursor: 0 });
      await s.putMeta(OWNER_KEY, user.id);
      for (const url of localImageUrls.values()) if (url && url !== "loading") URL.revokeObjectURL(url);
      localImageUrls.clear();
      patch({ editor: null, roomEditor: null, room: null, progress: new Map(), wonRooms: 0 });
      await reloadLocal(true);
      setAccount({ message: { tone: "ok", text: "syncReplaced" } });
    }
    setSync({ status: "idle" });
    await runSync();
  } catch (error) {
    console.error(error);
    patch({ notice: "storageFailed" });
  }
}
