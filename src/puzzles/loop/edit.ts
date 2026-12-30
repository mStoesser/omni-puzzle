import { shuffled } from "../../core/random.ts";
import type { Random } from "../../core/random.ts";
import { LIMITS, isLoop, linesAround, shapeOf, widthOf } from "./logic.ts";
import type { LoopData } from "./logic.ts";
import { analyze } from "./solver.ts";

const setAt = (rows: readonly string[], x: number, y: number, c: string) => rows.map((r, i) => (i === y ? r.slice(0, x) + c + r.slice(x + 1) : r));

/** Sets a number or "."; the same number again clears it. Same object if nothing changes. */
export function setCell(data: LoopData, tool: string, x: number, y: number): LoopData {
  const current = data.rows[y]?.[x];
  if (current === undefined || !/^[.0-3]$/.test(tool)) return data;
  const next = current === tool ? "." : tool;
  return next === current ? data : { ...data, rows: setAt(data.rows, x, y, next) };
}

export const emptyArea = (data: LoopData) => data.rows.map((r) => ".".repeat(r.length));

/** Puts cells into the shape or takes them out. */
export function paintArea(data: LoopData, cells: readonly { x: number; y: number }[], inside: boolean): LoopData {
  const before = data.area ?? emptyArea(data);
  const area = cells.reduce<readonly string[]>((rows, { x, y }) => (rows[y]?.[x] === undefined ? rows : setAt(rows, x, y, inside ? "#" : ".")), before);
  return area.join() === before.join() ? data : { ...data, area: [...area] };
}

/** Another size; what lies outside is lost. */
export function resize(data: LoopData, width: number, height: number): LoopData {
  const { minSize, maxSize } = LIMITS;
  if (width < minSize || height < minSize || width > maxSize || height > maxSize) return data;
  const fit = (rows: readonly string[]) => Array.from({ length: height }, (_, y) => (rows[y] ?? "").slice(0, width).padEnd(width, "."));
  return data.area ? { rows: fit(data.rows), area: fit(data.area) } : { rows: fit(data.rows) };
}

/** The border of a shape as edges; null if it is not one single closed line (parts, holes, cells touching at a corner). */
export function borderOf(area: readonly string[]): string | null {
  const shape = shapeOf(area[0]!.length, area.length);
  const count = new Array<number>(shape.edges).fill(0);
  [...area.join("")].forEach((c, i) => {
    if (c === "#") for (const e of shape.ofCell[i]!) count[e]!++;
  });
  const edges = count.map((n) => (n === 1 ? "-" : ".")).join("");
  return isLoop(shape, edges) ? edges : null;
}

/** All numbers of a shape; null if the shape is not possible. */
export function allNumbers(area: readonly string[]): LoopData | null {
  const border = borderOf(area);
  if (!border) return null;
  const width = area[0]!.length;
  const cells = linesAround(shapeOf(width, area.length), border).map((n) => (n > 3 ? "." : String(n)));
  return { rows: area.map((_, y) => cells.slice(y * width, (y + 1) * width).join("")) };
}

/** Numbers that leave only this shape, most of them needed. If even all of them leave another one, all are there. */
export function numbersFor(area: readonly string[], random: Random): LoopData | null {
  const all = allNumbers(area);
  if (!all || analyze(all).status !== "unique") return all;
  let data = all;
  const cells = Array.from({ length: area.length * area[0]!.length }, (_, i) => i);
  // Some cells keep their number anyway, sometimes more, sometimes fewer: otherwise every board would be hard.
  const tried = Math.ceil(cells.length * (1 - random() * 0.4));
  for (const i of shuffled(cells, random).slice(0, tried)) {
    const less: LoopData = { rows: setAt(data.rows, i % widthOf(data), Math.floor(i / widthOf(data)), ".") };
    // Few steps only: a board that takes long to check is no fun either.
    if (analyze(less, 60).status === "unique") data = less;
  }
  return data;
}

/** A random shape with one border, grown cell by cell. */
export function randomArea(width: number, height: number, random: Random): string[] {
  const inside = new Set([Math.floor(random() * width * height)]);
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= width || y >= height ? false : inside.has(y * width + x));
  const ring = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]] as const;
  const goal = Math.round(width * height * (0.5 + random() * 0.1));
  for (let i = 0; i < width * height * 40 && inside.size < goal; i++) {
    const [x, y] = [Math.floor(random() * width), Math.floor(random() * height)];
    if (at(x, y)) continue;
    const near = ring.map(([dx, dy]) => at(x + dx, y + dy));
    // Exactly one run of neighbors around the cell, and it touches a side: no holes, no cells touching at a corner.
    if (near.filter((v, k) => v && !near[(k + 7) % 8]).length !== 1) continue;
    const sides = near.filter((v, k) => v && k % 2 === 0).length;
    if (sides === 0 || (sides > 1 && random() < 0.75)) continue;
    inside.add(y * width + x);
  }
  return Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => (at(x, y) ? "#" : ".")).join(""));
}

/** A random board of this size; null if none was found. */
export function randomize(data: LoopData, random: Random): LoopData | null {
  for (let i = 0; i < 20; i++) {
    const next = numbersFor(randomArea(widthOf(data), data.rows.length, random), random);
    if (next && analyze(next).status === "unique") return next;
  }
  return null;
}
