// The escape room code (M44), loaded when first needed.

import type { Route } from "../core/router.ts";
import { fail } from "./context.ts";

/** The escape room code (view, pictures, logic, examples) is a chunk of its own, loaded when first needed. */
export type RoomChunk = typeof import("../ui/room-chunk.ts");

export let roomChunk: RoomChunk | null = null;
let roomChunkLoading: Promise<RoomChunk> | null = null;

export function loadRoomChunk(): Promise<RoomChunk> {
  roomChunkLoading ??= import("../ui/room-chunk.ts").then(
    (chunk) => (roomChunk = chunk),
    (error: unknown) => {
      roomChunkLoading = null; // offline without the chunk cached: try again next time
      throw error;
    },
  );
  return roomChunkLoading;
}

/** Only called while a room is open, so the chunk is there. */
export function rooms(): RoomChunk {
  if (!roomChunk) throw new Error("room chunk not loaded");
  return roomChunk;
}

export async function roomChunkFor(route: Route): Promise<RoomChunk | null> {
  try {
    return await loadRoomChunk();
  } catch (error) {
    console.warn(error);
    fail(route, { text: "roomUnavailable" });
    return null;
  }
}
