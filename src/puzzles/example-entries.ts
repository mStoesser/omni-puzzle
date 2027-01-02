// The entries of example-index.ts, for scripts/example-index.ts and the test that the file is up to date.

import { levelFromMoves } from "../core/difficulty.ts";
import type { Level } from "../core/difficulty.ts";
import { loadDocument } from "../core/document.ts";
import type { Registry } from "../core/registry.ts";
import { progressKey } from "../core/storage.ts";
import type { Example } from "../core/types.ts";
import type { ExampleEntry } from "./index.ts";

export function exampleIndex(examples: readonly Example[], registry: Registry): ExampleEntry[] {
  return examples.map(({ id, doc: raw, title, lang }) => {
    const { doc, type } = loadDocument(raw, registry);
    const level: Level | null = type.measure ? type.measure(doc.data) : doc.meta.minMoves !== undefined ? levelFromMoves(type, doc.meta.minMoves) : null;
    return {
      id,
      type: doc.type,
      title: title ?? doc.meta.title,
      ...(lang ? { lang } : {}),
      ...(doc.meta.minMoves !== undefined ? { minMoves: doc.meta.minMoves } : {}),
      ...(level !== null ? { level } : {}),
      key: progressKey(doc),
    };
  });
}
