import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { CROWDS, cycleChange, randomScene, setCount, setFormat, setKind, setPhoto, tapSpot } from "./edit.ts";
import { FORMATS, createDefault, parseDraft, spotsOf, validate } from "./logic.ts";
import type { Format, PhotoData, SceneData } from "./logic.ts";

const scene = createDefault() as SceneData;

test("random scenes: things inside, not touching, as many differences as before", () => {
  for (const format of Object.keys(FORMATS) as Format[]) {
    for (const cell of CROWDS) {
      for (let seed = 0; seed < 20; seed++) {
        const next = validate(randomScene({ ...scene, format }, cell, seeded(seed))) as SceneData;
        assert.equal(spotsOf(next).length, 3);
        next.scene.forEach((p, i) => {
          assert.ok(Math.min(p.x, p.y, FORMATS[format][0] - p.x, FORMATS[format][1] - p.y) >= p.size / 2 - 1);
          for (const q of next.scene.slice(i + 1)) assert.ok(Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) >= (p.size + q.size) / 2 - 2);
        });
      }
    }
  }
});

test("setCount adds and removes only as many as needed", () => {
  const more = setCount(scene, 6, seeded(1));
  assert.equal(spotsOf(more).length, 6);
  assert.ok(scene.scene.every((thing, i) => !thing.change || more.scene[i] === thing));
  assert.equal(spotsOf(setCount(more, 1, seeded(1))).length, 1);
  assert.equal(setCount(scene, 3, seeded(1)), scene);
  assert.equal(setCount(scene, 13, seeded(1)), scene);
  assert.equal(spotsOf(setCount(scene, 12, seeded(1))).length, 8, "no more than there are things");
});

test("tapping a thing goes through all differences", () => {
  let next = scene;
  const seen = Array.from({ length: 6 }, () => (next = cycleChange(next, 160, 130)).scene[0]!.change);
  assert.deepEqual(seen, ["gone", "new", "color", "size", "turn", undefined]);
  assert.deepEqual(next, scene);
  assert.equal(cycleChange(scene, 500, 280), scene);
});

test("spots in photos: new, larger, gone", () => {
  let next: PhotoData = { format: "square", spots: [] };
  const seen = Array.from({ length: 4 }, () => (next = tapSpot(next, 200, 300)).spots.map((s) => s.r));
  assert.deepEqual(seen, [[60], [100], [150], []]);
});

test("kind, photos and format", () => {
  const empty = setKind(scene, "photos") as PhotoData;
  assert.deepEqual(empty, { format: "landscape", spots: [] });
  assert.equal(setKind(empty, "photos"), empty);
  assert.deepEqual(setKind(empty, "scene"), scene);
  const image = { key: "a".repeat(64), alt: "" };
  const one = setPhoto(empty, "right", image);
  assert.deepEqual(one.right, image);
  assert.deepEqual(setPhoto(one, "right", null), empty);
  assert.deepEqual(setFormat({ ...empty, spots: [{ x: 1000, y: 750, r: 60 }] }, "portrait"), { format: "portrait", spots: [{ x: 750, y: 1000, r: 60 }] });
  for (const format of Object.keys(FORMATS) as Format[]) assert.deepEqual(parseDraft(setFormat(scene, format)), setFormat(scene, format));
});
