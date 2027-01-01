import { Fragment, createElement } from "react";
import { describe, expect, it } from "vitest";
import { holdsText } from "./holds-text.js";

describe("holdsText", () => {
  it.each([
    ["a string", "text"],
    ["a number", 0],
    ["a list with a string", [createElement("i"), "text"]],
    ["a fragment of text", createElement(Fragment, null, "text")],
    ["a list in a fragment", createElement(Fragment, null, [["a"]])],
  ])("is true for %s", (_name, content) => {
    expect(holdsText(content)).toBe(true);
  });

  it.each([
    ["nothing", null],
    ["undefined", undefined],
    ["a boolean", false],
    ["an element", createElement("b", null, "text")],
    ["a list of elements", [createElement("i"), createElement("b")]],
    [
      "a fragment of elements",
      createElement(Fragment, null, createElement("i")),
    ],
  ])("is false for %s", (_name, content) => {
    expect(holdsText(content)).toBe(false);
  });
});
