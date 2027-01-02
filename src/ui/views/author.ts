import { html, nothing } from "lit-html";
import type { AuthorList } from "../../core/authors.ts";
import type { ChainItem } from "../../core/chains.ts";
import type { GalleryItem } from "../../core/gallery.ts";
import { t, tn } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import type { TypeInfos } from "../../puzzles/index.ts";
import type { RoomItem } from "../../rooms/published.ts";
import { chainCard, galleryCard } from "../components/gallery-card.ts";
import { roomCard } from "../components/room-card.ts";
import type { RoomCardModel } from "../components/room-card.ts";
import { iconButton } from "../components/ui.ts";

export type AuthorKind = "puzzles" | "chains" | "rooms";

/** Everything an author published (M87), newest first. */
export type AuthorViewModel = {
  id: string;
  name: string;
  puzzles: AuthorList<GalleryItem>;
  chains: AuthorList<ChainItem>;
  rooms: AuthorList<RoomItem>;
  busy: AuthorKind | null; // loading more of these
  error: { kind: AuthorKind; text: MessageKey } | null;
  announcement: string; // live region text after loading more
};

export type AuthorActions = { loadMore(kind: AuthorKind): void; share(): void };

const COUNT: Record<AuthorKind, { count: MessageKey; more: MessageKey; title: MessageKey }> = {
  puzzles: { count: "galleryCount", more: "galleryCountMore", title: "galleryViewPuzzles" },
  chains: { count: "galleryChainCount", more: "galleryChainCountMore", title: "galleryViewChains" },
  rooms: { count: "galleryRoomCount", more: "galleryRoomCountMore", title: "galleryViewRooms" },
};

/** `own`: the signed-in user's own page. `roomCards`: the rooms as cards, see galleryView. */
export function authorView(
  model: AuthorViewModel,
  own: boolean,
  backHref: string,
  types: TypeInfos,
  solved: (contentKey: string) => boolean,
  roomCards: readonly RoomCardModel[],
  actions: AuthorActions,
) {
  const kinds = (Object.keys(COUNT) as AuthorKind[]).filter((kind) => model[kind].items.length > 0);
  const count = (kind: AuthorKind) => tn(model[kind].next ? COUNT[kind].more : COUNT[kind].count, model[kind].items.length);
  const cards: Record<AuthorKind, () => unknown> = {
    puzzles: () => html`<ul class="card-list">
      ${model.puzzles.items.map((item) => html`<li>${galleryCard(item, types.get(item.type), solved(item.contentKey), false)}</li>`)}
    </ul>`,
    chains: () => html`<ul class="card-list">
      ${model.chains.items.map((item) => html`<li>${chainCard(item, item.stepKeys.filter(solved).length, false)}</li>`)}
    </ul>`,
    rooms: () => html`<ul class="room-grid">
      ${roomCards.map((card) => html`<li>${roomCard({ ...card, author: undefined })}</li>`)}
    </ul>`,
  };
  return html`
    <header class="back-head author-head">
      ${iconButton({ label: t("back"), icon: "chevronLeft", href: backHref })}
      <span class="profile-avatar" aria-hidden="true">${model.name.slice(0, 1).toUpperCase()}</span>
      <div>
        <h1>${model.name}</h1>
        ${kinds.length > 0 ? html`<p class="hint">${kinds.map(count).join(" · ")}</p>` : nothing}
      </div>
      ${iconButton({ label: t("authorShare"), icon: "share", onClick: actions.share })}
    </header>
    ${own ? html`<p class="hint">${t("authorOwnHint")} <a href="#/account">${t("authorOwnManage")}</a></p>` : nothing}
    ${kinds.length === 0 ? html`<p class="empty">${t(own ? "authorEmptyOwn" : "authorEmpty")}</p>` : nothing}
    ${kinds.map(
      (kind) => html`<section class="author-section" aria-labelledby="author-${kind}">
        <h2 id="author-${kind}">${t(COUNT[kind].title)}</h2>
        ${cards[kind]()}
        ${model.error?.kind === kind ? html`<p class="notice" role="alert">${t(model.error.text)}</p>` : nothing}
        ${model[kind].next
          ? html`<button class="secondary block gallery-more" ?disabled=${model.busy !== null} @click=${() => actions.loadMore(kind)}>
              ${model.busy === kind ? t("galleryLoadingMore") : t("galleryMore")}
            </button>`
          : nothing}
      </section>`,
    )}
    <p class="visually-hidden" aria-live="polite">${model.announcement}</p>
  `;
}
