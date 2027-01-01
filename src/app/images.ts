// Pictures of puzzles and rooms: local, published, synced.

import { backend } from "../backend.ts";
import { ApiError } from "../core/api.ts";
import { loadDocument } from "../core/document.ts";
import { imageKey, imageProblem, publishedImageUrl, sniffImageType, toBase64 } from "../core/images.ts";
import type { RoomRecord } from "../core/storage.ts";
import type { ImageSource } from "../core/types.ts";
import type { MessageKey } from "../i18n/t.ts";
import { registry, typeLoader } from "../puzzles/index.ts";
import { encodeImage } from "../ui/image-encode.ts";
import type { EncodeError } from "../ui/image-encode.ts";
import type { LibraryItem } from "../ui/views/library.ts";
import { InputProblem, patch, storage, store } from "./context.ts";
import { loadRoomChunk } from "./room-loader.ts";
import { syncApi } from "./sync.ts";

// Object URLs of local images by key; "loading" while IndexedDB is read, null if missing.
export const localImageUrls = new Map<string, string | "loading" | null>();

function rememberImage(key: string, record: { type: string; bytes: Uint8Array } | null) {
  const previous = localImageUrls.get(key);
  if (previous && previous !== "loading") URL.revokeObjectURL(previous);
  localImageUrls.set(key, record ? URL.createObjectURL(new Blob([new Uint8Array(record.bytes)], { type: record.type })) : null);
}

/** Pictures of own puzzles, from IndexedDB. Unknown keys (e.g. from share links) resolve to null. */
export const localImages: ImageSource = {
  url(key) {
    const known = localImageUrls.get(key);
    if (known !== undefined) return known;
    localImageUrls.set(key, "loading");
    storage
      .then((s) => s.getImage(key))
      .then((record) => record ?? downloadSyncedImage(key))
      .then((record) => rememberImage(key, record), () => rememberImage(key, null))
      .finally(() => store.set((state) => ({ ...state }))); // re-render with the picture
    return "loading";
  },
};

export const ENCODE_TEXT: Record<EncodeError, MessageKey> = { unreadable: "imageUnreadable", "too-large": "imageTooLarge" };

export const editorImages = {
  ...localImages,
  /** Scales, encodes and stores a picture; shows the reason and rejects if that fails. */
  async add(file: Blob): Promise<string> {
    try {
      const { type, bytes } = await encodeImage(file);
      const key = imageKey(bytes);
      await (await storage).putImage({ key, type, bytes });
      rememberImage(key, { type, bytes });
      return key;
    } catch (error) {
      console.warn("image", error);
      patch({ notice: typeof error === "string" && error in ENCODE_TEXT ? ENCODE_TEXT[error as EncodeError] : "imageStoreFailed" });
      showNotice();
      throw error;
    }
  },
};

/** The notice sits at the top of the page; bring it into view when it concerns something further down. */
function showNotice() {
  setTimeout(() => document.querySelector(".page-notice")?.scrollIntoView({ behavior: "smooth", block: "center" }));
}

export function publishedImages(puzzleId: string): ImageSource {
  return { url: (key) => (backend ? publishedImageUrl(backend.url, puzzleId, key) : null) };
}

/** Base64 bytes of local images for publishing; throws InputProblem if one is missing. */
export async function imagesForUpload(keys: string[]): Promise<Record<string, string>> {
  const images: Record<string, string> = {};
  for (const key of keys) {
    const record = await (await storage).getImage(key);
    if (!record) throw new InputProblem("publishImageMissing");
    images[key] = toBase64(record.bytes);
  }
  return images;
}

/** Copies the pictures of a published puzzle into IndexedDB, so a library copy keeps them. Best effort. */
export async function downloadImages(puzzleId: string, keys: string[]) {
  if (!backend) return;
  for (const key of keys) {
    try {
      const response = await fetch(publishedImageUrl(backend.url, puzzleId, key));
      const bytes = new Uint8Array(await response.arrayBuffer());
      const type = sniffImageType(bytes);
      if (!response.ok || !type || imageProblem(key, bytes)) continue;
      await (await storage).putImage({ key, type, bytes });
      rememberImage(key, { type, bytes });
    } catch (error) {
      console.warn("image download", error);
    }
  }
}

/** Deletes local images no library puzzle uses any more (removed questions, deleted puzzles). */
export async function removeUnusedImages(items: readonly LibraryItem[], rooms: readonly RoomRecord[]) {
  if (items.some(({ type }) => !typeLoader.isLoaded(type.id))) return; // M86: their pictures are not known now
  const used = new Set(items.flatMap(({ record }) => {
    try {
      const { type, doc } = loadDocument(record.doc, registry, { draft: true });
      return type.imageKeys?.(doc.data) ?? [];
    } catch {
      return [];
    }
  }));
  // Pictures of own escape rooms (M45) stay too. If the room code or a room cannot be read, nothing is deleted.
  if (rooms.length > 0) {
    const chunk = await loadRoomChunk().catch(() => null);
    if (!chunk) return;
    for (const room of rooms) {
      try {
        for (const key of chunk.roomImageKeys(chunk.loadEscapeRoom(room.doc, registry, { draft: true }).data, registry)) used.add(key);
      } catch {
        return;
      }
    }
  }
  try {
    const s = await storage;
    for (const key of await s.listImageKeys()) {
      if (!used.has(key)) {
        await s.deleteImage(key);
        localImageUrls.delete(key);
      }
    }
  } catch (error) {
    console.warn("image cleanup", error);
  }
}

/** A picture of a synced puzzle that is not on this device yet (M27): loaded when it is first shown. */
async function downloadSyncedImage(key: string) {
  const user = store.get().account.user;
  if (!syncApi || !user || !/^[0-9a-f]{64}$/.test(key)) return null;
  try {
    const bytes = await syncApi.downloadImage(user.id, key);
    const type = sniffImageType(bytes);
    if (!type || imageProblem(key, bytes)) return null;
    const record = { key, type, bytes };
    await (await storage).putImage(record);
    return record;
  } catch (error) {
    // Not found: a picture of a share link or of a puzzle whose pictures were never uploaded.
    if (!(error instanceof ApiError) || error.status >= 500 || error.status === 0) console.warn("synced image", error);
    return null;
  }
}
