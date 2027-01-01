import { ON_SCRIM_OUTLINE, SPACING } from "./tokenTables.mjs";

/**
 * The static tail of the full `tokens.scss`: compatibility aliases for the pre-MD3
 * token names, spacing, type, radius, shadow, z-index and transition aliases, and
 * the base reset. Nothing here depends on a brand option.
 */
export const COMPAT_SHEET = `// ---- Compatibility aliases -------------------------------------------------
//
// The pre-MD3 token names, re-pointed at their nearest MD3 role so that every
// existing component keeps working unchanged while packages migrate one at a
// time. **These are scheduled for removal** — a component still reading
// \`--color-primary\` has not been migrated yet, and grepping for these names is
// how you find the remaining work.
//
// The \`-inverse\` toast stripes alias per-mode \`--stripe-*\` helpers set in the
// scheme blocks. They are declared here, in a plain \`:root\`, so an app sheet
// loaded after this one can re-point them with a plain \`:root\` of its own.
//
// Two of them cannot be faithful and are called out rather than fudged:
//   * \`--color-surface-light\` had no MD3 equivalent; it maps to
//     \`surface-container-high\`, which is the nearest role by intent.
//   * \`--color-text-disabled\` was a fixed translucent black/white. MD3 expresses
//     disabled as 38% of \`on-surface\`, which \`color-mix\` reproduces exactly.
:root {
  --color-background: var(--md-sys-color-background);
  --color-primary: var(--md-sys-color-primary);
  --color-on-primary: var(--md-sys-color-on-primary);

  --color-text-body: var(--md-sys-color-on-surface);
  --color-text-heading: var(--md-sys-color-on-surface);
  --color-text-muted: var(--md-sys-color-on-surface-variant);
  --color-text-disabled: color-mix(in srgb, var(--md-sys-color-on-surface) 38%, transparent);

  --color-link: var(--md-sys-color-primary);
  --color-link-hover: var(--md-sys-color-primary);
  --color-link-active: var(--md-sys-color-primary);
  --color-link-visited: var(--md-sys-color-primary);

  --color-surface: var(--md-sys-color-surface);
  --color-on-surface: var(--md-sys-color-on-surface);
  --color-surface-light: var(--md-sys-color-surface-container-high);
  --color-on-surface-light: var(--md-sys-color-on-surface);
  --color-surface-raised: var(--md-sys-color-surface-container);
  --color-overlay: color-mix(in srgb, var(--md-sys-color-scrim) 50%, transparent);
  --color-on-scrim-outline: ${ON_SCRIM_OUTLINE};

  --color-border: var(--md-sys-color-outline-variant);
  --color-border-strong: var(--md-sys-color-outline);
  --color-border-focus: var(--md-sys-color-primary);

  --color-error: var(--md-sys-color-error);
  --color-error-surface: var(--md-sys-color-error-container);
  --color-error-inverse: var(--stripe-error);
  --color-success: #48bb78;
  --color-success-surface: rgba(72, 187, 120, 0.15);
  --color-success-inverse: var(--stripe-success);
  --color-success-text: var(--status-success-text);
  --color-warning: #ed8936;
  --color-warning-surface: rgba(237, 137, 54, 0.15);
  --color-warning-inverse: var(--stripe-warning);
  --color-warning-text: var(--status-warning-text);
  --color-info: #4299e1;
  --color-info-surface: rgba(66, 153, 225, 0.15);
  --color-info-inverse: var(--stripe-info);
  --color-info-text: var(--status-info-text);

  // Spacing, radius, shadow, type scale and z-index keep their old names and
  // values: nothing about them was wrong, and renaming them would churn every
  // stylesheet for no gain. Radius and shadow stay in px on purpose — corners
  // and shadow geometry are not text metrics and should not scale with the
  // reader's font size. Spacing and type sizes are rem, which is why they do.
${SPACING.map(([step, value]) => `  --spacing-${step}: ${value};`).join("\n")}

  --font-body: var(--md-sys-typescale-body-font);
  --font-heading: var(--md-sys-typescale-heading-font);
  --font-mono: var(--md-sys-typescale-mono-font);

  --text-xs: 0.75rem;
  --text-sm: 0.875rem;
  --text-base: 1rem;
  --text-lg: 1.125rem;
  --text-xl: 1.25rem;
  --text-2xl: 1.5rem;
  --text-3xl: 1.875rem;
  --text-4xl: 2.25rem;
  --text-5xl: 3rem;

  --font-weight-normal: 400;
  --font-weight-medium: 500;
  --font-weight-semibold: 600;
  --font-weight-bold: 700;

  --leading-none: 1;
  --leading-tight: 1.25;
  --leading-snug: 1.375;
  --leading-normal: 1.5;
  --leading-relaxed: 1.625;
  --leading-loose: 2;

  --tracking-tight: -0.025em;
  --tracking-normal: 0;
  --tracking-wide: 0.025em;
  --tracking-wider: 0.05em;
  --tracking-widest: 0.1em;

  --radius-sm: var(--md-sys-shape-corner-extra-small);
  --radius-md: var(--md-sys-shape-corner-small);
  --radius-lg: var(--md-sys-shape-corner-medium);
  --radius-xl: var(--md-sys-shape-corner-large);
  --radius-2xl: var(--md-sys-shape-corner-extra-large);
  --radius-full: var(--md-sys-shape-corner-full);

  --shadow-sm: var(--md-sys-elevation-1);
  --shadow-md: var(--md-sys-elevation-2);
  --shadow-lg: var(--md-sys-elevation-3);
  --shadow-xl: var(--md-sys-elevation-4);
  --shadow-inner: inset 0 2px 4px rgba(0, 0, 0, 0.3);

  // Z-index is unchanged. See the note kept from the original file: surfaces
  // (base -> modal) nest normally, while transient layers (dropdown -> tooltip)
  // are portalled to document.body and are therefore *siblings* of the modal
  // that opened them — raw z-index is the only thing ordering them, so every
  // transient layer must outrank every surface.
  --z-base: 0;
  --z-raised: 10;
  --z-sticky: 200;
  --z-overlay: 300;
  --z-modal: 400;
  --z-dropdown: 450;
  --z-toast: 500;
  --z-tooltip: 600;

  --transition-fast: var(--md-sys-motion-duration-short-3) var(--md-sys-motion-easing-standard);
  --transition-base: var(--md-sys-motion-duration-short-4) var(--md-sys-motion-easing-standard);
  --transition-slow: var(--md-sys-motion-duration-medium-2) var(--md-sys-motion-easing-standard);
  --transition-slower: var(--md-sys-motion-duration-long-2) var(--md-sys-motion-easing-standard);
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  padding: 0;
  border: 0;
}

html {
  font-family: var(--md-sys-typescale-body-font);
  font-size: var(--md-sys-typescale-body-large-size);
  line-height: var(--md-sys-typescale-body-large-line-height);
  letter-spacing: var(--md-sys-typescale-body-large-tracking);
  color: var(--md-sys-color-on-background);
  background-color: var(--md-sys-color-background);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
`;
