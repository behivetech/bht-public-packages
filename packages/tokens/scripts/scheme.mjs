import {
  DynamicScheme,
  Hct,
  MaterialDynamicColors,
  TonalPalette,
  argbFromHex,
  hexFromArgb,
} from "@material/material-color-utilities";
import {
  accentDecls,
  neonPalette,
  neutralChroma,
  overridesFor,
  palettesFor,
} from "./brandOptions.mjs";
import {
  NEUTRAL_CHROMA,
  OPTIONS,
  Scheme,
  TERTIARY_MIN_CHROMA,
} from "./config.mjs";
import { FIXED_ROLES, ROLES } from "./tokenTables.mjs";

/** camelCase role name -> the kebab-case custom-property suffix. */
export const kebab = (s) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** Trims a float for CSS: 3.5625 -> "3.5625", 4.0 -> "4". */
export const num = (n) => String(Number(n.toFixed(4)));

/** One MD3 scheme (light or dark) for the source and an optional pinned tertiary. */
export const scheme = (sourceHex, tertiaryHex, isDark) => {
  const base = new Scheme(Hct.fromInt(argbFromHex(sourceHex)), isDark, 0);
  const t = tertiaryHex ? Hct.fromInt(argbFromHex(tertiaryHex)) : null;
  const chroma = neutralChroma(OPTIONS, NEUTRAL_CHROMA);
  return new DynamicScheme({
    sourceColorHct: Hct.fromInt(base.sourceColorArgb),
    variant: base.variant,
    contrastLevel: base.contrastLevel,
    isDark,
    ...palettesFor(OPTIONS, base, tertiaryPalette(base, t, tertiaryHex)),
    neutralPalette: TonalPalette.fromHueAndChroma(
      OPTIONS.neutral?.hue ?? base.neutralPalette.hue,
      chroma.neutral,
    ),
    neutralVariantPalette: TonalPalette.fromHueAndChroma(
      OPTIONS.neutral?.hue ?? base.neutralVariantPalette.hue,
      chroma.variant,
    ),
  });
};

/** The tertiary palette: a neon seed at full chroma, a pinned one floored at TERTIARY_MIN_CHROMA, else the scheme's own. */
const tertiaryPalette = (base, pinned, pinnedHex) => {
  let palette = base.tertiaryPalette;
  if (OPTIONS.neon) {
    palette = neonPalette(pinnedHex);
  } else if (pinned) {
    palette = TonalPalette.fromHueAndChroma(
      pinned.hue,
      Math.max(pinned.chroma, TERTIARY_MIN_CHROMA),
    );
  }
  return palette;
};

/** The color roles one scheme emits, as `[role, hex]` pairs in output order (the options' overrides applied). */
export const colorValues = (s) => {
  const overrides = overridesFor(OPTIONS, s);
  const dynamic = ROLES.filter((role) => MaterialDynamicColors[role]).map(
    (role) => [
      role,
      overrides[role] ??
        hexFromArgb(MaterialDynamicColors[role].getArgb(s)).toLowerCase(),
    ],
  );
  return [
    ...dynamic,
    ...FIXED_ROLES.map(([role, hex]) => [role, overrides[role] ?? hex]),
  ];
};

/** The `--md-sys-color-*` block for one scheme, as indented declarations. */
export const colorBlock = (s, indent) => {
  const roles = colorValues(s).map(
    ([role, hex]) => `${indent}--md-sys-color-${kebab(role)}: ${hex};`,
  );
  return [...roles, ...accentDecls(OPTIONS, s.isDark, indent)].join("\n");
};
