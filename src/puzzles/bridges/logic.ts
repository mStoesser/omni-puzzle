import { analyze } from "./solver.ts";

// Bridges (Hashiwokakero): connect all islands. The number on an island says how many bridges it has; at most two
// bridges between the same islands, straight ones only, and they never cross.

export type BridgesData = {
  /** "1"–"8" = island, "." = water. */
  rows: string[];
};

/** Bridges per link (see linksOf), one digit each. */
export type BridgesState = { bridges: string };

/** One bridge more on this link; after the most possible it is empty again. */
export type BridgesMove = { link: number };

export const LIMITS = { minSize: 5, maxSize: 11, minIslands: 3 } as const;

export type ProblemCode = "too-few" | "touching" | "unsolvable" | "ambiguous" | "too-hard";

/** Two islands that see each other, with the cells between them. */
export type Link = { a: number; b: number; max: number; vertical: boolean; between: readonly number[]; crosses: readonly number[] };

export const widthOf = (data: BridgesData) => data.rows[0]!.length;
export const islandsOf = (data: BridgesData) => [...data.rows.join("")].flatMap((c, i) => (c === "." ? [] : [i]));

const linkLists = new WeakMap<BridgesData, readonly Link[]>();

/** All possible links, by the first island and right before down. */
export function linksOf(data: BridgesData): readonly Link[] {
  const known = linkLists.get(data);
  if (known) return known;
  const cells = data.rows.join("");
  const w = widthOf(data);
  const links: Link[] = [];
  for (const a of islandsOf(data)) {
    for (const vertical of [false, true]) {
      const between: number[] = [];
      let b = a;
      do {
        b = vertical ? b + w : (b + 1) % w === 0 ? cells.length : b + 1;
        if (cells[b] === ".") between.push(b);
      } while (cells[b] === ".");
      if (b < cells.length) links.push({ a, b, max: Math.min(2, Number(cells[a]), Number(cells[b])), vertical, between, crosses: [] });
    }
  }
  const list = links.map((l) => ({ ...l, crosses: links.flatMap((m, i) => (m.vertical !== l.vertical && m.between.some((c) => l.between.includes(c)) ? [i] : [])) }));
  linkLists.set(data, list);
  return list;
}

/** Bridges at every island that has any. */
export function bridgesAt(data: BridgesData, bridges: string): Map<number, number> {
  const count = new Map<number, number>();
  linksOf(data).forEach((l, i) => {
    for (const p of [l.a, l.b]) count.set(p, (count.get(p) ?? 0) + Number(bridges[i] ?? 0));
  });
  return count;
}

/** The islands that can be reached from the first one. */
export function reached(data: BridgesData, open: (link: number) => boolean): Set<number> {
  const links = linksOf(data);
  const seen = new Set(islandsOf(data).slice(0, 1));
  for (const p of seen) {
    links.forEach((l, i) => {
      if ((l.a === p || l.b === p) && open(i)) seen.add(l.a === p ? l.b : l.a);
    });
  }
  return seen;
}

function touching(data: BridgesData): boolean {
  return linksOf(data).some((l) => l.between.length === 0);
}

export function findProblems(data: BridgesData): ProblemCode[] {
  if (islandsOf(data).length < LIMITS.minIslands) return ["too-few"];
  if (touching(data)) return ["touching"];
  const { status } = analyze(data);
  return status === "unique" ? [] : [status];
}

export const createDefault = (): BridgesData => ({ rows: Array.from({ length: 7 }, () => ".".repeat(7)) });

export function parseDraft(raw: unknown): BridgesData {
  const { rows } = (raw ?? {}) as Record<string, unknown>;
  const { minSize, maxSize } = LIMITS;
  if (!Array.isArray(rows) || rows.length < minSize || rows.length > maxSize) throw new Error("bridges: bad rows");
  const width = typeof rows[0] === "string" ? rows[0].length : 0;
  if (width < minSize || width > maxSize) throw new Error("bridges: bad width");
  for (const row of rows as unknown[]) if (typeof row !== "string" || row.length !== width || !/^[.1-8]*$/.test(row)) throw new Error("bridges: bad row");
  return { rows: [...(rows as string[])] };
}

export function validate(raw: unknown): BridgesData {
  const data = parseDraft(raw);
  const [problem] = findProblems(data);
  if (problem) throw new Error(`bridges: ${problem}`);
  return data;
}

export const initState = (data: BridgesData): BridgesState => ({ bridges: "0".repeat(linksOf(data).length) });

/** Whether another link with bridges is in the way. */
export const blocked = (data: BridgesData, bridges: string, link: number) => linksOf(data)[link]!.crosses.some((c) => bridges[c] !== "0");

export function applyMove(data: BridgesData, { bridges }: BridgesState, move: BridgesMove): BridgesState | null {
  const link = (move as Partial<BridgesMove> | null)?.link;
  if (typeof link !== "number" || !Number.isInteger(link) || link < 0 || link >= bridges.length || blocked(data, bridges, link)) return null;
  const next = (Number(bridges[link]) + 1) % (linksOf(data)[link]!.max + 1);
  return { bridges: bridges.slice(0, link) + next + bridges.slice(link + 1) };
}

export function isSolved(data: BridgesData, { bridges }: BridgesState): boolean {
  const count = bridgesAt(data, bridges);
  const cells = data.rows.join("");
  const islands = islandsOf(data);
  return islands.every((p) => count.get(p) === Number(cells[p])) && reached(data, (i) => bridges[i] !== "0").size === islands.length;
}

/** The link a player means who presses this water: one that has bridges, else one that is possible; `vertical` decides. */
export function linkAt(data: BridgesData, bridges: string, cell: number, vertical?: boolean): number | null {
  const found = linksOf(data).flatMap((l, i) => (l.between.includes(cell) && (vertical === undefined || l.vertical === vertical) && !blocked(data, bridges, i) ? [i] : []));
  return found.find((i) => bridges[i] !== "0") ?? found[0] ?? null;
}

/** The link meant by dragging: from an island in that direction, or along the water. */
export function linkAlong(data: BridgesData, from: number, to: number): number | null {
  const w = widthOf(data);
  const [dx, dy] = [(to % w) - (from % w), Math.floor(to / w) - Math.floor(from / w)];
  if (Math.abs(dx) === Math.abs(dy)) return null;
  const vertical = Math.abs(dy) > Math.abs(dx);
  const back = (vertical ? dy : dx) < 0;
  const link = linksOf(data).findIndex((l) => l.vertical === vertical && ((back ? l.b : l.a) === from || l.between.includes(from)));
  return link < 0 ? null : link;
}
