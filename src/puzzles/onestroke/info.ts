import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const onestrokeInfo: PuzzleTypeInfo = {
  id: "onestroke",
  name: "onestrokeName",
  description: "onestrokeDescription",
  group: "connect",
  // A house in one stroke.
  icon: svg`<path d="M5 21V10l7-7 7 7v11H5l14-11H5l14 11"/>`,
  color: { dark: "#8FC7F0", light: "#2B6A99" },
};
