import { html, nothing, render } from "lit-html";
import { backend } from "./backend.ts";
import { PASSWORD_MIN, accountErrorText, deleteAccount, fetchProfile, renameUser, usernameAvailable, usernameProblem } from "./core/account.ts";
import type { UsernameProblem } from "./core/account.ts";
import { ApiError, apiErrorText, createApi } from "./core/api.ts";
import type { Api } from "./core/api.ts";
import { SESSION_KEY, createAuth } from "./core/auth.ts";
import type { KeyValueStore, Session } from "./core/auth.ts";
import { DocumentError, loadDocument, shareableDocument } from "./core/document.ts";
import { DEFAULT_FILTER, fetchGalleryPage, normalizeSearch } from "./core/gallery.ts";
import type { GalleryCursor, GalleryFilter, GalleryItem } from "./core/gallery.ts";
import * as editing from "./core/editor-session.ts";
import type { EditorSession } from "./core/editor-session.ts";
import {
  fetchPublished,
  findByContentKey,
  listOwnPublications,
  publishErrorText,
  ownPublishedKeys,
  publishPuzzle,
  registerPlay,
  updatePublication,
  withdrawPublication,
} from "./core/published.ts";
import { SHARED_KEYS_KEY, addSharedKey, libraryStatus, parseSharedKeys } from "./core/library-status.ts";
import type { LibraryFilter } from "./core/library-status.ts";
import type { PublishedPuzzle } from "./core/published.ts";
import {
  fetchModerationQueue,
  hasReportedChain,
  hideChain,
  hidePuzzle,
  releaseChain,
  releasePuzzle,
  reportChain,
  reportPuzzle,
  resetUsername,
  setBanned,
} from "./core/moderation.ts";
import type { ModerationItem } from "./core/moderation.ts";
import * as chains from "./core/chains.ts";
import * as roomsApi from "./rooms/published.ts";
import type { PublishedRoom, RoomItem } from "./rooms/published.ts";
import * as dailies from "./core/daily.ts";
import type { Daily } from "./core/daily.ts";
import { fetchCardPreview } from "./core/preview.ts";
import type { CardPreview } from "./core/preview.ts";
import type { ChainDraft } from "./core/chains.ts";
import type { ReportReason } from "./core/moderation.ts";
import { applyRating, fetchMyReaction, setLike, setRating } from "./core/reactions.ts";
import { formatAddress, formatRoute, linkMode, parseAddress, parseRoute, startRouter, takesMode } from "./core/router.ts";
import type { Address, Mode } from "./core/router.ts";
import type { Route } from "./core/router.ts";
import * as session from "./core/session.ts";
import type { AnyPlaySession } from "./core/session.ts";
import { PUBLISH, PublishError } from "./core/publish.ts";
import * as scores from "./core/scores.ts";
import { IDLE_TIMER, continuedTimer, elapsedMs, isRunning, pauseTimer, resumeTimer, startTimer } from "./core/timer.ts";
import { RESUME_KEY, parseResume, replay, resumeAction } from "./core/resume.ts";
import type { Resume } from "./core/resume.ts";
import type { LeaderboardModel, LeaderboardViewer } from "./ui/components/leaderboard.ts";
import { MAX_CODE_LENGTH, decodeDocument, decodeValue, encodeDocument, encodeValue } from "./core/share.ts";
import { copyRecord, memoryStorage, newPuzzleId, openStorage, progressKey, recordSolve } from "./core/storage.ts";
import { createSyncApi, mergeProgress, ownerDecision, readSyncMeta, syncOnce } from "./core/sync.ts";
import type { ProgressRecord, PuzzleRecord, RoomRecord, Storage } from "./core/storage.ts";
import { createStore } from "./core/store.ts";
import { imageProblem, imageKey, publishedImageUrl, sniffImageType, toBase64 } from "./core/images.ts";
import type { AnyPuzzleType, ImageSource, PuzzleDocument, PuzzleLang, SolveResult } from "./core/types.ts";
import { contrastProblems, sameTheme } from "./core/puzzle-theme.ts";
import * as themes from "./core/saved-themes.ts";
import type { SavedTheme } from "./core/saved-themes.ts";
import type { PuzzleTheme } from "./core/puzzle-theme.ts";
import { language, t, tn } from "./i18n/t.ts";
import type { MessageKey } from "./i18n/t.ts";
import { examples, examplesIn, registry } from "./puzzles/index.ts";
import type { Example } from "./puzzles/index.ts";
import type { PublishDialogModel } from "./ui/components/publish-dialog.ts";
import { shareDialog } from "./ui/components/share-dialog.ts";
import type { ShareDialogModel, SharePublish } from "./ui/components/share-dialog.ts";
import { accountView } from "./ui/views/account.ts";
import type { AccountMessage, AccountViewModel, SyncViewModel } from "./ui/views/account.ts";
import { editorView } from "./ui/views/editor.ts";
import { shortcutsDialog } from "./ui/components/shortcuts-dialog.ts";
import { isMac } from "./ui/keyboard.ts";
import { readFeedback, readShowTimer, storeFeedback, storeShowTimer } from "./ui/play-settings.ts";
import { giveFeedback, unlockAudio } from "./ui/feedback.ts";
import { moveFeedback } from "./core/feedback.ts";
import { keysStayInTarget, shortcutFor } from "./core/shortcuts.ts";
import type { ShortcutContext } from "./core/shortcuts.ts";
import { galleryView } from "./ui/views/gallery.ts";
import { chainView } from "./ui/views/chain.ts";
import type { ChainAccess, ChainViewModel } from "./ui/views/chain.ts";
import { chainEditorView } from "./ui/views/chain-editor.ts";
import type { RoomAccess, RoomGroupView, RoomPuzzle, RoomViewModel } from "./ui/views/room.ts";
import type { ReportDialogModel } from "./ui/components/report-dialog.ts";
import type { EscapeRoomData, EscapeRoomDocument, EscapeRoomMeta, RoomEvent, Shared, Step } from "./rooms/logic.ts";
import type { GroupEvent, RoundPlayer, RoundState } from "./rooms/group.ts";
import type { RoundSession } from "./rooms/round-api.ts";
import { roundJoinView } from "./ui/views/round-join.ts";
import type { RoundJoinModel } from "./ui/views/round-join.ts";
import type { RoomCheck } from "./rooms/check.ts";
import type { DraftProblem } from "./rooms/edit.ts";
import type { AreaTab, PictureTab } from "./ui/views/room-editor/index.ts";
import type { Selection, StageMode } from "./rooms/selection.ts";
import type { Issue } from "./rooms/issues.ts";
import type { RoomSave } from "./rooms/save.ts";
import type { ChainEditorModel } from "./ui/views/chain-editor.ts";
import { moderationView } from "./ui/views/moderation.ts";
import type { DailyPlanModel, ModerationViewModel } from "./ui/views/moderation.ts";
import type { GalleryViewModel } from "./ui/views/gallery.ts";
import type { RoomCardModel } from "./ui/components/room-card.ts";
import { homeView, siteFooter } from "./ui/views/home.ts";
import type { HomeDaily } from "./ui/views/home.ts";
import { imprintView } from "./ui/views/imprint.ts";
import { libraryView } from "./ui/views/library.ts";
import type { LibraryItem } from "./ui/views/library.ts";
import { messageView } from "./ui/views/message.ts";
import { playView } from "./ui/views/play.ts";
import type { Presentation } from "./ui/views/play.ts";
import { canHideBrowserBars, hideBrowserBars, keepScreenOn, showBrowserBars, watchBrowserFullscreen } from "./ui/fullscreen.ts";
import type { PlayLevel, PlayOrigin, PlayStats, PlayViewModel, PublishedInfo } from "./ui/views/play.ts";
import { privacyView } from "./ui/views/privacy.ts";
import { encodeImage } from "./ui/image-encode.ts";
import { buildSheet, tabBar, topNav } from "./ui/components/nav.ts";
import type { NavSection } from "./ui/components/nav.ts";
import { applyTheme, readTheme, setTheme, watchSystemTheme } from "./ui/theme.ts";
import type { ThemeChoice } from "./ui/theme.ts";
import { applyLanguage, readLanguageChoice, startLanguage, storeLanguageChoice, watchSystemLanguage } from "./ui/language.ts";
import type { LanguageChoice } from "./ui/language.ts";
import type { EncodeError } from "./ui/image-encode.ts";
import { focusBoardNow, focusBoardOnStart, forwardKeyToBoard } from "./ui/board-focus.ts";

type EditorState = {
  id: string; // library id; a new puzzle is saved under it on its first change
  createdAt: string;
  lang: PuzzleLang; // M28: the UI language for new puzzles and old ones without a language
  theme?: PuzzleTheme; // M29: colors of the board; undefined = default colors
  description: string; // M34: meta.description, "" = none
  result: string; // M42: meta.result, "" = none
  themeNotice?: MessageKey; // M30: why saving a theme template failed
  type: AnyPuzzleType;
  session: EditorSession<unknown>;
  /** Data the creator solved in test play; compared by reference, so undo can restore "verified". */
  verifiedData: unknown;
};

type GalleryState = GalleryViewModel & { next: GalleryCursor | null };

/** `reload`: the content needs a newer app version, so the page offers to reload. */
type ErrorInfo = { text: MessageKey; action?: { href: string; label: MessageKey }; reload?: boolean };

/** An escape room being played (M44); the view model adds what is computed when rendering. */
type RoomState = {
  id: string;
  doc: EscapeRoomDocument;
  key: string; // meta-store key of the saved game
  save: RoomSave;
  open: RoomViewModel["open"];
  puzzle: RoomPuzzle | null;
  /** What a solved puzzle opens (a view), shown when going back to the room. */
  pendingOpen: RoomViewModel["open"];
  lock: { input: string; wrong: boolean };
  hintsOpen: boolean;
  sceneText: boolean;
  spotsVisible: boolean;
  /** Test play from the editor (M45): nothing is saved; a victory from the start verifies exactly `data`. */
  test: { fromStart: boolean; data: EscapeRoomData } | null;
  source: RoomSource;
  infoOpen: boolean; // M46: the sheet about a published or shared room
  report: ReportDialogModel | null;
  group: RoomGroup | null; // M47: playing together
  groupStart: { busy: boolean; error: MessageKey | null };
};

/**
 * M47: the round this room is played in. `server` is the union of everything the server sent; `pending` are this
 * player's events it has not confirmed yet (only those that changed the shared progress).
 */
type RoomGroup = {
  session: RoundSession;
  me: string;
  players: readonly RoundPlayer[];
  since: number; // the newest news already seen
  server: Shared;
  pending: readonly GroupEvent[];
  sending: boolean;
  status: RoomGroupView["status"];
  news: string | null;
};

/**
 * Where the room being played comes from: an example or own room, a share link, or the gallery (M46). `reported`: null
 * while not known.
 */
type RoomSource = { kind: "local" } | { kind: "shared" } | { kind: "published"; room: PublishedRoom; reported: boolean | null };

/** The escape room being edited (M45). */
type RoomEditorState = {
  id: string;
  doc: EscapeRoomDocument; // a draft (loadEscapeRoom with `draft`)
  /** M50: undo and redo; snapshots of the whole document, `doc` is always its current one. */
  history: EditorSession<EscapeRoomDocument>;
  /** The data the creator won in test play from the start; compared by reference, like `verifiedData` of puzzles. */
  verifiedData: EscapeRoomData | undefined;
  /** M50: the scene on the stage, what dragging edits there, and the one selection (null: the scene itself). */
  scene: string;
  mode: StageMode;
  sel: Selection | null;
  /** The data the check last ran on: it follows the edits 0.3 s after the last one (the search can take a moment). */
  checkedData: EscapeRoomData;
  search: string;
  collapsed: readonly string[];
  pictureTab: PictureTab;
  checkOpen: boolean;
  outlineOpen: boolean;
  panelOpen: boolean;
  panelHidden: boolean;
  areaTab: AreaTab;
  flash: string | null;
  picker: boolean;
};

/** An own escape room in the library (M45). */
type LibraryRoom = { id: string; title: string; updatedAt: string; verified: boolean; contentKey: string | null }; // contentKey: M46, null for drafts

type AppState = {
  route: Route;
  mode: Mode | null; // M41: how the puzzle of the route is shown, from the link (`?mode=full`)
  pending: boolean; // route content is loading (storage, share link)
  error: ErrorInfo | null; // route content could not be loaded
  notice: MessageKey | null; // e.g. saving failed; cleared when navigating
  // The database is held by another app instance: stays on every page until resolved, since nothing loads or saves.
  storageNotice: "storageBlocked" | "storageOutdated" | null;
  play: PlayViewModel | null; // play route or test play from the editor
  editor: EditorState | null; // kept while navigating, so undo history survives test play and back/forward
  share: ShareDialogModel | null;
  publish: PublishDialogModel | null;
  library: LibraryItem[] | null; // null = not loaded yet
  progress: ReadonlyMap<string, ProgressRecord>;
  exampleKeys: ReadonlyMap<string, string>; // example id → progress key
  account: AccountViewModel;
  gallery: GalleryState | null; // gallery route
  newest: GalleryItem[]; // "new in the gallery" on the home page
  moderation: ModerationViewModel | null; // moderation route
  chain: ChainViewModel | null; // the open chain; kept while playing its steps
  chainEditor: ChainEditorModel | null; // kept while navigating, so the draft survives looking up puzzles
  buildSheet: boolean; // type choice for a new puzzle is open
  typeSheet: string | null; // home: type whose levels are shown in a sheet
  theme: ThemeChoice;
  language: LanguageChoice; // M28; the language in effect is language() from i18n/t.ts
  daily: Daily | "loading" | "failed"; // the puzzle of the day (M26), loaded on the home page and #/daily
  dailyPreview: { id: string; preview: CardPreview | null } | null; // theme and preview for its card (M32)
  dailyDays: readonly string[]; // days whose puzzle was solved on this device (streak when signed out)
  savedThemes: readonly SavedTheme[]; // own theme templates on this device (M30)
  shortcuts: boolean; // overview of the keyboard shortcuts is open (M33)
  showTimer: boolean; // running time while playing (M34), per device
  feedback: boolean; // sounds and vibration while playing (M39), per device
  /** M35: content keys of the signed-in user's visible published puzzles; null = not loaded or signed out. */
  publishedKeys: { userId: string; keys: ReadonlySet<string> } | null;
  sharedKeys: readonly string[]; // M35: content keys whose link was copied or sent on this device, newest first
  resume: Resume | null; // M36: the unfinished puzzle last played on this device ("Weiterspielen")
  room: RoomState | null; // M44: the escape room of the route (or test play in the editor, M45)
  roomEditor: RoomEditorState | null; // M45
  libraryRooms: LibraryRoom[] | null; // M45: own escape rooms, loaded with the library
  roundJoin: RoundJoinModel | null; // M47: the form for joining a round (#/j/<code> without a stored player token)
  roomStatus: ReadonlyMap<string, "started" | "won">; // M44: example escape rooms played on this device
  roomCardStatus: ReadonlyMap<string, "started" | "won">; // M46: gallery rooms played on this device, by content key
  libraryQuery: string; // M37: local title search in the library; cleared when leaving it
};

const SOLVE_LIMITS = { maxNodes: 200_000 };
const SOLVE_DELAY_MS = 250;
const SAVE_DELAY_MS = 400;
const SYNC_DELAY_MS = 3000; // after a local change, so a burst of edits is sent once

const app = document.getElementById("app");
if (!app) throw new Error("#app not found");

// Accounts only exist with a configured backend (src/backend.ts).
const browserStore: KeyValueStore = {
  get: (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set: (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      console.warn("localStorage unavailable", error);
    }
  },
  remove: (key) => {
    try {
      localStorage.removeItem(key);
    } catch {
      // nothing stored
    }
  },
};
const auth = backend ? createAuth(backend, { store: browserStore }) : null;
const DAILY_DAYS_KEY = "raetsel-daily-days";
const api = backend && auth ? createApi(backend, { accessToken: auth.accessToken }) : null;

// Before anything is rendered or formatted: texts follow the chosen language from the start. Only that language's
// texts are downloaded (a chunk of their own); the app waits for them here.
await startLanguage(readLanguageChoice());

const store = createStore<AppState>({
  route: parseAddress(location.hash).route,
  mode: null, // set by the router on start
  pending: false,
  error: null,
  notice: null,
  storageNotice: null,
  play: null,
  editor: null,
  share: null,
  publish: null,
  library: null,
  progress: new Map(),
  exampleKeys: new Map(),
  account: {
    user: auth?.session()?.user ?? null,
    profile: null,
    mode: "signIn",
    busy: false,
    message: null,
    confirmDelete: false,
    publications: null,
    chains: null,
    rooms: null,
    editingPublication: null,
    confirmWithdraw: null,
    panel: null,
    sync: { status: "off", lastSync: null, error: null, rejected: 0, rejectedRooms: 0 },
  },
  gallery: null,
  newest: [],
  moderation: null,
  chain: null,
  chainEditor: null,
  buildSheet: false,
  typeSheet: null,
  theme: readTheme(),
  language: readLanguageChoice(),
  daily: "loading",
  dailyPreview: null,
  dailyDays: dailies.parseLocalDays(browserStore.get(DAILY_DAYS_KEY)),
  savedThemes: [],
  shortcuts: false,
  showTimer: readShowTimer(),
  feedback: readFeedback(),
  publishedKeys: null,
  sharedKeys: [],
  resume: null,
  room: null,
  roomEditor: null,
  libraryRooms: null,
  roundJoin: null,
  roomStatus: new Map(),
  roomCardStatus: new Map(),
  libraryQuery: "",
});

const storage: Promise<Storage> = openStorage({
  blocked: () => patch({ storageNotice: "storageBlocked" }),
  versionChange: () => patch({ storageNotice: "storageOutdated" }),
})
  .then((opened) => {
    if (store.get().storageNotice === "storageBlocked") patch({ storageNotice: null });
    return opened;
  })
  .catch((error: unknown) => {
    console.warn("IndexedDB unavailable, nothing will be saved", error);
    return memoryStorage();
  });

function patch(change: Partial<AppState>) {
  store.set((state) => ({ ...state, ...change }));
}

/** Async results only apply while their route is still active. */
function isCurrent(route: Route) {
  return store.get().route === route;
}

function now() {
  return new Date().toISOString();
}

// --- Routes ---

/** The full screen got its own history entry (button, F), so leaving it goes back instead of replacing the entry. */
let fullPushed = false;
/** Leaving the full screen is under way (until the hash change arrives); the browser's fullscreenchange must not repeat it. */
let leavingFull = false;
/** After switching the full screen: where the keyboard focus goes once rendered. */
let focusAfterMode: "board" | "button" | null = null;

function enterAddress({ route, mode }: Address) {
  const state = store.get();
  leavingFull = false;
  if (mode === null) {
    fullPushed = false;
    showBrowserBars();
  }
  // Only the mode changed (M41): the same puzzle and attempt, no reload.
  if (state.play && takesMode(route) && formatRoute(route) === formatRoute(state.route)) {
    if (mode !== state.mode) focusAfterMode = mode !== null ? "board" : "button";
    patch({ mode });
    return;
  }
  fullPushed = false;
  enterRoute(route, mode);
}

function enterRoute(route: Route, mode: Mode | null) {
  const previous = store.get().route;
  flushSave();
  flushResume();
  flushRoomSave();
  patch({ route, mode, pending: false, error: null, notice: null, play: null, room: null, roundJoin: null, share: null, publish: null, buildSheet: false, typeSheet: null, shortcuts: false });
  if (route.name !== "account") resetAccountForm();
  switch (route.name) {
    case "home":
      void loadNewest();
      void loadDaily();
      void loadRoomStatus();
      break;
    case "room":
      void openRoom(route);
      break;
    case "roomEdit":
      void openRoomEditor(route);
      break;
    case "publishedRoom":
      void openPublishedRoom(route);
      break;
    case "sharedRoom":
      void openSharedRoom(route);
      break;
    case "round":
      void openRound(route);
      break;
    case "daily":
      void openDaily(route);
      break;
    case "gallery":
      void openGallery(route);
      break;
    case "moderation":
      void openModeration(route);
      break;
    case "account":
      void loadPublications();
      void loadLibrary(); // number of own puzzles
      break;
    case "published":
      void openPublished(route);
      break;
    case "library":
      // Switching the filter (M35) only replaces the route; the loaded library stays.
      if (previous.name !== "library" || store.get().library === null) {
        patch({ libraryQuery: "" });
        void loadLibrary();
      }
      break;
    case "play":
      void openPlay(route);
      break;
    case "shared":
      void openShared(route);
      break;
    case "new":
      newEditor(route.type);
      break;
    case "edit":
      void openEditor(route);
      break;
    case "chain":
      void openChain(route);
      break;
    case "chainNew":
      void openChainEditor(route);
      break;
  }
}

function fail(route: Route, error: ErrorInfo) {
  if (isCurrent(route)) patch({ pending: false, error });
}

// --- Escape rooms (M44) ---

/** The escape room code (view, pictures, logic, examples) is a chunk of its own, loaded when first needed. */
type RoomChunk = typeof import("./ui/room-chunk.ts");
let roomChunk: RoomChunk | null = null;
let roomChunkLoading: Promise<RoomChunk> | null = null;

function loadRoomChunk(): Promise<RoomChunk> {
  roomChunkLoading ??= import("./ui/room-chunk.ts").then(
    (chunk) => (roomChunk = chunk),
    (error: unknown) => {
      roomChunkLoading = null; // offline without the chunk cached: try again next time
      throw error;
    },
  );
  return roomChunkLoading;
}

/** Only called while a room is open, so the chunk is there. */
function rooms(): RoomChunk {
  if (!roomChunk) throw new Error("room chunk not loaded");
  return roomChunk;
}

/** An example or own escape room (M44, M45). */
async function openRoom(route: Route & { name: "room" }) {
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
async function openPublishedRoom(route: Route & { name: "publishedRoom" }) {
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
function publishedRoomDoc(room: PublishedRoom): unknown {
  return typeof room.doc === "object" && room.doc !== null ? { ...room.doc, meta: { ...(room.doc as { meta?: object }).meta, title: room.title } } : room.doc;
}

/** An escape room in a share link (M46). */
async function openSharedRoom(route: Route & { name: "sharedRoom" }) {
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

async function roomChunkFor(route: Route): Promise<RoomChunk | null> {
  try {
    return await loadRoomChunk();
  } catch (error) {
    console.warn(error);
    fail(route, { text: "roomUnavailable" });
    return null;
  }
}

/** Checks the room, reads its saved game and opens it; false if it cannot be played. */
async function startRoom(
  route: Route,
  id: string,
  raw: unknown,
  source: RoomSource,
  broken: ErrorInfo,
  round?: { group: Omit<RoomGroup, "server">; state: RoundState },
): Promise<boolean> {
  const { loadEscapeRoom, roomSaveKey, parseRoomSave, newRoomSave, roundSaveKey, sharedFor } = rooms();
  let doc: EscapeRoomDocument;
  try {
    doc = loadEscapeRoom(raw, registry);
  } catch (error) {
    console.warn(error);
    fail(route, broken);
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

async function loadRoomReport() {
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
async function loadRoomStatus() {
  const chunk = await loadRoomChunk().catch(() => null);
  const s = await storage.catch(() => null);
  if (!chunk || !s) return;
  const { escapeRoomExamples, loadEscapeRoom, parseRoomSave, roomSaveKey, roomStarted } = chunk;
  const status = new Map<string, "started" | "won">();
  for (const example of escapeRoomExamples) {
    const doc = loadEscapeRoom(example.doc, registry);
    const save = parseRoomSave(await s.getMeta(roomSaveKey(doc)).catch(() => null), doc.data);
    if (save?.progress.shared.won) status.set(example.id, "won");
    else if (save && roomStarted(save, doc.data)) status.set(example.id, "started");
  }
  patch({ roomStatus: status });
}

function setRoom(change: (room: RoomState) => RoomState) {
  store.set((state) => (state.room ? { ...state, room: change(state.room) } : state));
}

/** Changes the saved game and writes it (small, so at once). */
function updateRoomSave(change: (save: RoomSave) => RoomSave) {
  const room = store.get().room;
  if (!room) return;
  const save = change(room.save);
  if (save === room.save) return;
  setRoom((r) => ({ ...r, save }));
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
function tickRoom() {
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

const roomActions = {
  tap: (spot: string) => void roomEvent({ kind: "spot", spot }),
  closeOpen: () => setRoom((r) => ({ ...r, open: null, lock: { input: "", wrong: false } })),
  setCode: (input: string) => setRoom((r) => ({ ...r, lock: { input, wrong: false } })),
  submitCode: () => {
    const room = store.get().room;
    if (room?.open?.kind !== "lock") return;
    if (!roomEvent({ kind: "code", lock: room.open.lock, code: room.lock.input })) {
      setRoom((r) => ({ ...r, lock: { ...r.lock, wrong: true } }));
      if (store.get().feedback) giveFeedback("invalid");
    } else if (store.get().feedback) giveFeedback("solved");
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
    setRoom((r) => ({ ...r, open: null, puzzle: null, pendingOpen: null, hintsOpen: false, sceneText: r.save.introSeen, lock: { input: "", wrong: false } }));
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

function roomModel(state: AppState, room: RoomState): RoomViewModel {
  const { save, source } = room;
  const { meta } = room.doc;
  let info: RoomViewModel["info"] = null;
  if (source.kind === "published") {
    const { room: published } = source;
    info = {
      author: published.author,
      description: published.description,
      playCount: published.playCount,
      publishedAt: published.publishedAt,
      access: roomAccess(source, state.account.user),
    };
  } else if (source.kind === "shared") {
    info = { author: meta.author ?? null, description: meta.description ?? "", playCount: null, publishedAt: null, access: null };
  }
  let backHref = escapeRoomIsExample(room.id) ? "#/" : "#/library";
  if (source.kind === "shared") backHref = "#/";
  if (source.kind === "published") {
    // Back to the gallery's rooms with the filter the player came from.
    const filter = state.gallery?.filter.view === "rooms" ? state.gallery.filter : { ...DEFAULT_FILTER, view: "rooms" as const };
    backHref = formatRoute({ name: "gallery", filter });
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

// --- Playing an escape room together (M47) ---

/** A round just started here: its invitation opens once the room is there. */
let inviteNext: string | null = null;

/** #/j/<code>: continue with the player token stored on this device, or join under a name. */
async function openRound(route: Route & { name: "round" }) {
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

const roundJoinActions = {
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
async function startRound() {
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

function openRoundInvite() {
  const room = store.get().room;
  if (!room?.group) return;
  const { code } = room.group.session;
  patch({
    share: { title: room.doc.meta.title, url: appUrl({ name: "round", code }, false), copy: "idle", contentKey: null, hasImages: false, qr: true, room: true, round: code },
  });
}

async function leaveRoundNow() {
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
function recordRoundEvent(before: RoomState, step: Step, event: RoomEvent) {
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

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && store.get().room?.group) void pollRound();
});

async function pollRound() {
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

// --- Escape room editor (M45) ---

async function openRoomEditor(route: Route & { name: "roomEdit" }) {
  if (store.get().roomEditor?.id === route.id) return;
  patch({ pending: true });
  let chunk: RoomChunk;
  try {
    chunk = await loadRoomChunk();
  } catch (error) {
    console.warn(error);
    return fail(route, { text: "roomUnavailable" });
  }
  const record = await storage.then((s) => s.getRoom(route.id)).catch(() => null);
  if (!isCurrent(route)) return;
  if (!record) return fail(route, { text: "roomNotFound" });
  let doc: EscapeRoomDocument;
  try {
    doc = chunk.loadEscapeRoom(record.doc, registry, { draft: true });
  } catch (error) {
    console.warn(error);
    return fail(route, { text: "puzzleBroken" });
  }
  const editor: RoomEditorState = {
    id: record.id,
    doc,
    history: editing.createEditorSession(doc, ""),
    verifiedData: doc.meta.verified ? doc.data : undefined,
    scene: doc.data.start,
    mode: "areas",
    sel: null,
    checkedData: doc.data,
    search: "",
    collapsed: [],
    pictureTab: "walls",
    checkOpen: false,
    outlineOpen: false,
    panelOpen: false,
    panelHidden: false,
    areaTab: "action",
    flash: null,
    picker: false,
  };
  patch({ pending: false, roomEditor: editor });
}

/** New escape room from the library: saved at once, then opened in the editor. */
async function createRoom() {
  const chunk = await loadRoomChunk().catch(() => null);
  if (!chunk) {
    patch({ notice: "roomUnavailable" });
    return;
  }
  const id = newPuzzleId();
  const doc = chunk.newEscapeRoom(t("roomEdNewTitle"), language(), now(), t("roomEdNewScene", { n: 1 }));
  if (await save((s) => s.putRoom({ id, doc, updatedAt: now() }))) location.hash = formatRoute({ name: "roomEdit", id });
}

function setRoomEditor(change: (editor: RoomEditorState) => RoomEditorState) {
  store.set((state) => (state.roomEditor ? { ...state, roomEditor: change(state.roomEditor) } : state));
}

/**
 * M50: changes with the same group key in a row form one undo step (one drag, typing in one field). Another key, no
 * key, or an undo starts a new step.
 */
let roomGroupKey: string | null = null;
let roomGroupNo = 0;

function roomGroup(key: string | undefined): number | undefined {
  if (key === undefined) {
    roomGroupKey = null;
    return undefined;
  }
  if (key !== roomGroupKey) {
    roomGroupKey = key;
    roomGroupNo++;
  }
  return roomGroupNo;
}

/** A new version of the edited document, recorded for undo. */
function setRoomDoc(doc: EscapeRoomDocument, group?: string) {
  const no = roomGroup(group);
  setRoomEditor((e) => ({ ...e, doc, history: editing.updateData(e.history, doc, no) }));
  roomEditorChanged();
}

function moveRoomHistory(step: "undo" | "redo") {
  const editor = store.get().roomEditor;
  if (!editor) return;
  const history = step === "undo" ? editing.undoEdit(editor.history) : editing.redoEdit(editor.history);
  if (history === editor.history) return;
  roomGroup(undefined);
  setRoomEditor((e) => ({ ...e, history, doc: editing.currentData(history) }));
  roomEditorChanged();
}

let roomSaveTimer: ReturnType<typeof setTimeout> | undefined;

let roomCheckTimer: ReturnType<typeof setTimeout> | undefined;

/** Saves the edited room a moment after the last change (typing, dragging); the check follows after 0.3 s (M50). */
function roomEditorChanged() {
  clearTimeout(roomSaveTimer);
  roomSaveTimer = setTimeout(() => void saveRoomEditor(), 400);
  clearTimeout(roomCheckTimer);
  roomCheckTimer = setTimeout(() => setRoomEditor((e) => (e.checkedData === e.doc.data ? e : { ...e, checkedData: e.doc.data })), 300);
}

/** Leaving the editor (another route): save now, not after the delay. */
function flushRoomSave() {
  if (roomSaveTimer === undefined) return;
  clearTimeout(roomSaveTimer);
  void saveRoomEditor();
}

async function saveRoomEditor() {
  roomSaveTimer = undefined;
  const editor = store.get().roomEditor;
  if (!editor) return;
  const doc = savedRoomDoc(editor);
  await save((s) => s.putRoom({ id: editor.id, doc, updatedAt: now() }));
}

/** Check results per data object: the search can take a moment, and the data only changes with an edit. */
const roomChecks = new WeakMap<EscapeRoomData, { problems: DraftProblem[]; check: RoomCheck | null }>();
const roomDrafts = new WeakMap<EscapeRoomData, DraftProblem[]>();

function roomDraftOf(data: EscapeRoomData): DraftProblem[] {
  let problems = roomDrafts.get(data);
  if (!problems) {
    problems = rooms().draftProblems(data, registry);
    roomDrafts.set(data, problems);
  }
  return problems;
}

function roomCheckOf(data: EscapeRoomData) {
  let result = roomChecks.get(data);
  if (!result) {
    const problems = roomDraftOf(data);
    result = { problems, check: problems.length === 0 ? rooms().checkEscapeRoom(data) : null };
    roomChecks.set(data, result);
  }
  return result;
}

/** The edited room as it is saved: verified only with exactly the won data. */
function savedRoomDoc(editor: RoomEditorState): EscapeRoomDocument {
  const meta: EscapeRoomMeta = { ...editor.doc.meta };
  if (editor.verifiedData === editor.doc.data) meta.verified = true;
  else delete meta.verified;
  return { ...editor.doc, meta };
}

/**
 * M46: the share sheet of the room editor. A link only for rooms with built-in pictures that fit into one (own
 * pictures need the gallery); publishing is the second way, as for puzzles.
 */
async function openRoomEditorShare() {
  const editor = store.get().roomEditor;
  if (!editor || editor.verifiedData !== editor.doc.data) return;
  let doc: EscapeRoomDocument;
  try {
    doc = rooms().loadEscapeRoom(savedRoomDoc(editor), registry);
  } catch (error) {
    console.warn(error); // verified, so it loads; just in case
    return;
  }
  // contentKey: copying or sending the link marks the room "Per Link geteilt" in the library.
  const base: ShareDialogModel = { title: doc.meta.title, url: null, copy: "idle", contentKey: rooms().roomContentKey(doc), hasImages: false, qr: false, room: true };
  if (rooms().roomImageKeys(doc.data, registry).length > 0) return patch({ share: { ...base, linkProblem: "images" } });
  patch({ share: base });
  const code = await encodeValue(doc);
  const url = appUrl({ name: "sharedRoom", code }, false);
  store.set((state) =>
    state.share?.room && state.share.url === null && !state.share.linkProblem
      ? { ...state, share: code.length > MAX_CODE_LENGTH ? { ...state.share, linkProblem: "too-large" } : { ...state.share, url } }
      : state,
  );
}

function openRoomPublish() {
  const state = store.get();
  const { roomEditor: editor, account } = state;
  if (!editor || !account.profile || publishing(state) !== "signed-in" || editor.verifiedData !== editor.doc.data) return;
  patch({
    share: null,
    publish: {
      title: editor.doc.meta.title,
      author: account.profile.username,
      description: editor.doc.meta.description ?? "",
      hasResult: false,
      state: "confirm",
      error: null,
      publishedId: null,
      room: { perDay: roomsApi.ROOM_PER_DAY },
    },
  });
}

/** Publishes the edited room; checked here first with the server's own code, so problems name the puzzle at once. */
async function publishRoom(description: string) {
  const { roomEditor: editor, publish: dialog } = store.get();
  if (!api || !editor || !dialog?.room || dialog.state !== "confirm") return;
  const doc = savedRoomDoc(editor);
  const nameOf = (error: unknown) => {
    const id = roomsApi.roomPublishErrorPuzzle(error);
    return id ? (doc.data.puzzles.find((p) => p.id === id)?.name ?? id) : "";
  };
  let contentKey: string;
  try {
    contentKey = rooms().prepareRoomPublication({ doc, title: doc.meta.title, description }, registry).contentKey;
  } catch (error) {
    console.warn(error);
    const apiError = error instanceof PublishError ? new ApiError("invalid", 400, error.message, error.code) : error;
    setPublish({ error: roomsApi.roomPublishErrorText(apiError), errorName: nameOf(apiError) });
    return;
  }
  setPublish({ state: "busy", error: null, publishedId: null });
  try {
    const images = await imagesForUpload(rooms().roomImageKeys(doc.data, registry));
    const id = await roomsApi.publishRoom(api, { doc, title: doc.meta.title, description, images });
    setPublish({ state: "done", publishedId: id });
    addPublishedKey(contentKey); // the server computes the same key
    setAccount({ rooms: null }); // reload on the account page
  } catch (error) {
    console.warn(error);
    setPublish({ state: "confirm", error: error instanceof InputProblem ? error.text : roomsApi.roomPublishErrorText(error), errorName: nameOf(error) });
    if (error instanceof ApiError && error.code === "duplicate") {
      const existing = await roomsApi.findRoomByContentKey(api, contentKey).catch(() => null);
      if (existing) setPublish({ publishedId: existing });
    }
  }
}

const roomEditorActions = {
  openShare: () => void openRoomEditorShare(),
  share: { copied: (ok: boolean) => shareActions.copied(ok), sent: () => shareActions.sent(), toggleQr: () => shareActions.toggleQr(), close: () => shareActions.close() },
  publish: {
    publish: (description: string) => void publishRoom(description),
    close: () => patch({ publish: null }),
  },
  setMeta: (change: Partial<EscapeRoomMeta>, group?: string) => {
    const editor = store.get().roomEditor;
    if (!editor) return;
    const meta = { ...editor.doc.meta, ...change };
    for (const key of Object.keys(change) as (keyof EscapeRoomMeta)[]) if (change[key] === undefined) delete meta[key];
    setRoomDoc({ ...editor.doc, meta }, group);
  },
  /** `group`: see roomGroup (M50). */
  change: (update: (data: EscapeRoomData) => EscapeRoomData, group?: string) => {
    const editor = store.get().roomEditor;
    if (!editor) return;
    const data = update(editor.doc.data);
    if (data === editor.doc.data) return;
    // M49: the version follows the data (built pictures need 2), as loadEscapeRoom gives it.
    setRoomDoc({ ...editor.doc, version: rooms().roomVersion(data), data }, group);
  },
  undo: () => moveRoomHistory("undo"),
  redo: () => moveRoomHistory("redo"),
  // M50: one selection; tap areas and pictures bring their scene onto the stage and set what dragging edits.
  select: (sel: Selection | null) =>
    setRoomEditor((e) => {
      // Phone: a tap area shows the short sheet first; other objects (and nothing) the whole panel or none.
      const next: RoomEditorState = { ...e, sel, outlineOpen: false, panelOpen: sel !== null && sel.kind !== "spot", panelHidden: sel === null ? e.panelHidden : false };
      if (sel?.kind === "spot") return { ...next, scene: sel.scene, mode: "areas" };
      if (sel?.kind === "picture") {
        const scene = e.doc.data.scenes.find((s) => s.id === sel.scene);
        const built = scene !== undefined && "compose" in scene.image;
        return { ...next, scene: sel.scene, mode: built ? "picture" : e.mode, pictureTab: sel.item !== null ? "items" : e.pictureTab };
      }
      // Anything else is edited with the tap areas visible (references show there in pink).
      if (sel?.kind === "view" && sel.item !== null) return { ...next, mode: "areas", pictureTab: "items" };
      return { ...next, mode: "areas" };
    }),
  showScene: (scene: string) => setRoomEditor((e) => ({ ...e, scene, sel: null, mode: "areas", outlineOpen: false, panelOpen: false })),
  setMode: (mode: StageMode) =>
    setRoomEditor((e) => {
      if (mode === e.mode) return e;
      // "Raumbild" shows the picture's panel; back to "Flächen", the scene's.
      return { ...e, mode, sel: mode === "picture" ? { kind: "picture", scene: e.scene, item: null } : e.sel?.kind === "picture" ? null : e.sel };
    }),
  setSearch: (search: string) => setRoomEditor((e) => ({ ...e, search })),
  toggleScene: (id: string) => setRoomEditor((e) => ({ ...e, collapsed: e.collapsed.includes(id) ? e.collapsed.filter((x) => x !== id) : [...e.collapsed, id] })),
  setPictureTab: (pictureTab: PictureTab) => setRoomEditor((e) => ({ ...e, pictureTab })),
  setCheckOpen: (checkOpen: boolean) => setRoomEditor((e) => ({ ...e, checkOpen })),
  setOutlineOpen: (outlineOpen: boolean) => setRoomEditor((e) => ({ ...e, outlineOpen })),
  setPanelOpen: (panelOpen: boolean) => setRoomEditor((e) => ({ ...e, panelOpen })),
  setPanelHidden: (panelHidden: boolean) => setRoomEditor((e) => ({ ...e, panelHidden })),
  setAreaTab: (areaTab: AreaTab) => setRoomEditor((e) => ({ ...e, areaTab })),
  flash: (key: string) => {
    setRoomEditor((e) => ({ ...e, flash: key }));
    setTimeout(() => setRoomEditor((e) => (e.flash === key ? { ...e, flash: null } : e)), 1600);
  },
  uploadImage: async (file: File, crop: boolean) => editorImages.add(crop ? await rooms().cropTo16x9(file).catch((error: unknown) => {
    patch({ notice: typeof error === "string" && error in ENCODE_TEXT ? ENCODE_TEXT[error as EncodeError] : "imageStoreFailed" });
    throw error;
  }) : file),
  openPicker: () => {
    setRoomEditor((e) => ({ ...e, picker: true }));
    if (store.get().library === null) void loadLibrary();
  },
  closePicker: () => setRoomEditor((e) => ({ ...e, picker: false })),
  pickPuzzle: async (libraryId: string) => {
    const item = store.get().library?.find((i) => i.record.id === libraryId);
    if (!item) return;
    // Pictures of the puzzle are on this device already (it is in the library).
    const doc = loadDocument(item.record.doc, registry, { draft: true }).doc;
    const name = doc.meta.title || t("untitled");
    let id = "";
    roomEditorActions.change((data) => {
      const added = rooms().addPuzzle(data, doc, name);
      id = added.id;
      return added.data;
    });
    setRoomEditor((e) => ({ ...e, picker: false, sel: id ? { kind: "puzzle", id } : e.sel }));
    if (!id) patch({ notice: "roomEdLimit" });
  },
  testPlay: (fromScene: string | null) => {
    const editor = store.get().roomEditor;
    if (!editor || roomDraftOf(editor.doc.data).length > 0) return;
    let doc: EscapeRoomDocument;
    try {
      doc = rooms().loadEscapeRoom({ ...editor.doc, meta: { ...editor.doc.meta } }, registry);
    } catch (error) {
      console.warn(error); // draftProblems let through something strict loading refuses
      return;
    }
    const fresh = rooms().newRoomSave(doc.data, Date.now());
    const fromStart = fromScene === null || fromScene === doc.data.start;
    const save: RoomSave = fromStart ? fresh : { ...fresh, introSeen: true, progress: { ...fresh.progress, scene: fromScene! } };
    const room: RoomState = {
      id: editor.id,
      doc,
      key: "",
      save,
      open: null,
      puzzle: null,
      pendingOpen: null,
      lock: { input: "", wrong: false },
      hintsOpen: false,
      sceneText: save.introSeen,
      spotsVisible: false,
      test: { fromStart, data: editor.doc.data },
      source: { kind: "local" },
      infoOpen: false,
      report: null,
      group: null,
      groupStart: { busy: false, error: null },
    };
    patch({ room });
    tickRoom();
  },
};

/** M50: what the editor derives from the data, cached per data object (it only changes with an edit). */
const roomRefs = new WeakMap<EscapeRoomData, ReturnType<RoomChunk["buildRefs"]>>();
const roomIssues = new WeakMap<EscapeRoomData, { ignored: string; issues: Issue[] }>();

function roomEditorModel(state: AppState, editor: RoomEditorState) {
  const chunk = rooms();
  const { data } = editor.doc;
  const problems = roomDraftOf(data);
  // The check follows the edits with a short delay; its draft problems are those of the checked data.
  const checked = roomCheckOf(editor.checkedData);
  const ignored = editor.doc.meta.codeHintsIgnored ?? [];
  let cachedIssues = roomIssues.get(editor.checkedData);
  if (!cachedIssues || cachedIssues.ignored !== ignored.join()) {
    cachedIssues = { ignored: ignored.join(), issues: chunk.collectIssues(editor.checkedData, checked.problems, checked.check, ignored) };
    roomIssues.set(editor.checkedData, cachedIssues);
  }
  const issues = cachedIssues.issues;
  let refs = roomRefs.get(data);
  if (!refs) {
    refs = chunk.buildRefs(data);
    roomRefs.set(data, refs);
  }
  const verified = editor.verifiedData === data;
  const sel = chunk.validSelection(data, editor.sel);
  const scene = data.scenes.find((s) => s.id === editor.scene) ?? data.scenes.find((s) => s.id === data.start)!;
  const picker = editor.picker
    ? (state.library ?? []).map((item) => ({ id: item.record.id, title: item.record.doc.meta.title, typeName: item.type.name }))
    : null;
  return {
    doc: editor.doc,
    verified,
    scene,
    mode: "compose" in scene.image ? editor.mode : ("areas" as const),
    sel,
    refs,
    problems,
    check: checked.check,
    issues,
    levels: chunk.issueLevels(issues),
    status: chunk.checkStatus(issues, verified),
    stage: chunk.checkStage(checked.problems, checked.check, verified),
    canUndo: editing.canUndoEdit(editor.history),
    canRedo: editing.canRedoEdit(editor.history),
    search: editor.search,
    collapsed: new Set(editor.collapsed),
    pictureTab: editor.pictureTab,
    checkOpen: editor.checkOpen,
    outlineOpen: editor.outlineOpen,
    panelOpen: editor.panelOpen,
    panelHidden: editor.panelHidden,
    areaTab: editor.areaTab,
    flash: editor.flash,
    picker,
    images: localImages,
    typeName: (typeId: string) => {
      const type = registry.get(typeId);
      return type ? t(type.name) : typeId;
    },
    share: state.share,
    sharePublish: {
      publishing: publishing(state),
      username: state.account.profile?.username ?? null,
      minMoves: null,
      theme: null,
      room: { steps: checked.check?.steps ?? null },
      openPublish: openRoomPublish,
    },
    publish: state.publish,
  };
}

// --- Play ---

async function openPlay(route: Route & { name: "play" }) {
  const example = exampleById(route.id);
  if (example) return startPlay(route, example.doc, "example");

  patch({ pending: true });
  const record = await (await storage).getPuzzle(route.id);
  if (!isCurrent(route)) return;
  if (!record) return fail(route, { text: "puzzleNotFound" });
  startPlay(route, record.doc, "own", { localId: record.id });
}

async function openShared(route: Route & { name: "shared" }) {
  patch({ pending: true });
  try {
    const doc = await decodeDocument(route.code);
    if (isCurrent(route)) startPlay(route, doc, "shared");
  } catch (error) {
    console.warn(error);
    fail(route, linkError(error));
  }
}

/** Errors that a newer app version fixes (an unknown type, a newer format) offer a reload. */
function linkError(error: unknown): ErrorInfo {
  const text = linkErrorText(error);
  return text === "linkUnknownType" || text === "linkUnsupported" ? { text, reload: true } : { text };
}

function linkErrorText(error: unknown): MessageKey {
  if (!(error instanceof DocumentError)) return "linkInvalid";
  switch (error.code) {
    case "too-large":
      return "linkTooLarge";
    case "unsupported":
      return "linkUnsupported";
    case "unknown-type":
      return "linkUnknownType";
    case "invalid":
      return "linkInvalid";
  }
}

/** An example by id, with its title in the app's language; also one written in another language. */
function exampleById(id: string): Example | undefined {
  return examplesIn(language(), "all").find((e) => e.id === id);
}

/** The examples of the same type and in the same language as `current`, in their order. */
function sameKindExamples(current: Example): Example[] {
  const lang = current.lang ?? language();
  return examplesIn(language(), "all").filter((e) => e.doc.type === current.doc.type && (!e.lang || e.lang === lang));
}

/** All examples of the same type with their progress, for the level list beside the board. */
function exampleLevels(state: AppState, id: string): PlayLevel[] {
  const current = exampleById(id);
  if (!current) return [];
  return sameKindExamples(current)
    .map((e) => ({
      href: formatRoute({ name: "play", id: e.id }),
      title: e.doc.meta.title,
      current: e.id === id,
      solved: state.progress.get(state.exampleKeys.get(e.id) ?? "")?.solved === true,
      minMoves: e.doc.meta.minMoves ?? null,
    }));
}

/** Level position and the following example of the same type. */
function exampleNeighbours(route: Route): Pick<PlayViewModel, "level" | "next"> {
  if (route.name !== "play") return {};
  const current = exampleById(route.id);
  if (!current) return {};
  const own = sameKindExamples(current);
  const index = own.indexOf(current);
  const next = own[index + 1];
  return {
    level: { index: index + 1, total: own.length },
    ...(next ? { next: { href: formatRoute({ name: "play", id: next.id }), title: next.doc.meta.title } } : {}),
  };
}

function startPlay(
  route: Route,
  raw: unknown,
  origin: PlayOrigin,
  extra: Pick<PlayViewModel, "localId" | "published" | "backHref" | "daily"> & { title?: string; images?: ImageSource } = {},
): boolean {
  let loaded: { type: AnyPuzzleType; doc: PuzzleDocument };
  try {
    loaded = loadDocument(raw, registry);
  } catch (error) {
    console.warn(error);
    const info = linkError(error);
    if (origin === "own" && !info.reload) {
      fail(route, { text: "notPlayable", action: { href: `#/edit/${extra.localId}`, label: "edit" } });
    } else {
      fail(route, info);
    }
    return false;
  }
  const { type, doc } = loaded;
  const play: PlayViewModel = {
    title: extra.title ?? doc.meta.title,
    session: session.createSession(type, doc.data),
    showSolved: false,
    presentation: "standard",
    origin,
    progressKey: progressKey(doc),
    ...(doc.meta.lang ? { lang: doc.meta.lang } : {}),
    ...(doc.meta.theme ? { theme: doc.meta.theme } : {}),
    ...(doc.meta.description ? { description: doc.meta.description } : {}),
    ...(doc.meta.result ? { result: doc.meta.result } : {}),
    images: extra.images ?? localImages,
    minMoves: doc.meta.minMoves ?? null,
    timer: IDLE_TIMER,
    // Own puzzles like in the editor: only once the creator solved them. Hidden ones are not in the gallery.
    shareable: origin === "own" ? doc.meta.verified === true : extra.published?.hidden !== true,
  };
  if (origin === "example") Object.assign(play, exampleNeighbours(route));
  if (extra.localId !== undefined) play.localId = extra.localId;
  if (extra.published !== undefined) play.published = extra.published;
  if (extra.backHref !== undefined) play.backHref = extra.backHref;
  if (extra.daily !== undefined) play.daily = extra.daily;
  patch({ pending: false, play });
  void continueAttempt();
  return true;
}

async function openPublished(route: Route & { name: "published" }) {
  if (!api) return fail(route, { text: "publishedUnavailable" });
  patch({ pending: true });
  try {
    const puzzle = await fetchPublished(api, route.id);
    if (!isCurrent(route)) return;
    if (!puzzle) return fail(route, { text: "publishedNotFound" });
    const published = publishedInfoOf(puzzle);
    // Back to the gallery with the filter the player came from.
    const gallery = store.get().gallery;
    const backHref = formatRoute({ name: "gallery", filter: gallery?.filter ?? DEFAULT_FILTER });
    const images = publishedImages(puzzle.id);
    if (startPlay(route, puzzle.doc, "published", { title: puzzle.title, published, backHref, images })) {
      countPlayOnce(puzzle.id);
      void loadReaction();
      openLeaderboard();
    }
  } catch (error) {
    console.warn(error);
    fail(route, { text: apiErrorText(error) });
  }
}

function publishedInfoOf(puzzle: PublishedPuzzle): PublishedInfo {
  return {
    id: puzzle.id,
    author: puzzle.author,
    authorId: puzzle.authorId,
    description: puzzle.description,
    hidden: puzzle.hidden,
    likeCount: puzzle.likeCount,
    ratingSum: puzzle.ratingSum,
    ratingCount: puzzle.ratingCount,
    me: null,
    busy: false,
    report: null,
    leaderboard: null,
  };
}

// --- Puzzle of the day (M26) ---

/** Loads today's puzzle for the home card; a loaded one stays visible while reloading. */
async function loadDaily(): Promise<Daily | null> {
  if (!api) return null;
  try {
    const daily = await dailies.fetchDaily(api);
    patch({ daily });
    if (daily.puzzle) void loadDailyPreview(daily.puzzle.id);
    return daily;
  } catch (error) {
    console.warn("daily", error);
    if (typeof store.get().daily === "string") patch({ daily: "failed" });
    return null;
  }
}

/** Theme and preview for the home card; not awaited, the card shows the type symbol until then. */
async function loadDailyPreview(id: string) {
  if (!api || store.get().dailyPreview?.id === id) return;
  try {
    const preview = await fetchCardPreview(api, id);
    patch({ dailyPreview: { id, preview } });
  } catch (error) {
    console.warn("daily preview", error); // only a picture: try again with the next load
  }
}

/** #/daily plays today's puzzle in place, with the leaderboard of the day. */
async function openDaily(route: Route & { name: "daily" }) {
  if (!api) return fail(route, { text: "publishedUnavailable" });
  patch({ pending: true });
  try {
    const daily = await loadDaily();
    if (!isCurrent(route)) return;
    if (!daily) return fail(route, { text: "dailyFailed" });
    const puzzle = daily.puzzle ? await fetchPublished(api, daily.puzzle.id) : null;
    if (!isCurrent(route)) return;
    if (!puzzle || puzzle.hidden) return fail(route, { text: "dailyNone", action: { href: "#/gallery", label: "gallery" } });
    const extra = { title: puzzle.title, published: publishedInfoOf(puzzle), images: publishedImages(puzzle.id), daily: { day: daily.day } };
    if (startPlay(route, puzzle.doc, "published", extra)) {
      countPlayOnce(puzzle.id);
      void loadReaction();
      openLeaderboard();
    }
  } catch (error) {
    console.warn("daily", error);
    fail(route, { text: apiErrorText(error) });
  }
}

/** Remembers a solved day on this device (the streak when signed out, and until the server knows). */
function rememberDailyDay(day: string) {
  const days = dailies.addLocalDay(store.get().dailyDays, day);
  if (days === store.get().dailyDays) return;
  patch({ dailyDays: days });
  browserStore.set(DAILY_DAYS_KEY, JSON.stringify(days));
}

/** Streak and solved state of today, combining the server and this device. */
function dailyNow(state: AppState) {
  return typeof state.daily === "string" ? null : { day: state.daily.day, ...dailies.dailyStatus(state.daily, state.dailyDays) };
}

function homeDaily(state: AppState): HomeDaily | null {
  if (!api || state.daily === "failed") return null;
  if (state.daily === "loading") return { status: "loading" };
  const now = dailyNow(state)!;
  const { puzzle } = state.daily;
  if (!puzzle) return { status: "none" };
  const preview = state.dailyPreview?.id === puzzle.id ? state.dailyPreview.preview : null;
  return { status: "ready", puzzle, solved: now.solved, streak: now.streak, preview };
}

// --- Likes and ratings ---

function setPublished(change: Partial<PublishedInfo>, id: string) {
  store.set((state) => {
    const published = state.play?.published;
    if (!state.play || published?.id !== id) return state; // the player moved on
    return { ...state, play: { ...state.play, published: { ...published, ...change } } };
  });
}

/** Loads the own like and rating of the open puzzle, if signed in. */
async function loadReaction() {
  const { play, account } = store.get();
  const published = play?.published;
  if (!api || !published || !account.user) return;
  try {
    setPublished({ me: await fetchMyReaction(api, account.user.id, published.id) }, published.id);
  } catch (error) {
    console.warn("reactions", error);
  }
}

function reactionAccess(published: PublishedInfo, user: { id: string } | null): NonNullable<PublishedInfo["access"]> {
  if (published.hidden) return "hidden";
  if (!user) return "signed-out";
  if (published.authorId === user.id) return "own";
  return published.me === null ? "loading" : "yes";
}

/** Runs a like or rating change optimistically; reverts and shows a notice if the server refuses. */
async function react(change: (p: PublishedInfo) => Partial<PublishedInfo>, send: (p: PublishedInfo, userId: string) => Promise<void>) {
  const { play, account } = store.get();
  const published = play?.published;
  if (!api || !published || !account.user || published.busy || reactionAccess(published, account.user) !== "yes") return;
  setPublished({ ...change(published), busy: true }, published.id);
  try {
    await send(published, account.user.id);
    setPublished({ busy: false }, published.id);
  } catch (error) {
    console.warn("reactions", error);
    setPublished({ ...published, busy: false }, published.id);
    patch({ notice: apiErrorText(error) });
  }
}

function toggleLike() {
  void react(
    (p) => ({ me: { ...p.me!, liked: !p.me!.liked }, likeCount: p.likeCount + (p.me!.liked ? -1 : 1) }),
    (p, userId) => setLike(api!, userId, p.id, !p.me!.liked),
  );
}

function rate(value: number) {
  void react(
    (p) => ({ me: { ...p.me!, rating: value }, ...applyRating(p, p.me!.rating, value) }),
    (p, userId) => (p.me!.rating === value ? Promise.resolve() : setRating(api!, userId, p.id, value, p.me!.rating !== null)),
  );
}

// --- Reports ---

function openReport() {
  const published = store.get().play?.published;
  if (published && !published.me?.reported) setPublished({ report: { state: "form", error: null } }, published.id);
}

async function sendReport(reason: ReportReason, comment: string) {
  const { play, account } = store.get();
  const published = play?.published;
  if (!api || !published?.report || !published.me || !account.user || published.report.state !== "form") return;
  setPublished({ report: { state: "busy", error: null } }, published.id);
  try {
    await reportPuzzle(api, account.user.id, published.id, reason, comment);
    setPublished({ report: { state: "done", error: null }, me: { ...published.me, reported: true } }, published.id);
  } catch (error) {
    console.warn("report", error);
    const already = error instanceof ApiError && error.kind === "conflict";
    setPublished({ report: { state: "form", error: already ? "reportAlready" : apiErrorText(error) } }, published.id);
  }
}

const reportActions = {
  send: (reason: ReportReason, comment: string) => void sendReport(reason, comment),
  close: () => {
    const published = store.get().play?.published;
    if (published) setPublished({ report: null }, published.id);
  },
};

// --- Moderation ---

function setModeration(change: Partial<ModerationViewModel>) {
  store.set((state) => (state.moderation ? { ...state, moderation: { ...state.moderation, ...change } } : state));
}

async function openModeration(route: Route & { name: "moderation" }) {
  if (!api) return fail(route, { text: "accountUnavailable" });
  const plan: DailyPlanModel = { status: "loading", days: [], busy: false, message: null };
  patch({ moderation: { status: "loading", items: [], message: null, busy: false, confirmDelete: null, plan } });
  const { account } = store.get();
  if (account.user && !account.profile) await loadProfile(account.user.id);
  if (!isCurrent(route) || !store.get().account.profile?.isModerator) return;
  await Promise.all([loadModerationQueue(), loadDailyPlan()]);
}

// Puzzle of the day (M26): moderators plan today and the next 14 days.

function setPlan(change: Partial<DailyPlanModel>) {
  store.set((state) => (state.moderation ? { ...state, moderation: { ...state.moderation, plan: { ...state.moderation.plan, ...change } } } : state));
}

async function loadDailyPlan() {
  try {
    setPlan({ status: "idle", days: await dailies.fetchDailyPlan(api!) });
  } catch (error) {
    console.warn("daily plan", error);
    setPlan({ status: "error", message: { tone: "error", text: apiErrorText(error) } });
  }
}

/** Runs one planning action, then reloads the plan. */
async function planTask(action: () => Promise<void>): Promise<boolean> {
  if (!api || store.get().moderation?.plan.busy) return false;
  setPlan({ busy: true, message: null });
  try {
    await action();
    await loadDailyPlan();
    setPlan({ busy: false, message: { tone: "ok", text: "moderationDone" } });
    return true;
  } catch (error) {
    console.warn("daily plan", error);
    setPlan({ busy: false, message: { tone: "error", text: dailies.planErrorText(error) } });
    return false;
  }
}

async function loadModerationQueue() {
  try {
    setModeration({ status: "idle", items: await fetchModerationQueue(api!) });
  } catch (error) {
    console.warn("moderation", error);
    setModeration({ status: "error", message: { tone: "error", text: apiErrorText(error) } });
  }
}

/** Runs one moderator action, then reloads the queue. */
async function moderate(action: () => Promise<void>) {
  if (!api || store.get().moderation?.busy) return;
  setModeration({ busy: true, message: null, confirmDelete: null });
  try {
    await action();
    await loadModerationQueue();
    setModeration({ busy: false, message: { tone: "ok", text: "moderationDone" } });
  } catch (error) {
    console.warn("moderation", error);
    setModeration({ busy: false, message: { tone: "error", text: apiErrorText(error) } });
  }
}

const moderationActions = {
  release: (item: ModerationItem) =>
    void moderate(() => ({ chain: releaseChain, room: roomsApi.releaseRoom, puzzle: releasePuzzle })[item.kind](api!, item.id)),
  hide: (item: ModerationItem) => void moderate(() => ({ chain: hideChain, room: roomsApi.hideRoom, puzzle: hidePuzzle })[item.kind](api!, item.id)),
  askDelete: (id: string | null) => setModeration({ confirmDelete: id, message: null }),
  remove: (item: ModerationItem) =>
    void moderate(() => ({ chain: chains.withdrawChain, room: roomsApi.withdrawRoom, puzzle: withdrawPublication })[item.kind](api!, item.id)),
  setBanned: (userId: string, ban: boolean) => void moderate(() => setBanned(api!, userId, ban)),
  resetName: (userId: string) => void moderate(() => resetUsername(api!, userId)),
  clearScores: (userId: string) => void moderate(() => scores.clearScores(api!, userId)),
  imageUrl: (puzzleId: string, key: string) => (backend ? publishedImageUrl(backend.url, puzzleId, key) : null),
  planDaily: async (day: string, link: string) => {
    const id = chains.puzzleIdFromLink(link);
    if (!id) {
      setPlan({ message: { tone: "error", text: "chainLinkInvalid" } });
      return false;
    }
    return planTask(() => dailies.planDaily(api!, day, id));
  },
  unplanDaily: (day: string) => void planTask(() => dailies.unplanDaily(api!, day)),
};

// Plays are counted once per device and puzzle; the ids are remembered in localStorage.
const PLAYS_KEY = "raetsel-plays";
const MAX_REMEMBERED_PLAYS = 500;

/** Puzzle and chain ids share the list; uuids do not collide. */
function countPlayOnce(id: string, register: (api: Api, id: string) => Promise<void> = registerPlay) {
  let ids: unknown;
  try {
    ids = JSON.parse(browserStore.get(PLAYS_KEY) ?? "[]");
  } catch {
    ids = [];
  }
  const played = Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string") : [];
  if (played.includes(id)) return;
  browserStore.set(PLAYS_KEY, JSON.stringify([...played, id].slice(-MAX_REMEMBERED_PLAYS)));
  register(api!, id).catch((error: unknown) => console.warn("play counter", error));
}

/** `restart`: a new attempt, so the time starts again with the next move. */
function updateSession(change: (s: AnyPlaySession) => AnyPlaySession, options: { restart?: boolean } = {}) {
  const state = store.get();
  if (!state.play) return;
  const prev = state.play.session;
  const next = change(prev);
  if (next === prev) return;

  const justSolved = next.solved && !prev.solved;
  // The dialog appears when the puzzle becomes solved and stays until dismissed or unsolved.
  const showSolved = next.solved && (state.play.showSolved || !prev.solved);
  const play = { ...state.play, session: next, showSolved, timer: nextTimer(state.play.timer, prev, next, options.restart === true) };
  ensureTicking(play.timer);

  if (justSolved && play.origin === "test" && state.editor) {
    patch({ play, editor: { ...state.editor, verifiedData: next.data } });
    editorChanged();
    return;
  }
  if (justSolved && play.progressKey !== null) {
    const timeMs = solveTime(play.timer);
    const record = recordSolve(state.progress.get(play.progressKey), play.progressKey, session.moveCount(next), timeMs);
    patch({ play, progress: new Map(state.progress).set(record.key, record) });
    void save(async (s) => s.putProgress(record));
    if (play.daily) rememberDailyDay(play.daily.day);
    if (play.published?.leaderboard) void submitResult(play.published.id, session.path(next), timeMs, play.daily?.day);
    afterAttemptChange();
    return;
  }
  patch({ play });
  afterAttemptChange();
}

// --- Weiterspielen (M36) ---

/** The attempt to save, from the current play view and route; null for test play, puzzles without key or without moves. */
function resumeEntry(state: AppState): Resume | null {
  const play = state.play;
  if (!play || play.origin === "test" || play.progressKey === null) return null;
  const { type, data } = play.session;
  const moves = session.path(play.session);
  if (moves.length === 0 || play.session.solved) return null;
  return {
    route: formatRoute(state.route),
    contentKey: play.progressKey,
    moves,
    elapsedMs: Math.round(elapsedMs(play.timer, performance.now())),
    savedAt: now(),
    type: type.id,
    title: play.title,
    typeVersion: type.minVersion?.(data) ?? type.version,
    data,
    ...(play.theme ? { theme: play.theme } : {}),
  };
}

let resumeSaveTimer: ReturnType<typeof setTimeout> | undefined;
const RESUME_DELAY_MS = 1000;

/** After a move, undo, restart or solve: save the attempt (soon), or drop the saved one if this puzzle is done. */
function afterAttemptChange() {
  const state = store.get();
  const play = state.play;
  if (!play || play.origin === "test" || play.progressKey === null) return;
  const action = resumeAction({ contentKey: play.progressKey, moves: session.moveCount(play.session), solved: play.session.solved }, state.resume);
  if (action === "clear") return clearResume();
  if (action === "save" && resumeSaveTimer === undefined) resumeSaveTimer = setTimeout(() => void writeResume(), RESUME_DELAY_MS);
}

/** Saves the current attempt now: when leaving the puzzle or hiding the page (the time since the last move counts too). */
function flushResume() {
  const state = store.get();
  if (resumeSaveTimer !== undefined || (state.resume && state.play?.progressKey === state.resume.contentKey)) void writeResume();
}

async function writeResume() {
  clearTimeout(resumeSaveTimer);
  resumeSaveTimer = undefined;
  const entry = resumeEntry(store.get());
  if (!entry) return;
  patch({ resume: entry });
  await storage.then((s) => s.putMeta(RESUME_KEY, entry)).catch((error: unknown) => console.warn("resume", error));
}

function clearResume() {
  clearTimeout(resumeSaveTimer);
  resumeSaveTimer = undefined;
  if (store.get().resume === null) return;
  patch({ resume: null });
  void storage.then((s) => s.putMeta(RESUME_KEY, null)).catch((error: unknown) => console.warn("resume", error));
}

const resumeLoaded = (async () => {
  try {
    patch({ resume: parseResume(await (await storage).getMeta(RESUME_KEY)) });
  } catch (error) {
    console.warn("resume", error);
  }
})();

/**
 * Opening the saved puzzle (same content, by any route) continues the attempt: the moves are replayed and the time
 * goes on with the next move. If the moves no longer fit, the puzzle starts fresh and the saved attempt is dropped.
 * Waits for the stored entry, so reopening a tab on the puzzle's address continues too.
 */
async function continueAttempt() {
  await resumeLoaded;
  const { play, resume } = store.get();
  if (!play || !resume || play.origin === "test" || play.progressKey !== resume.contentKey) return;
  if (play.session.history.length > 1) return; // the player already started over before the entry was loaded
  const continued = replay(play.session.type, play.session.data, resume.moves);
  if (!continued) return clearResume();
  patch({ play: { ...play, session: continued, timer: continuedTimer(resume.elapsedMs) } });
}

// --- Play time (M25) ---

/** Runs from the first move until solved; restarting starts a new attempt, undoing a solution continues it. */
function nextTimer(timer: PlayViewModel["timer"], prev: AnyPlaySession, next: AnyPlaySession, restart: boolean) {
  const at = performance.now();
  if (restart) return IDLE_TIMER;
  if (next.solved) return pauseTimer(startTimer(timer, at), at);
  if (prev.solved) return resumeTimer(timer, at);
  // A continued attempt (M36) is started but paused until its next move.
  return document.visibilityState === "hidden" ? timer : resumeTimer(startTimer(timer, at), at);
}

/** Whole milliseconds, at least 1 (a one-move puzzle can be solved within the same millisecond). */
function solveTime(timer: PlayViewModel["timer"]) {
  return Math.max(1, Math.round(elapsedMs(timer, performance.now())));
}

// While the time runs, the page renders once a second, so the "time" tile counts up (not when it is hidden, M34).
let tick: ReturnType<typeof setInterval> | undefined;
function ensureTicking(timer: PlayViewModel["timer"]) {
  if (isRunning(timer) && tick === undefined) {
    tick = setInterval(() => {
      const play = store.get().play;
      if (!play || !isRunning(play.timer)) {
        clearInterval(tick);
        tick = undefined;
        return;
      }
      if (store.get().showTimer) scheduleRender();
    }, 1000);
  }
}

/** The time pauses while the page is hidden (other tab, app in the background, screen off). */
function onVisibility() {
  store.set((state) => {
    if (!state.play) return state;
    const at = performance.now();
    const timer =
      document.visibilityState === "hidden" ? pauseTimer(state.play.timer, at) : state.play.session.solved ? state.play.timer : resumeTimer(state.play.timer, at);
    return timer === state.play.timer ? state : { ...state, play: { ...state.play, timer } };
  });
  const play = store.get().play;
  if (play) ensureTicking(play.timer);
}

// --- Leaderboards (M25) ---

function setLeaderboard(change: Partial<LeaderboardModel>, puzzleId: string) {
  store.set((state) => {
    const published = state.play?.published;
    if (!state.play || published?.id !== puzzleId || !published.leaderboard) return state;
    return { ...state, play: { ...state.play, published: { ...published, leaderboard: { ...published.leaderboard, ...change } } } };
  });
}

/** After a published puzzle was opened: a leaderboard if its type has one; the day's one for the puzzle of the day. */
function openLeaderboard() {
  const play = store.get().play;
  const ranking = play?.session.type.ranking;
  if (!play?.published || !ranking) return;
  const leaderboard: LeaderboardModel = {
    ranking,
    day: play.daily?.day ?? null,
    board: null,
    error: null,
    submit: { status: "idle" },
    confirmClear: null,
    busy: false,
  };
  setPublished({ leaderboard }, play.published.id);
  void loadLeaderboard(play.published.id);
}

/** (Re)loads the leaderboard shown for the open puzzle. */
async function loadLeaderboard(puzzleId: string) {
  const published = store.get().play?.published;
  if (!api || published?.id !== puzzleId || !published.leaderboard) return;
  const { day } = published.leaderboard;
  try {
    const board = day ? await dailies.fetchDailyLeaderboard(api, day) : await scores.fetchLeaderboard(api, puzzleId);
    setLeaderboard({ board, error: null }, puzzleId);
  } catch (error) {
    console.warn("leaderboard", error);
    setLeaderboard({ error: apiErrorText(error) }, puzzleId);
  }
}

function leaderboardViewer(published: PublishedInfo, state: AppState): LeaderboardViewer {
  const { user, profile } = state.account;
  if (!user) return "signed-out";
  if (published.authorId === user.id) return "own";
  return profile?.isModerator ? "moderator" : "player";
}

/**
 * Sends a solution of the open puzzle; offline it waits in the queue. Signed out and own puzzles only get a hint;
 * the author's solution of the puzzle of the day is still sent, for the streak.
 */
async function submitResult(puzzleId: string, moves: unknown[], timeMs: number, daily: string | undefined) {
  const state = store.get();
  const published = state.play?.published;
  const user = state.account.user;
  if (!api || !published || !user || (published.authorId === user.id && !daily)) return;
  const request: scores.ScoreRequest = { puzzle: puzzleId, moves, timeMs };
  if (daily) request.daily = daily;
  setLeaderboard({ submit: { status: "sending" } }, puzzleId);
  try {
    const result = await scores.submitScore(api, request);
    setLeaderboard({ submit: submitDone(result) }, puzzleId);
    await loadLeaderboard(puzzleId);
  } catch (error) {
    console.warn("submit score", error);
    if (scores.isRetryable(error)) {
      writeQueue(scores.enqueue(readQueue(), { ...request, userId: user.id }));
      setLeaderboard({ submit: { status: "queued" } }, puzzleId);
    } else {
      setLeaderboard({ submit: { status: "error", text: scores.scoreErrorText(error) } }, puzzleId);
    }
  }
}

// Results solved offline wait in localStorage and are sent on start, when the connection returns and after signing in.
const SCORE_QUEUE_KEY = "raetsel-score-queue";

function readQueue() {
  return scores.parseQueue(browserStore.get(SCORE_QUEUE_KEY));
}

function writeQueue(queue: scores.PendingScore[]) {
  if (queue.length === 0) browserStore.remove(SCORE_QUEUE_KEY);
  else browserStore.set(SCORE_QUEUE_KEY, JSON.stringify(queue));
}

function submitDone(result: scores.ScoreResult): LeaderboardModel["submit"] {
  return result.daily ? { status: "done", improved: result.improved, daily: result.daily } : { status: "done", improved: result.improved };
}

let flushing = false;
async function flushScoreQueue() {
  const user = store.get().account.user;
  if (!api || !user || flushing) return;
  flushing = true;
  try {
    for (const item of readQueue().filter((q) => q.userId === user.id)) {
      let result: scores.ScoreResult = { improved: false };
      try {
        const { userId: _, ...request } = item;
        result = await scores.submitScore(api, request);
      } catch (error) {
        if (scores.isRetryable(error)) return; // still offline: try again later
        console.warn("queued score refused", error); // dropped, like a refused direct submission
      }
      const sent = JSON.stringify(item);
      writeQueue(readQueue().filter((q) => JSON.stringify(q) !== sent));
      const published = store.get().play?.published;
      if (published?.id === item.puzzle && published.leaderboard) {
        if (published.leaderboard.submit.status === "queued") setLeaderboard({ submit: submitDone(result) }, item.puzzle);
        void loadLeaderboard(item.puzzle);
      }
    }
  } finally {
    flushing = false;
  }
}

const leaderboardActions = {
  askClear: (userId: string | null) => {
    const id = store.get().play?.published?.id;
    if (id) setLeaderboard({ confirmClear: userId }, id);
  },
  clear: async (userId: string) => {
    const id = store.get().play?.published?.id;
    if (!api || !id) return;
    setLeaderboard({ busy: true }, id);
    try {
      await scores.clearScores(api, userId);
      setLeaderboard({ busy: false, confirmClear: null }, id);
      await loadLeaderboard(id);
    } catch (error) {
      console.warn("clear scores", error);
      setLeaderboard({ busy: false, confirmClear: null, error: apiErrorText(error) }, id);
    }
  },
};

const playActions = {
  dispatch: (move: unknown) => {
    const before = store.get().play?.session;
    updateSession((s) => session.dispatch(s, move));
    const after = store.get().play?.session;
    if (!before || !after || !store.get().feedback) return;
    const kind = moveFeedback(before, after);
    if (kind) giveFeedback(kind);
  },
  undo: () => updateSession(session.undo),
  redo: () => updateSession(session.redo),
  restart: () => updateSession(session.restart, { restart: true }),
  dismissSolved: () =>
    store.set((state) =>
      state.play?.showSolved ? { ...state, play: { ...state.play, showSolved: false } } : state,
    ),
  backToEditor: () => patch({ play: null }),
  toggleLike,
  rate,
  openReport,
  openShortcuts: () => patch({ shortcuts: true }),
  openShare: () => void openPlayShare(),
  // M41: full screen gets its own history entry, so the back gesture leaves it instead of the puzzle.
  enterFull: () => {
    const { route, play, mode } = store.get();
    if (!play || play.origin === "test" || !takesMode(route) || mode !== null) return;
    fullPushed = true;
    location.hash = formatAddress(route, "full");
    hideBrowserBars(); // still in the tap or key press: the browser allows it only there
  },
  exitFull: () => {
    const { route, mode } = store.get();
    if (mode !== "full" || leavingFull) return;
    leavingFull = true;
    showBrowserBars();
    if (fullPushed) history.back();
    else location.replace(formatAddress(route, null)); // opened by a link: the same puzzle, normal view
  },
  hideBrowserBars: () => {
    hideBrowserBars();
  },
  report: reportActions,
  leaderboard: leaderboardActions,
  // Remixing: the copy is a new, unverified draft of the creator.
  copyToLibrary: async () => {
    const play = store.get().play;
    if (!play) return;
    const { type, data } = play.session;
    if (play.published) await downloadImages(play.published.id, type.imageKeys?.(data) ?? []);
    const record: PuzzleRecord = {
      id: newPuzzleId(),
      doc: { format: 1, type: type.id, typeVersion: type.version, meta: { title: play.title, createdAt: now(), lang: play.lang ?? language(), ...(play.theme ? { theme: play.theme } : {}), ...remixDescription(play) }, data },
      updatedAt: now(),
    };
    if (await save((s) => s.putPuzzle(record))) location.hash = formatRoute({ name: "edit", id: record.id });
  },
};

/** A remix keeps the description (M34): a published puzzle has it in its own column, others in meta. */
function remixDescription(play: PlayViewModel): { description?: string } {
  const description = (play.published?.description || play.description || "").trim();
  return description ? { description } : {};
}

// --- Gallery ---

const NEWEST_ON_HOME = 4;

async function loadNewest() {
  if (!api) return;
  try {
    const { items } = await fetchGalleryPage(api, DEFAULT_FILTER, null, NEWEST_ON_HOME);
    patch({ newest: items });
  } catch (error) {
    console.warn("gallery", error); // the home page then only links to the gallery
  }
}

async function openGallery(route: Route & { name: "gallery" }) {
  if (!api) return fail(route, { text: "galleryUnavailable" });
  const keep = store.get().gallery;
  // Back from a puzzle to the same filter: keep what was loaded instead of starting over.
  if (keep && keep.status !== "error" && JSON.stringify(keep.filter) === JSON.stringify(route.filter)) return;
  patch({
    gallery: { filter: route.filter, items: [], chains: [], rooms: [], status: "loading", error: null, hasMore: false, announcement: "", next: null },
  });
  await loadGalleryPage(route);
}

async function loadGalleryPage(route: Route & { name: "gallery" }) {
  const gallery = store.get().gallery;
  if (!api || !gallery) return;
  const more = gallery.items.length + gallery.chains.length + gallery.rooms.length > 0;
  patch({ gallery: { ...gallery, status: more ? "loading-more" : "loading", error: null, announcement: "" } });
  const { view } = route.filter;
  try {
    const page =
      view === "chains"
        ? { chains: await chains.fetchChainPage(api, route.filter.sort, gallery.next, route.filter.q) }
        : view === "rooms"
          ? { rooms: await roomsApi.fetchRoomPage(api, route.filter, gallery.next) }
          : { puzzles: await fetchGalleryPage(api, route.filter, gallery.next) };
    if (!isCurrent(route)) return;
    const next = page.chains?.next ?? page.rooms?.next ?? page.puzzles?.next ?? null;
    const count = page.chains?.items.length ?? page.rooms?.items.length ?? page.puzzles?.items.length ?? 0;
    const loadedKey = view === "chains" ? "galleryChainsLoaded" : view === "rooms" ? "galleryRoomsLoaded" : "galleryLoaded";
    patch({
      gallery: {
        ...gallery,
        items: [...gallery.items, ...(page.puzzles?.items ?? [])],
        chains: [...gallery.chains, ...(page.chains?.items ?? [])],
        rooms: [...gallery.rooms, ...(page.rooms?.items ?? [])],
        next,
        hasMore: next !== null,
        status: "idle",
        error: null,
        announcement: more ? tn(loadedKey, count) : "",
      },
    });
    if (page.rooms) void loadRoomCardStatus(page.rooms.items);
  } catch (error) {
    console.warn("gallery", error);
    if (isCurrent(route)) patch({ gallery: { ...gallery, status: "error", error: apiErrorText(error) } });
  }
}

function currentGalleryRoute() {
  const { route } = store.get();
  return route.name === "gallery" ? route : null;
}

const galleryActions = {
  // Filters are part of the route; replace, so the back button leaves the gallery instead of undoing filters.
  setFilter: (filter: GalleryFilter) => location.replace(formatRoute({ name: "gallery", filter })),
  loadMore: () => {
    const route = currentGalleryRoute();
    if (route && store.get().gallery?.status === "idle") void loadGalleryPage(route);
  },
  retry: () => {
    const route = currentGalleryRoute();
    if (route) void loadGalleryPage(route);
  },
  joinRound: (value: string) => {
    const route = parseRoute(`#/j/${value.replace(/[\s-]+/g, "")}`);
    if (route.name !== "round") return false;
    location.hash = formatRoute(route);
    return true;
  },
};

/** How far this device got in the rooms of the gallery (M46): read from the saved games, without the rooms themselves. */
async function loadRoomCardStatus(items: readonly RoomItem[]) {
  const s = await storage.catch(() => null);
  void loadRoomChunk().then(scheduleRender, () => {}); // the built-in pictures of the cards
  if (!s) return;
  const status = new Map(store.get().roomCardStatus);
  for (const item of items) {
    const raw = (await s.getMeta(`room:${item.contentKey}`).catch(() => null)) as { wonAfterMs?: unknown } | null;
    if (raw && typeof raw === "object") status.set(item.contentKey, typeof raw.wonAfterMs === "number" ? "won" : "started");
  }
  patch({ roomCardStatus: status });
}

function roomCardOf(item: RoomItem, state: AppState): RoomCardModel {
  const { cover } = item;
  let picture: RoomCardModel["picture"] = null;
  if (cover && "key" in cover) picture = backend ? { url: publishedImageUrl(backend.url, item.id, cover.key) } : null;
  else if (cover && roomChunk) picture = roomChunk.coverPicture(cover);
  const by = item.author === null ? t("galleryByUnknown") : t("galleryBy", { author: item.author });
  return {
    href: formatRoute({ name: "publishedRoom", id: item.id }),
    title: item.title,
    picture,
    sub: [by, tn("roomScenes", item.sceneCount), tn("galleryPlays", item.playCount)].join(" · "),
    status: state.roomCardStatus.get(item.contentKey) ?? "new",
  };
}

function isSolved(contentKey: string) {
  return store.get().progress.get(contentKey)?.solved === true;
}

// --- Chains ---

/** Shown on the overview after a locked step was opened; set before redirecting, read when the overview loads. */
let chainNotice: MessageKey | null = null;

function chainOverview(id: string) {
  return formatRoute({ name: "chain", id, step: null });
}

/** Back from a chain to the chain gallery with the filter the player came from. */
function chainBackHref() {
  const filter = store.get().gallery?.filter;
  return formatRoute({ name: "gallery", filter: filter?.view === "chains" ? filter : { ...DEFAULT_FILTER, view: "chains" } });
}

function progressOf(model: ChainViewModel) {
  return chains.chainProgress(model.chain.steps, (step) => model.puzzles.has(step.puzzle), isSolved);
}

function setChain(change: Partial<ChainViewModel>, id: string) {
  store.set((state) => (state.chain?.chain.id === id ? { ...state, chain: { ...state.chain, ...change } } : state));
}

/** The chain with its puzzles; the overview always reloads, steps reuse what the overview loaded. */
async function loadChain(id: string, reuse: boolean): Promise<ChainViewModel | null> {
  const cached = store.get().chain;
  if (reuse && cached?.chain.id === id) return cached;
  const chain = await chains.fetchChain(api!, id);
  if (!chain) return null;
  const puzzles = await chains.fetchStepPuzzles(api!, chain.steps.map((s) => s.puzzle));
  const keep = cached?.chain.id === id ? cached : null;
  const model: ChainViewModel = { chain, puzzles, reported: keep?.reported ?? null, report: null, notice: null };
  patch({ chain: model });
  return model;
}

async function openChain(route: Route & { name: "chain" }) {
  if (!api) return fail(route, { text: "chainUnavailable" });
  // Steps always load their puzzle; the overview shows a loaded chain right away while reloading it.
  if (route.step !== null || store.get().chain?.chain.id !== route.id) patch({ pending: true });
  try {
    const model = await loadChain(route.id, route.step !== null);
    if (!isCurrent(route)) return;
    if (!model) return fail(route, { text: "chainNotFound" });
    if (route.step === null) {
      patch({ pending: false });
      setChain({ notice: chainNotice }, route.id);
      chainNotice = null;
      countPlayOnce(route.id, chains.registerChainPlay);
      void loadChainReport();
      return;
    }
    await openChainStep(route, model);
  } catch (error) {
    console.warn("chain", error);
    fail(route, { text: apiErrorText(error) });
  }
}

/** Plays step `route.step` like a published puzzle; locked or unavailable steps lead back to the overview. */
async function openChainStep(route: Route & { name: "chain" }, model: ChainViewModel) {
  const index = route.step! - 1;
  const progress = progressOf(model);
  const step = model.chain.steps[index];
  const back = () => {
    chainNotice = step && progress.states[index] === "locked" ? "chainLockedRedirect" : null;
    location.replace(formatAddress({ name: "chain", id: route.id, step: null }, store.get().mode));
  };
  if (!step || !chains.isUnlocked(progress, index)) return back();
  const puzzle = await fetchPublished(api!, step.puzzle);
  if (!isCurrent(route)) return;
  if (!puzzle || puzzle.hidden) return back();
  const published = publishedInfoOf(puzzle);
  const extra = { title: puzzle.title, published, backHref: chainOverview(route.id), images: publishedImages(puzzle.id) };
  if (!startPlay(route, puzzle.doc, "published", extra)) return;
  // After solving: the next available step, or the closing screen on the overview.
  const following = model.chain.steps.findIndex((s, i) => i > index && model.puzzles.has(s.puzzle));
  const next =
    following === -1
      ? { href: chainOverview(route.id), title: model.chain.title, label: t("chainFinale") }
      : {
          href: formatRoute({ name: "chain", id: route.id, step: following + 1 }),
          title: model.puzzles.get(model.chain.steps[following]!.puzzle)!.title,
          label: t("chainNextStep", { index: following + 1 }),
        };
  store.set((state) =>
    state.play
      ? { ...state, play: { ...state.play, level: { index: index + 1, total: model.chain.steps.length }, next, chain: { story: step.text } } }
      : state,
  );
  countPlayOnce(puzzle.id);
  void loadReaction();
  openLeaderboard();
}

function chainAccess(model: ChainViewModel, user: { id: string } | null): ChainAccess {
  if (model.chain.hidden) return "hidden";
  if (!user) return "signed-out";
  if (model.chain.authorId === user.id) return "own";
  return model.reported === null ? "loading" : "yes";
}

async function loadChainReport() {
  const { chain, account } = store.get();
  if (!api || !chain || !account.user || chain.reported !== null) return;
  try {
    setChain({ reported: await hasReportedChain(api, account.user.id, chain.chain.id) }, chain.chain.id);
  } catch (error) {
    console.warn("chain report", error);
  }
}

async function sendChainReport(reason: ReportReason, comment: string) {
  const { chain, account } = store.get();
  if (!api || !chain?.report || !account.user || chain.report.state !== "form") return;
  const id = chain.chain.id;
  setChain({ report: { state: "busy", error: null } }, id);
  try {
    await reportChain(api, account.user.id, id, reason, comment);
    setChain({ report: { state: "done", error: null }, reported: true }, id);
  } catch (error) {
    console.warn("chain report", error);
    const already = error instanceof ApiError && error.kind === "conflict";
    setChain({ report: { state: "form", error: already ? "chainReportAlready" : apiErrorText(error) } }, id);
  }
}

const chainActions = {
  openReport: () => {
    const chain = store.get().chain;
    if (chain && chain.reported === false) setChain({ report: { state: "form", error: null } }, chain.chain.id);
  },
  report: {
    send: (reason: ReportReason, comment: string) => void sendChainReport(reason, comment),
    close: () => {
      const chain = store.get().chain;
      if (chain) setChain({ report: null }, chain.chain.id);
    },
  },
};

// --- Chain editor ---

function setChainEditor(change: Partial<ChainEditorModel>) {
  store.set((state) => (state.chainEditor ? { ...state, chainEditor: { ...state.chainEditor, ...change } } : state));
}

function editDraft(change: (draft: ChainDraft) => ChainDraft) {
  store.set((state) =>
    state.chainEditor ? { ...state, chainEditor: { ...state.chainEditor, draft: change(state.chainEditor.draft), error: null } } : state,
  );
}

async function openChainEditor(route: Route & { name: "chainNew" }) {
  if (!api) return fail(route, { text: "chainUnavailable" });
  const userId = store.get().account.user?.id;
  if (!userId) return;
  if (!store.get().chainEditor) {
    patch({ chainEditor: { draft: chains.EMPTY_DRAFT, own: null, checking: false, addError: null, publishing: false, error: null } });
  }
  try {
    const own = (await listOwnPublications(api, userId)).filter((p) => !p.hidden);
    setChainEditor({ own: own.map((p) => ({ id: p.id, title: p.title, type: p.type })) });
  } catch (error) {
    console.warn("chain editor", error);
    setChainEditor({ own: [], addError: apiErrorText(error) });
  }
}

const ADD_TEXT: Record<chains.AddStepProblem, MessageKey> = { duplicate: "chainAlreadyAdded", full: "chainFull" };

function addDraftStep(step: chains.DraftStep): boolean {
  const editor = store.get().chainEditor;
  if (!editor) return false;
  const result = chains.addStep(editor.draft, step);
  if (typeof result === "string") {
    setChainEditor({ addError: ADD_TEXT[result] });
    return false;
  }
  setChainEditor({ draft: result, addError: null, error: null });
  return true;
}

const chainEditorActions = {
  setField: (field: "title" | "description" | "outro", value: string) => editDraft((d) => ({ ...d, [field]: value })),
  setStepText: (index: number, text: string) => editDraft((d) => chains.setStepText(d, index, text)),
  move: (index: number, delta: -1 | 1) => editDraft((d) => chains.moveStep(d, index, delta)),
  remove: (index: number) => editDraft((d) => chains.removeStep(d, index)),
  addOwn: (puzzleId: string) => {
    const own = store.get().chainEditor?.own?.find((p) => p.id === puzzleId);
    if (own) addDraftStep({ puzzle: own.id, title: own.title, type: own.type, text: "" });
  },
  addLink: async (text: string): Promise<boolean> => {
    const editor = store.get().chainEditor;
    if (!api || !editor || editor.checking) return false;
    const id = chains.puzzleIdFromLink(text);
    if (!id) {
      setChainEditor({ addError: "chainLinkInvalid" });
      return false;
    }
    if (editor.draft.steps.some((s) => s.puzzle === id)) {
      setChainEditor({ addError: "chainAlreadyAdded" });
      return false;
    }
    setChainEditor({ checking: true, addError: null });
    try {
      const puzzle = (await chains.fetchStepPuzzles(api, [id])).get(id);
      setChainEditor({ checking: false });
      if (!puzzle) {
        setChainEditor({ addError: "chainLinkNotFound" });
        return false;
      }
      return addDraftStep({ puzzle: id, title: puzzle.title, type: puzzle.type, text: "" });
    } catch (error) {
      console.warn("chain editor", error);
      setChainEditor({ checking: false, addError: apiErrorText(error) });
      return false;
    }
  },
  publish: async () => {
    const editor = store.get().chainEditor;
    if (!api || !editor || editor.publishing) return;
    const problem = chains.draftProblem(editor.draft);
    if (problem) return setChainEditor({ error: problem });
    setChainEditor({ publishing: true, error: null });
    try {
      const id = await chains.publishChain(api, editor.draft);
      patch({ chainEditor: null });
      location.hash = chainOverview(id);
    } catch (error) {
      console.warn("publish chain", error);
      setChainEditor({ publishing: false, error: chains.chainErrorText(error) });
    }
  },
};

// --- Editor ---

function newEditor(typeId: string) {
  const type = registry.get(typeId);
  if (!type) return patch({ error: { text: "unknownType" } });
  const editor: EditorState = {
    id: newPuzzleId(),
    createdAt: now(),
    lang: language(),
    description: "",
    result: "",
    type,
    session: editing.createEditorSession(type.createDefault(), t("untitled")),
    verifiedData: undefined,
  };
  patch({ editor });
  scheduleSolve();
}

async function openEditor(route: Route & { name: "edit" }) {
  if (store.get().editor?.id === route.id) return scheduleSolve();

  patch({ pending: true });
  const record = await (await storage).getPuzzle(route.id);
  if (!isCurrent(route)) return;
  if (!record) return fail(route, { text: "puzzleNotFound" });
  try {
    const { type, doc } = loadDocument(record.doc, registry, { draft: true });
    const editor: EditorState = {
      id: record.id,
      createdAt: doc.meta.createdAt,
      lang: doc.meta.lang ?? language(),
      ...(doc.meta.theme ? { theme: doc.meta.theme } : {}),
      description: doc.meta.description ?? "",
      result: doc.meta.result ?? "",
      type,
      session: editing.createEditorSession(doc.data, doc.meta.title),
      verifiedData: doc.meta.verified ? doc.data : undefined,
    };
    patch({ pending: false, editor });
    scheduleSolve();
  } catch (error) {
    console.warn(error);
    fail(route, { text: "puzzleBroken" });
  }
}

function updateEditor(change: (s: EditorSession<unknown>) => EditorSession<unknown>) {
  const editor = store.get().editor;
  if (!editor) return;
  const next = change(editor.session);
  if (next === editor.session) return;
  patch({ editor: { ...editor, session: next } });
  editorChanged();
  scheduleSolve();
}

function isVerified(editor: EditorState) {
  return editor.verifiedData !== undefined && editor.verifiedData === editing.currentData(editor.session);
}

function editorDocument(editor: EditorState): PuzzleDocument {
  return editing.toDocument(editor.session, {
    type: editor.type.id,
    typeVersion: editor.type.version,
    createdAt: editor.createdAt,
    lang: editor.lang,
    ...(editor.theme ? { theme: editor.theme } : {}),
    description: editor.description,
    result: editor.result,
    verified: isVerified(editor),
    solve: cachedSolve(editing.currentData(editor.session)),
  });
}

function problemsOf(type: AnyPuzzleType, data: unknown): string[] {
  if (type.problems) return type.problems(data);
  try {
    type.validate(data);
    return [];
  } catch (error) {
    return [String(error)];
  }
}

function editorCheck(editor: EditorState) {
  const data = editing.currentData(editor.session);
  return {
    problems: problemsOf(editor.type, data),
    hasSolver: editor.type.solve !== undefined,
    solve: cachedSolve(data),
    verified: isVerified(editor),
  };
}

function minMovesOf(solve: SolveResult<unknown> | null): number | null {
  return solve?.status === "solved" ? solve.moves.length : null;
}

// Solver results per data object; undo/redo hits the cache.
const solveCache = new WeakMap<object, SolveResult<unknown>>();
let solveTimer: ReturnType<typeof setTimeout> | undefined;

function cachedSolve(data: unknown): SolveResult<unknown> | null {
  return typeof data === "object" && data !== null ? (solveCache.get(data) ?? null) : null;
}

// Runs the solver shortly after the last edit, so fast tapping stays smooth.
function scheduleSolve() {
  clearTimeout(solveTimer);
  solveTimer = setTimeout(() => {
    const editor = store.get().editor;
    if (!editor?.type.solve) return;
    const data = editing.currentData(editor.session);
    if (typeof data !== "object" || data === null || solveCache.has(data)) return;
    if (problemsOf(editor.type, data).length > 0) return;
    solveCache.set(data, editor.type.solve(data, SOLVE_LIMITS));
    store.set((state) => ({ ...state })); // re-render with the new result
  }, SOLVE_DELAY_MS);
}

// --- Saving ---

let saveTimer: ReturnType<typeof setTimeout> | undefined;
let lastSaved = ""; // JSON of the last saved editor document, to skip identical writes

/** Runs a storage write; shows a notice if it fails. */
async function save(write: (s: Storage) => Promise<void>): Promise<boolean> {
  try {
    await write(await storage);
    requestSync(SYNC_DELAY_MS);
    return true;
  } catch (error) {
    console.error(error);
    patch({ notice: "storageFailed" });
    return false;
  }
}

/** Called after every change by the creator. A new puzzle becomes a library entry here. */
function editorChanged() {
  const { route, editor } = store.get();
  if (!editor) return;
  if (route.name === "new") {
    const next: Route = { name: "edit", id: editor.id };
    history.replaceState(null, "", formatRoute(next));
    patch({ route: next });
  }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveEditor, SAVE_DELAY_MS);
}

async function saveEditor() {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  const editor = store.get().editor;
  if (!editor) return;
  const doc = editorDocument(editor);
  const json = JSON.stringify([editor.id, doc]);
  if (json === lastSaved) return;
  lastSaved = json;
  if (!(await save((s) => s.putPuzzle({ id: editor.id, doc, updatedAt: now() })))) lastSaved = "";
}

function flushSave() {
  if (saveTimer !== undefined) void saveEditor();
}

// --- Sharing ---

/** The share sheet in the game has no publishing: that stays in the editor. */
const NO_PUBLISH: SharePublish = { publishing: null, username: null, minMoves: null, theme: null, openPublish: () => {} };

const shareActions = {
  copied: (ok: boolean) => {
    const share = store.get().share;
    if (!share) return;
    patch({ share: { ...share, copy: ok ? "copied" : "failed" } });
    if (ok && share.contentKey) markShared(share.contentKey);
  },
  sent: () => {
    const key = store.get().share?.contentKey;
    if (key) markShared(key);
  },
  toggleQr: () => store.set((state) => (state.share ? { ...state, share: { ...state.share, qr: !state.share.qr } } : state)),
  close: () => patch({ share: null }),
};

/** A share link; it opens in full screen (M41), or in escape mode for a puzzle with a result (M42). */
function appUrl(route: Route, hasResult: boolean) {
  return `${location.origin}${location.pathname}${formatAddress(route, linkMode(hasResult))}`;
}

/**
 * M38: the share sheet in the game. Published puzzles (also the daily one) share their gallery link, chain steps the
 * chain, share links themselves; examples and own puzzles get a link with the whole puzzle, like in the editor.
 */
async function openPlayShare() {
  const { play, route, chain } = store.get();
  if (!play?.shareable) return;
  const base: ShareDialogModel = { title: play.title, url: null, copy: "idle", contentKey: null, hasImages: false, qr: false };
  if (route.name === "chain" && chain) {
    return patch({ share: { ...base, title: chain.chain.title, chain: true, url: appUrl({ name: "chain", id: chain.chain.id, step: null }, false) } });
  }
  const hasResult = play.result !== undefined;
  if (play.published) return patch({ share: { ...base, url: appUrl({ name: "published", id: play.published.id }, hasResult) } });
  if (route.name === "shared") return patch({ share: { ...base, url: appUrl(route, hasResult) } });
  if (route.name !== "play") return;

  const raw = exampleById(route.id)?.doc ?? (await (await storage).getPuzzle(route.id))?.doc;
  if (!raw || !isCurrent(route)) return;
  let doc: PuzzleDocument;
  try {
    doc = shareableDocument(raw, registry);
  } catch (error) {
    console.warn(error); // it was played, so it loads; just in case
    return;
  }
  const own = play.origin === "own";
  const share: ShareDialogModel = {
    ...base,
    title: doc.meta.title,
    hasImages: (play.session.type.imageKeys?.(doc.data).length ?? 0) > 0,
    contentKey: own ? progressKey(doc) : null, // M35: an own puzzle sent by link is marked as shared
  };
  patch({ share });
  const url = appUrl({ name: "shared", code: await encodeDocument(doc) }, doc.meta.result !== undefined);
  store.set((state) => (state.share === share ? { ...state, share: { ...share, url } } : state));
}

async function openShare() {
  const editor = store.get().editor;
  if (!editor || !editing.readiness(editorCheck(editor)).canShare) return;
  let doc: PuzzleDocument;
  try {
    doc = shareableDocument(editorDocument(editor), registry);
  } catch (error) {
    console.warn(error); // problems() let through a puzzle that validate rejects
    return;
  }
  const hasImages = (editor.type.imageKeys?.(doc.data).length ?? 0) > 0;
  const share: ShareDialogModel = { title: doc.meta.title, url: null, copy: "idle", hasImages, contentKey: progressKey(doc), qr: false };
  patch({ share });
  const url = appUrl({ name: "shared", code: await encodeDocument(doc) }, doc.meta.result !== undefined);
  store.set((state) => (state.share === share ? { ...state, share: { ...share, url } } : state));
}

// --- Publishing ---

function publishing(state: AppState): "signed-in" | "signed-out" | null {
  if (!api) return null;
  return state.account.user && state.account.profile ? "signed-in" : "signed-out";
}

function openPublish() {
  const state = store.get();
  const { editor, account } = state;
  if (!editor || !account.profile || publishing(state) !== "signed-in") return;
  if (!editing.readiness(editorCheck(editor)).canShare) return;
  const { themeRoles, themeFixed } = editor.type;
  // The publish function refuses a theme with too little contrast (M30); the share sheet disables the button too.
  if (editor.theme && themeRoles && contrastProblems(editor.theme, { roles: themeRoles, fixed: themeFixed }).length > 0) return;
  patch({
    share: null,
    publish: { title: editor.session.title, author: account.profile.username, description: editor.description.trim(), hasResult: editor.result.trim() !== "", state: "confirm", error: null, publishedId: null },
  });
}

function setPublish(change: Partial<PublishDialogModel>) {
  store.set((state) => (state.publish ? { ...state, publish: { ...state.publish, ...change } } : state));
}

async function publish(description: string) {
  const { editor, publish: dialog } = store.get();
  if (!api || !editor || !dialog || dialog.state !== "confirm") return;
  let doc: PuzzleDocument;
  try {
    doc = shareableDocument(editorDocument(editor), registry);
  } catch (error) {
    console.warn(error); // problems() let through a puzzle that validate rejects
    setPublish({ error: publishErrorText(error) });
    return;
  }
  setPublish({ state: "busy", error: null, publishedId: null });
  try {
    const images = await imagesForUpload(editor.type.imageKeys?.(doc.data) ?? []);
    const id = await publishPuzzle(api, { doc, title: doc.meta.title, description, images });
    setPublish({ state: "done", publishedId: id });
    addPublishedKey(progressKey(doc)); // the server computes the same key
    setAccount({ publications: null }); // reload on the account page
  } catch (error) {
    console.warn(error);
    setPublish({ state: "confirm", error: error instanceof InputProblem ? error.text : publishErrorText(error) });
    if (error instanceof ApiError && error.code === "duplicate") {
      // Same key as the server computes: progressKey of the checked document.
      const existing = await findByContentKey(api, progressKey(doc)).catch(() => null);
      if (existing) setPublish({ publishedId: existing });
    }
  }
}

const publishActions = {
  publish: (description: string) => void publish(description),
  close: () => patch({ publish: null }),
};

const editorActions = {
  update: (data: unknown, group?: number) => updateEditor((s) => editing.updateData(s, data, group)),
  undo: () => updateEditor(editing.undoEdit),
  redo: () => updateEditor(editing.redoEdit),
  setTitle: (title: string) => updateEditor((s) => editing.setTitle(s, title)),
  setDescription: (description: string) => {
    const editor = store.get().editor;
    if (!editor || editor.description === description) return;
    patch({ editor: { ...editor, description } });
    editorChanged();
  },
  setResult: (result: string) => {
    const editor = store.get().editor;
    if (!editor || editor.result === result) return;
    patch({ editor: { ...editor, result } });
    editorChanged();
  },
  setLanguage: (lang: PuzzleLang) => {
    const editor = store.get().editor;
    if (!editor || editor.lang === lang) return;
    patch({ editor: { ...editor, lang } });
    editorChanged();
  },
  // A theme only changes how the puzzle looks, so the creator's solution stays valid (it is not part of the data).
  setTheme: (theme: PuzzleTheme | undefined) => {
    const editor = store.get().editor;
    if (!editor || sameTheme(editor.theme, theme)) return;
    const { theme: _old, themeNotice: _notice, ...rest } = editor;
    patch({ editor: theme ? { ...rest, theme } : rest });
    editorChanged();
  },
  saveTheme: (name: string) => {
    const editor = store.get().editor;
    if (!editor?.theme) return;
    const result = themes.addSavedTheme(store.get().savedThemes, newPuzzleId(), name, editor.theme);
    finishThemeChange(result);
  },
  renameTheme: (id: string, name: string) => finishThemeChange(themes.renameSavedTheme(store.get().savedThemes, id, name)),
  deleteTheme: (id: string) => finishThemeChange({ list: themes.removeSavedTheme(store.get().savedThemes, id) }),
  testPlay: () => {
    const editor = store.get().editor;
    if (!editor || !editing.readiness(editorCheck(editor)).canTest) return;
    const play: PlayViewModel = {
      title: editor.session.title,
      session: session.createSession(editor.type, editing.currentData(editor.session)),
      showSolved: false,
      presentation: "standard",
      origin: "test",
      progressKey: null,
      ...(editor.theme ? { theme: editor.theme } : {}),
      ...(editor.result.trim() ? { result: editor.result.trim() } : {}), // M42: the creator checks it after solving
      images: localImages,
      minMoves: minMovesOf(cachedSolve(editing.currentData(editor.session))),
      timer: IDLE_TIMER,
    };
    patch({ play });
  },
  backToEditor: () => patch({ play: null }),
  openShare: () => void openShare(),
  share: shareActions,
  openPublish,
  publish: publishActions,
  openShortcuts: () => patch({ shortcuts: true }),
};

// --- Images ---

// Object URLs of local images by key; "loading" while IndexedDB is read, null if missing.
const localImageUrls = new Map<string, string | "loading" | null>();

function rememberImage(key: string, record: { type: string; bytes: Uint8Array } | null) {
  const previous = localImageUrls.get(key);
  if (previous && previous !== "loading") URL.revokeObjectURL(previous);
  localImageUrls.set(key, record ? URL.createObjectURL(new Blob([new Uint8Array(record.bytes)], { type: record.type })) : null);
}

/** Pictures of own puzzles, from IndexedDB. Unknown keys (e.g. from share links) resolve to null. */
const localImages: ImageSource = {
  url(key) {
    const known = localImageUrls.get(key);
    if (known !== undefined) return known;
    localImageUrls.set(key, "loading");
    storage
      .then((s) => s.getImage(key))
      .then((record) => record ?? downloadSyncedImage(key))
      .then((record) => rememberImage(key, record), () => rememberImage(key, null))
      .finally(() => store.set((state) => ({ ...state }))); // re-render with the picture
    return "loading";
  },
};

const ENCODE_TEXT: Record<EncodeError, MessageKey> = { unreadable: "imageUnreadable", "too-large": "imageTooLarge" };

const editorImages = {
  ...localImages,
  /** Scales, encodes and stores a picture; shows the reason and rejects if that fails. */
  async add(file: Blob): Promise<string> {
    try {
      const { type, bytes } = await encodeImage(file);
      const key = imageKey(bytes);
      await (await storage).putImage({ key, type, bytes });
      rememberImage(key, { type, bytes });
      return key;
    } catch (error) {
      console.warn("image", error);
      patch({ notice: typeof error === "string" && error in ENCODE_TEXT ? ENCODE_TEXT[error as EncodeError] : "imageStoreFailed" });
      showNotice();
      throw error;
    }
  },
};

/** The notice sits at the top of the page; bring it into view when it concerns something further down. */
function showNotice() {
  setTimeout(() => document.querySelector(".page-notice")?.scrollIntoView({ behavior: "smooth", block: "center" }));
}

function publishedImages(puzzleId: string): ImageSource {
  return { url: (key) => (backend ? publishedImageUrl(backend.url, puzzleId, key) : null) };
}

/** Base64 bytes of local images for publishing; throws InputProblem if one is missing. */
async function imagesForUpload(keys: string[]): Promise<Record<string, string>> {
  const images: Record<string, string> = {};
  for (const key of keys) {
    const record = await (await storage).getImage(key);
    if (!record) throw new InputProblem("publishImageMissing");
    images[key] = toBase64(record.bytes);
  }
  return images;
}

/** Copies the pictures of a published puzzle into IndexedDB, so a library copy keeps them. Best effort. */
async function downloadImages(puzzleId: string, keys: string[]) {
  if (!backend) return;
  for (const key of keys) {
    try {
      const response = await fetch(publishedImageUrl(backend.url, puzzleId, key));
      const bytes = new Uint8Array(await response.arrayBuffer());
      const type = sniffImageType(bytes);
      if (!response.ok || !type || imageProblem(key, bytes)) continue;
      await (await storage).putImage({ key, type, bytes });
      rememberImage(key, { type, bytes });
    } catch (error) {
      console.warn("image download", error);
    }
  }
}

/** Deletes local images no library puzzle uses any more (removed questions, deleted puzzles). */
async function removeUnusedImages(items: readonly LibraryItem[], rooms: readonly RoomRecord[]) {
  const used = new Set(items.flatMap(({ record, type }) => {
    try {
      return type.imageKeys?.(loadDocument(record.doc, registry, { draft: true }).doc.data) ?? [];
    } catch {
      return [];
    }
  }));
  // Pictures of own escape rooms (M45) stay too. If the room code or a room cannot be read, nothing is deleted.
  if (rooms.length > 0) {
    const chunk = await loadRoomChunk().catch(() => null);
    if (!chunk) return;
    for (const room of rooms) {
      try {
        for (const key of chunk.roomImageKeys(chunk.loadEscapeRoom(room.doc, registry, { draft: true }).data, registry)) used.add(key);
      } catch {
        return;
      }
    }
  }
  try {
    const s = await storage;
    for (const key of await s.listImageKeys()) {
      if (!used.has(key)) {
        await s.deleteImage(key);
        localImageUrls.delete(key);
      }
    }
  } catch (error) {
    console.warn("image cleanup", error);
  }
}

/** A picture of a synced puzzle that is not on this device yet (M27): loaded when it is first shown. */
async function downloadSyncedImage(key: string) {
  const user = store.get().account.user;
  if (!syncApi || !user || !/^[0-9a-f]{64}$/.test(key)) return null;
  try {
    const bytes = await syncApi.downloadImage(user.id, key);
    const type = sniffImageType(bytes);
    if (!type || imageProblem(key, bytes)) return null;
    const record = { key, type, bytes };
    await (await storage).putImage(record);
    return record;
  } catch (error) {
    // Not found: a picture of a share link or of a puzzle whose pictures were never uploaded.
    if (!(error instanceof ApiError) || error.status >= 500 || error.status === 0) console.warn("synced image", error);
    return null;
  }
}

// --- Sync (M27) ---

const syncApi = api ? createSyncApi(api) : null;
const OWNER_KEY = "owner"; // the account this device's data last synced with
let syncTimer: ReturnType<typeof setTimeout> | undefined;
let syncRunning = false;
let syncAgain = false;

function setSync(change: Partial<SyncViewModel>) {
  store.set((state) => ({ ...state, account: { ...state.account, sync: { ...state.account.sync, ...change } } }));
}

/** Syncs soon (or right away); several requests in a row lead to one run. */
function requestSync(delayMs = 0) {
  if (!syncApi || !store.get().account.user) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => void runSync(), delayMs);
}

/** Whether the document can be kept: readable as a draft, or made by a newer app version (shown after updating). */
function acceptSynced(doc: unknown) {
  try {
    loadDocument(doc, registry, { draft: true });
    return true;
  } catch (error) {
    return error instanceof DocumentError && (error.code === "unsupported" || error.code === "unknown-type");
  }
}

function imageKeysOf(doc: PuzzleDocument) {
  try {
    const { type, doc: checked } = loadDocument(doc, registry, { draft: true });
    return type.imageKeys?.(checked.data) ?? [];
  } catch {
    return [];
  }
}

/** The pictures of a synced room (M48); null while the room code cannot be loaded (offline): the room waits. */
async function roomImageKeysOf(doc: RoomRecord["doc"]) {
  const chunk = await loadRoomChunk().catch(() => null);
  if (!chunk) return null;
  try {
    return chunk.roomImageKeys(chunk.loadEscapeRoom(doc, registry, { draft: true }).data, registry);
  } catch {
    return [];
  }
}

async function hasLocalData(s: Storage) {
  return (
    (await s.listPuzzles()).length > 0 ||
    (await s.listProgress()).length > 0 ||
    (await s.listTombstones()).length > 0 ||
    (await s.listRooms()).length > 0
  );
}

/** The device's data goes into `userId`'s account: everything is sent, and everything is pulled again. */
async function takeOver(s: Storage, userId: string) {
  await s.markAllDirty();
  await s.putMeta(`sync:${userId}`, { ...(await readSyncMeta(s, userId)), cursor: 0 });
  await s.putMeta(OWNER_KEY, userId);
}

async function runSync() {
  const user = store.get().account.user;
  if (!syncApi || !user) return;
  if (syncRunning) {
    syncAgain = true;
    return;
  }
  syncRunning = true;
  clearTimeout(syncTimer);
  try {
    const s = await storage;
    const owner = await s.getMeta(OWNER_KEY);
    const decision = ownerDecision(typeof owner === "string" ? owner : null, user.id, await hasLocalData(s));
    if (decision === "ask") {
      setSync({ status: "choice" });
      return;
    }
    if (decision === "adopt") await takeOver(s, user.id);
    setSync({ status: "running" });
    if (saveTimer !== undefined) await saveEditor(); // pending edits go along
    const outcome = await syncOnce({ api: syncApi, storage: s, userId: user.id, accept: acceptSynced, imageKeys: imageKeysOf, roomImageKeys: roomImageKeysOf, now });
    if (store.get().account.user?.id !== user.id) return; // signed out or switched meanwhile
    const { lastSync } = await readSyncMeta(s, user.id);
    setSync({ status: "idle", lastSync, error: null, rejected: outcome.rejected, rejectedRooms: outcome.rejectedRooms });
    if (outcome.changed) await reloadLocal(false);
  } catch (error) {
    console.warn("sync", error);
    if (store.get().account.user?.id === user.id) setSync({ status: "error", error: apiErrorText(error) });
  } finally {
    syncRunning = false;
    if (syncAgain) {
      syncAgain = false;
      requestSync();
    }
  }
}

/**
 * M48: a saved game merged by sync while its room is open (played on another device meanwhile) is taken over: what was
 * reached there counts here too. Rounds and test play have their own state.
 */
async function reloadRoomSave() {
  const room = store.get().room;
  if (!room || room.test || room.group || !room.key.startsWith("room:")) return;
  const raw = await storage.then((s) => s.getMeta(room.key)).catch(() => null);
  const current = store.get().room;
  if (current?.key !== room.key) return;
  const save = rooms().parseRoomSave(raw, current.doc.data);
  if (!save || JSON.stringify(save) === JSON.stringify(current.save)) return;
  setRoom((r) => ({ ...r, save }));
  tickRoom();
}

/** Shows what sync changed: the library (if loaded) and the progress. `replace` drops progress kept in memory. */
async function reloadLocal(replace: boolean) {
  // Also while the library is still loading: that load may have read the data from before the sync.
  if (store.get().library !== null || store.get().route.name === "library") await loadLibrary();
  await reloadRoomSave();
  if (store.get().route.name === "home") void loadRoomStatus();
  const records = await (await storage).listProgress();
  store.set((state) => {
    const progress = new Map(replace ? [] : state.progress);
    for (const record of records) progress.set(record.key, mergeProgress(progress.get(record.key), record));
    return { ...state, progress };
  });
}

async function resolveSync(choice: "merge" | "replace") {
  const user = store.get().account.user;
  if (!user) return;
  try {
    const s = await storage;
    if (choice === "merge") {
      await takeOver(s, user.id);
    } else {
      flushSave();
      await s.clearLocal();
      await s.putMeta(`sync:${user.id}`, { ...(await readSyncMeta(s, user.id)), cursor: 0 });
      await s.putMeta(OWNER_KEY, user.id);
      for (const url of localImageUrls.values()) if (url && url !== "loading") URL.revokeObjectURL(url);
      localImageUrls.clear();
      patch({ editor: null, roomEditor: null, room: null, progress: new Map() });
      await reloadLocal(true);
      setAccount({ message: { tone: "ok", text: "syncReplaced" } });
    }
    setSync({ status: "idle" });
    await runSync();
  } catch (error) {
    console.error(error);
    patch({ notice: "storageFailed" });
  }
}

// --- Library ---

let libraryLoads = 0; // a load overtaken by a later one (e.g. after sync, M48) drops its older result

async function loadLibrary() {
  const load = ++libraryLoads;
  void loadPublishedKeys();
  const records = await (await storage).listPuzzles();
  const items = records.flatMap((record): LibraryItem[] => {
    try {
      const { type } = loadDocument(record.doc, registry, { draft: true });
      // The content key (M35) is that of the checked document, as when sharing or publishing; drafts with problems have none.
      let contentKey: string | null = null;
      try {
        contentKey = progressKey(loadDocument(record.doc, registry).doc);
      } catch {
        contentKey = null;
      }
      return [{ record, type, playable: contentKey !== null, contentKey }];
    } catch {
      return []; // unknown or broken entries stay in storage but are not listed
    }
  });
  const rooms = await (await storage).listRooms().catch(() => []);
  // The content key (M46) needs the room logic; without the chunk (offline, not cached) the rooms show ready or draft.
  const chunk = rooms.length > 0 ? await loadRoomChunk().catch(() => null) : null;
  const roomKey = (doc: unknown): string | null => {
    try {
      return chunk ? chunk.roomContentKey(chunk.loadEscapeRoom(doc, registry)) : null;
    } catch {
      return null; // a draft: neither shared nor published in this form
    }
  };
  if (load !== libraryLoads) return;
  patch({
    library: items,
    libraryRooms: rooms.map((r) => {
      const meta = (typeof r.doc.meta === "object" && r.doc.meta !== null ? r.doc.meta : {}) as Record<string, unknown>;
      const verified = meta.verified === true;
      return { id: r.id, title: typeof meta.title === "string" ? meta.title : "", updatedAt: r.updatedAt, verified, contentKey: verified ? roomKey(r.doc) : null };
    }),
  });
  void removeUnusedImages(items, rooms);
}

/**
 * "In der Galerie" (M35): loaded with the library, kept until the user changes. Best effort. Puzzles and escape rooms
 * (M46) share one set: their content keys are hashes of different things and never meet.
 */
async function loadPublishedKeys() {
  const user = store.get().account.user;
  if (!api || !user) return;
  const results = await Promise.allSettled([ownPublishedKeys(api, user.id), roomsApi.ownPublishedRoomKeys(api, user.id)]);
  const keys = new Set<string>();
  for (const result of results) {
    if (result.status === "fulfilled") for (const key of result.value) keys.add(key);
    else console.warn("published keys", result.reason); // the library shows link and draft badges only
  }
  if (results.every((r) => r.status === "rejected")) return;
  if (store.get().account.user?.id === user.id) patch({ publishedKeys: { userId: user.id, keys } });
}

function addPublishedKey(key: string) {
  store.set((state) => {
    const known = state.publishedKeys;
    const user = state.account.user;
    if (!user || (known && known.userId !== user.id)) return state;
    return { ...state, publishedKeys: { userId: user.id, keys: new Set([...(known?.keys ?? []), key]) } };
  });
}

async function loadSharedKeys() {
  try {
    patch({ sharedKeys: parseSharedKeys(await (await storage).getMeta(SHARED_KEYS_KEY)) });
  } catch (error) {
    console.warn(error);
  }
}

/** A link was copied or sent (M35): the puzzle in exactly this form counts as shared on this device. */
function markShared(key: string) {
  const list = addSharedKey(store.get().sharedKeys, key);
  if (list === store.get().sharedKeys) return;
  patch({ sharedKeys: list });
  void storage.then((s) => s.putMeta(SHARED_KEYS_KEY, list)).catch((error: unknown) => console.warn(error));
}

/** The library with each puzzle's status (M35). */
function libraryWithStatus(state: AppState) {
  if (!state.library) return null;
  const user = state.account.user;
  const known = {
    published: user && state.publishedKeys?.userId === user.id ? state.publishedKeys.keys : null,
    shared: new Set(state.sharedKeys),
  };
  return state.library.map((item) => ({ ...item, status: libraryStatus(item.contentKey, item.record.doc.meta.verified === true, known) }));
}

/** The own escape rooms with the same status as puzzles (M46). */
function libraryRoomsWithStatus(state: AppState) {
  if (!state.libraryRooms) return null;
  const user = state.account.user;
  const known = {
    published: user && state.publishedKeys?.userId === user.id ? state.publishedKeys.keys : null,
    shared: new Set(state.sharedKeys),
  };
  return state.libraryRooms.map((room) => ({ ...room, status: libraryStatus(room.contentKey, room.verified, known) }));
}

const libraryActions = {
  newRoom: () => void createRoom(),
  removeRoom: async (id: string) => {
    if (store.get().roomEditor?.id === id) patch({ roomEditor: null });
    if (await save((s) => s.deleteRoom(id, now()))) await loadLibrary();
  },
  openBuild: () => patch({ buildSheet: true }),
  setFilter: (filter: LibraryFilter) => location.replace(formatRoute({ name: "library", filter })),
  setQuery: (query: string) => patch({ libraryQuery: query }),
  duplicate: async (id: string) => {
    const record = store.get().library?.find((item) => item.record.id === id)?.record;
    if (!record) return;
    const title = t("copyTitle", { title: record.doc.meta.title || t("untitled") });
    if (await save((s) => s.putPuzzle(copyRecord(record, newPuzzleId(), title, now())))) await loadLibrary();
  },
  remove: async (id: string) => {
    if (store.get().editor?.id === id) patch({ editor: null });
    if (store.get().resume?.route === formatRoute({ name: "play", id })) clearResume();
    if (await save((s) => s.deletePuzzle(id, now()))) await loadLibrary();
  },
};

// --- Progress ---

// --- Own theme templates (M30), only on this device ---

async function loadSavedThemes() {
  try {
    patch({ savedThemes: themes.parseSavedThemes(await (await storage).getMeta(themes.SAVED_THEMES_KEY)) });
  } catch (error) {
    console.warn(error);
  }
}

function finishThemeChange(result: themes.SaveResult) {
  const editor = store.get().editor;
  if (result.error) {
    if (editor) patch({ editor: { ...editor, themeNotice: result.error === "full" ? "editorThemeFull" : "editorThemeNameInvalid" } });
    return;
  }
  if (editor?.themeNotice) {
    const { themeNotice: _notice, ...rest } = editor;
    patch({ editor: rest });
  }
  patch({ savedThemes: result.list });
  void storage.then((s) => s.putMeta(themes.SAVED_THEMES_KEY, result.list)).catch((error: unknown) => {
    console.error(error);
    patch({ notice: "storageFailed" });
  });
}

async function loadProgress() {
  const records = await (await storage).listProgress();
  const keys = examples.map((e) => [e.id, progressKey(loadDocument(e.doc, registry).doc)] as const);
  store.set((state) => ({
    ...state,
    // Keep results recorded while loading.
    progress: new Map([...records.map((r) => [r.key, r] as const), ...state.progress]),
    exampleKeys: new Map(keys),
  }));
}

// --- Account ---

function setAccount(change: Partial<AccountViewModel>) {
  store.set((state) => ({ ...state, account: { ...state.account, ...change } }));
}

function resetAccountForm() {
  const { account } = store.get();
  if (account.message || account.confirmDelete || account.mode !== "signIn" || account.editingPublication || account.confirmWithdraw || account.panel) {
    setAccount({ message: null, confirmDelete: false, mode: "signIn", editingPublication: null, confirmWithdraw: null, panel: null });
  }
}

async function loadPublications() {
  const userId = store.get().account.user?.id;
  if (!api || !userId) return;
  try {
    const [list, ownChains, ownRooms] = await Promise.all([
      listOwnPublications(api, userId),
      chains.listOwnChains(api, userId),
      roomsApi.listOwnRooms(api, userId),
    ]);
    const publications = list.map((p) => {
      const type = registry.get(p.type);
      return { ...p, typeName: type ? t(type.name) : p.type };
    });
    if (store.get().account.user?.id === userId) setAccount({ publications, chains: ownChains, rooms: ownRooms });
  } catch (error) {
    console.warn("publications", error);
    if (store.get().account.user?.id === userId) {
      setAccount({ publications: [], chains: [], rooms: [], message: { tone: "error", text: apiErrorText(error) } });
    }
  }
}

/** Rejected input, reported like a server error. */
class InputProblem extends Error {
  readonly text: MessageKey;

  constructor(text: MessageKey) {
    super(text);
    this.text = text;
  }
}

const USERNAME_TEXT: Record<UsernameProblem, MessageKey> = {
  "too-short": "usernameTooShort",
  "too-long": "usernameTooLong",
  "invalid-chars": "usernameInvalidChars",
};

function checkUsername(name: string) {
  const problem = usernameProblem(name);
  if (problem) throw new InputProblem(USERNAME_TEXT[problem]);
}

function checkPassword(password: string) {
  if (password.length < PASSWORD_MIN) throw new InputProblem("authWeakPassword");
}

/** Runs one account action at a time; its result or error becomes the message. */
async function accountTask(task: () => Promise<AccountMessage | null>): Promise<boolean> {
  if (store.get().account.busy) return false;
  setAccount({ busy: true, message: null });
  try {
    setAccount({ busy: false, message: await task() });
    return true;
  } catch (error) {
    if (!(error instanceof InputProblem)) console.warn(error);
    const text = error instanceof InputProblem ? error.text : accountErrorText(error);
    setAccount({ busy: false, message: { tone: "error", text } });
    return false;
  }
}

// Mail links come back to the app itself; the URL fragment then carries the tokens instead of a route.
function authRedirect() {
  return `${location.origin}${location.pathname}`;
}

function onSession(session: Session | null) {
  const { account } = store.get();
  const user = session?.user ?? null;
  if (user?.id === account.user?.id) return;
  setAccount({ user, profile: null, confirmDelete: false, publications: null, chains: null, rooms: null, editingPublication: null, confirmWithdraw: null, panel: null });
  if (user) void loadProfile(user.id);
  if (user) void updateMailLanguage();
  const { route } = store.get();
  if (user && route.name === "account") void loadPublications();
  if (user && route.name === "library") void loadPublishedKeys(); // M35: "In der Galerie" is the account's
  // The draft belongs to the account that started it.
  patch({ chainEditor: null });
  if (route.name === "chainNew") void openChainEditor(route);
  const chain = store.get().chain;
  if (chain) {
    setChain({ reported: null, report: null }, chain.chain.id);
    void loadChainReport();
  }
  const published = store.get().play?.published;
  if (published) {
    setPublished({ me: null }, published.id);
    void loadReaction();
    if (published.leaderboard) void loadLeaderboard(published.id); // "is me" depends on the user
  }
  if (route.name === "home" || route.name === "daily") void loadDaily(); // solved and streak are the user's
  if (user) void flushScoreQueue();
  // Signing out keeps the device's data; it stays with that account until another one signs in (ownerDecision).
  setSync({ status: "off", lastSync: null, error: null, rejected: 0, rejectedRooms: 0 });
  if (user) requestSync();
  else clearTimeout(syncTimer);
}

// The account's mails (confirmation, password reset) are written in user_metadata.lang (M28).
let mailLanguageSent: string | null = null; // "<user id>:<lang>"; the token knows it only after its next refresh

async function updateMailLanguage() {
  const user = store.get().account.user;
  if (!auth || !user) return;
  const lang = language();
  const key = `${user.id}:${lang}`;
  if (mailLanguageSent === key) return;
  if (!mailLanguageSent?.startsWith(`${user.id}:`) && auth.sessionLanguage() === lang) {
    mailLanguageSent = key;
    return;
  }
  try {
    await auth.updateLanguage(lang);
    mailLanguageSent = key;
  } catch (error) {
    console.warn("mail language", error); // tried again with the next session or language change
  }
}

async function loadProfile(userId: string) {
  if (!api) return;
  try {
    const profile = await fetchProfile(api, userId);
    if (store.get().account.user?.id === userId) setAccount({ profile });
  } catch (error) {
    console.warn("profile", error);
  }
}

const accountActions = {
  setMode: (mode: AccountViewModel["mode"]) => setAccount({ mode, message: null }),
  signIn: (email: string, password: string) =>
    accountTask(async () => {
      await auth!.signIn(email.trim(), password);
      return null;
    }),
  signUp: (username: string, email: string, password: string) =>
    accountTask(async () => {
      const name = username.trim();
      checkUsername(name);
      checkPassword(password);
      if (!(await usernameAvailable(api!, name))) throw new InputProblem("usernameTaken");
      if (await auth!.signUp(email.trim(), password, name, authRedirect(), language())) return { tone: "ok", text: "accountSignedIn" };
      setAccount({ mode: "signIn" });
      return { tone: "ok", text: "accountCheckMail" };
    }),
  requestReset: (email: string) =>
    accountTask(async () => {
      await auth!.requestPasswordReset(email.trim(), authRedirect());
      setAccount({ mode: "signIn" });
      return { tone: "ok", text: "accountResetSent" };
    }),
  setNewPassword: (password: string) =>
    accountTask(async () => {
      checkPassword(password);
      await auth!.updatePassword(password);
      setAccount({ mode: "signIn" });
      return { tone: "ok", text: "accountPasswordChanged" };
    }),
  rename: (username: string) =>
    accountTask(async () => {
      const { user, profile } = store.get().account;
      const name = username.trim();
      if (!user || !profile || name === profile.username) return null;
      checkUsername(name);
      await renameUser(api!, user.id, name);
      await loadProfile(user.id);
      return { tone: "ok", text: "accountRenamed" };
    }),
  signOut: () =>
    void accountTask(async () => {
      await auth!.signOut();
      return { tone: "ok", text: "accountSignedOut" };
    }),
  askDelete: (confirm: boolean) => setAccount({ confirmDelete: confirm, message: null }),
  editPublication: (id: string | null) => setAccount({ editingPublication: id, confirmWithdraw: null, message: null }),
  savePublication: (id: string, title: string, description: string) =>
    accountTask(async () => {
      const clean = title.trim();
      if (clean === "" || clean.length > PUBLISH.maxTitle) throw new InputProblem("publishInvalidTitle");
      if (description.trim().length > PUBLISH.maxDescription) throw new InputProblem("publishInvalidDescription");
      await updatePublication(api!, id, { title: clean, description: description.trim() });
      setAccount({ editingPublication: null });
      await loadPublications();
      return { tone: "ok", text: "myPublicationsSaved" };
    }),
  saveChain: (id: string, title: string, description: string) =>
    accountTask(async () => {
      const clean = title.trim();
      if (clean === "" || clean.length > chains.CHAIN.maxTitle) throw new InputProblem("chainInvalidTitle");
      if (description.trim().length > chains.CHAIN.maxDescription) throw new InputProblem("chainInvalidDescription");
      await chains.updateChain(api!, id, { title: clean, description: description.trim() });
      setAccount({ editingPublication: null });
      await loadPublications();
      return { tone: "ok", text: "myPublicationsSaved" };
    }),
  withdrawChain: (id: string) =>
    void accountTask(async () => {
      await chains.withdrawChain(api!, id);
      setAccount({ confirmWithdraw: null });
      await loadPublications();
      return { tone: "ok", text: "myChainsWithdrawn" };
    }),
  saveRoom: (id: string, title: string, description: string) =>
    accountTask(async () => {
      const clean = title.trim();
      if (clean === "" || clean.length > PUBLISH.maxTitle) throw new InputProblem("publishInvalidTitle");
      if (description.trim().length > PUBLISH.maxDescription) throw new InputProblem("publishInvalidDescription");
      await roomsApi.updateRoomPublication(api!, id, { title: clean, description: description.trim() });
      setAccount({ editingPublication: null });
      await loadPublications();
      return { tone: "ok", text: "myPublicationsSaved" };
    }),
  withdrawRoom: (id: string) =>
    void accountTask(async () => {
      await roomsApi.withdrawRoom(api!, id);
      setAccount({ confirmWithdraw: null });
      await loadPublications();
      return { tone: "ok", text: "myRoomsWithdrawn" };
    }),
  askWithdraw: (id: string | null) => setAccount({ confirmWithdraw: id, editingPublication: null, message: null }),
  withdraw: (id: string) =>
    void accountTask(async () => {
      await withdrawPublication(api!, id);
      setAccount({ confirmWithdraw: null });
      await loadPublications();
      return { tone: "ok", text: "myPublicationsWithdrawn" };
    }),
  openPanel: (panel: AccountViewModel["panel"]) => setAccount({ panel, message: null, editingPublication: null, confirmWithdraw: null }),
  syncNow: () => void runSync(),
  resolveSync: (choice: "merge" | "replace") => void resolveSync(choice),
  deleteAccount: () =>
    void accountTask(async () => {
      await deleteAccount(api!);
      // The device's data is no one's now: the next account to sign in takes it over without asking.
      await (await storage).putMeta(OWNER_KEY, null).catch(() => {});
      auth!.forget();
      return { tone: "ok", text: "accountDeleted" };
    }),
};

/** Handles the return from a confirmation or password-reset mail; true if the URL was such a link. */
function handleAuthCallback(): boolean {
  const result = auth?.handleCallback(location.hash);
  if (!result) return false;
  history.replaceState(null, "", formatRoute({ name: "account" }));
  if (result.kind === "error") {
    setAccount({ message: { tone: "error", text: accountErrorText(new ApiError("invalid", 0, "", result.code)) } });
  } else if (result.type === "recovery") {
    setAccount({ mode: "newPassword", message: { tone: "ok", text: "accountChooseNewPassword" } });
  } else {
    setAccount({ message: { tone: "ok", text: result.type === "signup" ? "accountConfirmed" : "accountSignedIn" } });
  }
  return true;
}

// --- Views ---

function view(state: AppState) {
  if (state.pending) return html`<p>${t("loading")}</p>`;
  if (state.error) return messageView(t(state.error.text), state.error.action, state.error.reload);
  switch (state.route.name) {
    case "home": {
      const listed = examplesIn(language());
      const solved = listed.filter((e) => state.progress.get(state.exampleKeys.get(e.id) ?? "")?.solved);
      const gallery = api ? { newest: state.newest, solved: isSolved } : null;
      const model = {
        types: registry.all(),
        examples: listed,
        solvedExamples: new Set(solved.map((e) => e.id)),
        account: { ...navAccount(state), username: state.account.user ? (state.account.profile?.username ?? null) : null },
        gallery,
        daily: homeDaily(state),
        typeSheet: state.typeSheet,
        resume: state.resume,
        rooms: (roomChunk?.escapeRoomExamples ?? [])
          .filter((e) => e.lang === language())
          .map((e) => {
            const first = e.doc.data.scenes.find((x) => x.id === e.doc.data.start)?.image;
            return {
              href: formatRoute({ name: "room", id: e.id }),
              title: e.doc.meta.title,
              picture: first && roomChunk ? roomChunk.drawnPicture(first) : null,
              status: state.roomStatus.get(e.id) ?? ("new" as const),
            };
          }),
      };
      return homeView(model, homeActions);
    }
    case "gallery":
      return state.gallery
        ? galleryView(state.gallery, registry, isSolved, state.gallery.rooms.map((item) => roomCardOf(item, state)), galleryActions)
        : nothing;
    case "moderation":
      if (!state.account.profile?.isModerator) {
        return state.account.user && !state.account.profile ? html`<p>${t("loading")}</p>` : messageView(t("moderationOnly"));
      }
      return state.moderation ? moderationView(state.moderation, registry, moderationActions) : nothing;
    case "library":
      return html`${libraryView(libraryWithStatus(state), state.route.filter, state.libraryQuery, libraryActions, syncApi !== null && state.account.user !== null, libraryRoomsWithStatus(state))} ${siteFooter()}`;
    case "imprint":
      return imprintView();
    case "privacy":
      return privacyView(backend !== null);
    case "account": {
      const extras = {
        theme: state.theme,
        language: state.language,
        showTimer: state.showTimer,
        feedback: state.feedback,
        stats: { solved: [...state.progress.values()].filter((r) => r.solved).length, built: state.library?.length ?? 0 },
      };
      return accountView(auth ? state.account : null, auth ? accountActions : null, extras, profileActions);
    }
    case "chain":
      if (state.route.step === null) {
        if (!state.chain) return nothing;
        return chainView(state.chain, progressOf(state.chain), chainAccess(state.chain, state.account.user), chainBackHref(), state.mode, registry, chainActions);
      }
    // A step is played like a published puzzle.
    // falls through
    case "play":
    case "shared":
    case "published":
    case "daily": {
      if (!state.play) return messageView(t("puzzleNotFound"));
      const { published, daily } = state.play;
      let play = published
        ? {
            ...state.play,
            published: { ...published, access: reactionAccess(published, state.account.user), viewer: leaderboardViewer(published, state) },
          }
        : state.play;
      if (daily) {
        // The streak only shows for today's puzzle; after midnight the open puzzle may be yesterday's.
        const now = dailyNow(state);
        play = { ...play, daily: now?.day === daily.day ? { ...daily, streak: now.streak } : daily };
      }
      if (play.origin === "example" && state.route.name === "play") play = { ...play, levels: exampleLevels(state, state.route.id) };
      const presentation = presentationOf(state);
      play = { ...play, presentation, canHideBrowserBars: presentation !== "standard" && canHideBrowserBars() };
      return html`${playView(play, playStats(state), playActions)}${state.share ? shareDialog(state.share, shareActions, NO_PUBLISH) : nothing}`;
    }
    case "room":
      return state.room && roomChunk ? roomChunk.roomView(roomModel(state, state.room), roomActions) : nothing;
    case "round":
      if (state.roundJoin) return roundJoinView(state.roundJoin, roundJoinActions);
    // falls through: in the round, the room is played like a published one
    case "publishedRoom":
    case "sharedRoom":
      if (!state.room || !roomChunk) return nothing;
      return html`${roomChunk.roomView(roomModel(state, state.room), roomActions)}${state.share ? shareDialog(state.share, shareActions, NO_PUBLISH) : nothing}`;
    case "roomEdit":
      if (!roomChunk || !state.roomEditor) return nothing;
      return state.room?.test
        ? roomChunk.roomView(roomModel(state, state.room), roomActions)
        : roomChunk.roomEditorView(roomEditorModel(state, state.roomEditor), roomEditorActions);
    case "chainNew":
      return chainEditorView(state.chainEditor, state.account.user !== null, registry, chainEditorActions);
    case "new":
    case "edit": {
      const editor = state.editor;
      if (!editor) return messageView(t("unknownType"));
      return editorView(
        {
          type: editor.type,
          session: editor.session,
          share: state.share,
          publishing: publishing(state),
          username: state.account.profile?.username ?? null,
          publish: state.publish,
          images: editorImages,
          lang: editor.lang,
          description: editor.description,
          result: editor.result,
          ...(editor.theme ? { theme: editor.theme } : {}),
          ...(editor.themeNotice ? { themeNotice: editor.themeNotice } : {}),
          savedThemes: state.savedThemes,
          testPlay: state.play?.origin === "test" ? playView(state.play, playStats(state), playActions, { embedded: true }) : null,
          ...editorCheck(editor),
        },
        editorActions,
      );
    }
  }
}

function playStats(state: AppState): PlayStats {
  const record = state.play?.progressKey ? state.progress.get(state.play.progressKey) : undefined;
  return {
    bestMoves: record?.solved ? record.bestMoves : null,
    bestTimeMs: record?.solved ? (record.bestTimeMs ?? null) : null,
    timeMs: state.play ? elapsedMs(state.play.timer, performance.now()) : 0,
    showTimer: state.showTimer,
  };
}

/** Navigation section of a route; null = focus mode (play, editor) without navigation. */
function navSection(route: Route): NavSection | "focus" {
  switch (route.name) {
    case "home":
    case "gallery":
    case "library":
    case "account":
      return route.name;
    case "chain":
      return route.step === null ? "gallery" : "focus";
    case "play":
    case "shared":
    case "published":
    case "daily":
    case "new":
    case "edit":
    case "room":
    case "roomEdit":
    case "publishedRoom":
    case "sharedRoom":
    case "round":
      return "focus";
    case "imprint":
    case "privacy":
    case "moderation":
    case "chainNew":
      return null;
  }
}

function navAccount(state: AppState) {
  const { user, profile } = state.account;
  return { initial: user && profile ? profile.username.slice(0, 1).toUpperCase() : null };
}

const profileActions = {
  setTheme: (theme: ThemeChoice) => {
    setTheme(theme);
    patch({ theme });
  },
  setLanguage: async (choice: LanguageChoice) => {
    try {
      await applyLanguage(choice);
    } catch (error) {
      console.warn("language", error);
      patch({ notice: "languageUnavailable" }); // offline and never loaded: the language stays
      return;
    }
    storeLanguageChoice(choice);
    patch({ language: choice }); // renders everything again in the new language
    void updateMailLanguage();
  },
  setShowTimer: (show: boolean) => {
    storeShowTimer(show);
    patch({ showTimer: show });
  },
  setFeedback: (on: boolean) => {
    storeFeedback(on);
    patch({ feedback: on });
    if (on) {
      unlockAudio(); // this tap is a user gesture
      giveFeedback("move"); // what it sounds and feels like
    }
  },
};

const homeActions = {
  openType: (id: string) => patch({ typeSheet: id }),
  closeType: () => patch({ typeSheet: null }),
  openBuild: () => patch({ buildSheet: true }),
  search: searchGallery,
};

/** Search from the home page or the navigation (M37): the gallery with the search, puzzles view, no other filters. */
function searchGallery(value: string) {
  location.hash = formatRoute({ name: "gallery", filter: { ...DEFAULT_FILTER, q: normalizeSearch(value) } });
}

const navActions = {
  openBuild: () => patch({ buildSheet: true }),
  closeBuild: () => patch({ buildSheet: false }),
};

function page(state: AppState) {
  const section = navSection(state.route);
  const content = html`
    ${state.storageNotice ? html`<p class="notice page-notice" role="alert">${t(state.storageNotice)}</p>` : nothing}
    ${state.notice ? html`<p class="notice page-notice" role="alert">${t(state.notice)}</p>` : nothing}
    ${view(state)}
  `;
  if (section === "focus") {
    const context = state.shortcuts ? shortcutContext(state) : null;
    const full = presentationOf(state) !== "standard" || state.room !== null;
    return html`<div class="page focus ${full ? "full" : ""}">
      ${content}
      ${context ? shortcutsDialog(context, state.play?.session.type.controls?.undo !== false, () => patch({ shortcuts: false })) : nothing}
    </div>`;
  }
  const account = navAccount(state);
  const wide = state.route.name === "home" || state.route.name === "gallery";
  return html`<div class="with-tabbar">
    ${topNav(section, api !== null, account, navActions.openBuild, searchGallery)}
    <div class="page ${wide ? "wide" : ""}">${content}</div>
    ${tabBar(section, api !== null, navActions.openBuild)}
    ${state.buildSheet ? buildSheet(registry.all(), navActions.closeBuild) : nothing}
  </div>`;
}

function pageTitle(state: AppState): string {
  const { route } = state;
  const part =
    state.play?.title ||
    state.room?.doc.meta.title ||
    (route.name === "roomEdit" ? state.roomEditor?.doc.meta.title : "") ||
    (route.name === "library" ? t("library")
    : route.name === "gallery" ? t("gallery")
    : route.name === "moderation" ? t("moderation")
    : route.name === "imprint" ? t("imprint")
    : route.name === "privacy" ? t("privacy")
    : route.name === "account" ? t("account")
    : route.name === "chain" && state.chain ? state.chain.chain.title
    : route.name === "chainNew" ? t("chainEditorTitle")
    : (route.name === "new" || route.name === "edit") && state.editor ? t(state.editor.type.name)
    : "");
  return part ? `${part} – ${t("appTitle")}` : t("appTitle");
}

// --- Keyboard shortcuts (M33) ---

/** Where shortcuts apply now: playing, building or test play in the editor; null elsewhere. */
/**
 * M41: full screen for a puzzle route with `mode=full`, M42: escape mode with `mode=escape` (the router keeps it off
 * chains); never in test play, and not on a chain's overview.
 */
function presentationOf(state: AppState): Presentation {
  const { route, play, mode } = state;
  if (mode === null || !play || play.origin === "test" || !takesMode(route)) return "standard";
  return route.name === "chain" && route.step === null ? "standard" : mode;
}

function shortcutContext(state: AppState): ShortcutContext | null {
  if (navSection(state.route) !== "focus") return null;
  if (state.route.name === "roomEdit") return state.roomEditor && !state.room ? "room" : null; // M50
  if (state.route.name === "new" || state.route.name === "edit") {
    if (!state.editor) return null;
    return state.play?.origin === "test" ? "test" : "editor";
  }
  return state.play ? "play" : null;
}

function overlayOpen(): boolean {
  if (document.querySelector("dialog[open]")) return true;
  try {
    return document.querySelector("[popover]:popover-open") !== null;
  } catch {
    return false; // browsers without the popover API have no open popovers either
  }
}

function onShortcutKey(e: KeyboardEvent) {
  // Puzzles handle their keys first (moves, Enter on a cell) and prevent the default; text fields keep theirs.
  if (e.defaultPrevented || e.isComposing || keysStayInTarget(e.target as HTMLElement | null)) return;
  // An open dialog, sheet or menu owns the keyboard (and the overview closes with Escape like every sheet).
  if (overlayOpen()) return;
  const state = store.get();
  const context = shortcutContext(state);
  if (!context) return;
  const shortcut = shortcutFor(e, context, isMac());
  if (!shortcut) return;
  const play = state.play;
  const undo = play?.session.type.controls?.undo !== false;
  switch (shortcut.action) {
    case "help":
      patch({ shortcuts: true });
      break;
    case "undo":
    case "redo":
      if (context === "room") roomEditorActions[shortcut.action]();
      else if (context === "editor") editorActions[shortcut.action]();
      else if (undo) playActions[shortcut.action]();
      else return;
      break;
    case "restart":
      // The button restarts at once; a key is easily hit by mistake, and a restart cannot be undone.
      if (!play || play.session.history.length === 1) return;
      e.preventDefault();
      if (confirm(t("restartConfirm"))) playActions.restart();
      return;
    case "mode":
      if (context === "room") roomEditorActions.testPlay(null);
      else if (context === "editor") editorActions.testPlay();
      else editorActions.backToEditor();
      break;
    case "fullscreen":
      if (state.mode === "escape") return; // M42: no way out, and no way in from here
      if (state.mode === "full") playActions.exitFull();
      else playActions.enterFull();
      break;
    case "leaveFull":
      // A puzzle that cancels a keyboard move with Escape prevents the default, so this runs only otherwise.
      if (presentationOf(state) !== "full") return;
      playActions.exitFull();
      break;
    case "tool": {
      const tools = document.querySelectorAll<HTMLInputElement>('.grid-editor .palette input[name="tool"]');
      const tool = tools[shortcut.index];
      if (!tool) return;
      tool.checked = true;
      break;
    }
  }
  e.preventDefault();
}

/**
 * After switching the full screen (M41): into it, the board takes the keyboard focus; out of it, the button that
 * switches it on again (desktop side panel), or the board when the button is hidden (phone: it is in the menu).
 */
function afterModeFocus(target: "board" | "button") {
  const active = document.activeElement;
  if (active && active !== document.body && document.contains(active)) return; // something kept the focus
  const button = target === "button" ? document.querySelector<HTMLElement>(".play-fullscreen") : null;
  if (button && button.offsetParent !== null) button.focus({ preventScroll: true });
  else focusBoardNow();
}

/** Changes when another puzzle starts playing (the data of a session stays the same across moves and restarts). */
function boardFocusKey(state: AppState): unknown {
  const context = shortcutContext(state);
  return (context === "play" || context === "test") && state.play ? state.play.session.data : null;
}

// Render loop: batch all store updates of one task into a single render.
let renderQueued = false;
function scheduleRender() {
  if (renderQueued) return;
  renderQueued = true;
  queueMicrotask(() => {
    renderQueued = false;
    const state = store.get();
    render(page(state), app!);
    document.title = pageTitle(state);
    focusBoardOnStart(boardFocusKey(state));
    if (focusAfterMode) afterModeFocus(focusAfterMode);
    focusAfterMode = null;
    keepScreenOn(presentationOf(state) !== "standard" || state.room !== null);
  });
}

applyTheme(readTheme());
watchSystemTheme();
watchSystemLanguage(() => {
  applyLanguage("system").then(
    () => {
      store.set((state) => ({ ...state })); // render again in the new language
      void updateMailLanguage();
    },
    (error: unknown) => console.warn("language", error), // offline: keep the current language
  );
});
store.subscribe(scheduleRender);
// Save pending edits before the page is hidden (tab switch, app switch, closing).
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    flushSave();
    flushResume();
  }
  else requestSync();
  onVisibility();
});
document.addEventListener("keydown", onShortcutKey);
// M39: audio may only start in a user gesture (iOS: not on pointerdown, where some boards make their move).
for (const name of ["pointerup", "keydown"] as const) {
  document.addEventListener(name, () => store.get().feedback && unlockAudio(), { capture: true, passive: true });
}
// After the audio unlock: a key pressed while nothing has the focus goes to the board.
document.addEventListener("keydown", (e) => forwardKeyToBoard(e, boardFocusKey(store.get()) !== null && !overlayOpen()), { capture: true });
window.addEventListener("online", () => {
  void flushScoreQueue();
  requestSync();
});
if (auth) {
  auth.subscribe(onSession);
  const user = store.get().account.user;
  if (user) void loadProfile(user.id);
  void updateMailLanguage();
  void flushScoreQueue();
  requestSync();
  handleAuthCallback();
  // Another tab signed in or out.
  window.addEventListener("storage", (e) => {
    if (e.key === SESSION_KEY || e.key === null) auth.reload();
  });
}
// M41: leaving the browser's full screen (Escape, back gesture) leaves the app's full screen as well.
watchBrowserFullscreen(
  () => {
    if (presentationOf(store.get()) === "full") playActions.exitFull();
  },
  scheduleRender, // the button "hide browser bars" comes and goes
);
startRouter(enterAddress);
// Offline support only in production builds; in development it would serve stale files.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch((error: unknown) => console.warn("service worker", error));
}
void loadProgress();
void loadSavedThemes();
void loadSharedKeys();
scheduleRender();
