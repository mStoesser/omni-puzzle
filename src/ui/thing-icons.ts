// The symbols of the things to carry in an escape room (M56), drawn like the other line icons (24 × 24).

import { svg } from "lit-html";
import type { SVGTemplateResult } from "lit-html";
import type { THING_ICONS } from "../rooms/logic.ts";
import { iconSvg } from "./icons.ts";

const DRAWINGS: Record<(typeof THING_ICONS)[number], SVGTemplateResult> = {
  key: svg`<circle cx="7.5" cy="15.5" r="4.5"/><path d="m11 12 9-9"/><path d="m16 7 3 3"/><path d="m13.5 9.5 2 2"/>`,
  card: svg`<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/><path d="M6 15h4"/>`,
  note: svg`<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 12h7"/><path d="M9 16h5"/>`,
  crowbar: svg`<path d="M5 21 17 6"/><path d="M17 6c1-2 0-3.5-2-3.5S11.5 4 12 6"/><path d="m3.5 19.5 3 2.5"/>`,
  torch: svg`<path d="M7 3h10v4l-3 4v10h-4V11L7 7z"/><path d="M7 7h10"/><path d="M12 14v2"/>`,
  coin: svg`<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><path d="M12 10v4"/>`,
  gem: svg`<path d="M7 4h10l4 5-9 11L3 9z"/><path d="M3 9h18"/><path d="m12 20-3.5-11L11 4"/><path d="m12 20 3.5-11L13 4"/>`,
  fuse: svg`<rect x="6" y="8" width="12" height="8" rx="1.5"/><path d="M2 12h4"/><path d="M18 12h4"/><path d="M9 12c1-2 2-2 3 0s2 2 3 0"/>`,
  book: svg`<path d="M5 19.5V5a2 2 0 0 1 2-2h12v18H6.5a1.5 1.5 0 0 1 0-4H19"/><path d="M9 7h6"/>`,
  bottle: svg`<path d="M10 2h4"/><path d="M10 2v6l-3 4v8a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-8l-3-4V2"/><path d="M7 14h10"/>`,
};

/** A symbol by its id; unknown ones (from a newer app) become a bag. */
export function thingIcon(id: string, size = 24) {
  const drawing = Object.hasOwn(DRAWINGS, id) ? DRAWINGS[id as keyof typeof DRAWINGS] : svg`<path d="M5 8h14l1 13H4z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>`;
  return iconSvg(drawing, size);
}
