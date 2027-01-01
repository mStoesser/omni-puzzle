// Which puzzles were solved on this device.

import { loadDocument } from "../core/document.ts";
import { progressKey } from "../core/storage.ts";
import { examples, registry } from "../puzzles/index.ts";
import { storage, store } from "./context.ts";

export function isSolved(contentKey: string) {
  return store.get().progress.get(contentKey)?.solved === true;
}

async function loadProgress() {
  const records = await (await storage).listProgress();
  const keys = examples.map((e) => [e.id, progressKey(loadDocument(e.doc, registry).doc)] as const);
  store.set((state) => ({
    ...state,
    // Keep results recorded while loading.
    progress: new Map([...records.map((r) => [r.key, r] as const), ...state.progress]),
    exampleKeys: new Map(keys),
  }));
}

/** Loading starts with the app. */
export const progressLoaded: Promise<void> = loadProgress().catch((error: unknown) => console.warn("progress", error));
