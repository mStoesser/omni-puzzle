import type { ImageRef } from "../../core/images.ts";
import { pick, shuffled } from "../../core/random.ts";
import type { Random } from "../../core/random.ts";
import { CHANGES, FORMATS, LIMITS, createDefault, isScene, spotsAt } from "./logic.ts";
import type { DifferencesData, Format, PhotoData, SceneData, Shape, Thing } from "./logic.ts";

// Pure editing operations. Each returns the same object if nothing changes.

const SKY: readonly Shape[] = ["sun", "cloud", "balloon", "bird", "kite"];
const GROUND: readonly Shape[] = ["house", "tree", "flower", "car", "mushroom", "snail"];

/** Width of the grid the things are spread over: few, some or many things. */
export const CROWDS = [250, 195, 160] as const;

/** From where on the ground begins, as part of the height. */
export const HORIZON = 0.38;

/** Sizes of a new spot in photos; a tap on a spot takes the next one, after the last it is gone. */
export const RADII = [60, 100, 150] as const;

const changed = (data: SceneData) => data.scene.filter((thing) => thing.change).length;

/** A new scene with things that do not touch, and the same number of differences. */
export function randomScene(data: DifferencesData, cell: number, random: Random): SceneData {
  const [width, height] = FORMATS[data.format];
  const [columns, rows] = [Math.round(width / cell), Math.round(height / cell)];
  const [w, h] = [width / columns, height / rows];
  const scene: Thing[] = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      if (random() < 0.12) continue;
      const size = Math.round(Math.min(w, h) * (0.68 + 0.24 * random()));
      const near = (at: number, unit: number) => Math.round((at + 0.5) * unit + (random() - 0.5) * (unit - size));
      const y = near(row, h);
      scene.push({ shape: pick(y < height * HORIZON ? SKY : GROUND, random), x: near(column, w), y, size, color: Math.floor(random() * LIMITS.colors) });
    }
  }
  return setCount({ format: data.format, scene }, isScene(data) ? Math.max(1, changed(data)) : 5, random);
}

/** Adds or takes away differences until there are `count`. */
export function setCount(data: SceneData, count: number, random: Random): SceneData {
  const now = changed(data);
  if (count === now || count < 1 || count > LIMITS.maxSpots) return data;
  const candidates = shuffled(data.scene.flatMap((thing, i) => (Boolean(thing.change) === count < now ? [i] : [])), random).slice(0, Math.abs(count - now));
  if (candidates.length === 0) return data;
  return { ...data, scene: data.scene.map(({ change: _, ...thing }, i) => (!candidates.includes(i) ? data.scene[i]! : count < now ? thing : { ...thing, change: pick(CHANGES, random) })) };
}

/** Gives the thing at x, y the next kind of difference; after the last one it is the same on both sides again. */
export function cycleChange(data: SceneData, x: number, y: number): SceneData {
  const hit = spotsAt(data.scene.map((thing) => ({ x: thing.x, y: thing.y, r: thing.size / 2 })), x, y)[0];
  if (hit === undefined) return data;
  const { change, ...thing } = data.scene[hit]!;
  if (!change && changed(data) >= LIMITS.maxSpots) return data;
  const next = CHANGES[change ? CHANGES.indexOf(change) + 1 : 0];
  return { ...data, scene: data.scene.map((old, i) => (i === hit ? { ...thing, ...(next && { change: next }) } : old)) };
}

/** A new spot, or the next size of the one that is there. */
export function tapSpot(data: PhotoData, x: number, y: number): PhotoData {
  const hit = spotsAt(data.spots, x, y)[0];
  if (hit === undefined) return data.spots.length >= LIMITS.maxSpots ? data : { ...data, spots: [...data.spots, { x, y, r: RADII[0] }] };
  const r = RADII.find((radius) => radius > data.spots[hit]!.r);
  return { ...data, spots: data.spots.flatMap((spot, i) => (i !== hit ? [spot] : r ? [{ ...spot, r }] : [])) };
}

export function setPhoto(data: PhotoData, side: "left" | "right", image: ImageRef | null): PhotoData {
  const { [side]: _, ...rest } = data;
  return image ? { ...rest, [side]: image } : rest;
}

/** Everything keeps its place relative to the picture. */
export function setFormat(data: DifferencesData, format: Format): DifferencesData {
  if (format === data.format) return data;
  const [kx, ky] = [0, 1].map((i) => FORMATS[format][i]! / FORMATS[data.format][i]!) as [number, number];
  const move = <T extends { x: number; y: number }>(p: T): T => ({ ...p, x: Math.round(p.x * kx), y: Math.round(p.y * ky) });
  if (!isScene(data)) return { ...data, format, spots: data.spots.map(move) };
  // Things that move closer together also shrink, so they still do not touch.
  const k = Math.min(1, kx, ky);
  return { format, scene: data.scene.map((thing) => ({ ...move(thing), size: Math.max(LIMITS.minSize, Math.round(thing.size * k)) })) };
}

export function setKind(data: DifferencesData, kind: "scene" | "photos"): DifferencesData {
  if (isScene(data) === (kind === "scene")) return data;
  return kind === "photos" ? { format: data.format, spots: [] } : setFormat(createDefault(), data.format);
}
