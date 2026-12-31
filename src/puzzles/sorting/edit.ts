import { LIMITS, termsOf } from "./logic.ts";
import type { Group, Mode, SortingData } from "./logic.ts";

// Pure changes for the editor. Each returns the same object if nothing changes.

type Pairs = Extract<SortingData, { mode: "pairs" }>;
type Order = Extract<SortingData, { mode: "order" }>;
type Groups = Extract<SortingData, { mode: "groups" | "hidden" }>;

const emptyGroup = (): Group => ({ name: "", items: [] });

function filled<T>(list: readonly T[], min: number, max: number, empty: () => T): T[] {
  return [...list.slice(0, max), ...Array.from({ length: Math.max(0, min - list.length) }, empty)];
}

/** Another mode; the terms move along as far as they fit. */
export function setMode(data: SortingData, mode: Mode): SortingData {
  if (data.mode === mode) return data;
  const common = { task: data.task, ...(data.mistakes !== undefined && { mistakes: data.mistakes }) };
  const grouped = data.mode === "groups" || data.mode === "hidden";
  if (mode === "pairs") {
    const pairs = grouped ? data.groups.map((g): [string, string] => [g.name, g.items[0] ?? ""]) : data.mode === "order" ? data.items.map((i): [string, string] => [i, ""]) : [];
    return { mode, ...common, pairs: filled(pairs, 4, LIMITS.maxPairs, () => ["", ""]) };
  }
  if (mode === "order") {
    const items = grouped ? termsOf(data.groups) : data.mode === "pairs" ? data.pairs.map((p) => p[0]) : [];
    return { mode, ...common, items: filled(items, 4, LIMITS.maxOrder, () => "") };
  }
  if (grouped) return { mode, ...common, groups: data.groups };
  const typed = (list: readonly string[]) => list.filter((text) => text.trim() !== "");
  const groups = data.mode === "pairs" ? data.pairs.filter((p) => typed(p).length > 0).map((p) => ({ name: p[0], items: typed([p[1]]) })) : [{ name: "", items: typed((data as Order).items) }];
  return { mode, ...common, groups: filled(groups, LIMITS.minGroups, LIMITS.maxGroups, emptyGroup) };
}

export function setTask(data: SortingData, task: string): SortingData {
  const next = task.slice(0, LIMITS.maxTask);
  return next === data.task ? data : { ...data, task: next };
}

/** 0 = any number of mistakes. */
export function setMistakes(data: SortingData, count: number): SortingData {
  const { mistakes: _, ...rest } = data;
  return count > 0 ? { ...rest, mistakes: Math.min(count, LIMITS.maxMistakes) } : rest;
}

const replace = <T>(list: readonly T[], index: number, entry: T): T[] => list.map((old, i) => (i === index ? entry : old));
const without = <T>(list: readonly T[], index: number): T[] => list.filter((_, i) => i !== index);

export function setPair(data: Pairs, index: number, side: 0 | 1, text: string): Pairs {
  const [left, right] = data.pairs[index]!;
  return { ...data, pairs: replace(data.pairs, index, side === 0 ? [text.trim(), right] : [left, text.trim()]) };
}

export const addPair = (data: Pairs): Pairs => (data.pairs.length >= LIMITS.maxPairs ? data : { ...data, pairs: [...data.pairs, ["", ""]] });
export const removePair = (data: Pairs, index: number): Pairs => ({ ...data, pairs: without(data.pairs, index) });

export const setItem = (data: Order, index: number, text: string): Order => ({ ...data, items: replace(data.items, index, text.trim()) });
export const addItem = (data: Order): Order => (data.items.length >= LIMITS.maxOrder ? data : { ...data, items: [...data.items, ""] });
export const removeItem = (data: Order, index: number): Order => ({ ...data, items: without(data.items, index) });

export function moveItem(data: Order, index: number, by: -1 | 1): Order {
  const other = data.items[index + by];
  if (other === undefined) return data;
  return { ...data, items: replace(replace(data.items, index + by, data.items[index]!), index, other) };
}

export const setGroupName = (data: Groups, index: number, name: string): Groups => ({ ...data, groups: replace(data.groups, index, { ...data.groups[index]!, name: name.trim() }) });

/** The terms of a group as typed, one per line; empty lines do not count. */
export function setGroupItems(data: Groups, index: number, lines: string): Groups {
  const items = lines.split("\n").map((line) => line.trim().slice(0, LIMITS.maxText)).filter((line) => line !== "");
  return { ...data, groups: replace(data.groups, index, { ...data.groups[index]!, items: items.slice(0, LIMITS.maxItems) }) };
}

export const addGroup = (data: Groups): Groups => (data.groups.length >= LIMITS.maxGroups ? data : { ...data, groups: [...data.groups, emptyGroup()] });
export const removeGroup = (data: Groups, index: number): Groups => ({ ...data, groups: without(data.groups, index) });
