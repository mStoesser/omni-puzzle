// Which puzzles were solved on this device.

import { storage, store } from "./context.ts";

export function isSolved(contentKey: string) {
  return store.get().progress.get(contentKey)?.solved === true;
}

async function loadProgress() {
  const records = await (await storage).listProgress();
  store.set((state) => ({
    ...state,
    // Keep results recorded while loading.
    progress: new Map([...records.map((r) => [r.key, r] as const), ...state.progress]),
  }));
}

/** Loading starts with the app. */
export const progressLoaded: Promise<void> = loadProgress().catch((error: unknown) => console.warn("progress", error));
