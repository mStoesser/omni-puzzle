import { parseImageRef } from "../../core/images.ts";
import type { ImageRef } from "../../core/images.ts";

// Spot the difference: two pictures that are alike except for a few places. Every tap is a move, so guessing costs.
// The pictures are two photos of one's own, or a drawn scene whose changed things differ on the right.

export const FORMATS = { landscape: [1000, 750], square: [1000, 1000], portrait: [750, 1000] } as const;
export type Format = keyof typeof FORMATS;

export const SHAPES = ["sun", "cloud", "balloon", "bird", "kite", "house", "tree", "flower", "car", "mushroom", "snail"] as const;
export type Shape = (typeof SHAPES)[number];

/** What is different on the right: missing there, missing on the left, another color, smaller, upside down. */
export const CHANGES = ["gone", "new", "color", "size", "turn"] as const;
export type Change = (typeof CHANGES)[number];

/** A thing in a drawn scene; x, y is its middle. */
export type Thing = { shape: Shape; x: number; y: number; size: number; color: number; change?: Change };

/** A place in the photos where they differ. */
export type Spot = { x: number; y: number; r: number };

export type SceneData = { format: Format; scene: Thing[] };
export type PhotoData = { format: Format; left?: ImageRef; right?: ImageRef; spots: Spot[] };
export type DifferencesData = SceneData | PhotoData;

/** `miss`: where the last tap found nothing. */
export type DifferencesState = { found: readonly number[]; miss?: readonly [number, number] };
export type DifferencesMove = { x: number; y: number };

export const LIMITS = { maxSpots: 12, maxThings: 40, minSize: 60, maxSize: 260, minRadius: 30, maxRadius: 250, colors: 6 } as const;

/** A tap this close always counts, however small the spot: about 22 px on a phone. */
export const REACH = 65;

export type ProblemCode = "no-photos" | "same-photo" | "image-no-alt" | "no-spots";

export const isScene = (data: DifferencesData): data is SceneData => "scene" in data;

/** The places to find. */
export function spotsOf(data: DifferencesData): Spot[] {
  if (!isScene(data)) return data.spots;
  return data.scene.flatMap(({ x, y, size, change }) => (change ? [{ x, y, r: Math.max(REACH, Math.round(size * 0.6)) }] : []));
}

export function createDefault(): DifferencesData {
  return {
    format: "landscape",
    scene: [
      { shape: "sun", x: 160, y: 130, size: 170, color: 1 },
      { shape: "cloud", x: 500, y: 140, size: 180, color: 2, change: "size" },
      { shape: "balloon", x: 840, y: 150, size: 180, color: 0, change: "color" },
      { shape: "tree", x: 170, y: 420, size: 220, color: 3 },
      { shape: "house", x: 500, y: 430, size: 230, color: 0 },
      { shape: "flower", x: 820, y: 430, size: 140, color: 5 },
      { shape: "car", x: 320, y: 640, size: 170, color: 2 },
      { shape: "mushroom", x: 680, y: 640, size: 130, color: 0, change: "gone" },
    ],
  };
}

export function findProblems(data: DifferencesData): ProblemCode[] {
  const problems: ProblemCode[] = [];
  if (!isScene(data)) {
    const { left, right } = data;
    if (!left || !right) problems.push("no-photos");
    else {
      if (left.key === right.key) problems.push("same-photo");
      if (left.alt.trim() === "" || right.alt.trim() === "") problems.push("image-no-alt");
    }
  }
  if (spotsOf(data).length === 0) problems.push("no-spots");
  return problems;
}

export function validate(raw: unknown): DifferencesData {
  const data = parseDraft(raw);
  const problems = findProblems(data);
  if (problems.length > 0) throw new Error(`invalid puzzle: ${problems.join(", ")}`);
  return data;
}

const within = (n: unknown, min: number, max: number): n is number => Number.isInteger(n) && (n as number) >= min && (n as number) <= max;

/** Checks only the structure and returns a clean copy; editor drafts may still have problems. */
export function parseDraft(raw: unknown): DifferencesData {
  const { format, scene, left, right, spots } = (raw ?? {}) as Partial<Record<keyof SceneData | keyof PhotoData, unknown>>;
  if (typeof format !== "string" || !Object.hasOwn(FORMATS, format)) throw new Error("format");
  const [width, height] = FORMATS[format as Format];
  const inside = (p: { x: unknown; y: unknown }): p is { x: number; y: number } => within(p.x, 0, width) && within(p.y, 0, height);
  if (scene !== undefined) {
    if (!Array.isArray(scene) || scene.length > LIMITS.maxThings) throw new Error("scene");
    const things = scene.map((item: unknown): Thing => {
      const thing = (item ?? {}) as Thing;
      const { shape, x, y, size, color, change } = thing;
      if (!SHAPES.includes(shape) || !inside(thing)) throw new Error("thing");
      if (!within(size, LIMITS.minSize, LIMITS.maxSize) || !within(color, 0, LIMITS.colors - 1)) throw new Error("thing look");
      if (change !== undefined && !CHANGES.includes(change)) throw new Error("change");
      return { shape, x, y, size, color, ...(change && { change }) };
    });
    if (things.filter((thing) => thing.change).length > LIMITS.maxSpots) throw new Error("changes");
    return { format: format as Format, scene: things };
  }
  if (!Array.isArray(spots) || spots.length > LIMITS.maxSpots) throw new Error("spots");
  return {
    format: format as Format,
    ...(left !== undefined && { left: parseImageRef(left) }),
    ...(right !== undefined && { right: parseImageRef(right) }),
    spots: spots.map((item: unknown) => {
      const spot = (item ?? {}) as Spot;
      if (!inside(spot) || !within(spot.r, LIMITS.minRadius, LIMITS.maxRadius)) throw new Error("spot");
      return { x: spot.x, y: spot.y, r: spot.r };
    }),
  };
}

export const imageKeys = (data: DifferencesData): string[] =>
  isScene(data) ? [] : [...new Set([data.left, data.right].flatMap((image) => (image ? [image.key] : [])))];

export function initState(): DifferencesState {
  return { found: [] };
}

/** The spots a tap reaches, the nearest first. */
export function spotsAt(spots: readonly Spot[], x: number, y: number): number[] {
  const far = (i: number) => Math.hypot(spots[i]!.x - x, spots[i]!.y - y);
  return spots.flatMap((spot, i) => (far(i) <= Math.max(spot.r, REACH) ? [i] : [])).sort((a, b) => far(a) - far(b));
}

export function applyMove(data: DifferencesData, state: DifferencesState, move: DifferencesMove): DifferencesState | null {
  const { x, y } = move ?? {};
  const [width, height] = FORMATS[data.format];
  if (!within(x, 0, width) || !within(y, 0, height) || isSolved(data, state)) return null;
  const hits = spotsAt(spotsOf(data), x, y);
  const hit = hits.find((i) => !state.found.includes(i));
  if (hit !== undefined) return { found: [...state.found, hit].sort((a, b) => a - b) };
  return hits.length > 0 ? null : { found: state.found, miss: [x, y] };
}

export function isSolved(data: DifferencesData, state: DifferencesState): boolean {
  return state.found.length === spotsOf(data).length;
}
