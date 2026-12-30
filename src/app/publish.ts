// Publishing the edited puzzle.

import { ApiError } from "../core/api.ts";
import { shareableDocument } from "../core/document.ts";
import * as editing from "../core/editor-session.ts";
import { findByContentKey, publishErrorText, publishPuzzle } from "../core/published.ts";
import { contrastProblems } from "../core/puzzle-theme.ts";
import { progressKey } from "../core/storage.ts";
import type { PuzzleDocument } from "../core/types.ts";
import { registry } from "../puzzles/index.ts";
import type { PublishDialogModel } from "../ui/components/publish-dialog.ts";
import { setAccount } from "./account.ts";
import { InputProblem, api, patch, store } from "./context.ts";
import { editorCheck, editorDocument } from "./editor.ts";
import { imagesForUpload } from "./images.ts";
import { addPublishedKey } from "./library.ts";
import type { AppState } from "./state.ts";

export function publishing(state: AppState): "signed-in" | "signed-out" | null {
  if (!api) return null;
  return state.account.user && state.account.profile ? "signed-in" : "signed-out";
}

export function openPublish() {
  const state = store.get();
  const { editor, account } = state;
  if (!editor || !account.profile || publishing(state) !== "signed-in") return;
  if (!editing.readiness(editorCheck(editor)).canShare) return;
  const { themeRoles, themeFixed } = editor.type;
  // The publish function refuses a theme with too little contrast (M30); the share sheet disables the button too.
  if (editor.theme && themeRoles && contrastProblems(editor.theme, { roles: themeRoles, fixed: themeFixed }).length > 0) return;
  patch({
    share: null,
    publish: { title: editor.session.title, author: account.profile.username, description: editor.description.trim(), hasResult: editor.result.trim() !== "", state: "confirm", error: null, publishedId: null },
  });
}

export function setPublish(change: Partial<PublishDialogModel>) {
  store.set((state) => (state.publish ? { ...state, publish: { ...state.publish, ...change } } : state));
}

async function publish(description: string) {
  const { editor, publish: dialog } = store.get();
  if (!api || !editor || !dialog || dialog.state !== "confirm") return;
  let doc: PuzzleDocument;
  try {
    doc = shareableDocument(editorDocument(editor), registry);
  } catch (error) {
    console.warn(error); // problems() let through a puzzle that validate rejects
    setPublish({ error: publishErrorText(error) });
    return;
  }
  setPublish({ state: "busy", error: null, publishedId: null });
  try {
    const images = await imagesForUpload(editor.type.imageKeys?.(doc.data) ?? []);
    const id = await publishPuzzle(api, { doc, title: doc.meta.title, description, images });
    setPublish({ state: "done", publishedId: id });
    addPublishedKey(progressKey(doc)); // the server computes the same key
    setAccount({ publications: null }); // reload on the account page
  } catch (error) {
    console.warn(error);
    setPublish({ state: "confirm", error: error instanceof InputProblem ? error.text : publishErrorText(error) });
    if (error instanceof ApiError && error.code === "duplicate") {
      // Same key as the server computes: progressKey of the checked document.
      const existing = await findByContentKey(api, progressKey(doc)).catch(() => null);
      if (existing) setPublish({ publishedId: existing });
    }
  }
}

export const publishActions = {
  publish: (description: string) => void publish(description),
  close: () => patch({ publish: null }),
};
