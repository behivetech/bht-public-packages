import { describe, expect, it } from "vitest";
import {
  pressableProps,
  scrollViewProps,
  textInputProps,
  textProps,
  viewProps,
} from "./native-props.js";
import type { NativeProps } from "./native-types.js";

const props = { style: [{ opacity: 1 }] } as unknown as NativeProps;

describe("the native prop helpers", () => {
  it.each([
    ["viewProps", viewProps],
    ["textProps", textProps],
    ["pressableProps", pressableProps],
    ["scrollViewProps", scrollViewProps],
    ["textInputProps", textInputProps],
  ])("%s returns the props it was given, only retyped", (_name, narrow) => {
    expect(narrow(props)).toBe(props);
  });
});
