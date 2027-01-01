import type { SVGTemplateResult, TemplateResult } from "lit-html";
import type { MessageKey } from "../i18n/t.ts";
import type { IconRole } from "./icon-catalog.ts";
import type { Level } from "./difficulty.ts";
import type { PuzzleGroup } from "./puzzle-groups.ts";
import type { Tutorial } from "./tutorial.ts";
import type { FixedColor, PuzzleTheme, ThemeRole } from "./puzzle-theme.ts";

/** Language of a puzzle's texts (M28); also what the gallery filters by. */
export type PuzzleLang = "de" | "en";
export const PUZZLE_LANGS: readonly PuzzleLang[] = ["de", "en"];

export function isPuzzleLang(value: unknown): value is PuzzleLang {
  return value === "de" || value === "en";
}

/** Title of an example puzzle in every language (M28). */
export type ExampleTitle = Record<PuzzleLang, string>;

export type PuzzleMeta = {
  title: string;
  author?: string;
  description?: string;
  createdAt: string; // ISO date
  verified?: boolean; // solved by its creator
  minMoves?: number; // determined by the solver
  lang?: PuzzleLang; // M28; optional, so older app versions (which drop unknown fields) still read the document
  /** M29: colors of the board, chosen by the author; without it the type's default colors (light/dark). */
  theme?: PuzzleTheme;
  /** M42: shown when solved in escape mode (a code, a text or an https link); trimmed, never empty. Not secret. */
  result?: string;
};

/** Envelope shared by all puzzle types. */
export type PuzzleDocument<D = unknown> = {
  format: 1;
  type: string;
  typeVersion: number;
  meta: PuzzleMeta;
  data: D;
};

export type SolveLimits = { maxNodes: number };

export type SolveResult<M> =
  | { status: "solved"; moves: M[] }
  | { status: "unsolvable" }
  | { status: "aborted" }; // search limit reached

/**
 * Where the pictures of a puzzle come from: IndexedDB for own puzzles, Supabase Storage for published ones.
 * `url` returns "loading" while a local image is read, null if the image is not available (e.g. a share link).
 */
export type ImageSource = { url(key: string): string | "loading" | null };

export type PlayContext<D, S, M> = {
  data: D;
  state: S;
  /** The core applies the move, records history (undo/redo) and checks isSolved. */
  dispatch(move: M): void;
  images: ImageSource;
  /** The puzzle's theme (M29); undefined = default colors. Only passed to types with `themeRoles`. */
  theme?: PuzzleTheme;
};

export type EditorContext<D> = {
  data: D;
  /**
   * The core records the editor's undo history. Changes with the same `group` (one paint stroke,
   * see GridEditorOptions.onPaint) become a single undo step.
   */
  update(next: D, group?: number): void;
  /** Local images plus `add`: scales, encodes and stores a picture, resolves to its key or rejects with a reason. */
  images: ImageSource & { add(file: Blob): Promise<string> };
  /** The theme chosen in the editor (M29), see PlayContext.theme. */
  theme?: PuzzleTheme;
};

/**
 * The DOM-free part of a puzzle type (its `rules.ts`). The publish function on the server uses only this,
 * so it must not import lit-html, the DOM or UI texts.
 */
export type PuzzleRules<D, S, M> = {
  id: string;
  version: number; // current typeVersion

  createDefault(): D;
  /**
   * Throws on invalid data. Data from links is untrusted. Returns only what is needed to play: editor-only
   * fields that parseDraft keeps are dropped here, so they never leave the device (see shareableDocument).
   */
  validate(data: unknown): D;
  migrate?(data: unknown, fromVersion: number): unknown;
  /**
   * The oldest typeVersion that can represent this (validated) data. loadDocument stamps the document with it, so a
   * version bump that leaves old data unchanged keeps its progressKey (and content_key in the gallery), and share links
   * of such puzzles still open in older app versions. Without it, documents get the current `version`.
   */
  minVersion?(data: D): number;
  /**
   * Like validate, but only checks the structure, so unfinished editor drafts can be loaded.
   * May keep editor-only fields (e.g. a nonogram's picture behind its clues). Throws on malformed data.
   * Without it, drafts must pass validate.
   */
  parseDraft?(data: unknown): D;
  initState(data: D): S;
  /** Returns null for an invalid move. Must not mutate `state`. */
  applyMove(data: D, state: S, move: M): S | null;
  isSolved(data: D, state: S): boolean;

  /**
   * The shortest solution. `from` (M53): from this state of a running attempt instead of the start, for hints; the
   * moves then continue that attempt.
   */
  solve?(data: D, limits: SolveLimits, from?: S): SolveResult<M>;
  /**
   * Difficulty from the solver's minimal move count: up to `easy` moves is easy, up to `medium` medium,
   * more is hard. Only for types with a solver; others get their difficulty from player ratings.
   */
  levels?: { easy: number; medium: number };
  /**
   * M62: difficulty judged from the (validated) data, for types whose number of moves says nothing (Sudoku: always the
   * empty cells). `solve` then only gives hints and the solution; its length is no minimal move count (see minMovesOf).
   */
  measure?(data: D): Level;
  /**
   * How the leaderboard of a published puzzle ranks solutions (M25): fewest moves (ties broken by time) or fastest
   * time. Without it, the type has no leaderboard (e.g. a quiz). The submit-score function replays the moves with
   * applyMove, so the moves must be plain JSON.
   */
  ranking?: "moves" | "time";
  /**
   * M63: texts a player reads by solving the puzzle (e.g. a deciphered message). In an escape room a lock's code may be
   * in them, see hiddenCodes in rooms/check.ts.
   */
  texts?(data: D): string[];
  /** Keys of the images the data references (see core/images.ts). Without it, the type has no images. */
  imageKeys?(data: D): string[];
  /**
   * The theme roles the renderer uses (M29, see core/puzzle-theme.ts), so the contrast check knows which pairs matter.
   * Without it, the type cannot be themed and loadDocument drops meta.theme.
   */
  themeRoles?: readonly ThemeRole[];
  /** Colors that belong to the rules and are drawn on the board whatever the theme (e.g. laser colors). */
  themeFixed?: readonly FixedColor[];
  /** Parts that can show an icon from the catalog (M31), only where the shape is no game information. */
  iconRoles?: readonly IconRole[];
};

/** What lists, badges and filters show of a type (its `info.ts`). In the main bundle; the rest is loaded on demand (M86). */
export type PuzzleTypeInfo = {
  id: string;
  name: MessageKey;
  description: MessageKey; // one sentence for the home page
  group: PuzzleGroup; // where the type is listed (M84)
  /** Line symbol: paths for a 24×24 viewBox, drawn with stroke 2 and round ends in currentColor. */
  icon: SVGTemplateResult;
  /**
   * Type color for accents (icon tile, badge, progress bar), per theme. Pick a free hue with similar
   * brightness and saturation; yellow is the brand, green and red are status colors.
   */
  color: { dark: string; light: string };
};

/** Plugin interface every puzzle type implements: its rules plus texts and UI. D = data, S = play state, M = move. */
export type PuzzleType<D, S, M> = PuzzleRules<D, S, M> & PuzzleTypeInfo & {
  /** Which core play controls make sense for this type (default: all). E.g. a quiz has no undo and no move count. */
  controls?: { undo?: boolean; moves?: boolean };
  /** Localized, user-facing problems for live validation in the editor. Empty = playable. */
  problems?(data: D): string[];
  /**
   * What the theme roles are called in this type (M30), e.g. piece = "Boxes", for the theme editor and its contrast
   * warnings; "fixed" names the colors of the rules (themeFixed). Every role in themeRoles needs a name.
   */
  themeParts?: Partial<Record<ThemeRole | "fixed", MessageKey>>;

  /**
   * M85: how the type is played, on a tiny puzzle with two or three steps (core/tutorial.ts). `lang` for puzzles made of
   * words; the others ignore it.
   */
  tutorial(lang: PuzzleLang): Tutorial<D, M>;

  renderPlay(ctx: PlayContext<D, S, M>): TemplateResult;
  renderEditor(ctx: EditorContext<D>): TemplateResult;
  /**
   * Preview for cards (M32): the starting position as a static <svg> that fills its box (viewBox, no fixed size),
   * without controls or texts (the card has them), aria-hidden. Without it, the card shows the type symbol (quiz).
   * Every type with themeRoles has one; supabase/migrations/0014_preview.sql sends data only for those.
   */
  renderPreview?(data: D, theme: PuzzleTheme | undefined): TemplateResult;
};

/** A puzzle type of unknown concrete types, as stored in the registry. */
export type AnyPuzzleType = PuzzleType<unknown, unknown, unknown>;
export type AnyPuzzleRules = PuzzleRules<unknown, unknown, unknown>;

/**
 * A built-in puzzle. `title`: its title in every language (puzzles without text); `lang`: the one language
 * of a puzzle written in it (the quiz), whose document then carries its own title.
 */
export type Example = { id: string; doc: PuzzleDocument; title?: ExampleTitle; lang?: PuzzleLang };
