import { defineConfig } from "vitest/config";
import { parseCLI } from "vitest/node";

const { filter, options } = parseCLI(["vitest", ...process.argv.slice(2)]);
// Explicit targets include integration cases unless the quick suite was requested.
const mode = process.env.FULL;
const full = mode !== "0" && (!!mode || filter.length > 0 || !!options.testNamePattern);
const poll = process.env.CHOKIDAR_USEPOLLING;

// Long scenarios stay opt-in; mixed files gate their expensive cases with FULL.
export const slow = [
  "livelihood",
  "city-panel",
  "preparation",
  "settlements",
  "map-seams",
  "farmland",
].map((name) => `tests/${name}.test.ts`);

// These replace whole modules with vi.mock, so they cannot share loaded code.
const isolated = [
  "characters-world",
  "ecology-sampling",
  "portraits",
  "river-continuity",
  "terrain-style-initialization",
  "water-rendering",
].map((name) => `tests/${name}.test.ts`);
const skipped = full ? [] : slow;

export default defineConfig({
  // On macOS, Chokidar selects FSEvents before reading the polling variable.
  server: poll === "1" || poll === "true" ? { watch: { usePolling: true } } : undefined,
  test: {
    // Loading the game takes longer than most tests, so a worker loads it once
    // and runs many files: a test must not leave shared state changed.
    projects: [
      { extends: true, test: { name: "shared", include: ["tests/*.test.ts"], exclude: [...skipped, ...isolated], isolate: false } },
      { extends: true, test: { name: "isolated", include: isolated } },
    ],
    env: { FULL: full ? "1" : "" },
    // Each worker loads the world/content graph, about a gigabyte; bound
    // memory on shared machines.
    maxWorkers: 4,
    // Node's built-in localStorage warns in every worker without a backing file; tests stub it.
    execArgv: ["--no-experimental-webstorage"],
    // A town session takes half a minute alone and twice that while other
    // agents load the machine; a minute's limit failed sound tests.
    testTimeout: full ? 600000 : 120000,
    hookTimeout: full ? 600000 : 120000,
  },
});
