import { test } from "node:test";
import assert from "node:assert/strict";
import { createApi } from "./api.ts";
import { fetchDailyDays, longestStreak } from "./daily.ts";
import { fetchKinds } from "./published.ts";
import { badges, newBadges, playerStats } from "./stats.ts";
import { memoryStorage, recordSolve } from "./storage.ts";
import type { ProgressRecord } from "./storage.ts";
import { mergeProgress } from "./sync.ts";
import type { RoomSaveShape } from "./sync.ts";

const record = (key: string, rest: Partial<ProgressRecord> = {}): ProgressRecord => ({ key, solved: true, bestMoves: 5, ...rest });
const stats = (records: ProgressRecord[], days: string[] = [], rooms = 0) => playerStats(records, (r) => r, days, rooms);

test("playerStats counts by type and level and keeps the fastest time of each", () => {
  const s = stats([
    record("a", { type: "laser", level: 1, bestTimeMs: 9000 }),
    record("b", { type: "laser", level: 1, bestTimeMs: 4000 }),
    record("c", { type: "laser", level: 3 }),
    record("d", { type: "quiz", bestTimeMs: 100 }),
    record("e", { bestTimeMs: 1 }),
    record("f", { type: "laser", level: 2, solved: false }),
  ]);
  assert.deepEqual([s.solved, s.unknown], [5, 1]);
  assert.deepEqual(s.levels, { 1: 2, 2: 0, 3: 1 });
  assert.deepEqual(s.types.map((t) => t.type), ["laser", "quiz"]);
  const [laser, quiz] = s.types;
  assert.deepEqual(laser!.total, { solved: 3, bestTimeMs: 4000 });
  assert.deepEqual(laser!.levels[1], { solved: 2, bestTimeMs: 4000 });
  assert.deepEqual(laser!.levels[3], { solved: 1, bestTimeMs: null });
  assert.deepEqual(quiz!.unrated, { solved: 1, bestTimeMs: 100 });
});

test("longestStreak finds the longest run, in any order and across months", () => {
  assert.equal(longestStreak([]), 0);
  assert.equal(longestStreak(["2026-12-31"]), 1);
  assert.equal(longestStreak(["2027-01-01", "2026-12-30", "2026-12-31", "2026-12-31", "2027-01-03", "2027-01-04"]), 3);
});

test("badges say what the next step needs, and when all are reached", () => {
  const of = (records: number, rooms = 0) => badges(stats(Array.from({ length: records }, (_, i) => record(`k${i}`, { type: "laser" })), [], rooms));
  assert.deepEqual(of(0).find((b) => b.id === "solved"), { id: "solved", value: 0, step: 0, steps: 6, goal: 1 });
  assert.deepEqual(of(12).find((b) => b.id === "solved"), { id: "solved", value: 12, step: 2, steps: 6, goal: 50 });
  assert.deepEqual(of(0, 11).find((b) => b.id === "rooms"), { id: "rooms", value: 11, step: 3, steps: 3, goal: null });
});

test("newBadges are those that reached another step", () => {
  const nine = Array.from({ length: 9 }, (_, i) => record(`k${i}`));
  assert.deepEqual(newBadges(stats(nine), stats([...nine, record("x", { type: "laser", level: 3 })])).map((b) => b.id), ["solved", "hard"]);
  assert.deepEqual(newBadges(stats(nine), stats(nine)), []);
  const days = ["2027-01-01", "2027-01-02"];
  assert.deepEqual(newBadges(stats([], days), stats([], [...days, "2027-01-03"])).map((b) => b.id), ["streak"]);
});

test("type and level stay when a puzzle is solved again or synced", () => {
  const first = recordSolve(undefined, "k", 7, 1000, { type: "laser", level: 2 });
  assert.deepEqual(recordSolve(first, "k", 5), { key: "k", solved: true, bestMoves: 5, bestTimeMs: 1000, type: "laser", level: 2 });
  assert.deepEqual(mergeProgress(first, record("k", { bestMoves: 3 })), { key: "k", solved: true, bestMoves: 3, bestTimeMs: 1000, type: "laser", level: 2 });
});

test("describeProgress adds the type without marking a change for sync", async () => {
  const s = memoryStorage();
  await s.putProgress(record("a"));
  await s.clearDirty(await s.listDirty());
  await s.describeProgress(new Map([["a", { type: "laser", level: 1 }], ["missing", { type: "quiz" }]]));
  assert.deepEqual(await s.listProgress(), [record("a", { type: "laser", level: 1 })]);
  assert.deepEqual(await s.listDirty(), []);
});

test("a won escape room counts once and keeps counting after a restart", async () => {
  const s = memoryStorage();
  const save = (won: boolean): RoomSaveShape => ({
    progress: { scene: "s", shared: { flags: [], solved: [], opened: [], won } },
    hints: {},
    introSeen: true,
    startedAt: 1,
    wonAfterMs: won ? 5 : null,
  });
  const [a, b, c] = ["a", "b", "c"].map((x) => x.repeat(64)) as [string, string, string];
  await s.putRoomSave(a, save(true));
  await s.putRoomSave(a, { ...save(false), resetAt: 9 });
  await s.putRoomSave(b, save(false));
  assert.equal(await s.countWonRooms(), 1);
  await s.putMeta(`room:${b}`, save(true)); // won before M88: no mark yet
  await s.markRoomWon(a);
  await s.applyRemote([{ kind: "room-save", key: c, save: save(true), rev: 1 }]);
  assert.equal(await s.countWonRooms(), 3);
  await s.applyRemote([{ kind: "room-save", key: b, save: { ...save(false), resetAt: 20 }, rev: 2 }]); // restarted elsewhere
  assert.equal(await s.countWonRooms(), 3);
  await s.clearLocal();
  assert.equal(await s.countWonRooms(), 0);
});

function fakeApi(reply: (url: URL) => unknown) {
  const urls: URL[] = [];
  const fetch = (async (input: string) => {
    const url = new URL(input);
    urls.push(url);
    return new Response(JSON.stringify(reply(url)));
  }) as unknown as typeof globalThis.fetch;
  return { urls, api: createApi({ url: "https://abc.supabase.co", key: "k" }, { fetch }) };
}

test("fetchKinds asks in parts and leaves out an unknown level", async () => {
  const keys = Array.from({ length: 60 }, (_, i) => `key${i}`);
  const { api, urls } = fakeApi((url) =>
    url.searchParams.get("content_key")!.includes("key0,") ? [{ content_key: "key0", type: "laser", difficulty: 2 }] : [{ content_key: "key59", type: "quiz", difficulty: null }],
  );
  assert.deepEqual(await fetchKinds(api, keys), new Map([["key0", { type: "laser", level: 2 }], ["key59", { type: "quiz" }]]));
  assert.equal(urls.length, 2);
});

test("fetchDailyDays keeps only days", async () => {
  const { api, urls } = fakeApi(() => ["2027-01-01", 5, "x"]);
  assert.deepEqual(await fetchDailyDays(api), ["2027-01-01"]);
  assert.equal(urls[0]!.pathname, "/rest/v1/rpc/my_daily_days");
});
