import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** React Native is an optional peer and is not installed: tests that reach the native files get this stand-in. */
const REACT_NATIVE_STUB = fileURLToPath(
  new URL("src/__fixtures__/react-native.ts", import.meta.url),
);

/**
 * Three projects. `default` runs the unit tests, and the type tests (`*.test-d.ts`) through the
 * compiler, so a `// @ts-expect-error` that stops being an error fails the run, as it fails
 * `check-types`. `react-native` resolves to a stand-in (`src/__fixtures__/`), and `require-safe-area.ts` there answers the
 * `require` of `react-native-safe-area-context` with one. `react-server` runs `*.server.test.tsx` in workers started with
 * `--conditions=react-server`, the condition a Next server component is bundled with, under which
 * `react` has no client hooks: a block component that calls one fails there. `pack` (`test:pack`) packs the
 * dist the package's build wrote and resolves it as a consumer would.
 */
export default defineConfig({
  test: {
    projects: [
      {
        resolve: {
          alias: {
            "react-native": REACT_NATIVE_STUB,
          },
        },
        test: {
          name: "default",
          setupFiles: ["src/__fixtures__/require-safe-area.ts"],
          include: ["src/**/*.test.{ts,tsx}"],
          exclude: ["src/**/*.server.test.tsx", "src/package-native.test.ts"],
          typecheck: { enabled: true, include: ["src/**/*.test-d.ts"] },
        },
      },
      {
        // Vite resolves a package's `exports` itself, so the condition is set here as well as
        // for Node (`execArgv`): `react` and its JSX runtime then resolve to their server builds.
        resolve: { conditions: ["react-server"] },
        ssr: { resolve: { conditions: ["react-server"] } },
        test: {
          name: "react-server",
          include: ["src/**/*.server.test.tsx"],
          execArgv: ["--conditions=react-server"],
        },
      },
      { test: { name: "pack", include: ["src/package-native.test.ts"] } },
    ],
  },
});
