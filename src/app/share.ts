// Share links and the share sheet (M35, M38).

import { DocumentError, shareableDocument } from "../core/document.ts";
import * as editing from "../core/editor-session.ts";
import { formatAddress, linkMode } from "../core/router.ts";
import type { Route } from "../core/router.ts";
import { encodeDocument } from "../core/share.ts";
import { progressKey } from "../core/storage.ts";
import type { PuzzleDocument } from "../core/types.ts";
import type { MessageKey } from "../i18n/t.ts";
import { registry } from "../puzzles/index.ts";
import type { ShareDialogModel, SharePublish } from "../ui/components/share-dialog.ts";
import { isCurrent, patch, storage, store } from "./context.ts";
import { editorCheck, editorDocument } from "./editor.ts";
import { markShared } from "./library.ts";
import { exampleDoc } from "./play.ts";
import type { ErrorInfo } from "./state.ts";

/** Errors that a newer app version fixes (an unknown type, a newer format) offer a reload. */
export function linkError(error: unknown): ErrorInfo {
  const text = linkErrorText(error);
  if (text === TYPE_UNAVAILABLE.text) return TYPE_UNAVAILABLE;
  return text === "linkUnknownType" || text === "linkUnsupported" ? { text, reload: true } : { text };
}

function linkErrorText(error: unknown): MessageKey {
  if (!(error instanceof DocumentError)) return "linkInvalid";
  switch (error.code) {
    case "too-large":
      return "linkTooLarge";
    case "unsupported":
      return "linkUnsupported";
    case "unknown-type":
      return "linkUnknownType";
    case "type-not-loaded":
      return "typeUnavailable";
    case "invalid":
      return "linkInvalid";
  }
}

/** The code of a puzzle type could not be loaded (M86). */
export const TYPE_UNAVAILABLE: ErrorInfo = { text: "typeUnavailable", reload: true };

export function isTypeNotLoaded(error: unknown): boolean {
  return error instanceof DocumentError && error.code === "type-not-loaded";
}

/** The share sheet in the game has no publishing: that stays in the editor. */
export const NO_PUBLISH: SharePublish = { publishing: null, username: null, minMoves: null, theme: null, openPublish: () => {} };

export const shareActions = {
  copied: (ok: boolean) => {
    const share = store.get().share;
    if (!share) return;
    patch({ share: { ...share, copy: ok ? "copied" : "failed" } });
    if (ok && share.contentKey) markShared(share.contentKey);
  },
  sent: () => {
    const key = store.get().share?.contentKey;
    if (key) markShared(key);
  },
  toggleQr: () => store.set((state) => (state.share ? { ...state, share: { ...state.share, qr: !state.share.qr } } : state)),
  close: () => patch({ share: null }),
};

/** A share link; it opens in full screen (M41), or in escape mode for a puzzle with a result (M42). */
export function appUrl(route: Route, hasResult: boolean) {
  return `${location.origin}${location.pathname}${formatAddress(route, linkMode(hasResult))}`;
}

/**
 * M38: the share sheet in the game. Published puzzles (also the daily one) share their gallery link, chain steps the
 * chain, share links themselves; examples and own puzzles get a link with the whole puzzle, like in the editor.
 */
export async function openPlayShare() {
  const { play, route, chain } = store.get();
  if (!play?.shareable) return;
  const base: ShareDialogModel = { title: play.title, url: null, copy: "idle", contentKey: null, hasImages: false, qr: false };
  if (route.name === "chain" && chain) {
    return patch({ share: { ...base, title: chain.chain.title, chain: true, url: appUrl({ name: "chain", id: chain.chain.id, step: null }, false) } });
  }
  const hasResult = play.result !== undefined;
  if (play.published) return patch({ share: { ...base, url: appUrl({ name: "published", id: play.published.id }, hasResult) } });
  if (route.name === "shared") return patch({ share: { ...base, url: appUrl(route, hasResult) } });
  if (route.name !== "play") return;

  const raw = (await exampleDoc(route.id).catch(() => null)) ?? (await (await storage).getPuzzle(route.id))?.doc;
  if (!raw || !isCurrent(route)) return;
  let doc: PuzzleDocument;
  try {
    doc = shareableDocument(raw, registry);
  } catch (error) {
    console.warn(error); // it was played, so it loads; just in case
    return;
  }
  const own = play.origin === "own";
  const share: ShareDialogModel = {
    ...base,
    title: doc.meta.title,
    hasImages: (play.session.type.imageKeys?.(doc.data).length ?? 0) > 0,
    contentKey: own ? progressKey(doc) : null, // M35: an own puzzle sent by link is marked as shared
  };
  patch({ share });
  const url = appUrl({ name: "shared", code: await encodeDocument(doc) }, doc.meta.result !== undefined);
  store.set((state) => (state.share === share ? { ...state, share: { ...share, url } } : state));
}

export async function openShare() {
  const editor = store.get().editor;
  if (!editor || !editing.readiness(editorCheck(editor)).canShare) return;
  let doc: PuzzleDocument;
  try {
    doc = shareableDocument(editorDocument(editor), registry);
  } catch (error) {
    console.warn(error); // problems() let through a puzzle that validate rejects
    return;
  }
  const hasImages = (editor.type.imageKeys?.(doc.data).length ?? 0) > 0;
  const share: ShareDialogModel = { title: doc.meta.title, url: null, copy: "idle", hasImages, contentKey: progressKey(doc), qr: false };
  patch({ share });
  const url = appUrl({ name: "shared", code: await encodeDocument(doc) }, doc.meta.result !== undefined);
  store.set((state) => (state.share === share ? { ...state, share: { ...share, url } } : state));
}
