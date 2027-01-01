/*
 * The native entry of `@behivetech/blocks.core`, the `./native` subpath: a native renderer
 * (`button.native.tsx`) and a generated `*.block.native.ts` import from it, so a package type-checks both
 * renderers in one program with the right types each. Same names as `index.ts` for what both share, with
 * the native `resolveBlock` and `useBlock` and the native-only exports. The split is by file, not by a
 * platform `if`: nothing in `index.ts` imports `react-native` or this file, so a web bundle never
 * contains them.
 */
export { assignRef } from "./assign-ref.js";
export { BlockError } from "./block-error.js";
export {
  BlockSchemeProvider,
  useBlockBrand,
  useBlockScheme,
} from "./block-scheme.js";
export { css, type CssPart, type CssValue } from "./css.js";
export { defineBlock } from "./define-block.js";
export { hook } from "./hook.js";
export { holdsText } from "./holds-text.js";
export { invalidHint } from "./invalid-hint.js";
export { pressHandlers, type PressHandlerName } from "./native-handlers.js";
export { createNativeBlock } from "./native-runtime.js";
export {
  pressableProps,
  scrollViewProps,
  textInputProps,
  textProps,
  viewProps,
} from "./native-props.js";
export {
  OverlayHost,
  OverlayPortal,
  OverlayWindow,
  type OverlayHostProps,
  type OverlayPortalProps,
  type OverlayWindowProps,
} from "./overlay.native.js";
export type {
  OverlayAnchor,
  OverlayRect,
  OverlaySide,
} from "./overlay-store.js";
export { resolveBlock } from "./resolve-block.native.js";
export { useReducedMotion } from "./reduced-motion.native.js";
export {
  useSafeArea,
  type SafeArea,
  type SafeAreaInsets,
} from "./safe-area.native.js";
export { BREAKPOINTS_REM, REM_DP } from "./reserved-keys.js";
export { useBlock } from "./use-block.native.js";
export { warnUnnamed } from "./warn.js";
export type {
  A11yFixed,
  A11yName,
  A11yRuntime,
  A11yState,
  LabelRole,
  Role,
} from "./a11y-types.js";
export type {
  Media,
  MediaEntry,
  NativeHatch,
  NativeOnlyStyle,
  Nth,
  NthEntry,
  ChildStateEntry,
  ChildStates,
  InsideEntry,
  PlainStates,
  Pseudo,
  PseudoEntry,
  StateChild,
  StateEntry,
  StateName as BlockStateName,
  States,
  Unless,
  WebHatch,
  WebStyle,
  WebValue,
} from "./hatch-types.js";
export type {
  Box,
  Color,
  FontWeight,
  Length,
  LengthAuto,
  NumberValue,
  Token,
  TokenKind,
  Transform,
  UniversalStyle,
} from "./style.js";
export type {
  BlockSchemeProps,
  HitSlop,
  NativeBrand,
  NativeBrandColors,
  NativePayload,
  NativeProps,
  NativeResolveInput,
  NativeResolvedBlock,
  NativeRootInput,
  NativeRule,
  NativeSheet,
  NativeWhen,
  Scheme,
} from "./native-types.js";
export type {
  AnyBlock,
  Block,
  BlockDefinition,
  ChildDefinition,
  ChildNames,
  ChildPropsFn,
  NodeInput,
  Position,
  StylesFor,
  VariantDefinition,
  VariantNames,
  VariantProps,
  VariantsOf,
} from "./types.js";
