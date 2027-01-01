import { test } from "node:test";
import assert from "node:assert/strict";
import { rulesRegistry } from "../puzzles/rules.ts";
import { checkEscapeRoom } from "./check.ts";
import * as edit from "./edit.ts";
import { escapeRoomExamples } from "./examples.ts";
import { applyGroupEvents, parseGroupEvents } from "./group.ts";
import { collectIssues, issueLevels } from "./issues.ts";
import { ROOM_LIMITS, applyEvent, inventory, loadEscapeRoom, needMet, roomVersion, startProgress } from "./logic.ts";
import type { EscapeRoomData, Progress, RoomEvent } from "./logic.ts";
import { prepareRoomPublication } from "./publish.ts";
import { buildRefs, lookRefs, needRefs, referringSpots } from "./refs.ts";
import { roomSaveKey } from "./save.ts";
import { validSelection } from "./selection.ts";

// M56: things to find, carry and use.

const rect = { x: 10, y: 10, w: 20, h: 20 };
/** A drawer with a key; the door needs it, uses it up and opens; behind it the victory. */
const room = (): EscapeRoomData => ({
  start: "hall",
  flags: [{ id: "found", name: "Key found" }, { id: "open", name: "Door open" }],
  things: [{ id: "key", name: "Key", icon: "key", have: "found", used: "open", text: "It says 7." }],
  scenes: [
    {
      id: "hall",
      name: "Hall",
      image: { builtin: "hall" },
      hints: [],
      spots: [
        { id: "drawer", label: "Drawer", rect, when: [{ flag: "found", on: false }], action: [{ do: "flag", flag: "found" }] },
        { id: "door", label: "Door", rect, when: [], needs: { thing: "key", text: "Locked." }, action: [{ do: "flag", flag: "open" }, { do: "lock", lock: "bolt" }] },
      ],
    },
  ],
  puzzles: [],
  locks: [{ id: "bolt", name: "Bolt", code: "7", onOpen: [{ do: "win" }] }],
  views: [],
});
const example = escapeRoomExamples[0]!.doc;
const load = (data: unknown, version = 4) => loadEscapeRoom({ ...example, version, data }, rulesRegistry);
const play = (data: EscapeRoomData, events: readonly RoomEvent[]): { progress: Progress; accepted: boolean[] } => {
  let progress = startProgress(data);
  const accepted = events.map((e) => {
    const step = applyEvent(data, progress, e);
    progress = step.progress;
    return step.accepted;
  });
  return { progress, accepted };
};
const drawer: RoomEvent = { kind: "spot", spot: "drawer" };
const door: RoomEvent = { kind: "spot", spot: "door", thing: "key" };

test("a room with things loads as version 4; others keep version and save key", () => {
  const doc = load(room());
  assert.deepEqual(doc.data, room());
  assert.equal(roomVersion(doc.data), 4);
  assert.equal("things" in loadEscapeRoom(example, rulesRegistry).data, false);
  assert.equal(roomSaveKey(load({ ...example.data, things: [] }, roomVersion(example.data))), roomSaveKey(loadEscapeRoom(example, rulesRegistry)));
});

test("broken things and needs are refused, unknown symbols are kept", () => {
  const thing = room().things![0]!;
  assert.equal(load({ ...room(), things: [{ ...thing, icon: "from-the-future" }] }).data.things![0]!.icon, "from-the-future");
  const bad: unknown[] = [{ ...thing, have: "nope" }, { ...thing, used: "nope" }, { ...thing, name: "" }, { ...thing, icon: 1 }, { ...thing, text: 1 }, null];
  for (const x of bad) assert.throws(() => load({ ...room(), things: [x] }), JSON.stringify(x));
  assert.throws(() => load({ ...room(), things: [thing, thing] }));
  assert.throws(() => load({ ...room(), things: undefined }), "a tap area needs a thing that does not exist");
});

test("a thing is in the inventory from found to used up", () => {
  const data = room();
  const names = (events: RoomEvent[]) => inventory(data, play(data, events).progress.shared).map((x) => x.id);
  assert.deepEqual(names([]), []);
  assert.deepEqual(names([drawer]), ["key"]);
  assert.deepEqual(names([drawer, door]), []);
});

test("a tap area needs its thing in hand, and works without it once it is used up", () => {
  const data = room();
  const empty: RoomEvent = { kind: "spot", spot: "door" };
  assert.deepEqual(play(data, [door, drawer, empty, { ...door, thing: "other" }, door, empty]).accepted, [false, true, false, false, true, true]);
  const spot = data.scenes[0]!.spots[1]!;
  assert.equal(needMet(data, startProgress(data).shared, spot, "key"), false, "not found yet");
});

test("a lock behind a needed thing only opens after it was found, also when the tap used it up", () => {
  const data = room();
  const code: RoomEvent = { kind: "code", lock: "bolt", code: "7" };
  assert.deepEqual(play(data, [code]).accepted, [false]);
  const { progress, accepted } = play(data, [drawer, door, code]);
  assert.deepEqual(accepted, [true, true, true]);
  assert.equal(progress.shared.won, true);
});

test("the check knows needed things and finds codes written on them", () => {
  const good = checkEscapeRoom(room(), rulesRegistry);
  assert.equal(good.status, "winnable");
  assert.equal(good.problems.some((p) => p.code === "lock-code-hidden"), false);
  const never = edit.updateSpot(room(), "hall", "drawer", { action: [] });
  assert.notEqual(checkEscapeRoom(never, rulesRegistry).status, "winnable");
});

test("a round accepts the thing in hand and refuses broken ones", () => {
  const data = room();
  const events = parseGroupEvents([{ scene: "hall", event: drawer }, { scene: "hall", event: door }]);
  assert.ok(events);
  assert.deepEqual([...applyGroupEvents(data, startProgress(data).shared, events).shared.flags].sort(), ["found", "open"]);
  assert.equal(parseGroupEvents([{ scene: "hall", event: { ...door, thing: 5 } }]), null);
});

test("adding a thing brings its switch; limits hold", () => {
  const added = edit.addThing(room(), "Coin", "Coin found");
  const thing = added.data.things!.at(-1)!;
  assert.equal(thing.id, added.id);
  assert.equal(added.data.flags.find((f) => f.id === thing.have)?.name, "Coin found");
  const full = { ...room(), things: Array.from({ length: ROOM_LIMITS.things }, (_, i) => ({ id: `t${i}`, name: "x", icon: "key", have: "found" })) };
  assert.deepEqual(edit.addThing(full, "Coin", "f"), { data: full, id: "" });
});

test("changing and removing things keeps the room loadable", () => {
  const changed = edit.updateThing(room(), "key", { used: undefined, text: "" });
  assert.deepEqual(changed.things, [{ id: "key", name: "Key", icon: "key", have: "found" }]);
  const without = edit.removeThing(room(), "key");
  assert.equal("things" in without, false);
  assert.equal("needs" in without.scenes[0]!.spots[1]!, false);
  load(without, 1);
  // Its "found" switch takes the thing along, its "used up" switch only that part.
  const found = edit.removeFlag(room(), "found");
  assert.equal("things" in found, false);
  assert.equal("needs" in found.scenes[0]!.spots[1]!, false);
  const used = edit.removeFlag(room(), "open");
  assert.equal("used" in used.things![0]!, false);
  load(used);
});

test("needs can be set, reworded and removed", () => {
  const spot = (d: EscapeRoomData) => d.scenes[0]!.spots[0]!;
  assert.deepEqual(spot(edit.setNeed(room(), "hall", "drawer", { thing: "key", text: "" })).needs, { thing: "key" });
  assert.deepEqual(spot(edit.setNeed(room(), "hall", "drawer", { thing: "key", text: "Hm" })).needs, { thing: "key", text: "Hm" });
  assert.equal("needs" in edit.setNeed(room(), "hall", "door", null).scenes[0]!.spots[1]!, false);
});

test("references, issues and selection know things", () => {
  const data = room();
  const refs = buildRefs(data);
  assert.deepEqual(needRefs(refs, "key"), [{ scene: "hall", spot: "door" }]);
  assert.deepEqual([...referringSpots(refs, "thing", "key")], ["hall/door"]);
  assert.deepEqual(lookRefs(refs, "open"), [{ kind: "thing", id: "key" }]);
  const unnamed = edit.updateThing(data, "key", { name: " " });
  const issues = collectIssues(unnamed, edit.draftProblems(unnamed, rulesRegistry), null);
  assert.equal(issueLevels(issues).get("thing:key"), "error");
  assert.deepEqual(validSelection(edit.removeThing(data, "key"), { kind: "things", thing: "key" }), { kind: "things", thing: null });
});

test("publishing refuses unknown symbols", () => {
  const doc = (data: EscapeRoomData) => ({ ...example, version: 4, data, meta: { ...example.meta, verified: true } });
  assert.ok(prepareRoomPublication({ doc: doc(room()), title: "Room" }, rulesRegistry));
  assert.throws(() => prepareRoomPublication({ doc: doc(edit.updateThing(room(), "key", { icon: "future" })), title: "Room" }, rulesRegistry), /unknown icon|invalid-document/);
});
