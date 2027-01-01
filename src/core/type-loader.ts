// Puzzle types loaded on demand (M86): each type is a chunk of its own. Pure; the imports are in puzzles/index.ts.

import { DocumentError, isRecord } from "./document.ts";
import type { Registry } from "./registry.ts";
import type { AnyPuzzleType, Example } from "./types.ts";

/** What a type's index.ts exports. */
export type TypeModule = { type: AnyPuzzleType; examples: readonly Example[] };

export type TypeLoader = {
  /**
   * The loaded types. `get` throws a DocumentError "type-not-loaded" for a known type that is not loaded, so a
   * forgotten or failed load is never mistaken for an unknown type.
   */
  registry: Registry;
  isLoaded(id: string): boolean;
  /** null for an unknown type; rejects if its code cannot be loaded (the next call tries again). */
  load(id: string): Promise<TypeModule | null>;
  /** Loads several types; never rejects. What could not be loaded shows when the registry is asked for it. */
  loadAll(ids: Iterable<string>): Promise<void>;
  /** For rendering: the type if it is loaded; otherwise it starts loading and `onLoad` is called once it is there. */
  want(id: string): AnyPuzzleType | undefined;
  /** Called after each type loaded for `want`. */
  onLoad(listener: () => void): void;
};

/** After a failed load, rendering asks again only after this time (it may run every second). */
const RETRY_MS = 30_000;

export function createTypeLoader(imports: Readonly<Record<string, () => Promise<TypeModule>>>, now: () => number = Date.now): TypeLoader {
  const known = new Map(Object.entries(imports));
  const loaded = new Map<string, TypeModule>();
  const loading = new Map<string, Promise<TypeModule>>();
  const failedAt = new Map<string, number>();
  let notify = () => {};

  function load(id: string): Promise<TypeModule | null> {
    const ready = loaded.get(id);
    if (ready) return Promise.resolve(ready);
    const load = known.get(id);
    if (!load) return Promise.resolve(null);
    let promise = loading.get(id);
    if (!promise) {
      promise = load().then(
        (module) => {
          loaded.set(id, module);
          return module;
        },
        (error: unknown) => {
          failedAt.set(id, now());
          throw error;
        },
      );
      loading.set(id, promise);
      const done = () => loading.delete(id);
      promise.then(done, done);
    }
    return promise;
  }

  return {
    registry: {
      get: (id) => {
        const module = loaded.get(id);
        if (!module && known.has(id)) throw new DocumentError("type-not-loaded", id);
        return module?.type;
      },
      all: () => [...loaded.values()].map((m) => m.type),
    },
    isLoaded: (id) => loaded.has(id),
    load,
    loadAll: async (ids) => {
      const results = await Promise.allSettled([...new Set(ids)].map(load));
      for (const r of results) if (r.status === "rejected") console.warn("puzzle type", r.reason);
    },
    want: (id) => {
      const module = loaded.get(id);
      if (module) return module.type;
      if (known.has(id) && !loading.has(id) && now() - (failedAt.get(id) ?? -Infinity) >= RETRY_MS) {
        load(id).then(notify, (error: unknown) => console.warn("puzzle type", error));
      }
      return undefined;
    },
    onLoad: (listener) => {
      notify = listener;
    },
  };
}

/** The type of an unchecked document, for loading it first; [] if it has none. */
export function typeIdsOf(doc: unknown): string[] {
  return isRecord(doc) && typeof doc.type === "string" ? [doc.type] : [];
}

/** The types of the puzzles in an unchecked escape room. */
export function roomTypeIds(room: unknown): string[] {
  const puzzles = isRecord(room) && isRecord(room.data) ? room.data.puzzles : undefined;
  return Array.isArray(puzzles) ? puzzles.flatMap((p: unknown) => (isRecord(p) ? typeIdsOf(p.doc) : [])) : [];
}
