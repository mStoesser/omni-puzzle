import type { Tutorial } from "../../core/tutorial.ts";
import type { LaserData, LaserMove } from "./logic.ts";

export const tutorial = (): Tutorial<LaserData, LaserMove> => ({
  data: {
    width: 4,
    height: 4,
    cells: [
      { x: 0, y: 0, cell: { kind: "emitter", dir: "E" } },
      { x: 2, y: 0, cell: { kind: "mirror", orientation: "/", rotatable: true } },
      { x: 2, y: 2, cell: { kind: "mirror", orientation: "/", rotatable: true } },
      { x: 3, y: 2, cell: { kind: "target" } },
    ],
  },
  steps: [{ text: "tuLaser1", moves: 1 }, { text: "tuLaser2" }],
});
