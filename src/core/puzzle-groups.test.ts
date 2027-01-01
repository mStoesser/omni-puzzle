import { test } from "node:test";
import assert from "node:assert/strict";
import { registry } from "../puzzles/index.ts";
import { PUZZLE_GROUPS, groupTypes, isPuzzleGroup } from "./puzzle-groups.ts";

test("every puzzle type is in exactly one group and no group is empty", () => {
  const groups = groupTypes(registry.all());
  assert.deepEqual(groups.map((g) => g.group), [...PUZZLE_GROUPS]);
  const ids = groups.flatMap((g) => g.types.map((type) => type.id));
  assert.deepEqual(ids.sort(), registry.all().map((type) => type.id).sort());
});

test("groupTypes can be limited to one group and leaves out empty ones", () => {
  const [only, ...rest] = groupTypes(registry.all(), "numbers");
  assert.equal(rest.length, 0);
  assert.ok(only!.types.every((type) => type.group === "numbers"));
  assert.deepEqual(groupTypes(only!.types, "words"), []);
  assert.equal(groupTypes(only!.types).length, 1);
});

test("isPuzzleGroup", () => {
  assert.equal(isPuzzleGroup("logic"), true);
  for (const value of ["Logic", "", null, 1]) assert.equal(isPuzzleGroup(value), false);
});
