import { html, nothing } from "lit-html";
import type { ChainItem } from "../../core/chains.ts";
import type { GalleryItem } from "../../core/gallery.ts";
import { averageRating, formatAverage } from "../../core/reactions.ts";
import { previewData } from "../../core/preview.ts";
import type { PreviewSource } from "../../core/preview.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PuzzleTypeInfo } from "../../core/types.ts";
import { t, tn } from "../../i18n/t.ts";
import { typeLoader } from "../../puzzles/index.ts";
import { icon, iconSvg, ICONS } from "../icons.ts";
import { timeAgo } from "../time.ts";
import { authorLink, langBadge, statusBadge, typeBadge, typeVars } from "./ui.ts";

/**
 * Preview of a puzzle (M32): its starting position, drawn by the type's renderPreview. Without preview data (a quiz,
 * a card loaded before M32) or if the data cannot be drawn, a placeholder: a grid with the type symbol; with a
 * theme (M29) the grid takes the board's colors, and two parts show the piece and target colors.
 * `draft`: the source is an editor draft from the library (may have problems).
 */
export function thumb(
  type: PuzzleTypeInfo | undefined,
  size: "list" | "tile",
  theme?: PuzzleTheme | null,
  preview?: { source: PreviewSource | null; draft?: boolean },
) {
  const board = previewBoard(type, theme ?? undefined, preview);
  if (board) return html`<span class="thumb ${size} has-preview" style=${typeVars(type)} aria-hidden="true">${board}</span>`;
  const colors = theme && type ? theme.colors : null; // types without a themed board drop the theme when saving
  const style = colors
    ? `${typeVars(type)};--thumb-board:${colors.board};--thumb-line:${colors.line};--thumb-piece:${colors.piece};--thumb-target:${colors.target}`
    : typeVars(type);
  return html`<span class="thumb ${size} typed ${colors ? "themed" : ""}" style=${style} aria-hidden="true">
    <span class="thumb-icon">${iconSvg(type?.icon ?? ICONS.puzzle, 14)}</span>
    ${colors ? html`<span class="thumb-part piece"></span><span class="thumb-part target"></span>` : nothing}
  </span>`;
}

/** null without a preview, and until the type is loaded (M86): the page renders again then. */
function previewBoard(info: PuzzleTypeInfo | undefined, theme: PuzzleTheme | undefined, preview?: { source: PreviewSource | null; draft?: boolean }) {
  if (!info || !preview?.source) return null;
  const type = typeLoader.want(info.id);
  if (!type?.renderPreview) return null;
  const data = previewData(type, preview.source, { draft: preview.draft });
  if (data === null) return null;
  try {
    return type.renderPreview(data, type.themeRoles ? theme : undefined);
  } catch {
    return null; // e.g. a draft the renderer cannot draw: the placeholder is good enough
  }
}

function likes(item: GalleryItem) {
  return html`<span class="meta-item">${icon("heart", 14)}<span aria-hidden="true">${item.likeCount}</span
    ><span class="visually-hidden">${tn("galleryLikes", item.likeCount)}</span></span>`;
}

/** "by lisa · 2 days ago"; without the author on the author's own page. */
function byLine(item: GalleryItem | ChainItem, withAuthor: boolean) {
  const time = timeAgo(item.publishedAt, Date.now());
  return withAuthor ? html`${authorLink(item.author, item.authorId)}${time ? ` · ${time}` : nothing}` : time;
}

/** A published puzzle as a list row (gallery). The whole card is a link, the author's name one of its own. */
export function galleryCard(item: GalleryItem, type: PuzzleTypeInfo | undefined, solved: boolean, withAuthor = true) {
  const average = averageRating(item.ratingSum, item.ratingCount);
  return html`<div class="puzzle-card">
    ${thumb(type, "list", item.theme, { source: item.preview })}
    <span class="puzzle-card-body">
      <span class="puzzle-card-badges">${typeBadge(type, item.type)}${item.lang ? langBadge(item.lang) : nothing}${solved ? statusBadge("solved") : nothing}</span>
      <a class="puzzle-card-title card-link" href="#/g/${item.id}">${item.title}</a>
      <span class="puzzle-card-sub">${byLine(item, withAuthor)}</span>
      <span class="puzzle-card-meta">
        ${likes(item)}
        <span class="meta-item">${icon("play", 12)}<span aria-hidden="true">${item.playCount}</span
          ><span class="visually-hidden">${tn("galleryPlays", item.playCount)}</span></span>
        ${item.level ? html`<span class="meta-item">${t(`level${item.level}`)}</span>` : nothing}
        ${item.minMoves !== null ? html`<span class="meta-item">${tn("galleryMinMoves", item.minMoves)}</span>` : nothing}
        ${average === null
          ? nothing
          : html`<span class="meta-item"><span aria-hidden="true">Ø ${formatAverage(average)}</span
              ><span class="visually-hidden">${t("galleryRating", { average: formatAverage(average) })}</span></span>`}
      </span>
    </span>
  </div>`;
}

/** A published puzzle as a grid tile (home page). */
export function galleryTile(item: GalleryItem, type: PuzzleTypeInfo | undefined, solved: boolean) {
  return html`<div class="puzzle-tile">
    ${thumb(type, "tile", item.theme, { source: item.preview })}
    <span class="puzzle-tile-body">
      <span class="puzzle-tile-type typed" style=${typeVars(type)}>${type ? t(type.name) : item.type}</span>
      <a class="puzzle-card-title card-link" href="#/g/${item.id}">${item.title}</a>
      <span class="puzzle-card-sub">${authorLink(item.author, item.authorId)}</span>
      <span class="puzzle-card-meta">
        ${likes(item)}
        <span class="meta-item">${tn("galleryPlays", item.playCount)}</span>
        ${solved ? html`<span class="meta-item ok">${icon("check", 14)}${t("solvedMark")}</span>` : nothing}
      </span>
    </span>
  </div>`;
}

/** A chain as a list row (gallery): number of puzzles and how many of them were solved on this device. */
export function chainCard(item: ChainItem, solvedCount: number, withAuthor = true) {
  const total = item.stepKeys.length;
  return html`<div class="puzzle-card">
    <span class="thumb list chain-thumb" aria-hidden="true"><span class="thumb-icon">${icon("chain", 14)}</span></span>
    <span class="puzzle-card-body">
      <span class="puzzle-card-badges">
        <span class="badge badge-chain">${icon("chain", 14)}${tn("chainSteps", total)}</span>
        ${solvedCount > 0 && solvedCount >= total ? statusBadge("solved") : nothing}
      </span>
      <a class="puzzle-card-title card-link" href="#/c/${item.id}">${item.title}</a>
      <span class="puzzle-card-sub">${byLine(item, withAuthor)}</span>
      <span class="puzzle-card-meta">
        <span class="meta-item">${icon("play", 12)}<span aria-hidden="true">${item.playCount}</span
          ><span class="visually-hidden">${tn("galleryPlays", item.playCount)}</span></span>
        ${solvedCount > 0 && solvedCount < total
          ? html`<span class="meta-item">${t("chainProgress", { solved: solvedCount, total })}</span>`
          : nothing}
      </span>
    </span>
  </div>`;
}
