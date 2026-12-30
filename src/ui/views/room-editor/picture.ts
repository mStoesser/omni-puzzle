// Escape room editor (M50): a scene or view picture (built in, built from parts or own) as SVG or <img>.

import { html } from "lit-html";
import type { ImageSource } from "../../../core/types.ts";
import type { ImageRef } from "../../../rooms/logic.ts";
import { drawnPicture, ROOM_VIEWBOX } from "../../room-images.ts";

export function picture(ref: ImageRef, images: ImageSource, extraClass = "") {
  if (!("key" in ref)) return html`<svg class="room-picture ${extraClass}" viewBox=${ROOM_VIEWBOX} preserveAspectRatio="xMidYMid slice" aria-hidden="true">${drawnPicture(ref, { ghosts: true })}</svg>`;
  const url = images.url(ref.key);
  return url && url !== "loading" ? html`<img class="room-picture ${extraClass}" src=${url} alt="" />` : html`<span class="room-picture room-picture-missing ${extraClass}"></span>`;
}
