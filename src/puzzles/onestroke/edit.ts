import { pick } from "../../core/random.ts";
import type { Random } from "../../core/random.ts";
import { LIMITS, findProblems, pointsBetween, sameLine } from "./logic.ts";
import type { Line, OneStrokeData } from "./logic.ts";

/**
 * Draws from point to point, stopping at the points between. If all of it is already there in the same way, it is
 * taken away instead. Same object if nothing changes.
 */
export function drawLine(data: OneStrokeData, from: number, to: number, oneWay: boolean): OneStrokeData {
  const points = pointsBetween(data.width, from, to);
  if (points.length < 2) return data;
  const pieces = points.slice(1).map((b, i): Line => (oneWay ? [points[i]!, b, 1] : [points[i]!, b]));
  const there = (p: Line) => data.lines.some((l) => sameLine(l, p[0], p[1]) && l[2] === p[2] && (!p[2] || l[0] === p[0]));
  const others = data.lines.filter((l) => !pieces.some((p) => sameLine(l, p[0], p[1])));
  const lines = pieces.every(there) ? others : [...others, ...pieces];
  return lines.length > LIMITS.maxLines ? data : { ...data, lines };
}

/** Another size; lines that leave the grid are lost. */
export function resize(data: OneStrokeData, width: number, height: number): OneStrokeData {
  const { minSize, maxSize } = LIMITS;
  if (width < minSize || height < minSize || width > maxSize || height > maxSize) return data;
  const move = (p: number) => {
    const [x, y] = [p % data.width, Math.floor(p / data.width)];
    return x < width && y < height ? y * width + x : -1;
  };
  const lines = data.lines.map((l): Line => (l[2] ? [move(l[0]), move(l[1]), 1] : [move(l[0]), move(l[1])]));
  return { width, height, lines: lines.filter(([a, b]) => a >= 0 && b >= 0) };
}

/** Do two lines cross between their points? */
export function crosses(width: number, [a, b]: Line, [c, d]: Line): boolean {
  const at = (p: number) => [p % width, Math.floor(p / width)] as const;
  const side = (p: number, q: number, r: number) => {
    const [[px, py], [qx, qy], [rx, ry]] = [at(p), at(q), at(r)];
    return Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
  };
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

/** A random figure, drawn in one stroke, so there is always a way. No two lines cross. */
export function randomize(data: OneStrokeData, random: Random): OneStrokeData {
  const { width, height } = data;
  const goal = Math.min(LIMITS.maxLines, Math.round(width * height * 1.1) + 2);
  let best: Line[] = [];
  for (let i = 0; i < 40; i++) {
    let at = Math.floor(random() * width * height);
    const lines: Line[] = [];
    while (lines.length < goal) {
      const [x, y] = [at % width, Math.floor(at / width)];
      const ways: Line[] = [];
      for (const dy of [-1, 0, 1]) {
        for (const dx of [-1, 0, 1]) {
          const [nx, ny] = [x + dx, y + dy];
          if ((dx === 0 && dy === 0) || nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const line: Line = [at, ny * width + nx];
          if (!lines.some((l) => sameLine(l, line[0], line[1]) || crosses(width, l, line))) ways.push(line);
        }
      }
      if (ways.length === 0) break;
      const next = pick(ways, random);
      lines.push(next);
      at = next[1];
    }
    if (lines.length > best.length) best = lines;
    if (best.length === goal) break;
  }
  // In order of the points, so the data does not give the way away.
  const lines = best.map(([a, b]): Line => [Math.min(a, b), Math.max(a, b)]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const next = { width, height, lines };
  return findProblems(next).length === 0 ? next : data;
}
