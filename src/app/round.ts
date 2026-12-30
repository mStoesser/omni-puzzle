// Playing an escape room together (M47).

import { ApiError, apiErrorText } from "../core/api.ts";
import { formatRoute } from "../core/router.ts";
import type { Route } from "../core/router.ts";
import { t } from "../i18n/t.ts";
import type { MessageKey } from "../i18n/t.ts";
import type { GroupEvent, RoundState } from "../rooms/group.ts";
import type { EscapeRoomData, RoomEvent, Shared, Step } from "../rooms/logic.ts";
import * as roomsApi from "../rooms/published.ts";
import type { PublishedRoom } from "../rooms/published.ts";
import type { RoundSession } from "../rooms/round-api.ts";
import type { RoomGroupView } from "../ui/views/room.ts";
import type { RoundJoinModel } from "../ui/views/round-join.ts";
import { api, fail, isCurrent, patch, storage, store } from "./context.ts";
import { countPlayOnce } from "./published.ts";
import { roomChunkFor, rooms } from "./room-loader.ts";
import { loadRoomReport, publishedRoomDoc, setRoom, startRoom, updateRoomSave } from "./room-play.ts";
import { appUrl } from "./share.ts";
import type { RoomGroup, RoomState } from "./state.ts";

/** A round just started here: its invitation opens once the room is there. */
let inviteNext: string | null = null;

/** #/j/<code>: continue with the player token stored on this device, or join under a name. */
export async function openRound(route: Route & { name: "round" }) {
  if (!api) return fail(route, { text: "publishedUnavailable" });
  patch({ pending: true });
  const chunk = await roomChunkFor(route);
  if (!chunk) return;
  const raw = await storage.then((s) => s.getMeta(chunk.roundSessionKey(route.code))).catch(() => null);
  if (!isCurrent(route)) return;
  const roundSession = chunk.parseRoundSession(raw, route.code);
  if (roundSession) await resumeRound(route, roundSession);
  else await showRoundJoin(route, null);
}

async function showRoundJoin(route: Route & { name: "round" }, error: MessageKey | null) {
  const saved = await storage.then((s) => s.getMeta(rooms().ROUND_NAME_KEY)).catch(() => null);
  if (!isCurrent(route)) return;
  const name = typeof saved === "string" ? saved : (store.get().account.profile?.username ?? "");
  patch({ pending: false, roundJoin: { code: route.code, name, busy: false, error } });
}

export const roundJoinActions = {
  setName: (name: string) => store.set((state) => (state.roundJoin ? { ...state, roundJoin: { ...state.roundJoin, name, error: null } } : state)),
  join: () => void joinRoundNow(),
};

async function joinRoundNow() {
  const { roundJoin, route } = store.get();
  if (!api || !roundJoin || roundJoin.busy || route.name !== "round") return;
  const chunk = rooms();
  const name = chunk.cleanPlayerName(roundJoin.name);
  const setJoin = (change: Partial<RoundJoinModel>) => store.set((state) => (state.route === route && state.roundJoin ? { ...state, roundJoin: { ...state.roundJoin, ...change } } : state));
  if (!name) return setJoin({ error: "groupNameInvalid" });
  setJoin({ busy: true, error: null });
  try {
    const joined = await chunk.joinRound(api, route.code, name);
    const roundSession: RoundSession = { code: route.code, token: joined.token, round: joined.round, room: joined.room };
    await storage.then(async (s) => {
      await s.putMeta(chunk.roundSessionKey(route.code), roundSession);
      await s.putMeta(chunk.ROUND_NAME_KEY, name);
    });
    if (!isCurrent(route)) return;
    patch({ roundJoin: null });
    await resumeRound(route, roundSession);
  } catch (error) {
    console.warn("round join", error);
    setJoin({ busy: false, error: chunk.roundErrorText(error) });
  }
}

/** Opens the round's room with the server's state; a token the server no longer knows is forgotten. */
async function resumeRound(route: Route & { name: "round" }, roundSession: RoundSession) {
  if (!api) return;
  patch({ pending: true });
  const chunk = rooms();
  let state: RoundState | null;
  let room: PublishedRoom | null = null;
  try {
    state = await chunk.fetchRoundState(api, roundSession.token, 0);
    if (state) room = await roomsApi.fetchPublishedRoom(api, state.room);
  } catch (error) {
    console.warn("round", error);
    return fail(route, { text: apiErrorText(error) });
  }
  if (!isCurrent(route)) return;
  if (!state) {
    await forgetRound(roundSession.code);
    return showRoundJoin(route, "groupGone");
  }
  if (!room) return fail(route, { text: "roomPublishedNotFound" });
  const group: Omit<RoomGroup, "server"> = {
    session: roundSession,
    me: state.me,
    players: state.players,
    since: state.lastNews, // what happened before is not news
    pending: [],
    sending: false,
    status: state.expired ? "expired" : "ok",
    news: null,
  };
  if (!(await startRoom(route, room.id, publishedRoomDoc(room), { kind: "published", room, reported: null }, { text: "puzzleBroken" }, { group, state }))) return;
  countPlayOnce(room.id, roomsApi.registerRoomPlay);
  void loadRoomReport();
  startRoundPolling();
  if (inviteNext === roundSession.code) {
    inviteNext = null;
    openRoundInvite();
  }
}

async function forgetRound(code: string) {
  const chunk = rooms();
  await storage
    .then(async (s) => {
      // The meta store has no delete; a null reads back as "no round" and "no saved game".
      await s.putMeta(chunk.roundSessionKey(code), null);
      await s.putMeta(chunk.roundSaveKey(code), null);
    })
    .catch((error: unknown) => console.warn("round", error));
}

/** The host starts a round of the open published room and goes there; the invitation opens on arrival. */
export async function startRound() {
  const { room, account } = store.get();
  if (!api || room?.source.kind !== "published" || room.group || !account.profile || room.groupStart.busy) return;
  const roomId = room.source.room.id;
  const chunk = rooms();
  setRoom((r) => ({ ...r, groupStart: { busy: true, error: null } }));
  try {
    const name = chunk.cleanPlayerName(account.profile.username) ?? account.profile.username;
    const created = await chunk.createRound(api, roomId, name);
    const roundSession: RoundSession = { code: created.code, token: created.token, round: created.round, room: roomId };
    await storage.then((s) => s.putMeta(chunk.roundSessionKey(created.code), roundSession));
    inviteNext = created.code;
    location.hash = formatRoute({ name: "round", code: created.code });
  } catch (error) {
    console.warn("round create", error);
    setRoom((r) => ({ ...r, groupStart: { busy: false, error: chunk.roundErrorText(error) } }));
  }
}

export function openRoundInvite() {
  const room = store.get().room;
  if (!room?.group) return;
  const { code } = room.group.session;
  patch({
    share: { title: room.doc.meta.title, url: appUrl({ name: "round", code }, false), copy: "idle", contentKey: null, hasImages: false, qr: true, room: true, round: code },
  });
}

export async function leaveRoundNow() {
  const room = store.get().room;
  const group = room?.group;
  if (!room || !group || !confirm(t("groupLeaveConfirm"))) return;
  if (api && group.status !== "gone") await rooms().leaveRound(api, group.session.token).catch((error: unknown) => console.warn("round leave", error));
  await forgetRound(group.session.code);
  location.hash = formatRoute({ name: "publishedRoom", id: group.session.room });
}

function setGroup(change: (group: RoomGroup) => RoomGroup) {
  setRoom((r) => (r.group ? { ...r, group: change(r.group) } : r));
}

/** Sets the shared progress of the room (it may shrink when the server refused an event); the clock stops at a victory. */
function adoptShared(shared: Shared, wonAt: string | null) {
  const room = store.get().room;
  if (!room?.group || rooms().sameShared(shared, room.save.progress.shared)) return;
  updateRoomSave((s) => {
    let wonAfterMs = s.wonAfterMs;
    if (!shared.won) wonAfterMs = null;
    else if (wonAfterMs === null) wonAfterMs = (wonAt ? Date.parse(wonAt) : Date.now()) - s.startedAt;
    return { ...s, progress: { ...s.progress, shared }, wonAfterMs };
  });
}

/** An accepted event that changed the shared progress goes to the round. */
export function recordRoundEvent(before: RoomState, step: Step, event: RoomEvent) {
  if (!before.group || rooms().sameShared(step.progress.shared, before.save.progress.shared)) return;
  const entry: GroupEvent = { scene: before.save.progress.scene, event };
  setGroup((g) => ({ ...g, pending: [...g.pending, entry] }));
  void flushRound();
}

async function flushRound() {
  const room = store.get().room;
  const group = room?.group;
  if (!api || !room || !group || group.sending || group.pending.length === 0 || group.status === "expired" || group.status === "gone") return;
  const chunk = rooms();
  const batch = group.pending.slice(0, chunk.GROUP.maxEvents);
  const key = room.key;
  setGroup((g) => ({ ...g, sending: true }));
  let status: RoomGroupView["status"] = "ok";
  let sent = true;
  let shared: RoundState["shared"] | null = null;
  try {
    shared = (await chunk.sendRoundEvents(api, group.session.token, batch)).shared;
  } catch (error) {
    console.warn("round events", error);
    const code = error instanceof ApiError ? error.code : undefined;
    if (code === "expired") status = "expired";
    else if (code === "not-found") status = "gone";
    else if (error instanceof ApiError && (error.kind === "invalid" || error.kind === "rate-limited")) status = "ok"; // will not get better: dropped
    else {
      status = "offline"; // sent again with the next poll
      sent = false;
    }
  }
  const current = store.get().room;
  if (!current?.group || current.key !== key) return;
  const { data } = current.doc;
  const server = shared ? chunk.mergeShared(current.group.server, chunk.sharedFor(data, shared)) : current.group.server;
  const rest = sent ? current.group.pending.slice(batch.length) : current.group.pending;
  setGroup((g) => ({ ...g, sending: false, server, pending: rest, status }));
  // What the server did not accept is undone here; events it has not seen yet stay.
  if (sent) adoptShared(chunk.applyGroupEvents(data, server, rest).shared, null);
  if (sent && rest.length > 0) void flushRound();
}

let roundTimer: ReturnType<typeof setInterval> | undefined;
let roundPolling = false;
let newsTimer: ReturnType<typeof setTimeout> | undefined;

/** Asks for the round's state every few seconds while its room is open and the page is visible. */
function startRoundPolling() {
  if (roundTimer !== undefined) return;
  roundTimer = setInterval(() => {
    if (!store.get().room?.group) {
      clearInterval(roundTimer);
      roundTimer = undefined;
      return;
    }
    if (document.visibilityState === "visible") void pollRound();
  }, rooms().GROUP.pollMs);
}

export async function pollRound() {
  const room = store.get().room;
  const group = room?.group;
  if (!api || !room || !group || roundPolling || group.status === "gone") return;
  roundPolling = true;
  const chunk = rooms();
  try {
    const state = await chunk.fetchRoundState(api, group.session.token, group.since);
    applyRoundState(room.key, state);
  } catch (error) {
    console.warn("round poll", error);
    setGroup((g) => (g.status === "ok" ? { ...g, status: "offline" } : g));
  } finally {
    roundPolling = false;
  }
  void flushRound();
}

function applyRoundState(key: string, state: RoundState | null) {
  const room = store.get().room;
  const group = room?.group;
  if (!room || !group || room.key !== key) return;
  if (!state) return setGroup((g) => ({ ...g, status: "gone" }));
  const chunk = rooms();
  const { data } = room.doc;
  const server = chunk.mergeShared(group.server, chunk.sharedFor(data, state.shared));
  const news = newsText(data, state, group.since);
  setGroup((g) => ({
    ...g,
    me: state.me,
    players: state.players,
    since: Math.max(g.since, state.lastNews),
    server,
    status: state.expired ? "expired" : g.status === "offline" && g.pending.length > 0 ? "offline" : "ok",
    news: news ?? g.news,
  }));
  adoptShared(chunk.mergeShared(room.save.progress.shared, server), state.wonAt);
  if (news) {
    clearTimeout(newsTimer);
    newsTimer = setTimeout(() => setGroup((g) => ({ ...g, news: null })), 5000);
  }
}

/** What the others did since `since`, the newest two at most. */
function newsText(data: EscapeRoomData, state: RoundState, since: number): string | null {
  const name = (id: string | null) => state.players.find((p) => p.id === id)?.name ?? t("groupSomeone");
  const texts = state.news
    .filter((n) => n.id > since && n.player !== state.me)
    .map((n) => {
      if (n.kind === "won") return t("groupNewsWon", { name: name(n.player) });
      const what = n.kind === "solved" ? data.puzzles.find((p) => p.id === n.target)?.name : data.locks.find((l) => l.id === n.target)?.name;
      return t(n.kind === "solved" ? "groupNewsSolved" : "groupNewsOpened", { name: name(n.player), what: what ?? "" });
    });
  return texts.length > 0 ? texts.slice(-2).join(" ") : null;
}
