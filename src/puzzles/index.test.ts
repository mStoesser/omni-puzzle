import { test } from "node:test";
import assert from "node:assert/strict";
import { examples, registry } from "./all.ts";
import { exampleIndex } from "./example-entries.ts";
import { EXAMPLE_INDEX } from "./example-index.ts";
import { typeInfos, typeLoader } from "./index.ts";

test("every listed type loads its own code, with the same name, symbol, color and group", async () => {
  for (const info of typeInfos.all()) {
    const module = await typeLoader.load(info.id);
    assert.equal(module?.type.id, info.id);
    for (const [key, value] of Object.entries(info)) assert.equal(module.type[key as keyof typeof info], value, `${info.id}.${key}`);
    assert.ok(module.examples.length > 0 && module.examples.every((e) => e.doc.type === info.id), info.id);
  }
  assert.equal(registry.all().length, typeInfos.all().length);
});

test("the example index is up to date (npm run examples)", () => {
  assert.deepEqual(EXAMPLE_INDEX, exampleIndex(examples, registry));
  assert.equal(new Set(EXAMPLE_INDEX.map((e) => e.id)).size, EXAMPLE_INDEX.length);
});
