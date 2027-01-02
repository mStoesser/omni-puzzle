// The app's state: what the store holds and the types its modules share. Types only.

import type { Daily } from "../core/daily.ts";
import type { EditorSession } from "../core/editor-session.ts";
import type { GalleryCursor, GalleryItem } from "../core/gallery.ts";
import type { CardPreview } from "../core/preview.ts";
import type { PuzzleTheme } from "../core/puzzle-theme.ts";
import type { Resume } from "../core/resume.ts";
import type { Mode, Route } from "../core/router.ts";
import type { Solution } from "../core/solution.ts";
import type { PuzzleGroup } from "../core/puzzle-groups.ts";
import type { TutorialRun } from "../core/tutorial.ts";
import type { TypePrefs } from "../core/type-prefs.ts";
import type { SavedTheme } from "../core/saved-themes.ts";
import type { ProgressRecord } from "../core/storage.ts";
import type { AnyPuzzleType, PuzzleLang } from "../core/types.ts";
import type { MessageKey } from "../i18n/t.ts";
import type { GroupEvent, RoundPlayer } from "../rooms/group.ts";
import type { EscapeRoomData, EscapeRoomDocument, Shared } from "../rooms/logic.ts";
import type { PublishedRoom } from "../rooms/published.ts";
import type { RoundSession } from "../rooms/round-api.ts";
import type { RoomSave } from "../rooms/save.ts";
import type { Selection, StageMode } from "../rooms/selection.ts";
import type { PublishDialogModel } from "../ui/components/publish-dialog.ts";
import type { ReportDialogModel } from "../ui/components/report-dialog.ts";
import type { ShareDialogModel } from "../ui/components/share-dialog.ts";
import type { LanguageChoice } from "../ui/language.ts";
import type { ThemeChoice } from "../ui/theme.ts";
import type { AccountViewModel } from "../ui/views/account.ts";
import type { AuthorViewModel } from "../ui/views/author.ts";
import type { ChainEditorModel } from "../ui/views/chain-editor.ts";
import type { ChainViewModel } from "../ui/views/chain.ts";
import type { GalleryViewModel } from "../ui/views/gallery.ts";
import type { LibraryItem } from "../ui/views/library.ts";
import type { ModerationViewModel } from "../ui/views/moderation.ts";
import type { PlayViewModel } from "../ui/views/play.ts";
import type { AreaTab, PictureTab } from "../ui/views/room-editor/index.ts";
import type { RoomGroupView, RoomPuzzle, RoomViewModel } from "../ui/views/room.ts";
import type { RoundJoinModel } from "../ui/views/round-join.ts";

export type EditorState = {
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
export type ErrorInfo = { text: MessageKey; action?: { href: string; label: MessageKey }; reload?: boolean };

/** An escape room being played (M44); the view model adds what is computed when rendering. */
export type RoomState = {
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
  /** M58: the switches the picture has shown; those that went on since then fade in once no dialog covers it. */
  seen: readonly string[];
  held: string | null; // M56: the thing in hand (its id)
  heldNote: boolean; // its text is shown; closing it keeps the thing in hand, the note may cover a tap area
  say: string | null; // M56: what was just found, or why a tap area does not work yet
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
export type RoomGroup = {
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
export type RoomSource = { kind: "local" } | { kind: "shared" } | { kind: "published"; room: PublishedRoom; reported: boolean | null };

/** The escape room being edited (M45). */
export type RoomEditorState = {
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

export type AppState = {
  route: Route;
  mode: Mode | null; // M41: how the puzzle of the route is shown, from the link (`?mode=full`)
  pending: boolean; // route content is loading (storage, share link)
  error: ErrorInfo | null; // route content could not be loaded
  notice: MessageKey | null; // e.g. saving failed; cleared when navigating
  // The database is held by another app instance: stays on every page until resolved, since nothing loads or saves.
  storageNotice: "storageBlocked" | "storageOutdated" | null;
  play: PlayViewModel | null; // play route or test play from the editor
  tutorial: TutorialRun | null; // M85: shown in place of `play`
  editor: EditorState | null; // kept while navigating, so undo history survives test play and back/forward
  share: ShareDialogModel | null;
  publish: PublishDialogModel | null;
  library: LibraryItem[] | null; // null = not loaded yet
  progress: ReadonlyMap<string, ProgressRecord>;
  account: AccountViewModel;
  gallery: GalleryState | null; // gallery route
  author: AuthorViewModel | null; // M87: the last author page; kept, so it is still there when coming back
  fromAuthor: string | null; // M87: the author page the player came from ("back" leads there), null = the gallery
  newest: GalleryItem[]; // "new in the gallery" on the home page
  moderation: ModerationViewModel | null; // moderation route
  chain: ChainViewModel | null; // the open chain; kept while playing its steps
  chainEditor: ChainEditorModel | null; // kept while navigating, so the draft survives looking up puzzles
  buildSheet: boolean; // type choice for a new puzzle is open
  buildGroup: PuzzleGroup | null; // M84: the group shown in it; null = all
  homeGroup: PuzzleGroup | null; // M84: the group of types shown on the home page; null = all
  typePrefs: TypePrefs; // M84: favorite and recently played types on this device
  typeSheet: string | null; // home: type whose levels are shown in a sheet
  theme: ThemeChoice;
  language: LanguageChoice; // M28; the language in effect is language() from i18n/t.ts
  daily: Daily | "loading" | "failed"; // the puzzle of the day (M26), loaded on the home page and #/daily
  dailyPreview: { id: string; preview: CardPreview | null } | null; // theme and preview for its card (M32)
  /** M88: the same from the account; null = signed out or not loaded (offline). */
  accountDays: { userId: string; days: readonly string[] } | null;
  wonRooms: number; // M88: escape rooms won, counted when the statistics open
  dailyDays: readonly string[]; // days whose puzzle was solved on this device (streak when signed out)
  savedThemes: readonly SavedTheme[]; // own theme templates on this device (M30)
  solution: Solution | null; // M52: the solver's solution shown in the editor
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
