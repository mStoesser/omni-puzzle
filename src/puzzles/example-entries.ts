// The entries of example-index.ts, for scripts/example-index.ts and the test that the file is up to date.

import { loadDocument } from "../core/document.ts";
import type { Registry } from "../core/registry.ts";
import { progressKey } from "../core/storage.ts";
import type { Example } from "../core/types.ts";
import type { ExampleEntry } from "./index.ts";

export function exampleIndex(examples: readonly Example[], registry: Registry): ExampleEntry[] {
  return examples.map(({ id, doc, title, lang }) => ({
    id,
    type: doc.type,
    title: title ?? doc.meta.title,
    ...(lang ? { lang } : {}),
    ...(doc.meta.minMoves !== undefined ? { minMoves: doc.meta.minMoves } : {}),
    key: progressKey(loadDocument(doc, registry).doc),
  }));
}
