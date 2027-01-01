import { createNativeBlock } from "../native-runtime.js";
import type { NativePayload } from "../native-types.js";
import type { Block } from "../types.js";

/**
 * What the builder writes for a small list, by hand: a root with a hover state, a first-child rule and two breakpoints, a label that the root's hover restyles and that carries placeholder and selection colors, a row
 * with `nth` rules, a hover state, a focusVisible state and a reduced-motion rule, and a `dense` variant with a pressed state. The
 * plan is in the order the web cascade applies the rules (contract 5.3).
 */
export type NativeListBlock = Block<
  "BHT__NativeList",
  {
    children: { row: object; label: object; item: object };
    variants: { dense: object };
  }
>;

const sheet = {
  root: { gap: 0 },
  "root:first": { marginTop: 0 },
  "root:hover": { opacity: 0.9 },
  "root@md": { padding: 24 },
  "root@lg": { padding: 32 },
  "--dense:pressed": { opacity: 0.5 },
  __row: { paddingTop: 8 },
  "__row:notFirst": { borderTopWidth: 1 },
  "__row:last": { marginBottom: 0 },
  "__row:odd": { backgroundColor: "#eeeeee" },
  "__row:hover": { backgroundColor: "#dddddd" },
  "__row:focusVisible": { outlineWidth: 2 },
  "__row@reducedMotion": { opacity: 1 },
  __label: { fontSize: 14 },
  "__label^hover": { opacity: 0.6 },
  "__label::placeholder": { color: "#999999" },
  "__label::selection": { color: "#3366ff" },
  __item: { margin: 2 },
  "__item:hover": { opacity: 0.4 },
};

export const nativeList = createNativeBlock<NativeListBlock>(
  "BHT__NativeList",
  {
    structure: {
      children: { row: {}, label: {}, item: {} },
      variants: { dense: {} },
    },
    sheets: { light: sheet, dark: sheet },
    plan: {
      root: [
        { key: "root" },
        { key: "root@md", when: { media: "md" } },
        { key: "root@lg", when: { media: "lg" } },
        { key: "root:first", when: { nth: "first" } },
        { key: "root:hover", when: { state: "hover" } },
        {
          key: "--dense:pressed",
          when: { variant: "dense", state: "pressed" },
        },
      ],
      children: {
        item: [
          { key: "__item" },
          { key: "__item:hover", when: { state: "hover" } },
        ],
        label: [
          { key: "__label" },
          { key: "__label^hover", when: { rootState: "hover" } },
        ],
        row: [
          { key: "__row" },
          { key: "__row@reducedMotion", when: { media: "reducedMotion" } },
          { key: "__row:notFirst", when: { nth: "notFirst" } },
          { key: "__row:last", when: { nth: "last" } },
          { key: "__row:odd", when: { nth: "odd" } },
          { key: "__row:hover", when: { state: "hover" } },
          { key: "__row:focusVisible", when: { state: "focusVisible" } },
        ],
      },
    },
  } satisfies NativePayload<NativeListBlock>,
);
