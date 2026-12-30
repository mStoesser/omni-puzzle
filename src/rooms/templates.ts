// Escape rooms (M59): furnished pictures to start from in the room kit. The first four rebuild the drawn pictures from
// parts, with things at about the same places, so tap areas still fit when a drawn picture becomes a built one.
// Pure and DOM-free. Rooms store a copy, so templates may change at any time.

import { DEFAULT_COLORS } from "./compose.ts";
import type { CeilingPart, ColorId, Composition, FloorPart, ItemPart, PlacedItem, SidePart, WallPart } from "./compose.ts";
import type { BuiltinImage } from "./logic.ts";

export type RoomTemplateId = BuiltinImage | "library" | "vault" | "salon" | "attic";

/** An item by part and position; its color only if it differs from the usual one. */
const item = (part: ItemPart, x: number, color: ColorId = DEFAULT_COLORS.item[part], flip = false): PlacedItem => ({ part, x, color, ...(flip ? { flip: true as const } : {}) });
const wall = (part: WallPart, color: ColorId) => ({ part, color });
const floor = (part: FloorPart, color: ColorId) => ({ part, color });
const ceiling = (part: CeilingPart, color: ColorId) => ({ part, color });
const side = (part: SidePart, color: ColorId) => ({ part, color });

export const ROOM_TEMPLATES: readonly { id: RoomTemplateId; composition: Composition }[] = [
  {
    id: "study",
    composition: {
      wall: wall("plaster", "slate"),
      floor: floor("boards", "wood"),
      ceiling: ceiling("plain", "cream"),
      items: [item("rug", 50), item("lamp", 49), item("bookshelf", 66), item("painting", 45), item("desk", 23), item("safe", 82), item("door", 93)],
    },
  },
  {
    id: "hall",
    composition: {
      wall: wall("plaster", "sand"),
      floor: floor("checker", "cream"),
      ceiling: ceiling("plain", "white"),
      items: [item("door", 7, "walnut"), item("painting", 34), item("painting", 66, "walnut"), item("clock", 20), item("chest", 48), item("door", 82, "green"), item("plant", 95)],
    },
  },
  {
    id: "cellar",
    composition: {
      wall: wall("bricks", "stone"),
      floor: floor("flagstones", "stone"),
      ceiling: ceiling("beams", "walnut"),
      items: [item("lamp", 50, "black"), item("door", 14, "walnut"), item("bookshelf", 40, "walnut"), item("showcase", 57, "walnut"), item("barrel", 77), item("chest", 92, "walnut")],
    },
  },
  {
    id: "lab",
    composition: {
      wall: wall("tiles", "white"),
      floor: floor("flagstones", "slate"),
      ceiling: ceiling("plain", "white"),
      items: [item("lamp", 50, "white"), item("window", 23, "slate"), item("desk", 25, "slate"), item("safe", 52, "stone"), item("showcase", 74, "white"), item("door", 91, "white")],
    },
  },
  {
    id: "library",
    composition: {
      wall: wall("panels", "green"),
      floor: floor("boards", "walnut"),
      ceiling: ceiling("beams", "walnut"),
      items: [item("rug", 50, "green"), item("bookshelf", 10), item("bookshelf", 29), item("clock", 43), item("window", 58, "cream"), item("plant", 58), item("bookshelf", 74), item("door", 92, "walnut")],
    },
  },
  {
    id: "vault",
    composition: {
      wall: wall("bricks", "sand"),
      floor: floor("flagstones", "sand"),
      ceiling: ceiling("plain", "stone"),
      left: side("plain", "sand"),
      right: side("plain", "sand"),
      items: [item("lamp", 50), item("safe", 24), item("door", 50, "gold"), item("showcase", 74, "gold"), item("chest", 35), item("chest", 63, "red")],
    },
  },
  {
    id: "salon",
    composition: {
      wall: wall("panels", "red"),
      floor: floor("checker", "cream"),
      ceiling: ceiling("plain", "cream"),
      left: side("window", "red"),
      right: side("plain", "red"),
      items: [item("rug", 50, "blue"), item("lamp", 50), item("clock", 21), item("showcase", 34), item("painting", 52), item("plant", 63), item("door", 76)],
    },
  },
  {
    id: "attic",
    composition: {
      wall: wall("plaster", "sand"),
      floor: floor("boards", "walnut"),
      ceiling: ceiling("beams", "wood"),
      left: side("plain", "sand"),
      right: side("plain", "sand"),
      items: [item("rug", 48, "teal"), item("window", 50, "wood"), item("bookshelf", 26), item("clock", 38, "wood"), item("chest", 53), item("barrel", 70), item("painting", 72, "walnut")],
    },
  },
];

/** The rebuilt version of a drawn picture; null for unknown ids. */
export function templateOf(id: string): Composition | null {
  return ROOM_TEMPLATES.find((x) => x.id === id)?.composition ?? null;
}
