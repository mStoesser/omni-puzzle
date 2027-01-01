// All types and examples at once, for tests and scripts only: the app loads a type when it needs it (index.ts).

import { createRegistry } from "../core/registry.ts";
import type { AnyPuzzleType, Example } from "../core/types.ts";
import { typeInfos, typeLoader } from "./index.ts";

const modules = await Promise.all(typeInfos.all().map(async ({ id }) => (await typeLoader.load(id))!));

export const registry = createRegistry<AnyPuzzleType>(modules.map((m) => m.type));
export const examples: readonly Example[] = modules.flatMap((m) => m.examples);
