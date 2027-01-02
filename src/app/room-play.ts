// Playing an escape room (M44): opening one, its saved game, puzzles, locks and reports.

import { ApiError, apiErrorText } from "../core/api.ts";
import { moveFeedback } from "../core/feedback.ts";
import type { Feedback } from "../core/feedback.ts";
import { DEFAULT_FILTER } from "../core/gallery.ts";
import type { ReportReason } from "../core/moderation.ts";
import { formatRoute } from "../core/router.ts";
import type { Route } from "../core/router.ts";
import * as session from "../core/session.ts";
import type { AnyPlaySession } from "../core/session.ts";
import { decodeValue } from "../core/share.ts";
import { t } from "../i18n/t.ts";
import { registry } from "../puzzles/index.ts";
import type { RoundState } from "../rooms/group.ts";
import type { EscapeRoomDocument, RoomEvent, Step } from "../rooms/logic.ts";
import * as roomsApi from "../rooms/published.ts";
import type { PublishedRoom } from "../rooms/published.ts";
import type { RoomSave } from "../rooms/save.ts";
import { focusBoardNow } from "../ui/board-focus.ts";
import type { ReportDialogModel } from "../ui/components/report-dialog.ts";
import { giveFeedback } from "../ui/feedback.ts";
import { canHideBrowserBars, hideBrowserBars } from "../ui/fullscreen.ts";
import type { RoomAccess, RoomGroupView, RoomPuzzle, RoomViewModel } from "../ui/views/room.ts";
import { backToList } from "./authors.ts";
import { api, fail, isCurrent, patch, storage, store } from "./context.ts";
import { localImages, publishedImages } from "./images.ts";
import { countPlayOnce } from "./published.ts";
import { scheduleRender } from "./render-queue.ts";
import { roomEditorChanged } from "./room-editor.ts";
import { loadRoomChunk, roomChunk, roomChunkFor, rooms } from "./room-loader.ts";
import { leaveRoundNow, openRoundInvite, recordRoundEvent, startRound } from "./round.ts";
import { TYPE_UNAVAILABLE, appUrl, isTypeNotLoaded, linkError } from "./share.ts";
import type { AppState, ErrorInfo, RoomGroup, RoomSource, RoomState } from "./state.ts";
import { SYNC_DELAY_MS, requestSync } from "./sync.ts";
import { loadRoomTypes } from "./type-loading.ts";

/** An example or own escape room (M44, M45). */
export async function openRoom(route: Route & { name: "room" }) {
  patch({ pending: true });
  const chunk = await roomChunkFor(route);
  if (!chunk) return;
  const example = chunk.escapeRoomExample(route.id);
  const raw = example?.doc ?? (await storage.then((s) => s.getRoom(route.id)).catch(() => null))?.doc;
  if (!isCurrent(route)) return;
  if (!raw) return fail(route, { text: "roomNotFound" });
  // An own room that is still a draft goes to the editor.
  const broken: ErrorInfo = example ? { text: "puzzleBroken" } : { text: "roomNotPlayable", action: { href: formatRoute({ name: "roomEdit", id: route.id }), label: "edit" } };
  await startRoom(route, route.id, raw, { kind: "local" }, broken);
}

/** A published escape room (M46): played like an own one, with its pictures from the server. */
export async function openPublishedRoom(route: Route & { name: "publishedRoom" }) {
  if (!api) return fail(route, { text: "publishedUnavailable" });
  patch({ pending: true });
  const chunk = await roomChunkFor(route);
  if (!chunk) return;
  let room: PublishedRoom | null;
  try {
    room = await roomsApi.fetchPublishedRoom(api, route.id);
  } catch (error) {
    console.warn(error);
    return fail(route, { text: apiErrorText(error) });
  }
  if (!isCurrent(route)) return;
  if (!room) return fail(route, { text: "roomPublishedNotFound" });
  if (await startRoom(route, route.id, publishedRoomDoc(room), { kind: "published", room, reported: null }, { text: "puzzleBroken" })) {
    countPlayOnce(room.id, roomsApi.registerRoomPlay);
    void loadRoomReport();
  }
}

/** The title may have been changed since publishing; the column is the current one. */
export function publishedRoomDoc(room: PublishedRoom): unknown {
  return typeof room.doc === "object" && room.doc !== null ? { ...room.doc, meta: { ...(room.doc as { meta?: object }).meta, title: room.title } } : room.doc;
}

/** An escape room in a share link (M46). */
export async function openSharedRoom(route: Route & { name: "sharedRoom" }) {
  patch({ pending: true });
  const chunk = await roomChunkFor(route);
  if (!chunk) return;
  let raw: unknown;
  try {
    raw = await decodeValue(route.code);
  } catch (error) {
    if (isCurrent(route)) fail(route, linkError(error));
    return;
  }
  if (!isCurrent(route)) return;
  await startRoom(route, "", raw, { kind: "shared" }, { text: "linkInvalid" });
}

/** Checks the room, reads its saved game and opens it; false if it cannot be played. */
export async function startRoom(
  route: Route,
  id: string,
  raw: unknown,
  source: RoomSource,
  broken: ErrorInfo,
  round?: { group: Omit<RoomGroup, "server">; state: RoundState },
): Promise<boolean> {
  const { loadEscapeRoom, roomSaveKey, parseRoomSave, newRoomSave, roundSaveKey, sharedFor } = rooms();
  await loadRoomTypes([raw]);
  if (!isCurrent(route)) return false;
  let doc: EscapeRoomDocument;
  try {
    doc = loadEscapeRoom(raw, registry);
  } catch (error) {
    console.warn(error);
    fail(route, isTypeNotLoaded(error) ? TYPE_UNAVAILABLE : broken);
    return false;
  }
  // M47: a round keeps its own saved game (where this player stands, their hints); the shared part is the server's.
  const key = round ? roundSaveKey(round.group.session.code) : roomSaveKey(doc);
  const saved = await storage.then((s) => s.getMeta(key)).catch(() => null);
  if (!isCurrent(route)) return false;
  let save = parseRoomSave(saved, doc.data) ?? newRoomSave(doc.data, Date.now());
  let group: RoomGroup | null = null;
  if (round) {
    const server = sharedFor(doc.data, round.state.shared);
    const startedAt = Date.parse(round.state.startedAt); // the round's clock, the same on every phone
    const wonAfterMs = round.state.wonAt ? Date.parse(round.state.wonAt) - startedAt : null;
    save = { ...save, progress: { ...save.progress, shared: server }, startedAt, wonAfterMs };
    group = { ...round.group, server };
  }
  const room: RoomState = {
    id,
    doc,
    key,
    save,
    open: null,
    puzzle: null,
    pendingOpen: null,
    lock: { input: "", wrong: false },
    hintsOpen: false,
    sceneText: save.introSeen,
    spotsVisible: false,
    seen: save.progress.shared.flags,
    held: null,
    heldNote: false,
    say: null,
    test: null,
    source,
    infoOpen: false,
    report: null,
    group,
    groupStart: { busy: false, error: null },
  };
  patch({ pending: false, room });
  tickRoom();
  return true;
}

export async function loadRoomReport() {
  const { room, account } = store.get();
  if (!api || room?.source.kind !== "published" || !account.user || room.source.reported !== null) return;
  const id = room.source.room.id;
  try {
    const reported = await roomsApi.hasReportedRoom(api, account.user.id, id);
    setRoom((r) => (r.source.kind === "published" && r.source.room.id === id ? { ...r, source: { ...r.source, reported } } : r));
  } catch (error) {
    console.warn("room report", error);
  }
}

async function sendRoomReport(reason: ReportReason, comment: string) {
  const { room, account } = store.get();
  if (!api || room?.source.kind !== "published" || !room.report || !account.user || room.report.state !== "form") return;
  const id = room.source.room.id;
  const setReport = (report: ReportDialogModel, reported?: boolean) =>
    setRoom((r) =>
      r.source.kind === "published" && r.source.room.id === id
        ? { ...r, report, source: reported === undefined ? r.source : { ...r.source, reported } }
        : r,
    );
  setReport({ state: "busy", error: null, subject: "room" });
  try {
    await roomsApi.reportRoom(api, account.user.id, id, reason, comment);
    setReport({ state: "done", error: null, subject: "room" }, true);
  } catch (error) {
    console.warn("room report", error);
    const already = error instanceof ApiError && error.kind === "conflict";
    setReport({ state: "form", error: already ? "roomReportAlready" : apiErrorText(error), subject: "room" });
  }
}

/** Who may report the open room; like chainAccess. */
function roomAccess(source: RoomSource & { kind: "published" }, user: { id: string } | null): RoomAccess {
  if (source.room.hidden) return "hidden";
  if (!user) return "signed-out";
  if (source.room.authorId === user.id) return "own";
  return source.reported === null ? "loading" : source.reported ? "reported" : "yes";
}

/** The share sheet of a published or shared room: its link opens on the room's own full screen stage. */
function openRoomShare() {
  const room = store.get().room;
  if (!room || room.source.kind === "local") return;
  const route: Route = room.source.kind === "published" ? { name: "publishedRoom", id: room.source.room.id } : store.get().route;
  patch({ share: { title: room.doc.meta.title, url: appUrl(route, false), copy: "idle", contentKey: null, hasImages: false, qr: false, room: true } });
}

/** Which example escape rooms were started or won on this device (for the home page). */
export async function loadRoomStatus() {
  const chunk = await loadRoomChunk().catch(() => null);
  const s = await storage.catch(() => null);
  if (!chunk || !s) return;
  const { escapeRoomExamples, loadEscapeRoom, parseRoomSave, roomSaveKey, roomStarted } = chunk;
  const status = new Map<string, "started" | "won">();
  await loadRoomTypes(escapeRoomExamples.map((e) => e.doc));
  for (const example of escapeRoomExamples) {
    let doc: EscapeRoomDocument;
    try {
      doc = loadEscapeRoom(example.doc, registry);
    } catch (error) {
      console.warn(error); // a type could not be loaded: its card shows no status
      continue;
    }
    const save = parseRoomSave(await s.getMeta(roomSaveKey(doc)).catch(() => null), doc.data);
    if (save?.progress.shared.won) status.set(example.id, "won");
    else if (save && roomStarted(save, doc.data)) status.set(example.id, "started");
  }
  patch({ roomStatus: status });
}

export function setRoom(change: (room: RoomState) => RoomState) {
  store.set((state) => (state.room ? { ...state, room: change(state.room) } : state));
  queueMicrotask(showChanges); // after all changes of this step
}

// --- What changes in the picture (M58) ---

/** How long the picture fades (styles.css: .room-item-in, a little shorter). */
const FADE_MS = 900;
let fading: ReturnType<typeof setTimeout> | undefined;

/** While a dialog or puzzle is open the picture keeps its old look, so the change is seen when it closes. */
const pictureCovered = (room: RoomState) => room.open !== null || room.puzzle !== null;

function showChanges() {
  const room = store.get().room;
  if (!room || fading !== undefined || pictureCovered(room)) return;
  const { flags } = room.save.progress.shared;
  if (flags.every((f) => room.seen.includes(f))) return;
  const scene = room.doc.data.scenes.find((s) => s.id === room.save.progress.scene);
  if (scene && rooms().sceneChanges(scene, room.seen, flags)) roomSound("change");
  fading = setTimeout(() => {
    fading = undefined;
    if (store.get().room?.doc === room.doc) setRoom((r) => ({ ...r, seen: flags }));
  }, FADE_MS);
}

let lastSound = -Infinity;

/** One sound per step: the first one wins (finding a key also changes the picture). */
function roomSound(kind: Feedback) {
  const now = performance.now();
  if (!store.get().feedback || now - lastSound < 200) return;
  lastSound = now;
  giveFeedback(kind);
}

/** Changes the saved game and writes it (small, so at once). */
export function updateRoomSave(change: (save: RoomSave) => RoomSave) {
  const room = store.get().room;
  if (!room) return;
  const save = change(room.save);
  if (save === room.save) return;
  // M56: say what was just found (by this player, or by another one in a round).
  const { data } = room.doc;
  const had = new Set(rooms().inventory(data, room.save.progress.shared).map((x) => x.id));
  const found = rooms().inventory(data, save.progress.shared).filter((x) => !had.has(x.id));
  const say = found.length > 0 ? t("roomThingFound", { name: found.map((x) => x.name).join(", ") }) : null;
  setRoom((r) => ({ ...r, save, say: say ?? r.say }));
  if (save.progress.shared.won && !room.save.progress.shared.won) roomSound("solved");
  if (say) roomSound("found");
  if (say) setTimeout(() => setRoom((r) => (r.say === say ? { ...r, say: null } : r)), 5000);
  if (room.test) {
    // Test play saves nothing; winning from the start verifies the room (M45).
    const editor = store.get().roomEditor;
    if (save.progress.shared.won && room.test.fromStart && editor) {
      patch({ roomEditor: { ...editor, verifiedData: room.test.data } });
      roomEditorChanged();
    }
    return;
  }
  // M48: the saved game of a room (not of a round) is synced; a new scene alone is not sent.
  const synced = room.key.startsWith("room:") ? room.key.slice("room:".length) : null;
  const wonInRound = !synced && save.progress.shared.won && !room.save.progress.shared.won;
  if (wonInRound) void storage.then((s) => s.markRoomWon(rooms().roomContentKey(room.doc))).catch((error: unknown) => console.warn("room", error));
  void storage
    .then((s) => (synced ? s.putRoomSave(synced, save) : s.putMeta(room.key, save)))
    .then(() => synced && requestSync(SYNC_DELAY_MS))
    .catch((error: unknown) => console.warn("room", error));
}

/** Takes over an accepted step: progress, the clock at the victory, the scene text, what opens. */
function roomStep(step: Step, before: RoomState) {
  const { save } = before;
  const won = step.progress.shared.won && save.wonAfterMs === null;
  updateRoomSave((s) => ({ ...s, progress: step.progress, wonAfterMs: won ? Date.now() - s.startedAt : s.wonAfterMs }));
  const entered = step.progress.scene !== save.progress.scene;
  if (entered) roomSound("door");
  const open = step.open;
  if (open?.kind === "puzzle") {
    const entry = before.doc.data.puzzles.find((p) => p.id === open.puzzle);
    const type = entry ? registry.get(entry.doc.type) : undefined;
    if (!entry || !type) return;
    const puzzle: RoomPuzzle = {
      id: entry.id,
      session: session.createSession(type, entry.doc.data),
      ...(entry.doc.meta.result ? { result: entry.doc.meta.result } : {}),
      alreadySolved: save.progress.shared.solved.includes(entry.id),
    };
    setRoom((r) => ({ ...r, puzzle, sceneText: r.sceneText || entered }));
    requestAnimationFrame(() => focusBoardNow());
    return;
  }
  setRoom((r) => ({ ...r, open, sceneText: entered || (r.sceneText && open === null), lock: { input: "", wrong: false } }));
}

function roomEvent(event: RoomEvent): boolean {
  const room = store.get().room;
  if (!room) return false;
  const step = rooms().applyEvent(room.doc.data, room.save.progress, event);
  if (step.accepted) {
    roomStep(step, room);
    recordRoundEvent(room, step, event);
  }
  return step.accepted;
}

function updateRoomPuzzle(change: (s: AnyPlaySession) => AnyPlaySession) {
  const room = store.get().room;
  const puzzle = room?.puzzle;
  if (!room || !puzzle || puzzle.alreadySolved || puzzle.session.solved) return;
  const next = change(puzzle.session);
  if (next === puzzle.session) return;
  if (store.get().feedback) {
    const kind = moveFeedback(puzzle.session, next);
    if (kind) giveFeedback(kind);
  }
  setRoom((r) => ({ ...r, puzzle: r.puzzle && { ...r.puzzle, session: next } }));
  if (!next.solved) return;
  const step = rooms().applyEvent(room.doc.data, room.save.progress, { kind: "solved", puzzle: puzzle.id });
  if (!step.accepted) return;
  const won = step.progress.shared.won && room.save.wonAfterMs === null;
  updateRoomSave((s) => ({ ...s, progress: step.progress, wonAfterMs: won ? Date.now() - s.startedAt : s.wonAfterMs }));
  const open = step.open?.kind === "view" ? step.open : null; // onSolve opens at most a view
  setRoom((r) => ({ ...r, pendingOpen: open, sceneText: r.sceneText || step.progress.scene !== room.save.progress.scene }));
  recordRoundEvent(room, step, { kind: "solved", puzzle: puzzle.id });
}

let roomTicker: ReturnType<typeof setInterval> | undefined;

/** The room clock in the bar: a render every second while a room is open and not won. */
export function tickRoom() {
  if (roomTicker !== undefined) return;
  roomTicker = setInterval(() => {
    const room = store.get().room;
    if (!room || room.save.progress.shared.won) {
      clearInterval(roomTicker);
      roomTicker = undefined;
      return;
    }
    scheduleRender();
  }, 1000);
}

let spotsTimer: ReturnType<typeof setTimeout> | undefined;

export const roomActions = {
  tap: (id: string) => {
    const room = store.get().room;
    if (!room) return;
    const { data } = room.doc;
    const { progress } = room.save;
    const spot = rooms().activeSpots(data, progress).find((s) => s.id === id);
    if (!spot) return;
    setRoom((r) => ({ ...r, say: null }));
    if (!spot.needs) return void roomEvent({ kind: "spot", spot: id });
    // M56: the thing in hand only matters where one is needed.
    const thing = room.held ?? undefined;
    if (!rooms().needMet(data, progress.shared, spot, thing)) {
      const holds = rooms().inventory(data, progress.shared).some((x) => x.id === thing);
      setRoom((r) => ({ ...r, say: holds ? t("roomNeedWrong") : (spot.needs?.text ?? t("roomNeedMissing")) }));
      if (store.get().feedback) giveFeedback("invalid");
      return;
    }
    if (roomEvent({ kind: "spot", spot: id, ...(thing ? { thing } : {}) })) setRoom((r) => ({ ...r, held: null }));
  },
  /** Takes a thing in hand, or puts it back. */
  hold: (id: string) => setRoom((r) => ({ ...r, held: r.held === id ? null : id, heldNote: true, say: null })),
  dismissSay: () => setRoom((r) => ({ ...r, say: null, heldNote: false, sceneText: false })),
  closeOpen: () => setRoom((r) => ({ ...r, open: null, lock: { input: "", wrong: false } })),
  setCode: (input: string) => setRoom((r) => ({ ...r, lock: { input, wrong: false } })),
  submitCode: () => {
    const room = store.get().room;
    if (room?.open?.kind !== "lock") return;
    if (!roomEvent({ kind: "code", lock: room.open.lock, code: room.lock.input })) {
      setRoom((r) => ({ ...r, lock: { ...r.lock, wrong: true } }));
      if (store.get().feedback) giveFeedback("invalid");
    } else roomSound("solved");
  },
  dispatch: (move: unknown) => updateRoomPuzzle((s) => session.dispatch(s, move)),
  undo: () => updateRoomPuzzle(session.undo),
  redo: () => updateRoomPuzzle(session.redo),
  restartPuzzle: () => updateRoomPuzzle(session.restart),
  backToRoom: () => setRoom((r) => ({ ...r, puzzle: null, open: r.pendingOpen, pendingOpen: null })),
  replayPuzzle: () => setRoom((r) => ({ ...r, puzzle: r.puzzle && { ...r.puzzle, alreadySolved: false } })),
  openHints: () => setRoom((r) => ({ ...r, hintsOpen: true })),
  closeHints: () => setRoom((r) => ({ ...r, hintsOpen: false })),
  nextHint: () =>
    updateRoomSave((s) => {
      const scene = s.progress.scene;
      return { ...s, hints: { ...s.hints, [scene]: (s.hints[scene] ?? 0) + 1 } };
    }),
  showSpots: () => {
    setRoom((r) => ({ ...r, spotsVisible: true }));
    clearTimeout(spotsTimer);
    spotsTimer = setTimeout(() => setRoom((r) => ({ ...r, spotsVisible: false })), 1800);
  },
  dismissIntro: () => {
    // The clock starts when the player starts, not when the page opened; in a round it is the round's (M47).
    const group = store.get().room?.group;
    updateRoomSave((s) => (s.introSeen ? s : { ...s, introSeen: true, startedAt: group ? s.startedAt : Date.now() }));
    setRoom((r) => ({ ...r, sceneText: true }));
  },
  dismissSceneText: () => setRoom((r) => ({ ...r, sceneText: false })),
  restartRoom: () => {
    const room = store.get().room;
    if (!room || room.group) return; // a round's progress belongs to everyone

    if (!room.save.progress.shared.won && !confirm(t("roomRestartConfirm"))) return;
    // resetAt (M48): this new game wins over the old one on the other devices.
    updateRoomSave(() => ({ ...rooms().newRoomSave(room.doc.data, Date.now()), resetAt: Date.now() }));
    setRoom((r) => ({ ...r, open: null, puzzle: null, pendingOpen: null, hintsOpen: false, seen: r.save.progress.shared.flags, held: null, say: null, sceneText: r.save.introSeen, lock: { input: "", wrong: false } }));
    tickRoom();
  },
  hideBrowserBars: () => hideBrowserBars(),
  backToEditor: () => patch({ room: null }),
  openInfo: () => setRoom((r) => ({ ...r, infoOpen: true })),
  closeInfo: () => setRoom((r) => ({ ...r, infoOpen: false })),
  share: () => {
    setRoom((r) => ({ ...r, infoOpen: false }));
    openRoomShare();
  },
  openReport: () => {
    const room = store.get().room;
    if (room?.source.kind === "published" && room.source.reported === false) setRoom((r) => ({ ...r, infoOpen: false, report: { state: "form", error: null, subject: "room" } }));
  },
  report: {
    send: (reason: ReportReason, comment: string) => void sendRoomReport(reason, comment),
    close: () => setRoom((r) => ({ ...r, report: null })),
  },
  startGroup: () => void startRound(),
  invite: () => {
    setRoom((r) => ({ ...r, infoOpen: false }));
    openRoundInvite();
  },
  leaveGroup: () => void leaveRoundNow(),
};

export function roomModel(state: AppState, room: RoomState): RoomViewModel {
  const { save, source } = room;
  const { meta } = room.doc;
  let info: RoomViewModel["info"] = null;
  if (source.kind === "published") {
    const { room: published } = source;
    info = {
      author: published.author,
      authorId: published.authorId,
      description: published.description,
      playCount: published.playCount,
      publishedAt: published.publishedAt,
      access: roomAccess(source, state.account.user),
    };
  } else if (source.kind === "shared") {
    info = { author: meta.author ?? null, authorId: null, description: meta.description ?? "", playCount: null, publishedAt: null, access: null };
  }
  const { flags } = save.progress.shared;
  const shown = pictureCovered(room) ? { flags: room.seen, fresh: [] } : { flags, fresh: flags.filter((f) => !room.seen.includes(f)) };
  let backHref = escapeRoomIsExample(room.id) ? "#/" : "#/library";
  if (source.kind === "shared") backHref = "#/";
  if (source.kind === "published") {
    // Back to the author page, or to the gallery's rooms with the filter the player came from.
    const filter = state.gallery?.filter.view === "rooms" ? state.gallery.filter : { ...DEFAULT_FILTER, view: "rooms" as const };
    backHref = backToList(formatRoute({ name: "gallery", filter }));
  }
  return {
    title: meta.title,
    data: room.doc.data,
    save,
    open: room.open,
    puzzle: room.puzzle,
    lock: room.lock,
    hintsOpen: room.hintsOpen,
    sceneText: room.sceneText,
    spotsVisible: room.spotsVisible,
    shown,
    held: room.held,
    heldNote: room.heldNote,
    say: room.say,
    elapsedMs: save.wonAfterMs ?? (save.introSeen ? Math.max(0, Date.now() - save.startedAt) : 0),
    canHideBrowserBars: canHideBrowserBars(),
    images: source.kind === "published" ? publishedImages(source.room.id) : localImages,
    backHref,
    test: room.test !== null,
    info,
    infoOpen: room.infoOpen,
    report: room.report,
    group: room.group && groupView(room.group),
    groupStart:
      source.kind === "published" && !room.group && !source.room.hidden && api
        ? { access: state.account.profile ? "yes" : "signed-out", busy: room.groupStart.busy, error: room.groupStart.error && t(room.groupStart.error) }
        : null,
  };
}

function groupView(group: RoomGroup): RoomGroupView {
  const now = Date.now();
  const activeMs = rooms().GROUP.activeMs;
  return {
    code: group.session.code,
    players: group.players.map((p) => ({ name: p.name, me: p.id === group.me, away: p.id !== group.me && now - Date.parse(p.seenAt) > activeMs })),
    status: group.status,
    news: group.news,
  };
}

function escapeRoomIsExample(id: string): boolean {
  return roomChunk?.escapeRoomExample(id) !== undefined;
}
