// Sharing and publishing an escape room from its editor (M46).

import { ApiError } from "../core/api.ts";
import { PublishError } from "../core/publish.ts";
import { MAX_CODE_LENGTH, encodeValue } from "../core/share.ts";
import { registry } from "../puzzles/index.ts";
import type { EscapeRoomDocument } from "../rooms/logic.ts";
import * as roomsApi from "../rooms/published.ts";
import type { ShareDialogModel } from "../ui/components/share-dialog.ts";
import { setAccount } from "./account.ts";
import { InputProblem, api, patch, store } from "./context.ts";
import { imagesForUpload } from "./images.ts";
import { addPublishedKey } from "./library.ts";
import { publishing, setPublish } from "./publish.ts";
import { savedRoomDoc } from "./room-editor.ts";
import { rooms } from "./room-loader.ts";
import { appUrl } from "./share.ts";

/**
 * M46: the share sheet of the room editor. A link only for rooms with built-in pictures that fit into one (own
 * pictures need the gallery); publishing is the second way, as for puzzles.
 */
export async function openRoomEditorShare() {
  const editor = store.get().roomEditor;
  if (!editor || editor.verifiedData !== editor.doc.data) return;
  let doc: EscapeRoomDocument;
  try {
    doc = rooms().loadEscapeRoom(savedRoomDoc(editor), registry);
  } catch (error) {
    console.warn(error); // verified, so it loads; just in case
    return;
  }
  // contentKey: copying or sending the link marks the room "Per Link geteilt" in the library.
  const base: ShareDialogModel = { title: doc.meta.title, url: null, copy: "idle", contentKey: rooms().roomContentKey(doc), hasImages: false, qr: false, room: true };
  if (rooms().roomImageKeys(doc.data, registry).length > 0) return patch({ share: { ...base, linkProblem: "images" } });
  patch({ share: base });
  const code = await encodeValue(doc);
  const url = appUrl({ name: "sharedRoom", code }, false);
  store.set((state) =>
    state.share?.room && state.share.url === null && !state.share.linkProblem
      ? { ...state, share: code.length > MAX_CODE_LENGTH ? { ...state.share, linkProblem: "too-large" } : { ...state.share, url } }
      : state,
  );
}

export function openRoomPublish() {
  const state = store.get();
  const { roomEditor: editor, account } = state;
  if (!editor || !account.profile || publishing(state) !== "signed-in" || editor.verifiedData !== editor.doc.data) return;
  patch({
    share: null,
    publish: {
      title: editor.doc.meta.title,
      author: account.profile.username,
      description: editor.doc.meta.description ?? "",
      hasResult: false,
      state: "confirm",
      error: null,
      publishedId: null,
      room: { perDay: roomsApi.ROOM_PER_DAY },
    },
  });
}

/** Publishes the edited room; checked here first with the server's own code, so problems name the puzzle at once. */
export async function publishRoom(description: string) {
  const { roomEditor: editor, publish: dialog } = store.get();
  if (!api || !editor || !dialog?.room || dialog.state !== "confirm") return;
  const doc = savedRoomDoc(editor);
  const nameOf = (error: unknown) => {
    const id = roomsApi.roomPublishErrorPuzzle(error);
    return id ? (doc.data.puzzles.find((p) => p.id === id)?.name ?? id) : "";
  };
  let contentKey: string;
  try {
    contentKey = rooms().prepareRoomPublication({ doc, title: doc.meta.title, description }, registry).contentKey;
  } catch (error) {
    console.warn(error);
    const apiError = error instanceof PublishError ? new ApiError("invalid", 400, error.message, error.code) : error;
    setPublish({ error: roomsApi.roomPublishErrorText(apiError), errorName: nameOf(apiError) });
    return;
  }
  setPublish({ state: "busy", error: null, publishedId: null });
  try {
    const images = await imagesForUpload(rooms().roomImageKeys(doc.data, registry));
    const id = await roomsApi.publishRoom(api, { doc, title: doc.meta.title, description, images });
    setPublish({ state: "done", publishedId: id });
    addPublishedKey(contentKey); // the server computes the same key
    setAccount({ rooms: null }); // reload on the account page
  } catch (error) {
    console.warn(error);
    setPublish({ state: "confirm", error: error instanceof InputProblem ? error.text : roomsApi.roomPublishErrorText(error), errorName: nameOf(error) });
    if (error instanceof ApiError && error.code === "duplicate") {
      const existing = await roomsApi.findRoomByContentKey(api, contentKey).catch(() => null);
      if (existing) setPublish({ publishedId: existing });
    }
  }
}
