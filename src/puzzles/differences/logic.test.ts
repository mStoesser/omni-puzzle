import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, createDefault, findProblems, imageKeys, initState, isSolved, parseDraft, spotsAt, spotsOf, validate } from "./logic.ts";
import type { PhotoData, SceneData } from "./logic.ts";

const scene = createDefault() as SceneData;
const [a, b] = ["a".repeat(64), "b".repeat(64)];
const photos: PhotoData = { format: "square", left: { key: a, alt: "one" }, right: { key: b, alt: "two" }, spots: [{ x: 100, y: 100, r: 30 }, { x: 500, y: 500, r: 100 }, { x: 560, y: 500, r: 100 }] };

test("validate returns a clean copy of both kinds", () => {
  assert.deepEqual(validate({ ...scene, extra: 1 }), scene);
  assert.deepEqual(validate({ ...photos, extra: 1 }), photos);
  assert.deepEqual(imageKeys(photos), [a, b]);
  assert.deepEqual(imageKeys({ ...photos, right: photos.left! }), [a]);
  assert.deepEqual(imageKeys(scene), []);
});

test("parseDraft refuses broken data", () => {
  const thing = scene.scene[0]!;
  const things = [null, { ...thing, shape: "toString" }, { ...thing, x: -1 }, { ...thing, y: 751 }, { ...thing, x: 1.5 }, { ...thing, size: 10 }, { ...thing, color: 6 }, { ...thing, change: "big" }];
  const spots = [null, { x: 1, y: 1 }, { x: 1, y: 1, r: 5 }, { x: 1001, y: 1, r: 50 }];
  const bad = [null, {}, { format: "wide", scene: [] }, { format: "toString", scene: [] }, { format: "square" }, { format: "square", scene: {} }, { ...scene, scene: Array(41).fill(thing) }, { ...scene, scene: Array(13).fill({ ...thing, change: "gone" }) }, { ...photos, left: { key: "x", alt: "" } }, { ...photos, spots: Array(13).fill(photos.spots[0]) }, ...things.map((t) => ({ ...scene, scene: [t] })), ...spots.map((s) => ({ ...photos, spots: [s] }))];
  for (const raw of bad) assert.throws(() => parseDraft(raw), JSON.stringify(raw));
});

test("findProblems", () => {
  assert.deepEqual(findProblems({ format: "square", scene: [] }), ["no-spots"]);
  assert.deepEqual(findProblems({ format: "square", spots: [] }), ["no-photos", "no-spots"]);
  assert.deepEqual(findProblems({ ...photos, right: { key: a, alt: " " } }), ["same-photo", "image-no-alt"]);
  assert.throws(() => validate({ format: "square", spots: [] }));
});

test("a tap finds the nearest spot, small ones from a little further away", () => {
  assert.deepEqual(spotsAt(photos.spots, 540, 500), [2, 1]);
  assert.deepEqual(spotsAt(photos.spots, 160, 100), [0]);
  let state = applyMove(photos, initState(), { x: 540, y: 500 })!;
  assert.deepEqual(state, { found: [2] });
  state = applyMove(photos, state, { x: 540, y: 500 })!;
  assert.deepEqual(state, { found: [1, 2] });
  assert.equal(applyMove(photos, state, { x: 540, y: 500 }), null, "nothing left there, no move");
  state = applyMove(photos, state, { x: 900, y: 100 })!;
  assert.deepEqual(state, { found: [1, 2], miss: [900, 100] });
  state = applyMove(photos, state, { x: 100, y: 100 })!;
  assert.deepEqual(state, { found: [0, 1, 2] });
  assert.ok(isSolved(photos, state));
  assert.equal(applyMove(photos, state, { x: 900, y: 100 }), null);
});

test("impossible taps", () => {
  for (const move of [null, {}, { x: -1, y: 0 }, { x: 0, y: 1001 }, { x: 0.5, y: 0 }, { x: "1", y: 1 }]) assert.equal(applyMove(photos, initState(), move as never), null);
});

test("the changed things of a scene are its spots", () => {
  assert.deepEqual(spotsOf(scene).map((s) => [s.x, s.y]), [[500, 140], [840, 150], [680, 640]]);
});
