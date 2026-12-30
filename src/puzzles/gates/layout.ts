import { depths } from "./logic.ts";
import type { GatesData } from "./logic.ts";

// Places the circuit in rows: switches at the top, every gate below its inputs, lamps in the last row. A wire that
// passes a row gets a place of its own there, so it does not run through a gate.

export type Place = { x: number; y: number };
/** `from`: the switch or gate; `points`: from its bottom over the places in between to the top of its goal. */
export type Wire = { from: number; to: number; points: Place[] };
/** Places by node: switches, gates, then lamps. Units: columns and rows. */
export type Layout = { columns: number; rows: number; places: Place[]; wires: Wire[] };

type Item = { node: number; wire: number; parents: Item[]; children: Item[]; x: number };

export function layout(data: GatesData): Layout {
  const depth = depths(data);
  const last = Math.max(...depth) + 1;
  const nodes = data.switches + data.gates.length + data.lamps.length;
  const rowOf = (n: number) => depth[n] ?? last;
  const rows: Item[][] = Array.from({ length: last + 1 }, () => []);
  const items = Array.from({ length: nodes }, (_, node): Item => ({ node, wire: -1, parents: [], children: [], x: 0 }));
  items.forEach((item) => rows[rowOf(item.node)]!.push(item));
  const ends = [...data.gates.flatMap((g, i) => g.from.map((from) => [from, data.switches + i] as const)), ...data.lamps.map((l, i) => [l.from, data.switches + data.gates.length + i] as const)];
  const chains = ends.map(([from, to], wire) => {
    const chain = [items[from]!];
    for (let row = rowOf(from) + 1; row < rowOf(to); row++) {
      const item: Item = { node: -1, wire, parents: [], children: [], x: 0 };
      rows[row]!.push(item);
      chain.push(item);
    }
    chain.push(items[to]!);
    chain.slice(1).forEach((item, i) => {
      item.parents.push(chain[i]!);
      chain[i]!.children.push(item);
    });
    return { from, to, chain };
  });
  const columns = Math.max(...rows.map((r) => r.length));
  const spread = (row: Item[]) => row.forEach((item, i) => (item.x = ((i + 0.5) * columns) / row.length));
  rows.forEach(spread);
  // Fewer crossings: sort every row by the middle of what it is connected to, down and up in turns. The switches keep
  // their order.
  const middle = (list: Item[], own: number) => (list.length === 0 ? own : list.reduce((sum, i) => sum + i.x, 0) / list.length);
  for (let pass = 0; pass < 6; pass++) {
    const order = rows.map((_, i) => i).slice(1);
    for (const r of pass % 2 === 0 ? order : order.reverse()) {
      const by = new Map(rows[r]!.map((item) => [item, middle(pass % 2 === 0 ? item.parents : [...item.parents, ...item.children], item.x)]));
      rows[r]!.sort((a, b) => by.get(a)! - by.get(b)!);
      spread(rows[r]!);
    }
  }
  const row = new Map(rows.flatMap((list, y) => list.map((item) => [item, y] as const)));
  const place = (item: Item): Place => ({ x: item.x, y: row.get(item)! });
  return { columns, rows: last + 1, places: items.map(place), wires: chains.map(({ from, to, chain }) => ({ from, to, points: chain.map(place) })) };
}
