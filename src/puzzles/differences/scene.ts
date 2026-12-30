import { svg } from "lit-html";
import type { SVGTemplateResult } from "lit-html";
import type { Shape, Thing } from "./logic.ts";

// The things of a drawn scene, each in a box from -50 to 50. All of them look different upside down (change "turn").

const COLORS = ["#d9483b", "#f2b632", "#3f7fd0", "#4c9f52", "#8d5bb5", "#ee8fb8"] as const;

const SHAPE: Record<Shape, SVGTemplateResult> = {
  sun: svg`<path d="M0-49v98M-49 0h98M-35-35l70 70M35-35l-70 70" stroke="currentColor" stroke-width="7" stroke-linecap="round"></path><circle r="31" fill="currentColor"></circle><circle class="ink" cx="-11" cy="-6" r="4"></circle><circle class="ink" cx="11" cy="-6" r="4"></circle><path class="pen" d="M-13 7q13 14 26 0"></path>`,
  cloud: svg`<path d="M-30 26a20 20 0 0 1-3-40 27 27 0 0 1 50-9A22 22 0 0 1 32 26z" fill="currentColor"></path>`,
  balloon: svg`<path class="pen string" d="M0 18q-9 14 0 30"></path><path d="M0 22l-7 8h14z" fill="currentColor"></path><ellipse cy="-13" rx="28" ry="35" fill="currentColor"></ellipse><path d="M-15-20q2-14 12-18" class="shine"></path>`,
  bird: svg`<path d="M-42-4l24-8a22 20 0 0 1 40-3l20 6-18 6a28 26 0 0 1-46 14z" fill="currentColor"></path><path d="M-6 0q-2-26-24-34 0 26 12 36z" fill="currentColor" class="edge"></path><circle class="ink" cx="13" cy="-11" r="4"></circle><path class="pen string" d="M-4 18v14M8 17v14"></path>`,
  kite: svg`<path d="M0-48l27 32L0 22l-27-38z" fill="currentColor"></path><path class="shine" d="M0-48v70M-27-16h54"></path><path class="pen string" d="M0 22q14 8 2 15t-2 12"></path>`,
  house: svg`<rect x="-34" y="-8" width="68" height="54" fill="currentColor"></rect><path class="ink" d="M-46-6L0-46 46-6z"></path><rect class="ink" x="4" y="14" width="18" height="32"></rect><rect class="light" x="-24" y="8" width="18" height="18"></rect>`,
  tree: svg`<rect class="wood" x="-7" y="12" width="14" height="36"></rect><path d="M0-49l34 38H20l20 32h-80l20-32h-14z" fill="currentColor"></path>`,
  flower: svg`<path class="stem" d="M0 0v48M0 34q-4-16-20-15 2 16 20 15"></path>${[0, 72, 144, 216, 288].map((a) => svg`<ellipse cy="-20" rx="11" ry="15" fill="currentColor" transform="translate(0 -14) rotate(${a})"></ellipse>`)}<circle class="light" cy="-14" r="10"></circle>`,
  car: svg`<path d="M-48 20v-20q0-6 8-8l12-4 12-18h28l16 18 14 4q6 2 6 8v20z" fill="currentColor"></path><path class="light" d="M-16-12l8-12h8v12zM6-12v-12h8l10 12z"></path><circle class="ink" cx="-25" cy="21" r="12"></circle><circle class="ink" cx="26" cy="21" r="12"></circle>`,
  mushroom: svg`<path class="light" d="M-12 0h24l4 44q-16 8-32 0z"></path><path d="M-44 6q0-48 44-48t44 48q-44 14-88 0z" fill="currentColor"></path><circle class="light" cx="-20" cy="-14" r="7"></circle><circle class="light" cx="8" cy="-26" r="6"></circle><circle class="light" cx="24" cy="-6" r="7"></circle>`,
  snail: svg`<path class="light" d="M-46 36q0-10 14-10h50l6-34q2-10 12-8 12 2 10 16l-8 28q-2 8-12 8z"></path><path class="pen" d="M32-14l-4-18M40-13l6-16"></path><circle cx="-10" cy="4" r="28" fill="currentColor"></circle><path class="pen" d="M-10 4q8-10 12 2t-14 14-18-18 24-16"></path>`,
};

export const SCENE_STYLE = svg`<style>
  .df-thing .ink { fill: #2c2a33; }
  .df-thing .light { fill: #fbf1d9; }
  .df-thing .wood { fill: #7d5a3c; }
  .df-thing .pen, .df-thing .shine, .df-thing .stem { fill: none; stroke: #2c2a33; stroke-width: 4; stroke-linecap: round; }
  .df-thing .shine { stroke: #ffffff; opacity: 0.6; }
  .df-thing .stem { stroke: #3c7a41; stroke-width: 5; }
  .df-thing .string { stroke: #8f8c99; }
  .df-thing .edge { stroke: #2c2a33; stroke-width: 2; }
</style>`;

/** The things of the left or the right picture. */
export function sceneView(scene: readonly Thing[], side: "left" | "right"): SVGTemplateResult[] {
  return scene.flatMap(({ shape, x, y, size, color, change }) => {
    if (change === (side === "left" ? "new" : "gone")) return [];
    const other = side === "right" ? change : undefined;
    const tint = COLORS[(color + (other === "color" ? 2 : 0)) % COLORS.length];
    const k = (size / 100) * (other === "size" ? 0.65 : 1);
    return [svg`<g class="df-thing" color=${tint} transform="translate(${x} ${y}) scale(${k} ${other === "turn" ? -k : k})">${SHAPE[shape]}</g>`];
  });
}
