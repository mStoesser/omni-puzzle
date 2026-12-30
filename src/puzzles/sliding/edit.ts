import type { ImageRef } from "../../core/images.ts";
import type { Random } from "../../core/random.ts";
import { LIMITS, goalOf, slide } from "./logic.ts";
import type { SlidingData } from "./logic.ts";

/** Slides a tile, like in the game, so every board stays solvable. */
export function slideTile(data: SlidingData, cell: number): SlidingData {
  const start = slide(data.start, data.width, cell);
  return start ? { ...data, start } : data;
}

/** Many random slides from the finished board, never straight back. */
export function shuffle(data: SlidingData, random: Random, slides = data.start.length * 25): SlidingData {
  const { width } = data;
  let start = goalOf(data.start.length);
  let before = -1;
  // One more round if chance led back to the start.
  for (let i = 0; i < slides || start.every((tile, c) => tile === (c + 1) % start.length); i++) {
    const gap = start.indexOf(0);
    const ways = [gap - width, gap + width, gap % width > 0 ? gap - 1 : -1, gap % width < width - 1 ? gap + 1 : -1].filter((c) => c >= 0 && c < start.length && c !== before);
    before = gap;
    start = slide(start, width, ways[Math.floor(random() * ways.length)]!)!;
  }
  return { ...data, start };
}

/** Another size, shuffled anew: tiles of another board have no place on this one. */
export function resize(data: SlidingData, width: number, height: number, random: Random): SlidingData {
  const fits = (n: number) => n >= LIMITS.minSize && n <= LIMITS.maxSize;
  if (!fits(width) || !fits(height)) return data;
  return shuffle({ ...data, width, height, start: goalOf(width * height) }, random);
}

export function setImage(data: SlidingData, image: ImageRef | null): SlidingData {
  const { image: _, numbers, ...rest } = data;
  return image ? { ...rest, image, ...(numbers ? { numbers } : {}) } : rest;
}

export function setNumbers(data: SlidingData, on: boolean): SlidingData {
  const { numbers: _, ...rest } = data;
  return on && data.image ? { ...rest, numbers: true } : rest;
}
