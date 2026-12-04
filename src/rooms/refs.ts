// Escape room editor (M50): who uses what. A reference index built from the data after every change; the editor shows
// it as "Verwendet in", "Geht an durch / Abgefragt in", marks referring tap areas on the stage and names the number of
// references when asking before a delete. Pure and DOM-free.

import type { Effect, EscapeRoomData } from "./logic.ts";

/** What can be pointed to. */
export type TargetKind = "scene" | "puzzle" | "lock" | "view" | "flag";

/** Where a reference comes from: a tap area's action or condition, a puzzle's `onSolve`, a lock's `onOpen`. */
export type RefSource = { kind: "spot"; scene: string; spot: string } | { kind: "puzzle"; id: string } | { kind: "lock"; id: string };

/** One reference: an effect in the source's list, or (switches only) a condition of a tap area. */
export type RefUse = { source: RefSource; via: "effect" } | { source: RefSource & { kind: "spot" }; via: "condition"; on: boolean };

export type RefIndex = ReadonlyMap<string, readonly RefUse[]>;

const keyOf = (kind: TargetKind, id: string) => `${kind}:${id}`;

/** The target of an effect, or null for "win". */
export function effectTarget(effect: Effect): { kind: TargetKind; id: string } | null {
  switch (effect.do) {
    case "puzzle":
      return { kind: "puzzle", id: effect.puzzle };
    case "lock":
      return { kind: "lock", id: effect.lock };
    case "view":
      return { kind: "view", id: effect.view };
    case "go":
      return { kind: "scene", id: effect.scene };
    case "flag":
      return { kind: "flag", id: effect.flag };
    case "win":
      return null;
  }
}

export function buildRefs(data: EscapeRoomData): RefIndex {
  const index = new Map<string, RefUse[]>();
  const add = (kind: TargetKind, id: string, use: RefUse) => {
    const key = keyOf(kind, id);
    const list = index.get(key);
    if (list) list.push(use);
    else index.set(key, [use]);
  };
  const addEffects = (list: readonly Effect[], source: RefSource) => {
    for (const effect of list) {
      const target = effectTarget(effect);
      if (target) add(target.kind, target.id, { source, via: "effect" });
    }
  };
  for (const scene of data.scenes) {
    for (const spot of scene.spots) {
      const source = { kind: "spot", scene: scene.id, spot: spot.id } as const;
      addEffects(spot.action, source);
      for (const c of spot.when) add("flag", c.flag, { source, via: "condition", on: c.on });
    }
  }
  for (const puzzle of data.puzzles) addEffects(puzzle.onSolve, { kind: "puzzle", id: puzzle.id });
  for (const lock of data.locks) addEffects(lock.onOpen, { kind: "lock", id: lock.id });
  return index;
}

/** All references to a target (empty if none). */
export function refsTo(index: RefIndex, kind: TargetKind, id: string): readonly RefUse[] {
  return index.get(keyOf(kind, id)) ?? [];
}

/** Effects only: what opens a puzzle, lock or view, leads into a scene, or turns a switch on. */
export function effectRefs(index: RefIndex, kind: TargetKind, id: string): readonly RefSource[] {
  return refsTo(index, kind, id).flatMap((use) => (use.via === "effect" ? [use.source] : []));
}

/** Conditions only: the tap areas that ask for a switch, with the state they need. */
export function conditionRefs(index: RefIndex, flag: string): readonly { scene: string; spot: string; on: boolean }[] {
  return refsTo(index, "flag", flag).flatMap((use) => (use.via === "condition" ? [{ scene: use.source.scene, spot: use.source.spot, on: use.on }] : []));
}

/** The tap areas (as "scene/spot") that point to a target, directly or through a puzzle or lock they open. */
export function referringSpots(index: RefIndex, kind: TargetKind, id: string): Set<string> {
  const spots = new Set<string>();
  const visit = (k: TargetKind, target: string, depth: number) => {
    for (const use of refsTo(index, k, target)) {
      const s = use.source;
      if (s.kind === "spot") spots.add(`${s.scene}/${s.spot}`);
      else if (depth === 0 && use.via === "effect") visit(s.kind, s.id, 1); // e.g. a view opened after a lock
    }
  };
  visit(kind, id, 0);
  return spots;
}

/** The number of distinct places that point to a target (one tap area with an effect and a condition counts once). */
export function refCount(index: RefIndex, kind: TargetKind, id: string): number {
  const places = new Set(refsTo(index, kind, id).map((use) => (use.source.kind === "spot" ? `spot:${use.source.scene}/${use.source.spot}` : `${use.source.kind}:${use.source.id}`)));
  return places.size;
}
