import * as React from "react";
import { describe, expect, it } from "vitest";
import { BlockSchemeProvider } from "./index.js";
import { FixtureBlockCard } from "./__fixtures__/fixture-block-card.js";

/*
 * Runs in a worker started with `--conditions=react-server` (see `vitest.config.ts`), where
 * `react` is the build a server component gets: no `useState`, `useEffect`, `useContext` and so on.
 * The component is imported through the package entry and called as a function, as React calls a
 * server component, so a client hook anywhere in `useBlock` or `resolveBlock` would throw.
 */
describe("a block component in a server component", () => {
  it("runs under the react-server condition, where react has no client hooks", () => {
    expect((React as Record<string, unknown>).useState).toBeUndefined();
  });

  it("renders without a client hook, and carries the consumer's className", () => {
    const element = FixtureBlockCard({
      padding: "sm",
      interactive: true,
      className: "consumer",
      title: "Title",
    });

    expect(element.props.className).toBe(
      "consumer BHT__FixtureCard--padding-sm BHT__FixtureCard--interactive BHT__FixtureCard",
    );
    expect(element.props.children[1].props.className).toBe(
      "BHT__FixtureCard__body-padding",
    );
  });

  it("renders a BlockSchemeProvider as its children, with no hook", () => {
    expect(BlockSchemeProvider({ scheme: "dark", children: "child" })).toBe(
      "child",
    );
  });
});
