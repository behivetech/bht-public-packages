// Design tokens and breakpoints for the @behivetech components.
//
// Styles are shipped as raw SCSS and consumed directly:
//   @use "@behivetech/tokens/breakpoints.scss" as bp;   // mixins: @include bp.md { ... }
//   @use "@behivetech/tokens/tokens.scss";              // global CSS custom properties
//   @import "@behivetech/tokens/tokens.css";            // the same, as plain CSS
//
// This entry has breakpoints.scss as JS values for use in scripts
// (e.g. window.matchMedia). Both are generated from the one table in
// scripts/tokenTables.mjs, so the two never drift.

import { breakpoints, type Breakpoint } from "./src/breakpoints";

export { breakpoints, type Breakpoint };

export function minWidth(bp: Breakpoint): string {
  return `(min-width: ${breakpoints[bp]}px)`;
}
