import { html, nothing } from "lit-html";
import { formatRoute } from "../../core/router.ts";
import { DEFAULT_FILTER } from "../../core/gallery.ts";
import type { GalleryItem } from "../../core/gallery.ts";
import { PUZZLE_GROUPS, groupTypes } from "../../core/puzzle-groups.ts";
import type { PuzzleGroup } from "../../core/puzzle-groups.ts";
import { ownTypes } from "../../core/type-prefs.ts";
import type { TypePrefs } from "../../core/type-prefs.ts";
import type { DailyPuzzle } from "../../core/daily.ts";
import type { CardPreview } from "../../core/preview.ts";
import type { Resume } from "../../core/resume.ts";
import type { PuzzleTypeInfo } from "../../core/types.ts";
import { galleryTile, thumb } from "../components/gallery-card.ts";
import { roomCard } from "../components/room-card.ts";
import type { RoomCardModel } from "../components/room-card.ts";
import { searchField } from "../components/search-field.ts";
import { avatar } from "../components/nav.ts";
import type { NavAccount } from "../components/nav.ts";
import { GROUP_NAMES, groupChips } from "../components/type-groups.ts";
import { iconButton, sheet, statusBadge, typeBadge, typeTile, typeVars } from "../components/ui.ts";
import { icon, logo } from "../icons.ts";
import { t, tn } from "../../i18n/t.ts";
import type { ExampleInfo } from "../../puzzles/index.ts";

/**
 * An escape room on the home page (M44): the examples in the app's language. `picture` is the drawing of its first
 * scene (from the escape room chunk, which is loaded on demand), to put into a 1600 × 900 viewBox.
 */
export type HomeRoom = RoomCardModel;

/** The signed-in user's name for the greeting; null = signed out or no backend. */
export type HomeAccount = NavAccount & { username: string | null };

/** The newest published puzzles (empty while loading or on errors); `solved` checks local progress by content key. */
export type HomeGallery = { newest: readonly GalleryItem[]; solved(contentKey: string): boolean };

/** The puzzle of the day (M26); `solved` and `streak` from the server or this device (dailyStatus). */
export type HomeDaily =
  | { status: "loading" }
  | { status: "none" } // nothing to choose from (empty gallery)
  | { status: "ready"; puzzle: DailyPuzzle; solved: boolean; streak: number; preview: CardPreview | null }; // preview: M32

export type HomeViewModel = {
  types: readonly PuzzleTypeInfo[];
  examples: readonly ExampleInfo[];
  solvedExamples: ReadonlySet<string>; // ids of solved examples
  account: HomeAccount;
  gallery: HomeGallery | null; // null = no backend
  daily: HomeDaily | null; // null = no backend, or it could not be loaded (offline)
  typeSheet: string | null; // type whose levels are shown in a sheet (phones)
  group: PuzzleGroup | null; // M84: the group of types shown; null = all
  prefs: TypePrefs; // M84
  resume: Resume | null; // M36: the unfinished puzzle last played on this device
  rooms: readonly HomeRoom[]; // M44
};

export type HomeViewActions = {
  openType(id: string): void;
  closeType(): void;
  openBuild(group: PuzzleGroup | null): void;
  selectGroup(group: PuzzleGroup | null): void;
  toggleFavorite(id: string): void;
  search(value: string): void; // M37: opens the gallery with this search
};

export function homeView(model: HomeViewModel, actions: HomeViewActions) {
  const { types, examples, solvedExamples, prefs } = model;
  const solvedCount = examples.filter((e) => solvedExamples.has(e.id)).length;
  const sheetType = types.find((type) => type.id === model.typeSheet);
  return html`
    <header class="home-head mobile-only">
      <span class="brand">${logo(32)}<span>${t("appTitle")}</span></span>
      ${avatar(model.account)}
    </header>
    <div class="home-hello">
      ${model.account.username ? html`<p>${t("homeHello", { name: model.account.username })}</p>` : nothing}
      <h1>${t("homeHeadline")}</h1>
    </div>
    ${model.gallery
      ? searchField({ id: "home-search", label: t("searchLabel"), placeholder: t("searchPlaceholder"), value: "", onSubmit: actions.search, extraClass: "home-search mobile-only" })
      : nothing}

    ${model.resume ? resumeCard(model.resume, types) : nothing}
    <div class="home-top ${model.daily ? "with-daily" : ""}">${model.daily ? dailyCard(model.daily, types) : nothing}${buildCard(actions)}</div>

    ${ownTypesRow(prefs, types, actions)}

    <section aria-labelledby="home-types">
      <div class="section-head">
        <h2 id="home-types">${t("homeTypes")}</h2>
        <span class="section-note">${t("homeSolvedOf", { solved: solvedCount, total: examples.length })}</span>
      </div>
      ${types.length === 0
        ? html`<p>${t("homeNoTypes")}</p>`
        : html`${groupChips(model.group, actions.selectGroup)}
            ${groupTypes(types, model.group).map(
              (entry) => html`<h3 class="type-group-title">${t(GROUP_NAMES[entry.group])}</h3>
                <ul class="type-grid">
                  ${entry.types.map(
                    (type) => html`<li>${typeCard(type, examplesOf(type, examples), solvedExamples, prefs.favorites.includes(type.id), actions)}</li>`,
                  )}
                </ul>`,
            )}`}
    </section>

    ${model.rooms.length > 0 ? roomsSection(model.rooms) : nothing}
    ${model.gallery ? newInGallery(model.gallery, types) : nothing}
    ${siteFooter()}
    ${sheetType ? levelSheet(sheetType, examplesOf(sheetType, examples), solvedExamples, prefs.favorites.includes(sheetType.id), model.gallery !== null, actions) : nothing}
  `;
}

/** Favorite and recently played types (M84); nothing before the first move. */
function ownTypesRow(prefs: TypePrefs, types: readonly PuzzleTypeInfo[], actions: HomeViewActions) {
  const own = ownTypes(prefs, types);
  if (own.length === 0) return nothing;
  return html`<section aria-labelledby="home-own-types">
    <div class="section-head">
      <h2 id="home-own-types">${t("homeOwnTypes")}</h2>
      <span class="section-note">${t("homeOwnTypesNote")}</span>
    </div>
    <ul class="own-types">
      ${own.map(
        ({ type, favorite }) => html`<li>
          <button class="own-type" aria-haspopup="dialog" @click=${() => actions.openType(type.id)}>
            ${typeTile(type, "sm")}<span>${t(type.name)}</span>${favorite ? favoriteMark() : nothing}
          </button>
        </li>`,
      )}
    </ul>
  </section>`;
}

function favoriteMark() {
  return html`<span class="favorite-mark">${icon("star", 16)}<span class="visually-hidden">${t("typeFavorite")}</span></span>`;
}

function favoriteButton(type: PuzzleTypeInfo, favorite: boolean, actions: HomeViewActions) {
  return html`<span class="favorite-toggle">${iconButton({
    label: t("typeFavoriteToggle", { type: t(type.name) }),
    icon: "star",
    pressed: favorite,
    onClick: () => actions.toggleFavorite(type.id),
  })}</span>`;
}

/** Escape rooms (M44): a card with the first scene's picture per room. */
function roomsSection(rooms: readonly HomeRoom[]) {
  return html`<section aria-labelledby="home-rooms">
    <div class="section-head">
      <h2 id="home-rooms">${t("homeRooms")}</h2>
      <span class="section-note">${t("homeRoomsText")}</span>
    </div>
    <ul class="room-grid">
      ${rooms.map((room) => html`<li>${roomCard(room)}</li>`)}
    </ul>
  </section>`;
}

function examplesOf(type: PuzzleTypeInfo, examples: readonly ExampleInfo[]) {
  return examples.filter((e) => e.type === type.id);
}

/** "Weiterspielen" (M36): the puzzle with its starting position, the moves so far. The whole card continues it. */
function resumeCard(resume: Resume, types: readonly PuzzleTypeInfo[]) {
  const type = types.find((x) => x.id === resume.type);
  if (!type) return nothing; // a type this app version does not know
  return html`<a class="resume-card typed" style=${typeVars(type)} href=${resume.route}>
    ${thumb(type, "list", resume.theme, { source: resume })}
    <span class="resume-card-body">
      <span class="resume-card-kicker">${icon("play", 14)}${t("homeResume")}</span>
      <span class="resume-card-title">${resume.title || t("untitled")}</span>
      <span class="resume-card-meta">${typeBadge(type, resume.type, false)}<span>${tn("homeResumeMoves", resume.moves.length)}</span></span>
    </span>
    <span class="resume-card-go" aria-hidden="true">${icon("chevronRight", 20)}</span>
  </a>`;
}

/** The puzzle of the day: type, level, solved, and the streak. The whole card leads to #/daily. */
function dailyCard(daily: HomeDaily, types: readonly PuzzleTypeInfo[]) {
  const head = html`<span class="daily-card-kicker">${icon("calendar", 16)}${t("dailyTitle")}</span>`;
  if (daily.status !== "ready") {
    return html`<section class="daily-card" aria-label=${t("dailyTitle")}>
      ${head}
      <p class="daily-card-text" role=${daily.status === "loading" ? "status" : nothing}>
        ${t(daily.status === "loading" ? "loading" : "dailyNone")}
      </p>
    </section>`;
  }
  const { puzzle, solved, streak, preview } = daily;
  const type = types.find((x) => x.id === puzzle.type);
  return html`<a class="daily-card typed" style=${typeVars(type)} href="#/daily">
    ${head}
    <span class="daily-card-main">
      ${preview?.source ? thumb(type, "list", preview.theme, { source: preview.source }) : typeTile(type)}
      <span class="daily-card-body">
        <span class="daily-card-title">${puzzle.title}</span>
        <span class="daily-card-badges">
          ${typeBadge(type, puzzle.type, false)}${puzzle.level ? html`<span class="badge">${t(`level${puzzle.level}`)}</span>` : nothing}
          ${solved ? statusBadge("solved") : nothing}
        </span>
      </span>
    </span>
    <span class="daily-card-foot">
      <span class="daily-card-streak">${streak > 0 ? html`${icon("flame", 16)}${tn("dailyStreak", streak)}` : t("dailyStreakNone")}</span>
      <span class="daily-card-go">${t(solved ? "dailyAgain" : "dailyPlay")}${icon("chevronRight", 16)}</span>
    </span>
  </a>`;
}

/** "Build your own": banner on phones (opens the type choice), card with the groups of types on desktop. */
function buildCard(actions: HomeViewActions) {
  return html`<section class="build-card" aria-labelledby="home-build">
    <span class="build-card-icon">${icon("pencil", 24)}</span>
    <div class="build-card-text">
      <h2 id="home-build">${t("homeBuildTitle")}</h2>
      <p>${t("homeBuildText")}</p>
    </div>
    <button class="icon-button build-card-go" aria-label=${t("navBuild")} @click=${() => actions.openBuild(null)}>${icon("chevronRight", 20)}</button>
    <ul class="build-card-types">
      ${PUZZLE_GROUPS.map(
        (group) => html`<li><button class="chip" aria-haspopup="dialog" @click=${() => actions.openBuild(group)}>${t(GROUP_NAMES[group])}</button></li>`,
      )}
    </ul>
  </section>`;
}

function progress(own: readonly ExampleInfo[], solved: ReadonlySet<string>) {
  const done = own.filter((e) => solved.has(e.id)).length;
  return html`<span class="type-card-progress">${t("homeTypeSolved", { solved: done, total: own.length })}</span>
    <span class="progress" aria-hidden="true"><span style="width:${own.length ? (100 * done) / own.length : 0}%"></span></span>`;
}

/** Type card: compact tile that opens the level sheet on phones, card with the level list on desktop. */
function typeCard(type: PuzzleTypeInfo, own: readonly ExampleInfo[], solved: ReadonlySet<string>, favorite: boolean, actions: HomeViewActions) {
  return html`<div class="type-card typed" style=${typeVars(type)}>
    <button class="type-card-tile" aria-haspopup="dialog" @click=${() => actions.openType(type.id)}>
      ${typeTile(type)}
      ${favorite ? favoriteMark() : nothing}
      <span class="type-card-name">${t(type.name)}</span>
      ${progress(own, solved)}
    </button>
    <div class="type-card-full">
      <div class="type-card-head">
        ${typeTile(type)}
        <h4>${t(type.name)}</h4>
        ${favoriteButton(type, favorite, actions)}
      </div>
      <p class="type-card-text">${t(type.description)}</p>
      ${levelList(own, solved)}
    </div>
  </div>`;
}

function levelList(own: readonly ExampleInfo[], solved: ReadonlySet<string>) {
  return html`<ul class="level-list">
    ${own.map(
      ({ id, title, minMoves }) => html`<li>
        <a href="#/play/${id}">
          <span class="level-title">${title}</span>
          ${solved.has(id)
            ? html`<span class="level-status ok">${t("solvedMark")}</span>`
            : minMoves === undefined
              ? nothing
              : html`<span class="level-status">${tn("homeLevelMoves", minMoves)}</span>`}
        </a>
      </li>`,
    )}
  </ul>`;
}

function levelSheet(type: PuzzleTypeInfo, own: readonly ExampleInfo[], solved: ReadonlySet<string>, favorite: boolean, withGallery: boolean, actions: HomeViewActions) {
  return sheet(
    "type-sheet-title",
    actions.closeType,
    html`<div class="type-card-head typed" style=${typeVars(type)}>
        ${typeTile(type)}
        <div>
          <h2 id="type-sheet-title" class="sheet-title">${t(type.name)}</h2>
          <p>${t(type.description)}</p>
        </div>
        ${favoriteButton(type, favorite, actions)}
      </div>
      ${levelList(own, solved)}
      <div class="sheet-actions">
        <a class="button secondary" href="#/new/${type.id}">${icon("pencil", 18)}${t("build")}</a>
        ${withGallery
          ? html`<a class="button secondary" href=${formatRoute({ name: "gallery", filter: { ...DEFAULT_FILTER, type: type.id } })}>
              ${t("typeGallery")}
            </a>`
          : nothing}
      </div>`,
  );
}

function newInGallery(gallery: HomeGallery, types: readonly PuzzleTypeInfo[]) {
  return html`
    <section aria-labelledby="home-gallery">
      <div class="section-head">
        <h2 id="home-gallery">${t("homeNewInGallery")}</h2>
        <a href="#/gallery">${t("homeGalleryAll")}</a>
      </div>
      ${gallery.newest.length === 0
        ? nothing
        : html`<ul class="tile-scroller">
            ${gallery.newest.map(
              (item) => html`<li>${galleryTile(item, types.find((type) => type.id === item.type), gallery.solved(item.contentKey))}</li>`,
            )}
          </ul>`}
    </section>
  `;
}

export function siteFooter() {
  return html`<footer class="site-footer">
    <a href="#/impressum">${t("imprint")}</a>
    <a href="#/datenschutz">${t("privacy")}</a>
  </footer>`;
}
