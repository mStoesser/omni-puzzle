import { html, nothing } from "lit-html";
import type { SVGTemplateResult } from "lit-html";
import { t } from "../../i18n/t.ts";
import { icon } from "../icons.ts";
import { authorLink } from "./ui.ts";

/**
 * A card for an escape room (M44 on the home page, M46 in the gallery): its first picture in 16:9, the title, a line
 * below and how far this device got. `picture`: a built-in drawing, the address of an own picture, or nothing yet.
 */
export type RoomCardModel = {
  href: string;
  title: string;
  picture: SVGTemplateResult | { url: string } | null;
  author?: { name: string | null; id: string }; // M87: links to the author's page
  sub?: string;
  status: "new" | "started" | "won";
};

export function roomCard(room: RoomCardModel) {
  const { picture } = room;
  return html`<div class="room-card">
    ${picture === null
      ? html`<span class="room-card-picture"></span>`
      : "url" in picture
        ? html`<img class="room-card-picture" src=${picture.url} alt="" loading="lazy" />`
        : html`<svg class="room-card-picture" viewBox="0 0 1600 900" aria-hidden="true">${picture}</svg>`}
    <span class="room-card-body">
      <span class="room-card-text">
        <a class="room-card-title card-link" href=${room.href}>${room.title}</a>
        ${room.sub ? html`<span class="room-card-sub">${room.author ? html`${authorLink(room.author.name, room.author.id)} · ` : nothing}${room.sub}</span>` : nothing}
      </span>
      ${room.status === "new"
        ? nothing
        : room.status === "won"
          ? html`<span class="badge badge-solved">${icon("check", 14)}${t("homeRoomWon")}</span>`
          : html`<span class="badge badge-draft">${t("homeRoomStarted")}</span>`}
    </span>
  </div>`;
}
