import { createContext, useContext, useMemo, type Context } from "react";

/** The one module this file requires, typed: a bundler gives `require`, and `tsup.config.ts` keeps it in the ESM build. */
declare const require: (
  id: "react-native-safe-area-context",
) => typeof import("react-native-safe-area-context");

/** How far the notch, the status bar and the home indicator reach in from each edge of the screen, in dp. */
export interface SafeAreaInsets {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

/**
 * What `useSafeArea` returns: the four insets, and the same insets as a padding and as a margin, ready for the
 * `style` a renderer hands to `useBlock`. Each of the two names only the edges that have an inset, so an edge
 * without one keeps what the block gives it, and with no inset at all the style is empty.
 */
export interface SafeArea extends SafeAreaInsets {
  /** The insets as padding: for a layer that fills the screen and keeps its content clear of the edges. */
  readonly padding: {
    readonly paddingTop?: number;
    readonly paddingRight?: number;
    readonly paddingBottom?: number;
    readonly paddingLeft?: number;
  };
  /** The insets as margin: for a sheet that floats near an edge of the screen. */
  readonly margin: {
    readonly marginTop?: number;
    readonly marginRight?: number;
    readonly marginBottom?: number;
    readonly marginLeft?: number;
  };
}

type InsetsContext = Context<SafeAreaInsets | null>;

const NO_INSETS: SafeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 };

/** The insets context of the app's `react-native-safe-area-context`; `undefined` without the library. */
let libraryContext: InsetsContext | undefined;

/*
 * The library is an optional peer. The `require` stands directly in a `try`, which is how Metro knows a module it
 * cannot resolve may be left out of the bundle, and it is not an `import()`, which Metro's development server
 * serves as a chunk of its own: an Expo app reloaded over and over fetching it. An app without the library keeps
 * the insets at zero.
 */
try {
  libraryContext =
    require("react-native-safe-area-context").SafeAreaInsetsContext;
} catch {
  // the app does not depend on the library: no insets
}

/** The library's context, or one that stays `null`: no provider, so no insets. */
const insetsContext: InsetsContext =
  libraryContext ?? createContext<SafeAreaInsets | null>(null);

/** What the hook returns for these insets: the four of them, and the padding and the margin that name only the edges with an inset. */
const areaOf = (insets: SafeAreaInsets): SafeArea => {
  const edges = (
    [
      ["Top", insets.top],
      ["Right", insets.right],
      ["Bottom", insets.bottom],
      ["Left", insets.left],
    ] as const
  ).filter(([, inset]) => inset > 0);

  return {
    ...insets,
    padding: Object.fromEntries(
      edges.map(([edge, inset]) => [`padding${edge}`, inset]),
    ),
    margin: Object.fromEntries(
      edges.map(([edge, inset]) => [`margin${edge}`, inset]),
    ),
  };
};

/**
 * The device's safe-area insets, for a native renderer that fills the screen or sits against one of its edges
 * (a dialog, a drawer, a sheet, a toast): how far the notch, the status bar and the home indicator reach in.
 * It reads the nearest `SafeAreaProvider` of `react-native-safe-area-context`, an optional peer dependency the
 * app installs and mounts at its root. Without the library, or outside a provider, every inset is 0 and nothing
 * throws, so a renderer draws as it did before it read them.
 *
 * It is a hook: call it on every render, never in a condition.
 *
 * @returns The insets in dp, and `padding` and `margin`, the same insets as a style to put first in the `style`
 * option of `useBlock` (`{ style: [safeArea.padding, style] }`), so the consumer's own `style` still wins. Each
 * holds only the edges that have an inset: an edge without one keeps the block's own value.
 */
export const useSafeArea = (): SafeArea => {
  const { top, right, bottom, left } = useContext(insetsContext) ?? NO_INSETS;

  return useMemo(
    () => areaOf({ top, right, bottom, left }),
    [top, right, bottom, left],
  );
};
