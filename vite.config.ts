import { defineConfig } from "vite";

// Chunks (M86): every puzzle type is one file, loaded when first needed; its name, symbol and color (info.ts) are in
// one file for all types, since lists show them together.
function chunkOf(moduleId: string): string | null {
  const file = /\/src\/puzzles\/([a-z0-9-]+)\/([^/]+)$/.exec(moduleId);
  if (!file) return null;
  return file[2] === "info.ts" ? "type-infos" : `puzzle-${file[1]}`;
}

export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        // Without `includeDependenciesRecursively: false`, code shared by the types would end up in one of them.
        codeSplitting: { includeDependenciesRecursively: false, groups: [{ name: chunkOf }] },
      },
    },
  },
});
