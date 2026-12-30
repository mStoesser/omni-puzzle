// Escape room editor (M50): who uses what. A reference index built from the data after every change; the editor shows
// it as "Verwendet in", "Geht an durch / Abgefragt in", marks referring tap areas on the stage and names the number of
// references when asking before a delete. Pure and DOM-free.

import type { Stateful } from "./compose.ts";
import type { Effect, EscapeRoomData, ImageRef } from "./logic.ts";

/** What can be pointed to. */
export type TargetKind = "scene" | "puzzle" | "lock" | "view" | "flag" | "thing";

/** Where a reference comes from: a tap area's action or condition, a puzzle's `onSolve`, a lock's `onOpen`. */
export type RefSource = { kind: "spot"; scene: string; spot: string } | { kind: "puzzle"; id: string } | { kind: "lock"; id: string };

/**
 * Switches only (M55): an item of a built picture (of a scene or view) or the light of a scene changes
 * with it, or a thing is found or used up (M56). */
export type LookSource = { kind: "item"; owner: "scene" | "view"; id: string; item: number } | { kind: "light"; id: string } | { kind: "thing"; id: string };

/**
 * One reference: an effect in the source's list, or (switches only) a condition of a tap area or a look that changes;
 * things: the tap areas that need them. */
export type RefUse = { source: RefSource & { kind: "spot" }; via: "need" } | { source: LookSource; via: "look" } | { source: RefSource; via: "effect" } | { source: RefSource & { kind: "spot" }; via: "condition"; on: boolean };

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
  const addLook = (of: Stateful | undefined, source: LookSource) => {
    for (const flag of new Set(of?.changes?.map((c) => c.flag))) add("flag", flag, { source, via: "look" });
  };
  const addImage = (image: ImageRef | undefined, owner: "scene" | "view", id: string) => {
    if (image && "compose" in image) image.compose.items.forEach((of, item) => addLook(of, { kind: "item", owner, id, item }));
  };
  for (const thing of data.things ?? []) for (const flag of new Set([thing.have, thing.used])) if (flag !== undefined) add("flag", flag, { source: { kind: "thing", id: thing.id }, via: "look" });
  for (const view of data.views) addImage(view.image, "view", view.id);
  for (const scene of data.scenes) {
    addImage(scene.image, "scene", scene.id);
    addLook(scene.light, { kind: "light", id: scene.id });
    for (const spot of scene.spots) {
      const source = { kind: "spot", scene: scene.id, spot: spot.id } as const;
      addEffects(spot.action, source);
      if (spot.needs) add("thing", spot.needs.thing, { source, via: "need" });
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

/** The tap areas that need a thing (M56). */
export function needRefs(index: RefIndex, thing: string): readonly { scene: string; spot: string }[] {
  return refsTo(index, "thing", thing).flatMap((use) => (use.via === "need" ? [{ scene: use.source.scene, spot: use.source.spot }] : []));
}

/** What looks different with a switch: items of built pictures, the light of scenes (M55), things (M56). */
export function lookRefs(index: RefIndex, flag: string): readonly LookSource[] {
  return refsTo(index, "flag", flag).flatMap((use) => (use.via === "look" ? [use.source] : []));
}

/** The tap areas (as "scene/spot") that point to a target, directly or through a puzzle or lock they open. */
export function referringSpots(index: RefIndex, kind: TargetKind, id: string): Set<string> {
  const spots = new Set<string>();
  const visit = (k: TargetKind, target: string, depth: number) => {
    for (const use of refsTo(index, k, target)) {
      if (use.via === "look") continue;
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
  const place = ({ source: s }: RefUse) =>
    s.kind === "spot" ? `spot:${s.scene}/${s.spot}` : s.kind === "item" ? `item:${s.owner}/${s.id}/${s.item}` : `${s.kind}:${s.id}`;
  const places = new Set(refsTo(index, kind, id).map(place));
  return places.size;
}
