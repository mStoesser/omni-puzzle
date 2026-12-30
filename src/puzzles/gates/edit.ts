import { pick, shuffled } from "../../core/random.ts";
import type { Random } from "../../core/random.ts";
import { GATE_TYPES, LIMITS, findProblems, solutionsOf } from "./logic.ts";
import type { Gate, GateType, GatesData, Lamp, Source } from "./logic.ts";

/** Renames all wires. */
const rewire = (data: GatesData, to: (s: Source) => Source): Pick<GatesData, "gates" | "lamps"> => ({
  gates: data.gates.map((g) => ({ ...g, from: g.from.map(to) })),
  lamps: data.lamps.map((l) => ({ ...l, from: to(l.from) })),
});

/** After a wire moved: a gate must not get the same input twice, so the second one takes the next free source. */
function untangle(data: GatesData): GatesData {
  return {
    ...data,
    gates: data.gates.map((g) => {
      if (g.from.length < 2 || g.from[0] !== g.from[1]) return g;
      return { ...g, from: [g.from[0]!, g.from[0] === 0 ? 1 : g.from[0]! - 1] };
    }),
  };
}

/** Another number of switches; wires of a switch taken away move to the last one left. */
export function setSwitches(data: GatesData, count: number): GatesData {
  if (count < LIMITS.minSwitches || count > LIMITS.maxSwitches || count === data.switches) return data;
  return untangle({ ...data, switches: count, ...rewire(data, (s) => (s < data.switches ? Math.min(s, count - 1) : s - data.switches + count)) });
}

/** A new gate from the first two switches or gates that lead nowhere yet, else from the last two. */
export function addGate(data: GatesData): GatesData {
  if (data.gates.length >= LIMITS.maxGates) return data;
  const all = data.switches + data.gates.length;
  const used = new Set([...data.gates.flatMap((g) => g.from), ...data.lamps.map((l) => l.from)]);
  const free = Array.from({ length: all }, (_, s) => s).filter((s) => !used.has(s));
  const from = [...free, all - 1, all - 2].filter((s, i, list) => list.indexOf(s) === i).slice(0, 2).sort((a, b) => a - b);
  return { ...data, gates: [...data.gates, { type: "and", from }] };
}

/** Takes a gate away; what it led to is connected to its first input. */
export function removeGate(data: GatesData, index: number): GatesData {
  const gate = data.gates[index];
  if (!gate || data.gates.length === 1) return data;
  const own = data.switches + index;
  const rest = { ...data, gates: data.gates.filter((_, i) => i !== index) };
  return untangle({ ...rest, ...rewire(rest, (s) => (s === own ? gate.from[0]! : s > own ? s - 1 : s)) });
}

export function setGate(data: GatesData, index: number, next: { type?: GateType; input?: { slot: number; source: Source } }): GatesData {
  const gates = data.gates.map((g, i): Gate => {
    if (i !== index) return g;
    const type = next.type ?? g.type;
    let from = [...g.from];
    if (next.input) {
      const { slot, source } = next.input;
      // Choosing the other input swaps the two.
      if (from[1 - slot] === source) from = [from[1]!, from[0]!];
      else from[slot] = source;
    }
    if (type === "not") from = [from[0]!];
    else if (from.length < 2) from.push(from[0] === 0 ? 1 : 0);
    return { type, from };
  });
  return { ...data, gates };
}

export const addLamp = (data: GatesData): GatesData =>
  data.lamps.length >= LIMITS.maxLamps ? data : { ...data, lamps: [...data.lamps, { from: data.switches + data.gates.length - 1, on: true }] };
export const removeLamp = (data: GatesData, index: number): GatesData => (data.lamps.length === 1 ? data : { ...data, lamps: data.lamps.filter((_, i) => i !== index) });
export const setLamp = (data: GatesData, index: number, next: Partial<Lamp>): GatesData => ({ ...data, lamps: data.lamps.map((l, i) => (i === index ? { ...l, ...next } : l)) });

export function setDark(data: GatesData, dark: boolean): GatesData {
  const { dark: _, ...rest } = data;
  return dark ? { ...rest, dark: true } : rest;
}

/** A random circuit with this many switches in which every part matters; of many tries the one with the fewest solutions. */
export function randomize(data: GatesData, random: Random): GatesData {
  const { switches } = data;
  let best = data;
  let fewest = Infinity;
  for (let i = 0; i < 300; i++) {
    const gates: Gate[] = [];
    // What leads nowhere yet comes first, so in the end only a few wires are left for the lamps.
    let open = shuffled(Array(switches).keys(), random);
    const count = switches + Math.floor(random() * 3);
    while (gates.length < count) {
      const type = pick(GATE_TYPES, random);
      const all = switches + gates.length;
      const a = open.length > 0 && random() < 0.85 ? open[0]! : Math.floor(random() * all);
      const rest = open.filter((s) => s !== a);
      const b = rest.length > 0 && random() < 0.7 ? rest[0]! : (a + 1 + Math.floor(random() * (all - 1))) % all;
      if (type === "not" && gates[a - switches]?.type === "not") continue;
      const from = type === "not" ? [a] : [a, b];
      gates.push({ type, from });
      open = [...open.filter((s) => !from.includes(s)), all];
    }
    if (open.length > LIMITS.maxLamps) continue;
    const next: GatesData = { ...data, gates, lamps: open.sort((a, b) => a - b).map((from) => ({ from, on: random() < 0.75 })) };
    if (findProblems(next).length > 0) continue;
    const solutions = solutionsOf(next).length;
    if (solutions < fewest) [best, fewest] = [next, solutions];
  }
  return best;
}
