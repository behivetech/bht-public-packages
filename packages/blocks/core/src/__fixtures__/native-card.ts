import { createNativeBlock } from "../native-runtime.js";
import type { NativePayload } from "../native-types.js";
import type { Block } from "../types.js";

/**
 * What the builder writes for a small card (a root, a header with a text twin, a body that four
 * variants restyle), by hand, so the core's tests do not depend on the builder. The shapes are the
 * contract's (5.3): entries per scheme, and a plan per node in cascade order.
 */
export type NativeCardBlock = Block<
  "BHT__NativeCard",
  {
    children: { header: object; body: object };
    variants: {
      interactive: object;
      paddingSm: object;
      paddingMd: object;
      raised: object;
    };
  }
>;

const shared = {
  root: { borderWidth: 1 },
  "--raised": { opacity: 1 },
  __header: { display: "flex", flexDirection: "row" },
  __body: { padding: 0 },
  "--interactive__body": { alignItems: "center" },
  "--paddingSm__body": { padding: 12 },
  "--paddingMd__body": { padding: 20 },
  "--interactive__body:pressed": { opacity: 0.88 },
};
const light = {
  "root~text": { color: "#1b1b1b" },
  "--raised~text": { color: "#000000" },
};
const dark = {
  "root~text": { color: "#e2e2e2" },
  "--raised~text": { color: "#ffffff" },
};

export const nativeCard = createNativeBlock<NativeCardBlock>(
  "BHT__NativeCard",
  {
    structure: {
      hitSlop: 6,
      children: { header: {}, body: {} },
      variants: {
        interactive: { children: { body: {} } },
        paddingSm: { children: { body: {} } },
        paddingMd: { children: { body: {} } },
        raised: {},
      },
    },
    sheets: { light: { ...shared, ...light }, dark: { ...shared, ...dark } },
    plan: {
      root: [{ key: "root" }, { key: "--raised", when: { variant: "raised" } }],
      children: {
        header: [
          { key: "root~text" },
          { key: "--raised~text", when: { variant: "raised" } },
          { key: "__header" },
        ],
        body: [
          { key: "root~text" },
          { key: "--raised~text", when: { variant: "raised" } },
          { key: "__body" },
          { key: "--interactive__body", when: { variant: "interactive" } },
          { key: "--paddingSm__body", when: { variant: "paddingSm" } },
          { key: "--paddingMd__body", when: { variant: "paddingMd" } },
          {
            key: "--interactive__body:pressed",
            when: { variant: "interactive", state: "pressed" },
          },
        ],
      },
    },
  } satisfies NativePayload<NativeCardBlock>,
);
