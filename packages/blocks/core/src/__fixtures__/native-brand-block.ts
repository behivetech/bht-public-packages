import { createNativeBlock } from "../native-runtime.js";
import type { NativePayload } from "../native-types.js";
import type { Block } from "../types.js";

/** A block that reads color tokens the way the registry's components do, written as the builder would write it. */
export type NativeChipBlock = Block<
  "BHT__NativeChip",
  {
    children: { label: object; field: object; mark: object };
    variants: { accent: object };
  }
>;

/** The registry's own colors of the tokens the chip reads, per scheme (what the builder bakes into a module). */
const REGISTRY = {
  light: {
    primary: "#64558f",
    onPrimary: "#ffffff",
    onSurfaceVariant: "#474747",
  },
  dark: {
    primary: "#cebdfe",
    onPrimary: "#35275d",
    onSurfaceVariant: "#c6c6c6",
  },
} as const;

/** The entries that read a color token: one object per scheme, as the builder writes them. */
const perScheme = (scheme: keyof typeof REGISTRY) => ({
  root: {
    backgroundColor: REGISTRY[scheme].primary,
    borderTopColor: "transparent",
    padding: 8,
  },
  "root~text": { color: REGISTRY[scheme].onPrimary },
  __label: { color: REGISTRY[scheme].onPrimary, fontSize: 14 },
  "__field::placeholder": { color: REGISTRY[scheme].onSurfaceVariant },
  // `hook("brand-red-vivid", tokens.color.primary)`: the entry holds the fallback's color
  __mark: { backgroundColor: REGISTRY[scheme].primary },
  "--accent": { backgroundColor: REGISTRY[scheme].primary },
});

/** An entry that reads no token is one object in both schemes; its literal white is no token's. */
const shared = { __field: { padding: 4, color: "#ffffff" } };

/** A chip as the builder writes it, with the token each color property read. */
export const nativeChip = createNativeBlock<NativeChipBlock>(
  "BHT__NativeChip",
  {
    structure: {
      children: { label: {}, field: {}, mark: {} },
      variants: { accent: {} },
    },
    sheets: {
      light: { ...shared, ...perScheme("light") },
      dark: { ...shared, ...perScheme("dark") },
    },
    plan: {
      root: [{ key: "root" }, { key: "--accent", when: { variant: "accent" } }],
      children: {
        label: [{ key: "root~text" }, { key: "__label" }],
        field: [{ key: "__field" }, { key: "__field::placeholder" }],
        mark: [{ key: "__mark" }],
      },
    },
    tokens: {
      root: { backgroundColor: "md-sys-color-primary" },
      "root~text": { color: "md-sys-color-on-primary" },
      __label: { color: "md-sys-color-on-primary" },
      "__field::placeholder": { color: "md-sys-color-on-surface-variant" },
      __mark: {
        backgroundColor: ["brand-red-vivid", "md-sys-color-primary"],
      },
      "--accent": { backgroundColor: "md-sys-color-primary" },
    },
  } satisfies NativePayload<NativeChipBlock>,
);
