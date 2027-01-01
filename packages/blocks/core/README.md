# @behivetech/blocks.core

A component's styles as typed data: write one definition with its root styles, its `children` and its `variants`, and resolve it to BEM class names with a plain function. The compiler rejects an unknown style property, an unknown variant or child, and a variant that nests a child the block does not declare.

This package holds the definition, the pure resolver and the `useBlock` call, on the web and on React Native. The builder is `@behivetech/blocks.builder`, the `block` command that writes a block's CSS and native styles; accessibility (`a11y`, see below) is declared beside the style, and the build checks it.

The guides on the BEhive Tech docs site go step by step: [Blocks](https://platform.behivetech.com/docs/guide/blocks) (a first block), [Writing blocks](https://platform.behivetech.com/docs/guide/writing-blocks), [Block accessibility](https://platform.behivetech.com/docs/guide/block-accessibility), [Blocks on native](https://platform.behivetech.com/docs/guide/blocks-on-native), [Overriding block styles](https://platform.behivetech.com/docs/guide/overriding-block-styles) and [Converting to blocks](https://platform.behivetech.com/docs/guide/converting-to-blocks). Setting up a project (typing `*.css` imports, the cascade layer order, type-checking and testing a native renderer, Metro) is in [Set up your project](#set-up-your-project) below.

## Install

```bash
pnpm add @behivetech/blocks.core
pnpm add -D @behivetech/blocks.builder
```

`@behivetech/blocks.core` is what a component imports at run time. `@behivetech/blocks.builder` is the `block` command that writes a block's CSS and native styles, a development dependency (run it with `pnpm exec block`, `npx block` or a script of your own). The builder depends on the exact version of this package it was built against, so update the two together. `react`, `react-native` and `react-native-safe-area-context` are peers, all marked optional in this package: any renderer needs `react`, and the other two only where you render on React Native.

## Define a block

```ts
import { defineBlock } from "@behivetech/blocks.core";

export const button = defineBlock("BHT__Button", {
  alignItems: "center",
  borderRadius: 8,

  children: {
    label: { fontWeight: "600" },
    laneTitle: { opacity: 1 },
  },

  variants: {
    primary: { backgroundColor: "#64558f" },
    iconOnly: { paddingInline: 0, children: { label: { opacity: 0 } } },
    disabled: { opacity: 0.4 },
  },
});
```

- The name is the root class, given once.
- Any key that is not `children`, `variants`, `states`, `nth`, `media`, `web` or `native` is a style property of the universal subset (properties valid on the web and on native). A web-only property such as `cursor` is a type error, and a run-time error that points at `web`.
- Variants are flat booleans. A variant may change the children the block declares, and only those. A child has no variants of its own.
- Keys are camelCase; the emitted classes are kebab-case (`iconOnly` gives `--icon-only`, `laneTitle` gives `__lane-title`). A key starts with a lower-case letter and has no two capitals in a row. An underscore before a digit is a hyphen in the class (`span_3` gives `--span-3`, `aspect_4_5` gives `--aspect-4-5`), so a numbered class keeps its name.
- Write the definition directly in the call: child and variant names are inferred from it, and a variant's nested children are checked against the top-level ones.

## Resolve it

```ts
import { resolveBlock } from "@behivetech/blocks.core";

const { root, child } = resolveBlock(button, { primary: true, iconOnly: true });

root.className; // "BHT__Button--primary BHT__Button--icon-only BHT__Button"
child("label").className; // "BHT__Button__label"
```

`resolveBlock` is pure and framework-free: no React, no state. The root's classes are, in order, the consumer's `className`, one `Root--variant` per true variant in the order the keys were passed, then `Root`: the string `getClassName` builds for the same names. A variant or child the block does not define is a type error. At run time `resolveBlock` never throws for it: an unknown variant adds no class and an unknown child still gets `Root__child`, as `getClassName` does, and both warn in development (`process.env.NODE_ENV` is not `production`).

```ts
resolveBlock(button, { nope: true }); // type error: "nope" is not a variant
child("icon"); // type error: "icon" is not a child
```

`VariantsOf<typeof button>` gives a component's variant props from its block.

A component does not import the block itself (`button.block.ts`): it imports the module the builder wrote for its platform, `./button.block.web` on the web and `./button.block.native` on native, which exports the same block under the same name and type. The web module is made by `createWebBlock(name, { structure })`, exported from the root: it holds the child and variant names, each node's fixed `a11y` and the `vars` names, and no style value or token (the CSS is in `button.block.css`), so a browser bundle carries none. `resolveBlock` reads it as it reads a block `defineBlock` made. `WebStructure` is its type. The builder writes the module, never by hand, and `block lint` (in the builder) fails a renderer that imports the block.

## Use it in a component

```tsx
import { useBlock } from "@behivetech/blocks.core";

const [rootProps, childProps] = useBlock(
  button,
  { [variant]: true, iconOnly },
  { className },
);

return (
  <button {...rootProps}>
    <span {...childProps("label")}>{label}</span>
  </button>
);
```

`useBlock(block, variants, options?)` returns `[rootProps, childProps]`. On the web `rootProps` is `{ className }` and `childProps("label")` is `{ className }`, the strings `getClassName` builds, with the consumer's `className` first. A child takes a `className` too, `childProps("cell", { className })`, merged in front of its own class: it is how a component gives an element it renders from data (a table column's cell) the consumer's class, since `block lint` fails a hand-written `className`. Native has no class names, so the native `childProps` refuses it. It is a thin layer over `resolveBlock` and calls no React hook and imports nothing from React, so a package that uses it ships no `"use client"` and renders in a server component. Hover and focus are CSS. Inside an async server component or a callback, `react-hooks/rules-of-hooks` rejects a `use*` call: use `resolveBlock` there, which returns the same props. The unknown-variant and unknown-child rules are `resolveBlock`'s. The native hook is behind the same call (next section).

## On React Native

The call site is the same on both platforms: `useBlock(block, variants, { className })` on the web and `useBlock(block, variants, { style })` on native. A native renderer imports from the `./native` subpath, a web renderer and a shared `*.block.ts` from the root:

```tsx
// button.tsx
import { useBlock } from "@behivetech/blocks.core";
// button.native.tsx
import { useBlock } from "@behivetech/blocks.core/native";
```

The split is by file and by subpath, not by a platform `if` or an export condition: `index.ts` and `native.ts` are two entries with their own declaration files, `use-block.ts` and `use-block.native.ts` (and `resolve-block.ts` and `resolve-block.native.ts`) are two implementations. One `tsc` program with `include: ["."]` and no `customConditions` type-checks `button.tsx` and `button.native.tsx` with the right types each (`style` is refused in the first, `className` in the second); the package test does it on the packed package. Nothing in the web entry imports `react-native`, React or the native files. The root has no `react-native` export condition, because nothing needs one: a native renderer and a generated `*.block.native.ts` name `./native`, and what a shared `*.block.ts` takes from the root (`defineBlock`, `tokens`) is the same on both platforms. Metro must resolve package `exports` subpaths (on by default from React Native 0.79; earlier versions need `unstable_enablePackageExports`).

```tsx
import { useBlock } from "@behivetech/blocks.core";

const [rootProps, childProps] = useBlock(
  button,
  { [variant]: true, loading },
  { style },
);

return (
  <Pressable {...rootProps}>
    <Text {...childProps("label")}>{label}</Text>
  </Pressable>
);
```

On native `rootProps` and `childProps("label")` are `{ style }` (and the state handlers, below): an array of the StyleSheet entries the builder wrote for the block (`<name>.block.native.ts`, which the native renderer imports by its full name). A child's array is its base style followed by its style under each rule that applies (a variant, a state, a position, a breakpoint), in the order the web cascade would apply them; native has no descendant selectors, so the hook adds what `.Root--v .Root__child` does on the web. The root's text properties reach a child through the `~text` twins at the front of its array, the way CSS inherits them. The consumer's `style` is appended last.

- It is a real hook (it reads the color scheme), so call it on every render. The scheme is the app's `BlockSchemeProvider` when there is one, else the device's `useColorScheme()`; each entry that reads a color token has a light and a dark version.
- `BlockSchemeProvider` also takes `brand`, a table of colors per scheme (`{ colors: { light, dark } }`, by token name without the dashes, as the tokens generator writes it with `BRAND_NATIVE_OUT`), and every block below it is drawn in the brand's colors instead of the registry's: the runtime gives each color property the brand's color for the token the builder recorded for it in the generated module (`tokens`), so a module built before that record is drawn in the registry's colors. `scheme` and `brand` are each optional and taken from the provider above when left out; `brand={null}` removes it. Without a brand the styles are the generated files' own objects, and the web ignores both props. `useBlockBrand()` returns the brand in use, and the types are `NativeBrand` and `NativeBrandColors`. An app-local block that reads `hook("brand-red-vivid", fallback)` gets the brand's accent. What is never recolored (a literal color) is in the guide, "Breakpoints, reduced motion and color schemes".
- `useBlockScheme()` (from `@behivetech/blocks.core/native`) returns that same scheme, `"dark"` or `"light"`, for code that resolves a block itself or draws something to match the blocks around it:

  ```tsx
  const scheme = useBlockScheme();
  const tint = scheme === "dark" ? darkTint : lightTint;
  ```

- `react-native` and `react` are optional peer dependencies: a web install never installs them. The web build contains no import of either. `react-native-safe-area-context` is optional on native too (see `useSafeArea`).
- `style` is a native-only option: the web `useBlock` does not take it, and its types reject it.
- The accessibility props (`role`, `accessibilityState`, `accessibilityLabel`, ...) are in the same arrays of props; see Accessibility.

### `holdsText`

`holdsText(content)` (from `@behivetech/blocks.core/native`) says whether a `ReactNode` holds a string or a number, alone or in an array or a fragment. React Native renders raw text only inside a `Text`, so a native renderer wraps a slot that holds text in a `Text` (which may hold elements too) and gives a slot of elements only a `View`. Table, PageHeader, PageState, QrCard and ImageCard use it.

### The prop helpers: `viewProps`, `textProps`, `pressableProps`, `scrollViewProps`, `textInputProps`

The props `useBlock` returns carry `style` as `readonly object[]` and the accessibility props (`role`, `accessibilityState`, ...), typed by this package and not by React Native. Each helper (from `@behivetech/blocks.core/native`) takes the props and returns them typed as the props of one component, with no change at run time, so the renderer needs no cast of its own:

```tsx
import { useBlock, viewProps } from "@behivetech/blocks.core/native";

const [rootProps] = useBlock(card, {}, { styles });

return <View {...viewProps(rootProps)}>{children}</View>;
```

### `useReducedMotion`

`useReducedMotion()` (from `@behivetech/blocks.core/native`) tells a native renderer whether to skip an animation the block system cannot style, such as the `animationType` of React Native's `Modal`. It returns `true` while the device asks for less motion, **and until the device has answered**: the first read is a promise, so a component that mounted before the answer would otherwise present with motion and then turn out to have been asked not to. The answer is kept for the life of the app (one `reduceMotionChanged` subscription, shared by every component), so every later mount starts with it, and a component that is mounted re-renders when the setting changes. A change event that arrives before the first answer wins over it, and a read that fails leaves the setting unknown, so the next mount asks again. It is a hook: call it on every render. Rules written in a block's `media: { reducedMotion }` entry do not need it; the block hook applies them.

### The overlay layer: `OverlayHost`, `OverlayPortal`, `OverlayWindow`

React Native has no fixed positioning and no portal, and its `Modal` is a native window above the app's. So what must be drawn above everything else (a toast, a tooltip) is drawn in an overlay host: a layer that covers the view it is mounted in. All three come from `@behivetech/blocks.core/native`.

**An app mounts one host, around itself.** That is the whole setup:

```tsx
import { OverlayHost } from "@behivetech/blocks.core/native";

<OverlayHost>
  <App />
</OverlayHost>;
```

- `OverlayHost` adds no view around its children, so the app's layout is unchanged, and the layer exists only while something is shown in it. It covers the view the host is in, so mount it where that view fills the screen: around the app, inside the app's providers (`SafeAreaProvider`, `BlockSchemeProvider`). With no children it is the layer alone: put `<OverlayHost />` last inside the view it is to cover. The layer is drawn above the views before it whatever they set: it carries a `zIndex` and, for Android (which draws an elevated view over its siblings whatever their order), an `elevation`.
- `OverlayPortal` is what a renderer draws through: its children are drawn in the layer on top, in place of where the portal sits, so nothing clips them, nothing is painted over them and they take no room in the layout. `anchor` places them beside a place in the window (what `measureInWindow` reports) on a `side`, and their own margin is the gap: above and below they are level with that place's start edge, or with its end edge when that leaves them more room (a control in the far corner), and beside it with its top. They are never wider than the room from there to the edge of the layer, so a long text wraps before it leaves the screen, and the place is written with `start` and `end`, so it is right in a right-to-left app too; content is not moved to another side when the one asked for has no room. Without an anchor they fill the layer, and `safeArea` keeps them inside the device's insets. The layer takes no touch itself, so the app under it stays usable. The host renders what a portal draws, so the children read the React contexts above the host, not the ones above the portal: only the color scheme forced where the portal sits is carried over, which is why the host goes inside the app's providers.
- `OverlayWindow` is React Native's `Modal` for a renderer that opens a window (a dialog, a drawer, a sheet). A `Modal` covers the app's layer, so the window gets a host of its own: the renderer puts `<OverlayHost />` last inside the view that fills the window, inside the view that carries `accessibilityViewIsModal` where there is one (VoiceOver leaves that view's siblings out). `OverlayWindow` tells the hosts inside it that they are one window further up, so the layer on top is the innermost window's whatever order the windows mounted in. The registry's Modal, Drawer, DropdownMenu and Select do this; a toast shown while one is open is drawn over it, and moves back to the app when it closes.

With no host mounted, content that fills the layer is drawn where the portal sits, over its parent (a toast then sits under any open window, as it did before the layer existed), and anchored content is not drawn at all; development warns once.

### `useSafeArea`

`useSafeArea()` (from `@behivetech/blocks.core/native`) gives a native renderer the device's safe-area insets, in dp: `{ top, right, bottom, left }`, and the same insets as two styles, `padding` and `margin`, to put first in the `style` option of `useBlock`, so the consumer's own `style` still wins:

```tsx
const safeArea = useSafeArea();
const [rootProps] = useBlock(
  sheet,
  {},
  { style: [safeArea.padding, style], styles },
);
```

- It reads the nearest `SafeAreaProvider` of [`react-native-safe-area-context`](https://github.com/AppAndFlow/react-native-safe-area-context), an **optional peer dependency**: an Expo app lists it (`npx expo install react-native-safe-area-context`) and mounts its `SafeAreaProvider` around the app. Metro and Jest resolve it from the app, like `react` and `react-native` ([Set up your project](#set-up-your-project)), because the runtime reads the insets from the library's context and must load the copy the app's provider comes from.
- Without the library, or outside a provider, every inset is 0, the two styles are empty, and nothing throws: a renderer draws as it did before it read them. The library is looked for once, as the runtime loads, with a `require` inside a `try`: Metro puts it in the app's bundle, and leaves it out when the module is not installed. Jest resolves it too. A bundler that does not handle `require` in an ES module finds no library, so the insets are 0 there.
- `padding` and `margin` hold only the edges that have an inset, so an edge without one keeps the block's own value.
- For a child, pass the insets as `childProps("panel", { baseStyle })`: a style worked out on the device, placed before the child's own styles, so the block's and an override's declarations win over it (the Drawer pads its panel on the edges it touches this way).
- The registry's Modal (its fullscreen top bar too), Drawer, DropdownMenu (which places itself inside the insets), Select sheet and Toast read it, and so does the Gallery's lightbox, a fullscreen Modal. It is a hook: call it on every render.

## Set up your project

What a project outside the BEhive Tech repository adds to use blocks. Each step below was run in a new library that installed the packed `@behivetech/blocks.core` and `@behivetech/blocks.builder`, the native type-check included (it lists the native files and fails on a type error).

### The web

1. Install the packages ([Install](#install)). `block build src` writes the CSS, the web module and the native module beside each `<name>.block.ts` (the builder's README lists the commands).
2. Type the `*.css` import a renderer makes for its side effect: add `/// <reference types="@behivetech/blocks.builder/css" />` to a `.d.ts` file of the package (`src/css.d.ts`). Without it `tsc` fails with `TS2882: Cannot find module or type declarations for side-effect import of './status-chip.block.css'`.
3. Set the layer. A package that ships blocks puts them in a cascade layer by naming it in its `package.json`: `"blocks": { "layer": "acme" }`. The builder then writes each block's CSS inside `@layer acme { ... }`. The app that installs the package declares the order once, before any of that CSS loads, with its own element rules in a layer below:

   ```css
   @layer base, acme;
   ```

   CSS in no layer beats every layer, so a consumer's own stylesheet and a `styles` override win over the library whatever the specificity. A library that wants no layer sets `"layer": false`. The BEhive Tech registry's packages use `bht`, so an app that installs them declares `@layer base, bht;`. The guide [Overriding block styles](https://platform.behivetech.com/docs/guide/overriding-block-styles) has the details.

### React Native

Install `react-native` and `react-native-safe-area-context` as development dependencies of the library, and list them as optional peers beside `react` (`"peerDependenciesMeta": { "react-native": { "optional": true } }`). Keep `react-native` out of `dependencies` (and `react` with it, which a library never bundles): `block lint` reads a package that has `react-native` or `expo` in `dependencies` and neither `react-dom` nor `next` as a dependency or a peer dependency as native-only, and reports its web renderers as `wrong-platform-module`.

**Type-check the native renderers.** Keep the web `tsconfig.json` from including `*.native.*` files, and give the native files a `tsconfig.native.json`:

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": { "customConditions": ["react-native"] },
  "include": ["src/**/*.native.ts", "src/**/*.native.tsx", "src/css.d.ts"],
  "exclude": ["node_modules", "dist"]
}
```

The `exclude` is needed: a `tsconfig.native.json` that sets none inherits the web config's, which leaves out every native file, and `tsc` then checks nothing. `customConditions: ["react-native"]` makes a native file that imports another package read the types that package lists under the `react-native` condition of its `exports` (Expo's `tsconfig.base` sets it too). Run `tsc -p tsconfig.json` and `tsc -p tsconfig.native.json`. `useBlock` from `@behivetech/blocks.core/native` returns props typed so they spread on `View`, `Text` and `Pressable`; [the prop helpers](#the-prop-helpers-viewprops-textprops-pressableprops-scrollviewprops-textinputprops) type them for one component.

**Test them with Jest.** `block new` writes a native spec for `jest-expo` and `@testing-library/react-native`. Install `jest`, `jest-expo`, `@testing-library/react-native`, `react-test-renderer` (the same version as `react`), `expo` (the SDK version; `jest-expo` loads it) and `@react-native/jest-preset` (the React Native version), `react-native-safe-area-context` (the config below maps it, and the block runtime looks for it) and `@types/jest`, with the `react` and `react-native` versions your Expo SDK asks for (React Native pins an exact React). A `jest.config.cjs` that runs only the native specs:

```js
// One copy of react, react-native and react-native-safe-area-context for the specs, the block runtime and
// the test renderer. It matters when the install holds more than one copy of them (a monorepo, or pnpm
// giving a package its own peer variant); with one copy it changes nothing.
const path = require("node:path");
const fromHere = (name) => require.resolve(name, { paths: [__dirname] });
const reactFolder = path.dirname(fromHere("react/package.json"));

module.exports = {
  preset: "jest-expo",
  testMatch: ["<rootDir>/src/**/*.native.spec.{ts,tsx}"],
  moduleNameMapper: {
    "^react$": fromHere("react"),
    "^react/(.*)$": `${reactFolder}/$1`,
    "^react-native$": fromHere("react-native"),
    "^react-native-safe-area-context$": fromHere(
      "react-native-safe-area-context",
    ),
  },
};
```

Run `jest`. In a test the real `SafeAreaProvider` renders nothing until the device has told it the insets, which never happens under Jest: when a spec renders a component that reads `useSafeArea`, mock the library with its own mock (`jest.mock("react-native-safe-area-context", () => jest.requireActual("react-native-safe-area-context/jest/mock").default)`). A spec that renders another package which lists a `react-native` export condition also needs `testEnvironmentOptions: { customExportConditions: ["react-native", "require", "default"] }`. Keep the web specs out of this run: a web runner (Vitest, say) runs `*.spec.tsx`.

**Metro.** An app that installs your library gets `react`, `react-native` and `react-native-safe-area-context` from its own `node_modules`, and your library's install may hold its own copies of them (a linked or workspace package, or pnpm giving a package a variant of each). Two copies break hooks ("Invalid hook call") and native modules, and the block runtime reads the insets from the context of one copy of `react-native-safe-area-context`, so it must load the copy the app's `SafeAreaProvider` comes from. Resolve those three from the app, in the app's `metro.config.cjs`:

```js
const { getDefaultConfig } = require("expo/metro-config");
const path = require("node:path");

const config = getDefaultConfig(__dirname);
const ENTRY = path.join(__dirname, "index.js"); // the app's entry file
const FROM_THE_APP =
  /^(react|react-native|react-native-safe-area-context)(\/|$)/;

config.resolver.resolveRequest = (context, moduleName, platform) =>
  context.resolveRequest(
    FROM_THE_APP.test(moduleName)
      ? { ...context, originModulePath: ENTRY }
      : context,
    moduleName,
    platform,
  );

module.exports = config;
```

Add any other optional peer of a library you render (`react-native-svg`, `expo-document-picker`) to the pattern. Metro resolves the `exports` subpaths of this package (`@behivetech/blocks.core/native`) from React Native 0.79 on; earlier versions need `unstable_enablePackageExports`. In a test app that imported a linked library (a link outside the app's folder also needs `config.watchFolders = [libraryFolder]`; workspace packages are watched by Expo's defaults), the bundle held two copies of `react-native` and of `react-native-safe-area-context` without this snippet and one of each with it.

## States, position, breakpoints and the hatches

```ts
export const row = defineBlock("BHT__Row", {
  states: {
    hover: { backgroundColor: tokens.color.surfaceVariant },
    pressed: { opacity: 0.7 },
  },
  media: { md: { padding: "1.5rem" }, reducedMotion: { opacity: 1 } },
  nth: { notFirst: { borderTopWidth: 1 } },
  web: { cursor: "pointer", WebkitLineClamp: 2 },
  native: { elevation: 2, hitSlop: 6, states: { pressed: { opacity: 0.5 } } },
});
```

- `states` are `hover`, `focusVisible` and `pressed` among others (on the web `:hover`, `:focus-visible`, `:active`; the full list is below); `nth` is `first`, `last`, `odd`, `even`, `notFirst`, `notLast`, `lastOfMany` or a formula; `media` is `maxSm` (`max-width: 40rem`, the phone), `sm`, `md`, `lg`, `xl` and `xxl` (the `min-width` breakpoints of `breakpoints.scss`, 40, 48, 64, 80 and 96 rem), `reducedMotion` and `print` (`@media print`, web only). Each holds style properties in the root, a child and a variant, and `web`: declarations, no selector key and no at-rule (`reducedMotion: { web: { animation: "none" } }`, so a web-only pulse can stop; `md: { web: { gridTemplateAreas: … } }`; `print: { web: { colorScheme: "light" } }`). Native reads only the style properties: it ignores `web`, never applies `print`, and its renderer reads `AccessibilityInfo.isReduceMotionEnabled` for what it animates. The names are checked by the types and by `defineBlock`. The builder writes `media` smallest breakpoint first whatever order it was written in, so a wider one wins where several match, on both platforms.
- `web` holds what only the web says (web-only properties, a vendor-prefixed one such as `WebkitLineClamp` or `-webkit-line-clamp`, `@keyframes` and `@page <name>` on the root, `@container <name> (<condition>)` and `@media (<condition>)` on any node) and `native` what only native has (`elevation`, `hitSlop`, press states). Each is skipped on the other platform, and `block build` lists every use.
- On native the hook tracks them: a node whose rules wait on a state gets the handlers that track it (`onPressIn` and `onPressOut` for `pressed`, `onHoverIn` and `onHoverOut` for `hover`, `onFocus` and `onBlur` for `focusVisible`, which means the element has focus), so spread the props on a `Pressable`. A state is true only for the node whose handlers set it: a root's `hover` restyles its children only through the children its state nests, and each copy of a repeated child (a row) keeps its own state, by its `position` when it is given one, else by the order of its `childProps` call in the render; the state of a copy that is no longer shown (its index at or past the `count` of this render) is dropped. Call `childProps` while the component that called `useBlock` renders, and in a list pass the position from the item's index (`renderItem={({ index }) => … childProps("row", { position: { index, count } })`): called later (a `FlatList` row rendering on its own), un-positioned copies would share one state, and development warns. A node's variant must be on for its handlers to be added.
- The position reaches a node as an argument: `useBlock(block, variants, { position: { index, count } })` for the root (optional; without it the root's `nth` rules do not match on native) and `childProps("row", { position: { index, count } })` for a child (the types require it for a child that has `nth`, in its own entry or under a variant). `index` is 0-based. The web accepts and ignores it, so a renderer writes one code path, and `odd` is the first, third and fifth element, which are the indices 0, 2 and 4.
- A breakpoint holds while the window is at least its rem value times 16 dp wide (`maxSm`, while it is narrower than `sm`), and `reducedMotion` while `AccessibilityInfo.isReduceMotionEnabled` is true. The hook subscribes only when a rule of the block waits on one of them, and keeps how many breakpoints the window reaches, so a resize inside one re-renders nothing.
- `handlers` are the consumer's, for the root in the options (`useBlock(block, variants, { handlers: { onPressIn } })`) and for a child in its input (`childProps("row", { position, handlers })`): called after the hook's own with the event, never replacing them.
- A state of the root or a variant may nest children (`states: { hover: { children: { label: { opacity: 0.6 } } } }`): the web writes `.Root:hover .Root__label`, and on native the child takes the entry while the root's state holds, so the root gets the handlers for it. A block styles only its own nodes, so no key of `web` may start with `&`: `block lint` fails it (`selector-key`) unless the file is on the `reachingSelectors` list of `blocks.lint`. A child's styles go on the child, what another component renders is styled by a prop of that component, and a node's own pseudo-elements, states and positions are the named keys below. A special case is met by giving the owning component more: a prop or variant, then a provider, then its own `media` entry, then the `inside` key. `":root:has(&)"` is gone from the library: a block never sets anything on the document root, and it is refused like any selector key.
- The named keys of a node (contract 984), each with an example:
  - `pseudo` is `before`, `after`, `placeholder`, `selection`, `backdrop` and `detailsMarker` (`::before` and the rest), on the root, a child, a variant or a state: `pseudo: { after: { opacity: 0.5, web: { content: '""' } } }`. On native `placeholder` and `selection` colors are the `placeholderTextColor` and `selectionColor` props; the rest is ignored and listed.
  - `states` are, in the order the builder writes them, `hover`, `focus`, `focusVisible`, `focusWithin`, `focusVisibleWithin` (`:has(:focus-visible)`), `pressed`, `disabled`, `empty`, `invalid` (`[aria-invalid=true]`), `delayedOpen` (`[data-state=delayed-open]`) and `open` (`[open]`, a `<details>` or a `<dialog>` the browser opened: no client state); an entry takes `web` for the declarations only the web has (`hover: { web: { cursor: "pointer" } }`) and nests states (`focusVisible: { states: { pressed: { opacity: 0.8 } } }` is `:focus-visible:active`). On native `disabled` and `invalid` come from the node's `a11y`; the states without a handler, a state's `web` and `pseudo` are ignored and listed.
  - a `media` entry (`print`, `reducedMotion`, `md`, ...) and an `@media` or `@container` block of `web` hold the named keys of their node under that condition: `media: { print: { pseudo: { before: { web: { display: "none" } } } } }` is `@media print { .Root::before { display: none } }`. A state of an entry nests no children; native reads only the entry's style properties.
  - an `nth` entry of the root, a variant or a child nests children the same way: `children: { bodyRow: { nth: { last: { children: { cell: { borderBottomWidth: 0 } } } } }, cell: {} }` is `.Root__body-row:last-child .Root__cell`. Native applies the entry's own style properties and not the children it nests (the report lists them), and a `media` entry's `nth` nests none.
  - a state of a child may nest the other children the block declares: `children: { more: { states: { open: { children: { label: { display: "none" } } } } }, label: {} }` is `.Root__more[open] .Root__label`; a child a state nests holds style properties, `pseudo` and a `web` of declarations. Native ignores a child's own nested children.
  - `unless` lists the states and variants a state does not apply under, written as one `:not()`: `hover: { unless: { states: ["disabled"], variants: ["loading"] } }` is `:hover:not(:disabled, .Root--loading)`, with the specificity of the selector key it replaces.
  - `nth` adds `lastOfMany` (`:last-child:not(:only-child)`) and formulas: `nth: { "3n+2": { opacity: 0.5 } }` is `:nth-child(3n + 2)`.
  - `inside` styles the node while an ancestor block has a variant: `inside: [{ block: sheet, variant: "print", opacity: 1 }]` is `.Sheet--print .Root`, `block` being the other block's definition imported from its `.block.ts`. It is ignored on native and listed; a `block` that is not an imported block definition fails the build and `block lint` (`inside-not-a-block`).
  - `defineBlock` deep-freezes what it returns, so a later write to a block or its definition throws instead of changing what the builder read.

A block made by `defineBlock` and not passed through the builder has no styles on native: `useBlock` warns in development and returns an empty `style`.

## Accessibility

A block declares `a11y` on the root, a child or a variant, in the place that shows the state, and `useBlock` hands back the right attributes on each platform.

```ts
defineBlock("BHT__Button", {
  a11y: { role: "button" },
  children: { spinner: { a11y: { hidden: true } } },
  variants: {
    disabled: { opacity: 0.45, a11y: { disabled: true } },
    loading: { a11y: { busy: true } },
  },
});
```

- **Three sources, merged in this order:** the fixed values in the definition, then the `a11y` of each variant that is on (in the order the variants are written, a later one wins), then the runtime values given to `useBlock(block, variants, { a11y: { label } })` or `childProps("name", { a11y })`. A role is fixed: a runtime value cannot set one, and a variant holds the state keys only (`disabled`, `busy`, `selected`, `checked`, `expanded`, `pressed`, `invalid`, `required`, `readOnly`, `current`, `hidden`).
- **Text and ids are runtime:** `label`, `labelledBy`, `describedBy`, `controls`, `hint`, `valueNow` and `valueText` are never written in a definition (the types and `defineBlock` refuse them), because user-facing text goes through the i18n layer.
- **A role that cannot be named by its content** (`dialog`, `slider`, `img`, `progressbar`, ... `LabelRole`) makes `a11y: { label }` or `{ labelledBy }` a required argument, of `useBlock` for the root and of `childProps` for a child, and leaving it out is a type error. The check also reads the role a child gets from a variant.
- **A name the block cannot give:** when the element gets its name where it is rendered (Radix names a `tabpanel` by its tab, a `<label for>` or the consumer's `aria-label` names a `combobox`, an `accessibilityLabel` reaches a native element through `...rest`), the renderer passes `a11y: { named: true }`. It satisfies the required name and writes nothing on either platform, so the block can still declare the real role. It is the renderer's word, so say where the name comes from in a comment beside it. When the consumer gives the name, check it at run time too: once the element is rendered, call `warnUnnamed(block.name, candidates)` with every value that could name it, which warns in development when none does.
- **On the web** the props carry `aria-*` (`aria-disabled="true"`, `aria-hidden="true"`, `aria-label`, ...) and `role`, which is left out when an HTML element implies it (a `button` renders `<button>`), so the DOM equals today's.
- **On native** they carry `role`, `accessibilityState`, `accessibilityValue`, `accessibilityLabel`, `accessibilityHint`, `accessibilityLabelledBy` (Android), `accessibilityLiveRegion`, `accessibilityViewIsModal` and, for `hidden`, `accessibilityElementsHidden` with `importantForAccessibility: "no-hide-descendants"`. The keys React Native has no prop for (`pressed`, `invalid`, `required`, `readOnly`, `current`, `level`, `orientation`, `hasPopup`, `describedBy`, `controls`) and the role `textbox` are not emitted, and the build lists them. The table is checked against React Native 0.88.1 (Expo SDK 58). A node whose `a11y.disabled` holds keeps its interaction states false, so a disabled control shows no hover or pressed style.
- **Not configured here:** keyboard behavior and focus management stay in the component. The builder's checks (contrast, a visible focus style, target size) are in `@behivetech/blocks.builder`.

## Override a component's styles: the `styles` prop

A consumer restyles a block component with another block, made with `defineBlock` in its own `*.block.ts`, and passes it as `styles`. It is compiled ahead of time like any block, so on the web it is a class from generated CSS, never an inline style, and `className` still works beside it.

```ts
// brand-button.block.ts
export const brandButton = defineBlock("BrandButton", {
  children: { label: { fontWeight: "700" } },
  variants: { primary: { children: { label: { letterSpacing: 0.5 } } } },
});

// <Button styles={brandButton} className="extra" />, importing brandButton from "./brand-button.block.web" (the module the builder writes for it)
```

A component takes `styles` out of its props and passes it on: `useBlock(button, variants, { className, styles })` on the web and `{ style, styles }` on native. Type the prop `StylesFor<typeof button>`: the override may name only children and variants the block declares, anything else is a type error, and a raw object is not accepted. A block with the target's own name is skipped, with a warning in development (the types cannot express "any name but this one").

- **Web.** The override's classes come after the block's own: its `Root` and `Root--variant` on the root (a variant applies only when the target's variant of the same name is on), and its `Root__child` on each child it declares. The override wins on the web whatever the specificity of its selectors, and whatever the load order, because the component library's block CSS is written inside a cascade layer (`@layer bht` in the BEhive Tech registry; the builder writes the layer the library's `package.json` names, `"blocks": { "layer": "bht" }`, see [Set up your project](#set-up-your-project)) and the override's CSS, built in a package that names no layer, is not in one: unlayered CSS beats every layer. So `.Brand--primary .Brand__label` beats `.BHT__Button--primary .BHT__Button__label`, and so does a consumer's own stylesheet. A consumer that has CSS of its own, such as element defaults or a reset, puts it in a layer below `bht` and declares the order once, before any registry CSS loads: `@layer base, bht;` (the docs site), or `@layer base, bht, clerk;` where a third-party layer must still win (the BEhive's). Unlayered CSS beats `bht` whatever the specificity, which is what an override wants and what a stray `p { margin }` must not do.
- **Native.** The override's entries come after the block's own, on the root and on each child it declares. Its root's text properties are inherited by every child of the block, after the block's own inherited text and before the child's own entries, as on the web.

## Tokens, `hook` and `css`

`@behivetech/blocks.core/tokens` exports `tokens`: a reference to every design token (`tokens.color.primary` is `--md-sys-color-primary`, `tokens.spacing[4]` is `--spacing-4`), typed by kind so a spacing token as a `backgroundColor` is a compile error. They carry no values; the builder writes each as `var(--name, <light value>)`. The module is generated together with the token sheet of `@behivetech/tokens`: do not edit it.

`hook(name, fallbackToken)` is a public styling hook, a custom property a consumer may set. `css` is the tag for a composite value in the `web` hatch, which inlines tokens. `toKebab`, `isValidKey`, `UNIVERSAL_STYLE_KEYS`, the reserved-key table (`RESERVED_KEYS`, `SCOPE_KEYS`, `STATE_KEYS`, `NTH_KEYS`, `MEDIA_KEYS`, `BREAKPOINTS_REM`), the accessibility tables (`ROLES`, `A11Y_STATE_KEYS` and the others) and the checks `explainA11y` and `explainVars` are what the builder shares with `defineBlock`, so the rules are written once.

## The `./build` subpath

Those shared tables and checks are exported from `@behivetech/blocks.core/build`, for a tool that reads a definition at build time (the builder, a lint rule, a converter), and from nowhere else: the root and `./native` export only what a renderer calls. A bundler keeps every export of a file a page loads, so a table exported from the root would be in every page that renders a block. `./native` also exports `BREAKPOINTS_REM` and `REM_DP`, which a native renderer reads to compare a width in dp with a breakpoint. The entry is bundled on its own and shares no file with the others (`tsup.config.ts`).
