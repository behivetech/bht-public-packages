// One jest-expo project for every registry component's native spec (`packages/<category>/**/*.native.spec.tsx`). The
// specs and the components they render live in their own packages, which carry no React Native
// dependencies: `react`, `react-native` and the test libraries resolve from this package. As in the
// playground's jest config, every `react` and `react-native` import resolves to one copy (react is taken
// from where react-native resolves it), so the specs, the block runtime and the test renderer share them.
// `react-native-safe-area-context` likewise: the block runtime reads the insets from the library's context, so
// the runtime and a spec that provides insets must load the same copy of it.
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  COMPONENT_CATEGORIES,
  PUBLISHED_ROOT,
} from "../../../scripts/lib/layout.mjs";

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const reactNative = require.resolve("react-native");
const react = require.resolve("react", { paths: [dirname(reactNative)] });

/**
 * How long one test may take, in ms. The first render in a file transforms and loads React Native, and for a
 * component that animates the whole `Animated` library: about 4 s for Skeleton's first test on an idle machine with
 * a cold cache, so jest's default of 5 s was a race the test lost whenever another check ran beside it. A test
 * that hangs still fails; it just waits this long first.
 */
const TEST_TIMEOUT_MS = 30_000;

export default {
  preset: require.resolve("jest-expo/jest-preset"),
  testTimeout: TEST_TIMEOUT_MS,
  rootDir: resolve(here, "../../.."),
  // the component packages, and no other folder of packages/
  // and this package's own specs, which render published components under a brand (specs/)
  roots: [
    ...COMPONENT_CATEGORIES.map(
      (category) => `<rootDir>/${PUBLISHED_ROOT}/${category}`,
    ),
    "<rootDir>/packages-local/tooling/blocks-native-test/specs",
  ],
  testMatch: ["**/*.native.spec.{ts,tsx}"],
  // A `@behivetech/*` import never resolves to a published copy in pnpm's store (resolver.mjs).
  resolver: resolve(here, "resolver.mjs"),
  modulePaths: [resolve(here, "node_modules")],
  moduleNameMapper: {
    "^react$": react,
    "^react/(.*)$": `${dirname(react)}/$1`,
    "^react-native$": reactNative,
    "^react-native-safe-area-context$":
      require.resolve("react-native-safe-area-context"),
  },
};
