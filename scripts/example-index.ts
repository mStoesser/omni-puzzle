// Writes src/puzzles/example-index.ts from the examples of all types: `npm run examples`.
// index.test.ts fails when the file is out of date.

import { writeFileSync } from "node:fs";
import { examples, registry } from "../src/puzzles/all.ts";
import { exampleIndex } from "../src/puzzles/example-entries.ts";

const lines = exampleIndex(examples, registry).map((entry) => `  ${JSON.stringify(entry)},\n`);
const text = `// Written by \`npm run examples\`, do not edit: what lists show of the built-in puzzles (see ExampleEntry).

import type { ExampleEntry } from "./index.ts";

export const EXAMPLE_INDEX: readonly ExampleEntry[] = [
${lines.join("")}];
`;
writeFileSync(new URL("../src/puzzles/example-index.ts", import.meta.url), text);
console.log(`${lines.length} examples`);
