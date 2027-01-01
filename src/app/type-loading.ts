// Loading the code of the puzzle types a document needs, before it is checked (M86).

import { roomTypeIds, typeIdsOf } from "../core/type-loader.ts";
import { typeLoader } from "../puzzles/index.ts";

/**
 * Loads the types of these unchecked documents. Never rejects: if a type cannot be loaded, checking the document
 * fails with "type-not-loaded".
 */
export function loadTypesOf(docs: readonly unknown[]): Promise<void> {
  return typeLoader.loadAll(docs.flatMap(typeIdsOf));
}

/** The same for the puzzles in escape rooms. */
export function loadRoomTypes(rooms: readonly unknown[]): Promise<void> {
  return typeLoader.loadAll(rooms.flatMap(roomTypeIds));
}
