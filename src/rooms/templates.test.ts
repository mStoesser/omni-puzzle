import assert from "node:assert/strict";
import { test } from "node:test";
import { COMPOSE_LIMITS, clampItemX, hasStates, parseComposition, unknownParts } from "./compose.ts";
import { BUILTIN_IMAGES } from "./logic.ts";
import { ROOM_TEMPLATES, templateOf } from "./templates.ts";

test("every template is a valid picture with known parts inside the frame and room for more items", () => {
  assert.equal(new Set(ROOM_TEMPLATES.map((x) => x.id)).size, ROOM_TEMPLATES.length);
  for (const { id, composition } of ROOM_TEMPLATES) {
    assert.deepEqual(parseComposition(JSON.parse(JSON.stringify(composition))), composition, id);
    assert.deepEqual(unknownParts(composition), [], id);
    assert.ok(composition.items.length >= 5 && composition.items.length <= COMPOSE_LIMITS.items / 2, id);
    for (const item of composition.items) assert.equal(clampItemX(item.part, item.x), item.x, `${id}: ${item.part}`);
    assert.equal(hasStates(composition), false, id); // switches belong to a room, a template has none
  }
});

test("every drawn picture has a rebuilt version", () => {
  for (const id of BUILTIN_IMAGES) assert.ok(templateOf(id), id);
  assert.equal(templateOf("moon"), null);
});
