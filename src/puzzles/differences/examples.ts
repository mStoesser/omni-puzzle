import type { ExampleTitle, PuzzleDocument } from "../../core/types.ts";
import type { DifferencesData } from "./logic.ts";

// Drawn scenes, generated with edit.ts (randomScene); photos cannot be part of a document.

function example(id: string, title: ExampleTitle, data: DifferencesData) {
  const doc: PuzzleDocument<DifferencesData> = {
    format: 1,
    type: "differences",
    typeVersion: 1,
    meta: { title: title.de, createdAt: "2026-12-30T00:00:00.000Z", verified: true },
    data,
  };
  return { id, doc, title };
}

export const differencesExamples = [
  example("differences-1", { de: "Bunter Garten", en: "Colorful Garden" }, {
    format: "landscape",
    scene: [
      { shape: "cloud", x: 385, y: 125, size: 174, color: 3 },
      { shape: "bird", x: 606, y: 105, size: 179, color: 5 },
      { shape: "sun", x: 858, y: 119, size: 208, color: 3, change: "size" },
      { shape: "house", x: 99, y: 355, size: 171, color: 0, change: "new" },
      { shape: "snail", x: 369, y: 401, size: 176, color: 5, change: "turn" },
      { shape: "mushroom", x: 656, y: 380, size: 179, color: 3 },
      { shape: "mushroom", x: 135, y: 651, size: 193, color: 0 },
      { shape: "car", x: 369, y: 627, size: 222, color: 1, change: "turn" },
      { shape: "tree", x: 618, y: 638, size: 214, color: 5 },
      { shape: "mushroom", x: 887, y: 639, size: 216, color: 0 },
    ],
  }),
  example("differences-2", { de: "Windiger Tag", en: "Windy Day" }, {
    format: "square",
    scene: [
      { shape: "bird", x: 286, y: 71, size: 142, color: 0, change: "new" },
      { shape: "cloud", x: 498, y: 97, size: 151, color: 5 },
      { shape: "sun", x: 684, y: 111, size: 150, color: 1 },
      { shape: "sun", x: 889, y: 99, size: 137, color: 1, change: "size" },
      { shape: "kite", x: 118, y: 310, size: 146, color: 5 },
      { shape: "bird", x: 319, y: 282, size: 150, color: 1 },
      { shape: "kite", x: 502, y: 307, size: 174, color: 2 },
      { shape: "cloud", x: 901, y: 290, size: 172, color: 2 },
      { shape: "car", x: 105, y: 509, size: 158, color: 5 },
      { shape: "flower", x: 308, y: 512, size: 162, color: 0 },
      { shape: "snail", x: 496, y: 506, size: 168, color: 1 },
      { shape: "tree", x: 704, y: 487, size: 173, color: 5, change: "turn" },
      { shape: "tree", x: 887, y: 505, size: 143, color: 2 },
      { shape: "car", x: 122, y: 692, size: 136, color: 0 },
      { shape: "tree", x: 304, y: 721, size: 156, color: 2 },
      { shape: "tree", x: 519, y: 685, size: 151, color: 1, change: "new" },
      { shape: "tree", x: 707, y: 707, size: 183, color: 1, change: "gone" },
      { shape: "mushroom", x: 909, y: 693, size: 171, color: 5 },
      { shape: "flower", x: 109, y: 897, size: 182, color: 1, change: "size" },
      { shape: "house", x: 281, y: 880, size: 141, color: 3, change: "turn" },
      { shape: "car", x: 709, y: 885, size: 167, color: 2 },
      { shape: "car", x: 893, y: 907, size: 150, color: 1 },
    ],
  }),
  example("differences-3", { de: "Suchwiese", en: "Busy Meadow" }, {
    format: "landscape",
    scene: [
      { shape: "cloud", x: 243, y: 73, size: 128, color: 4 },
      { shape: "balloon", x: 425, y: 75, size: 131, color: 3 },
      { shape: "balloon", x: 570, y: 58, size: 103, color: 3 },
      { shape: "cloud", x: 745, y: 68, size: 133, color: 0 },
      { shape: "bird", x: 86, y: 230, size: 133, color: 5, change: "new" },
      { shape: "balloon", x: 234, y: 234, size: 131, color: 4 },
      { shape: "cloud", x: 415, y: 223, size: 134, color: 3, change: "new" },
      { shape: "bird", x: 578, y: 215, size: 129, color: 3 },
      { shape: "balloon", x: 759, y: 205, size: 108, color: 1 },
      { shape: "cloud", x: 909, y: 227, size: 106, color: 1 },
      { shape: "mushroom", x: 60, y: 375, size: 106, color: 2 },
      { shape: "car", x: 431, y: 380, size: 103, color: 0, change: "new" },
      { shape: "snail", x: 575, y: 383, size: 129, color: 2, change: "turn" },
      { shape: "snail", x: 768, y: 366, size: 124, color: 5 },
      { shape: "snail", x: 921, y: 378, size: 137, color: 2, change: "color" },
      { shape: "car", x: 106, y: 514, size: 119, color: 1 },
      { shape: "snail", x: 264, y: 534, size: 117, color: 5 },
      { shape: "tree", x: 437, y: 518, size: 120, color: 1 },
      { shape: "mushroom", x: 614, y: 541, size: 105, color: 0, change: "color" },
      { shape: "flower", x: 905, y: 524, size: 136, color: 4, change: "turn" },
      { shape: "snail", x: 232, y: 665, size: 125, color: 4, change: "new" },
      { shape: "car", x: 426, y: 684, size: 128, color: 5, change: "size" },
      { shape: "flower", x: 573, y: 661, size: 113, color: 0 },
      { shape: "flower", x: 748, y: 676, size: 115, color: 3 },
      { shape: "mushroom", x: 920, y: 676, size: 125, color: 0, change: "gone" },
    ],
  }),
];
