// Escape rooms (M45): pure editing operations for the editor. They never mutate and keep references consistent:
// deleting a scene, switch, lock, view or puzzle also removes what points to it.

import { loadDocument, DocumentError } from "../core/document.ts";
import type { Registry } from "../core/registry.ts";
import type { AnyPuzzleRules, PuzzleDocument, PuzzleLang } from "../core/types.ts";
import { cleanStateful, itemRect, withoutFlag } from "./compose.ts";
import type { Stateful } from "./compose.ts";
import { MIN_SPOT, ROOM_LIMITS } from "./logic.ts";
import type { Condition, Effect, EscapeRoomData, EscapeRoomDocument, ImageRef, Lock, LockKind, Need, Rect, Scene, Spot, Thing, View } from "./logic.ts";

// --- Ids and new items ---

/** The first free id `prefix-1`, `prefix-2`, … */
export function freeId(prefix: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  for (let i = 1; ; i++) {
    const id = `${prefix}-${i}`;
    if (!used.has(id)) return id;
  }
}

export function newEscapeRoom(title: string, lang: PuzzleLang, createdAt: string, sceneName: string): EscapeRoomDocument {
  return {
    format: 1,
    kind: "escape-room",
    version: 1,
    meta: { title, createdAt, lang },
    data: { start: "scene-1", flags: [], scenes: [{ id: "scene-1", name: sceneName, image: { builtin: "study" }, hints: [], spots: [] }], puzzles: [], locks: [], views: [] },
  };
}

// --- Rectangles ---

const round = (n: number) => Math.round(n * 10) / 10;

/** Keeps a tap area inside the picture and at least MIN_SPOT large; rounded to 0.1 %. */
export function clampRect(r: Rect): Rect {
  const w = round(Math.min(100, Math.max(MIN_SPOT.w, r.w)));
  const h = round(Math.min(100, Math.max(MIN_SPOT.h, r.h)));
  const x = round(Math.min(100 - w, Math.max(0, r.x)));
  const y = round(Math.min(100 - h, Math.max(0, r.y)));
  return { x, y, w, h };
}

/** A rectangle between two points (in percent), e.g. from dragging on the picture. */
export function rectBetween(ax: number, ay: number, bx: number, by: number): Rect {
  return clampRect({ x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(bx - ax), h: Math.abs(by - ay) });
}

// --- Generic helpers ---

function mapEffects(data: EscapeRoomData, keep: (e: Effect) => boolean): EscapeRoomData {
  const filter = (list: readonly Effect[]) => (list.every(keep) ? list : list.filter(keep));
  return {
    ...data,
    scenes: data.scenes.map((s) => ({ ...s, spots: s.spots.map((spot) => ({ ...spot, action: filter(spot.action) })) })),
    puzzles: data.puzzles.map((p) => ({ ...p, onSolve: filter(p.onSolve) })),
    locks: data.locks.map((l) => ({ ...l, onOpen: filter(l.onOpen) })),
  };
}

function replaceById<T extends { id: string }>(items: readonly T[], id: string, change: (item: T) => T): T[] {
  return items.map((item) => (item.id === id ? change(item) : item));
}

// --- Scenes ---

export function addScene(data: EscapeRoomData, name: string, image: ImageRef = { builtin: "study" }): { data: EscapeRoomData; id: string } {
  if (data.scenes.length >= ROOM_LIMITS.scenes) return { data, id: "" };
  const id = freeId("scene", data.scenes.map((s) => s.id));
  return { data: { ...data, scenes: [...data.scenes, { id, name, image, hints: [], spots: [] }] }, id };
}

export function updateScene(data: EscapeRoomData, id: string, change: Partial<Omit<Scene, "id" | "spots">>): EscapeRoomData {
  return { ...data, scenes: replaceById(data.scenes, id, (s) => ({ ...s, ...change })) };
}

/** The last scene cannot be removed. The start moves to the first remaining scene. */
export function removeScene(data: EscapeRoomData, id: string): EscapeRoomData {
  if (data.scenes.length <= 1) return data;
  const without = mapEffects(data, (e) => !(e.do === "go" && e.scene === id));
  const scenes = without.scenes.filter((s) => s.id !== id);
  return { ...without, scenes, start: data.start === id ? scenes[0]!.id : data.start };
}

// --- Spots ---

export function addSpot(data: EscapeRoomData, sceneId: string, rect: Rect, label: string): { data: EscapeRoomData; id: string } {
  const scene = data.scenes.find((s) => s.id === sceneId);
  if (!scene || scene.spots.length >= ROOM_LIMITS.spots) return { data, id: "" };
  const id = freeId("spot", scene.spots.map((s) => s.id));
  const spot: Spot = { id, label, rect: clampRect(rect), when: [], action: [] };
  return { data: { ...data, scenes: replaceById(data.scenes, sceneId, (s) => ({ ...s, spots: [...s.spots, spot] })) }, id };
}

export function updateSpot(data: EscapeRoomData, sceneId: string, spotId: string, change: Partial<Omit<Spot, "id">>): EscapeRoomData {
  const fixed = change.rect ? { ...change, rect: clampRect(change.rect) } : change;
  return { ...data, scenes: replaceById(data.scenes, sceneId, (s) => ({ ...s, spots: replaceById(s.spots, spotId, (spot) => ({ ...spot, ...fixed })) })) };
}

export function removeSpot(data: EscapeRoomData, sceneId: string, spotId: string): EscapeRoomData {
  return { ...data, scenes: replaceById(data.scenes, sceneId, (s) => ({ ...s, spots: s.spots.filter((spot) => spot.id !== spotId) })) };
}

// --- Switches ---

export function addFlag(data: EscapeRoomData, name: string): { data: EscapeRoomData; id: string } {
  if (data.flags.length >= ROOM_LIMITS.flags) return { data, id: "" };
  const id = freeId("flag", data.flags.map((f) => f.id));
  return { data: { ...data, flags: [...data.flags, { id, name }] }, id };
}

export function renameFlag(data: EscapeRoomData, id: string, name: string): EscapeRoomData {
  return { ...data, flags: replaceById(data.flags, id, (f) => ({ ...f, name })) };
}

/** The light of a scene (M55); the default one is not stored. */
export function setLight(data: EscapeRoomData, sceneId: string, light: Stateful): EscapeRoomData {
  const clean = cleanStateful(light);
  return {
    ...data,
    scenes: replaceById(data.scenes, sceneId, ({ light: _old, ...scene }) => (clean.state !== undefined || clean.changes ? { ...scene, light: clean } : scene)),
  };
}

/** A picture without what depends on the switch. */
function imageWithoutFlag(image: ImageRef, flag: string): ImageRef {
  if (!("compose" in image) || !image.compose.items.some((i) => i.changes?.some((c) => c.flag === flag))) return image;
  return { compose: { ...image.compose, items: image.compose.items.map((i) => withoutFlag(i, flag)) } };
}

/** Also removes the conditions, effects and changes of looks that use the switch, and the things found with it. */
export function removeFlag(data: EscapeRoomData, id: string): EscapeRoomData {
  const without = mapEffects(data, (e) => !(e.do === "flag" && e.flag === id));
  const keep = (c: Condition) => c.flag !== id;
  const next: EscapeRoomData = {
    ...without,
    flags: data.flags.filter((f) => f.id !== id),
    scenes: without.scenes.map((s) => ({ ...s, spots: s.spots.map((spot) => (spot.when.every(keep) ? spot : { ...spot, when: spot.when.filter(keep) })), image: imageWithoutFlag(s.image, id) })),
    views: without.views.map((v) => (v.image ? { ...v, image: imageWithoutFlag(v.image, id) } : v)),
  };
  const things = (data.things ?? []).filter((x) => x.have === id).reduce((d, x) => removeThing(d, x.id), next);
  if (things.things) {
    things.things = things.things.map((x) => {
      if (x.used !== id) return x;
      const { used: _used, ...rest } = x;
      return rest;
    });
  }
  return data.scenes.reduce((d, s) => (s.light?.changes?.some((c) => c.flag === id) ? setLight(d, s.id, withoutFlag(s.light, id)) : d), things);
}

// --- Things (M56) ---

/** A new thing with its own switch "found"; both or neither. */
export function addThing(data: EscapeRoomData, name: string, flagName: string): { data: EscapeRoomData; id: string } {
  const things = data.things ?? [];
  if (things.length >= ROOM_LIMITS.things) return { data, id: "" };
  const flag = addFlag(data, flagName);
  if (!flag.id) return { data, id: "" };
  const id = freeId("thing", things.map((x) => x.id));
  return { data: { ...flag.data, things: [...things, { id, name, icon: "key", have: flag.id }] }, id };
}

export function updateThing(data: EscapeRoomData, id: string, change: Partial<Omit<Thing, "id">>): EscapeRoomData {
  return {
    ...data,
    things: replaceById(data.things ?? [], id, (x) => {
      const next: Thing = { ...x, ...change };
      if (next.used === undefined) delete next.used;
      if (!next.text) delete next.text;
      return next;
    }),
  };
}

/** Tap areas that needed it work without it; its switches stay (other things may ask for them). */
export function removeThing(data: EscapeRoomData, id: string): EscapeRoomData {
  const { things = [], ...rest } = data;
  const left = things.filter((x) => x.id !== id);
  const scenes = data.scenes.map((s) =>
    s.spots.some((spot) => spot.needs?.thing === id) ? { ...s, spots: s.spots.map((spot) => (spot.needs?.thing === id ? withNeed(spot, null) : spot)) } : s,
  );
  return { ...rest, scenes, ...(left.length > 0 ? { things: left } : {}) };
}

function withNeed({ needs: _old, ...spot }: Spot, needs: Need | null): Spot {
  return needs ? { ...spot, needs: needs.text ? needs : { thing: needs.thing } } : spot;
}

/** Which thing a tap area needs, or null. */
export function setNeed(data: EscapeRoomData, sceneId: string, spotId: string, needs: Need | null): EscapeRoomData {
  return { ...data, scenes: replaceById(data.scenes, sceneId, (s) => ({ ...s, spots: replaceById(s.spots, spotId, (spot) => withNeed(spot, needs)) })) };
}

// --- Locks ---

export function addLock(data: EscapeRoomData, name: string): { data: EscapeRoomData; id: string } {
  if (data.locks.length >= ROOM_LIMITS.locks) return { data, id: "" };
  const id = freeId("lock", data.locks.map((l) => l.id));
  return { data: { ...data, locks: [...data.locks, { id, name, code: "", onOpen: [] }] }, id };
}

export function updateLock(data: EscapeRoomData, id: string, change: Partial<Omit<Lock, "id">>): EscapeRoomData {
  return { ...data, locks: replaceById(data.locks, id, (l) => ({ ...l, ...change })) };
}

/** Another kind of lock (M57; undefined = typed text). The old code means nothing there, so it is cleared. */
export function setLockKind(data: EscapeRoomData, id: string, kind: LockKind | undefined): EscapeRoomData {
  return {
    ...data,
    locks: replaceById(data.locks, id, (lock) => {
      if (lock.kind === kind) return lock;
      const { kind: _old, ...rest } = lock;
      return { ...rest, code: "", ...(kind ? { kind } : {}) };
    }),
  };
}

export function removeLock(data: EscapeRoomData, id: string): EscapeRoomData {
  const without = mapEffects(data, (e) => !(e.do === "lock" && e.lock === id));
  return { ...without, locks: without.locks.filter((l) => l.id !== id) };
}

// --- Views ---

export function addView(data: EscapeRoomData, name: string): { data: EscapeRoomData; id: string } {
  if (data.views.length >= ROOM_LIMITS.views) return { data, id: "" };
  const id = freeId("view", data.views.map((v) => v.id));
  return { data: { ...data, views: [...data.views, { id, name }] }, id };
}

export function updateView(data: EscapeRoomData, id: string, change: Partial<Omit<View, "id">>): EscapeRoomData {
  return {
    ...data,
    views: replaceById(data.views, id, (v) => {
      const next: View = { ...v, ...change };
      if (change.image === undefined && "image" in change) delete next.image;
      if (change.text === undefined && "text" in change) delete next.text;
      return next;
    }),
  };
}

export function removeView(data: EscapeRoomData, id: string): EscapeRoomData {
  const without = mapEffects(data, (e) => !(e.do === "view" && e.view === id));
  return { ...without, views: without.views.filter((v) => v.id !== id) };
}

// --- Puzzles ---

/** A copy of a puzzle (e.g. from the library) becomes part of the room. */
export function addPuzzle(data: EscapeRoomData, doc: PuzzleDocument, name: string): { data: EscapeRoomData; id: string } {
  if (data.puzzles.length >= ROOM_LIMITS.puzzles) return { data, id: "" };
  const id = freeId("puzzle", data.puzzles.map((p) => p.id));
  return { data: { ...data, puzzles: [...data.puzzles, { id, name, doc: structuredClone(doc), onSolve: [] }] }, id };
}

export function renamePuzzle(data: EscapeRoomData, id: string, name: string): EscapeRoomData {
  return { ...data, puzzles: replaceById(data.puzzles, id, (p) => ({ ...p, name })) };
}

/** The result the puzzle shows when solved (meta.result, M42); blank = none. */
export function setPuzzleResult(data: EscapeRoomData, id: string, result: string): EscapeRoomData {
  return {
    ...data,
    puzzles: replaceById(data.puzzles, id, (p) => {
      const meta = { ...p.doc.meta };
      const clean = result.trim();
      if (clean) meta.result = clean;
      else delete meta.result;
      return { ...p, doc: { ...p.doc, meta } };
    }),
  };
}

export function setPuzzleEffects(data: EscapeRoomData, id: string, onSolve: readonly Effect[]): EscapeRoomData {
  return { ...data, puzzles: replaceById(data.puzzles, id, (p) => ({ ...p, onSolve })) };
}

export function removePuzzle(data: EscapeRoomData, id: string): EscapeRoomData {
  const without = mapEffects(data, (e) => !(e.do === "puzzle" && e.puzzle === id));
  return { ...without, puzzles: without.puzzles.filter((p) => p.id !== id) };
}

// --- Effects ---

/** Effects that open something; a list may have at most one, and after solving or opening only a view. */
export function opens(effect: Effect): boolean {
  return effect.do === "puzzle" || effect.do === "lock" || effect.do === "view";
}

/** Which kinds of effect may be added to a list (`opening`: a tap area's action; otherwise onSolve/onOpen). */
export function allowedEffects(list: readonly Effect[], opening: boolean): Effect["do"][] {
  const hasOpening = list.some(opens);
  const kinds: Effect["do"][] = ["go", "flag", "win"];
  if (!hasOpening) kinds.unshift(...(opening ? (["puzzle", "lock", "view"] as const) : (["view"] as const)));
  return list.length >= ROOM_LIMITS.effects ? [] : kinds;
}

// --- Problems of a draft ---

export type DraftProblemCode =
  | "scene-name" // id = scene
  | "spot-label" // id = scene/spot
  | "spot-action" // id = scene/spot: the tap area does nothing yet
  | "hint-empty" // id = scene
  | "flag-name"
  | "thing-name"
  | "lock-name"
  | "lock-code"
  | "view-name"
  | "view-empty" // neither picture nor text
  | "puzzle-name"
  | "puzzle-invalid"; // the embedded puzzle is a draft that cannot be played

export type DraftProblem = { code: DraftProblemCode; id: string };

/**
 * What a draft still lacks before it can be played (what `loadEscapeRoom` without `draft` would refuse), so the editor
 * can point to it. Empty = the room can be test played.
 */
export function draftProblems<T extends AnyPuzzleRules>(data: EscapeRoomData, registry: Registry<T>): DraftProblem[] {
  const problems: DraftProblem[] = [];
  const add = (code: DraftProblemCode, id: string) => problems.push({ code, id });
  for (const scene of data.scenes) {
    if (scene.name.trim() === "") add("scene-name", scene.id);
    if (scene.hints.some((h) => h.trim() === "")) add("hint-empty", scene.id);
    for (const spot of scene.spots) {
      if (spot.label.trim() === "") add("spot-label", `${scene.id}/${spot.id}`);
      if (spot.action.length === 0) add("spot-action", `${scene.id}/${spot.id}`);
    }
  }
  for (const f of data.flags) if (f.name.trim() === "") add("flag-name", f.id);
  for (const x of data.things ?? []) if (x.name.trim() === "") add("thing-name", x.id);
  for (const l of data.locks) {
    if (l.name.trim() === "") add("lock-name", l.id);
    if (l.code.replace(/\s+/g, "") === "") add("lock-code", l.id);
  }
  for (const v of data.views) {
    if (v.name.trim() === "") add("view-name", v.id);
    if (!v.image && !v.text?.trim()) add("view-empty", v.id);
  }
  for (const p of data.puzzles) {
    if (p.name.trim() === "") add("puzzle-name", p.id);
    try {
      loadDocument(p.doc, registry);
    } catch (error) {
      if (!(error instanceof DocumentError)) throw error;
      add("puzzle-invalid", p.id);
    }
  }
  return problems;
}

// --- Pictures ---

/** The own pictures a room uses (scenes, views, and those of its puzzles), e.g. so the image cleanup keeps them. */
export function roomImageKeys<T extends AnyPuzzleRules>(data: EscapeRoomData, registry: Registry<T>): string[] {
  const keys = new Set<string>();
  const ref = (image: ImageRef | undefined) => image && "key" in image && keys.add(image.key);
  for (const scene of data.scenes) ref(scene.image);
  for (const view of data.views) ref(view.image);
  for (const puzzle of data.puzzles) {
    for (const key of registry.get(puzzle.doc.type)?.imageKeys?.(puzzle.doc.data) ?? []) keys.add(key);
  }
  return [...keys];
}

// --- M50: the redesigned editor ---

/** "Raum wechseln" and "Sieg" end a list in the editor: nothing is offered after them (the logic would allow it). */
export function chainEnded(list: readonly Effect[]): boolean {
  return list.some((e) => e.do === "go" || e.do === "win");
}

/** What the editor offers to add to a list: `allowedEffects`, and nothing once the chain has ended. */
export function addableEffects(list: readonly Effect[], opening: boolean): Effect["do"][] {
  return chainEnded(list) ? [] : allowedEffects(list, opening);
}

/** Moves an effect one place up (-1) or down (1) in its list; the same list if it cannot move. */
export function moveEffect(list: readonly Effect[], index: number, step: 1 | -1): readonly Effect[] {
  const to = index + step;
  if (!list[index] || to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[index], next[to]] = [next[to]!, next[index]!];
  return next;
}

/** A copy of a tap area in the same scene, a little offset; empty id if the scene is full. */
export function duplicateSpot(data: EscapeRoomData, sceneId: string, spotId: string, label: string): { data: EscapeRoomData; id: string } {
  const spot = data.scenes.find((s) => s.id === sceneId)?.spots.find((s) => s.id === spotId);
  if (!spot) return { data, id: "" };
  const added = addSpot(data, sceneId, { ...spot.rect, x: spot.rect.x + 2, y: spot.rect.y + 2 }, label);
  return added.id ? { data: updateSpot(added.data, sceneId, added.id, { when: spot.when, action: spot.action, ...(spot.needs ? { needs: spot.needs } : {}) }), id: added.id } : added;
}

/**
 * "Gegenstück anlegen": a copy of a tap area at the same place with every condition reversed and no action, e.g. the
 * open chest for the closed one ("solange ‚Truhe offen‘ aus" → "wenn ‚Truhe offen‘ an").
 */
export function counterpartSpot(data: EscapeRoomData, sceneId: string, spotId: string, label: string): { data: EscapeRoomData; id: string } {
  const spot = data.scenes.find((s) => s.id === sceneId)?.spots.find((s) => s.id === spotId);
  if (!spot || spot.when.length === 0) return { data, id: "" };
  const added = addSpot(data, sceneId, spot.rect, label);
  return added.id ? { data: updateSpot(added.data, sceneId, added.id, { when: spot.when.map((c) => ({ ...c, on: !c.on })) }), id: added.id } : added;
}

export function duplicateScene(data: EscapeRoomData, id: string, name: string): { data: EscapeRoomData; id: string } {
  const scene = data.scenes.find((s) => s.id === id);
  if (!scene) return { data, id: "" };
  const added = addScene(data, name, scene.image);
  if (!added.id) return added;
  const copy: Scene = { ...scene, id: added.id, name, hints: [...scene.hints], spots: scene.spots.map((s) => ({ ...s })) };
  return { data: { ...added.data, scenes: replaceById(added.data.scenes, added.id, () => copy) }, id: added.id };
}

export function duplicateLock(data: EscapeRoomData, id: string, name: string): { data: EscapeRoomData; id: string } {
  const lock = data.locks.find((l) => l.id === id);
  if (!lock) return { data, id: "" };
  const added = addLock(data, name);
  const { id: _, ...fields } = lock;
  return added.id ? { data: updateLock(added.data, added.id, { ...fields, name }), id: added.id } : added;
}

export function duplicateView(data: EscapeRoomData, id: string, name: string): { data: EscapeRoomData; id: string } {
  const view = data.views.find((v) => v.id === id);
  if (!view) return { data, id: "" };
  const added = addView(data, name);
  if (!added.id) return added;
  const copy: View = { ...view, id: added.id, name };
  return { data: { ...added.data, views: replaceById(added.data.views, added.id, () => copy) }, id: added.id };
}

export function duplicatePuzzle(data: EscapeRoomData, id: string, name: string): { data: EscapeRoomData; id: string } {
  const puzzle = data.puzzles.find((p) => p.id === id);
  if (!puzzle) return { data, id: "" };
  const added = addPuzzle(data, puzzle.doc, name);
  return added.id ? { data: setPuzzleEffects(added.data, added.id, puzzle.onSolve), id: added.id } : added;
}

/** Moves a scene one place up or down in the list (the order of the structure tree). */
export function moveScene(data: EscapeRoomData, id: string, step: 1 | -1): EscapeRoomData {
  const index = data.scenes.findIndex((s) => s.id === id);
  const to = index + step;
  if (index < 0 || to < 0 || to >= data.scenes.length) return data;
  const scenes = [...data.scenes];
  [scenes[index], scenes[to]] = [scenes[to]!, scenes[index]!];
  return { ...data, scenes };
}

/** Appends an effect to the list of a tap area, puzzle or lock ("Wo soll er angehen?"); unchanged if it cannot take it. */
export function appendEffect(data: EscapeRoomData, target: { kind: "spot"; scene: string; spot: string } | { kind: "puzzle" | "lock"; id: string }, effect: Effect): EscapeRoomData {
  const fits = (list: readonly Effect[], opening: boolean) => addableEffects(list, opening).includes(effect.do);
  switch (target.kind) {
    case "spot": {
      const spot = data.scenes.find((s) => s.id === target.scene)?.spots.find((s) => s.id === target.spot);
      return spot && fits(spot.action, true) ? updateSpot(data, target.scene, target.spot, { action: [...spot.action, effect] }) : data;
    }
    case "puzzle": {
      const puzzle = data.puzzles.find((p) => p.id === target.id);
      return puzzle && fits(puzzle.onSolve, false) ? setPuzzleEffects(data, target.id, [...puzzle.onSolve, effect]) : data;
    }
    case "lock": {
      const lock = data.locks.find((l) => l.id === target.id);
      return lock && fits(lock.onOpen, false) ? updateLock(data, target.id, { onOpen: [...lock.onOpen, effect] }) : data;
    }
  }
}

/**
 * "Tippfläche darauf": a tap area exactly over an item of the scene's built picture (at least MIN_SPOT large), named
 * like the item; empty id if there is no such item or the scene is full.
 */
export function spotOverItem(data: EscapeRoomData, sceneId: string, index: number, label: string): { data: EscapeRoomData; id: string } {
  const scene = data.scenes.find((s) => s.id === sceneId);
  const item = scene && "compose" in scene.image ? scene.image.compose.items[index] : undefined;
  const rect = item ? itemRect(item) : null;
  return rect ? addSpot(data, sceneId, rect, label) : { data, id: "" };
}
