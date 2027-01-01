import { test } from "node:test";
import assert from "node:assert/strict";
import { DocumentError } from "./document.ts";
import { counterType } from "./test-fixtures.ts";
import { createTypeLoader, roomTypeIds, typeIdsOf } from "./type-loader.ts";
import type { TypeModule } from "./type-loader.ts";
import type { AnyPuzzleType } from "./types.ts";

const counter: TypeModule = { type: counterType as unknown as AnyPuzzleType, examples: [] };
const settled = () => new Promise((resolve) => setImmediate(resolve));

test("a type is imported once; until then the registry refuses it", async () => {
  let imports = 0;
  const loader = createTypeLoader({ counter: async () => (imports++, counter) });
  assert.throws(() => loader.registry.get("counter"), (e) => e instanceof DocumentError && e.code === "type-not-loaded");
  assert.equal(loader.registry.get("missing"), undefined);
  assert.equal(await loader.load("missing"), null);
  assert.deepEqual(await Promise.all([loader.load("counter"), loader.load("counter")]), [counter, counter]);
  await loader.loadAll(["counter", "counter", "missing"]);
  assert.equal(imports, 1);
  assert.equal(loader.registry.get("counter"), counter.type);
  assert.deepEqual(loader.registry.all(), [counter.type]);
});

test("a failed load can be repeated", async (t) => {
  t.mock.method(console, "warn", () => {});
  let online = false;
  const loader = createTypeLoader({ counter: async () => { if (!online) throw new Error("offline"); return counter; } });
  await assert.rejects(loader.load("counter"));
  await loader.loadAll(["counter"]); // does not reject
  assert.equal(loader.isLoaded("counter"), false);
  online = true;
  assert.equal(await loader.load("counter"), counter);
});

test("rendering asks for a type and is told when it is there; after a failure it asks again only later", async (t) => {
  t.mock.method(console, "warn", () => {});
  let imports = 0;
  let online = false;
  let time = 0;
  let renders = 0;
  const loader = createTypeLoader({ counter: async () => { imports++; if (!online) throw new Error("offline"); return counter; } }, () => time);
  loader.onLoad(() => renders++);
  loader.want("missing");
  loader.want("counter");
  loader.want("counter");
  await settled();
  loader.want("counter");
  await settled();
  assert.deepEqual([imports, renders], [1, 0]);
  online = true;
  time = 60_000;
  assert.equal(loader.want("counter"), undefined);
  await settled();
  assert.equal(loader.want("counter"), counter.type);
  assert.deepEqual([imports, renders], [2, 1]);
});

test("finds the types of unchecked documents and rooms", () => {
  assert.deepEqual([typeIdsOf({ type: "laser" }), typeIdsOf({ type: 1 }), typeIdsOf(null)], [["laser"], [], []]);
  assert.deepEqual(roomTypeIds({ data: { puzzles: [{ doc: { type: "laser" } }, { doc: null }, 3, { doc: { type: "quiz" } }] } }), ["laser", "quiz"]);
  for (const broken of [null, {}, { data: null }, { data: { puzzles: "x" } }]) assert.deepEqual(roomTypeIds(broken), []);
});
